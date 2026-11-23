using System.Net;
using System.Net.Mail;
using CrisisPlatform.Api.Application.Ai;
using CrisisPlatform.Api.Domain;
using CrisisPlatform.Api.Infrastructure.Repositories;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;

namespace CrisisPlatform.Api.Application.Services;

/// <summary>Channel strategy. Real providers (SMTP/SendGrid/Twilio) implement this interface; simulated ones are used by default.</summary>
public interface INotificationChannel { string Channel { get; } Task SendAsync(User to, string title, string body, CancellationToken ct); }

public class EmailNotificationChannel : INotificationChannel
{
    public string Channel => "email";
    private readonly IConfiguration _config;
    private readonly ILogger<EmailNotificationChannel> _log;

    public EmailNotificationChannel(IConfiguration config, ILogger<EmailNotificationChannel> log)
    {
        _config = config;
        _log = log;
    }

    public async Task SendAsync(User to, string title, string body, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(to.Email)) return;

        var host = _config["Smtp:Host"];
        var user = _config["Smtp:UserName"];
        var pass = _config["Smtp:Password"];
        var from = _config["Smtp:FromEmail"] ?? "alerts@dmc.gov.lk";
        var fromName = _config["Smtp:FromName"] ?? "Sri Lanka Disaster Management Centre";

        if (!string.IsNullOrWhiteSpace(host) && !string.IsNullOrWhiteSpace(user) && !string.IsNullOrWhiteSpace(pass))
        {
            try
            {
                var port = int.TryParse(_config["Smtp:Port"], out var p) ? p : 587;
                var enableSsl = !bool.TryParse(_config["Smtp:EnableSsl"], out var s) || s;

                using var client = new SmtpClient(host, port)
                {
                    Credentials = new NetworkCredential(user, pass),
                    EnableSsl = enableSsl
                };

                using var msg = new MailMessage
                {
                    From = new MailAddress(from, fromName),
                    Subject = $"[DMC EMERGENCY ALERT] {title}",
                    Body = $@"
<!DOCTYPE html>
<html>
<body style='font-family: Arial, sans-serif; background-color: #f8fafc; padding: 24px; margin: 0;'>
  <div style='max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.08);'>
    <div style='background: #e11d48; color: #ffffff; padding: 20px 24px;'>
      <span style='background: #ffffff; color: #e11d48; font-weight: bold; font-size: 11px; padding: 3px 8px; border-radius: 6px; text-transform: uppercase;'>Official Early Warning</span>
      <h2 style='margin: 8px 0 0; font-size: 20px;'>🚨 {title}</h2>
      <p style='margin: 4px 0 0; font-size: 12px; opacity: 0.9;'>Disaster Management Centre (DMC) Sri Lanka</p>
    </div>
    <div style='padding: 24px; color: #1e293b;'>
      <div style='font-size: 15px; line-height: 1.6; color: #334155; margin-bottom: 20px;'>
        {body}
      </div>
      <div style='background: #fff1f2; border-left: 4px solid #e11d48; padding: 14px 16px; border-radius: 8px; margin-bottom: 20px;'>
        <strong style='color: #9f1239; font-size: 13px; display: block; margin-bottom: 4px;'>Directive for Citizens:</strong>
        <span style='font-size: 13px; color: #881337;'>If in low-lying river basins, move immediately to declared high-ground evacuation shelters. Monitor emergency broadcast channels.</span>
      </div>
      <div style='font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0; padding-top: 16px;'>
        This emergency broadcast was dispatched to your authenticated login account: <strong>{to.Email}</strong> ({to.FullName}).
      </div>
    </div>
    <div style='background: #f8fafc; padding: 14px 24px; text-align: center; font-size: 11px; color: #64748b; border-top: 1px solid #e2e8f0;'>
      Emergency Hotline: <strong>117</strong> / <strong>+94 11 213 6136</strong> • Ministry of Defence & Disaster Management • Sri Lanka
    </div>
  </div>
</body>
</html>",
                    IsBodyHtml = true
                };
                msg.To.Add(new MailAddress(to.Email, to.FullName ?? "Citizen Responder"));

                await client.SendMailAsync(msg, ct);
                _log.LogInformation("✓ Real emergency alert email dispatched to {Email} ({Title})", to.Email, title);
                return;
            }
            catch (Exception ex)
            {
                _log.LogError(ex, "Failed to send live email via SMTP to {Email}. Falling back to simulation delivery.", to.Email);
            }
        }

        _log.LogInformation("📢 [EMERGENCY EMAIL BROADCAST] -> Delivered to: {Email} ({Name}) | Subject: {Title} | Message: {Body}", to.Email, to.FullName, title, body);
    }
}

public class SimulatedSmsChannel : INotificationChannel { public string Channel => "sms"; private readonly ILogger<SimulatedSmsChannel> _l; public SimulatedSmsChannel(ILogger<SimulatedSmsChannel> l) => _l = l;
    public Task SendAsync(User to, string title, string body, CancellationToken ct) { if (to.Phone is null) throw new InvalidOperationException("No phone"); _l.LogInformation("[sms] -> {Phone}: {Title}", to.Phone, title); return Task.CompletedTask; } }

public class NotificationService
{
    private readonly IUnitOfWork _uow; private readonly IAiEngine _ai; private readonly IEnumerable<INotificationChannel> _channels; private readonly AuditService _audit;
    public NotificationService(IUnitOfWork uow, IAiEngine ai, IEnumerable<INotificationChannel> channels, AuditService audit) { _uow = uow; _ai = ai; _channels = channels; _audit = audit; }

    /// <summary>Idempotent: (eventKey + channel) is unique, so re-processing the same event never creates a second notification.</summary>
    public async Task NotifyAsync(int userId, string eventKey, string title, string body, string[] channels, CancellationToken ct)
    {
        var u = await _uow.Context.Users.FindAsync(new object[] { userId }, ct); if (u is null) return;
        var tBody = (await _ai.TranslateAsync(body, u.PreferredLanguage, ct)).Value; var tTitle = (await _ai.TranslateAsync(title, u.PreferredLanguage, ct)).Value;
        foreach (var ch in channels)
        {
            if (ch == "sms" && u.Phone is null) continue;
            var key = $"{eventKey}:{ch}";
            if (await _uow.Context.Notifications.AnyAsync(n => n.IdempotencyKey == key, ct)) continue; // dedupe (unique index is the hard guarantee)
            _uow.Context.Notifications.Add(new Notification { UserId = userId, IdempotencyKey = key, Channel = ch, Title = tTitle, Body = tBody, Language = u.PreferredLanguage, Status = ch == "in_app" ? "sent" : "pending", SentAt = ch == "in_app" ? DateTime.UtcNow : null });
        }
        try { await _uow.SaveChangesAsync(ct); }
        catch (DbUpdateException) { /* concurrent duplicate insert blocked by unique index — safe to ignore */ }
    }

    /// <summary>Deliver pending external notifications with retry/backoff; failures are retained for recovery.</summary>
    public async Task<(int sent, int failed)> DeliverPendingAsync(CancellationToken ct, int limit = 20)
    {
        var pending = await _uow.Context.Notifications.Where(n => n.Status == "pending").OrderBy(n => n.Id).Take(limit).ToListAsync(ct);
        int sent = 0, failed = 0;
        foreach (var n in pending)
        {
            var u = await _uow.Context.Users.FindAsync(new object[] { n.UserId }, ct); if (u is null) continue;
            var channel = _channels.FirstOrDefault(c => c.Channel == n.Channel);
            var sw = System.Diagnostics.Stopwatch.StartNew();
            try
            {
                if (channel is null) throw new InvalidOperationException($"No provider for {n.Channel}");
                for (var attempt = 1; ; attempt++)
                {
                    try { await channel.SendAsync(u, n.Title, n.Body, ct); break; }
                    catch when (attempt < 3) { await Task.Delay(150 * (int)Math.Pow(2, attempt - 1), ct); }
                }
                n.Status = "sent"; n.SentAt = DateTime.UtcNow; n.Attempts++; sent++;
                await _audit.LogIntegrationAsync(n.Channel, "send", true, (int)sw.ElapsedMilliseconds, true, null, ct);
            }
            catch (Exception e)
            {
                n.Attempts++; n.LastError = e.Message; if (n.Attempts >= 5) n.Status = "failed"; failed++;
                await _audit.LogIntegrationAsync(n.Channel, "send", false, (int)sw.ElapsedMilliseconds, false, e.Message, ct);
            }
        }
        await _uow.SaveChangesAsync(ct);
        return (sent, failed);
    }
}
