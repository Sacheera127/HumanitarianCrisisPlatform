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

    public string? GetSmtpUser() =>
        _config["Smtp:UserName"] ??
        Environment.GetEnvironmentVariable("SMTP_USERNAME") ??
        Environment.GetEnvironmentVariable("SMTP_USER") ??
        Environment.GetEnvironmentVariable("GMAIL_USER");

    public string? GetSmtpPass()
    {
        var p = _config["Smtp:Password"] ??
                Environment.GetEnvironmentVariable("SMTP_PASSWORD") ??
                Environment.GetEnvironmentVariable("SMTP_PASS") ??
                Environment.GetEnvironmentVariable("GMAIL_APP_PASSWORD");
        return p?.Replace(" ", "").Trim();
    }

    public bool IsConfigured => !string.IsNullOrWhiteSpace(GetSmtpUser()) && !string.IsNullOrWhiteSpace(GetSmtpPass());

    public static string GenerateHtmlEmail(string title, string body, User to)
    {
        return $@"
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
        This emergency broadcast was dispatched to your authenticated account: <strong>{to.Email}</strong> ({to.FullName ?? "Registered User"}).
      </div>
    </div>
    <div style='background: #f8fafc; padding: 14px 24px; text-align: center; font-size: 11px; color: #64748b; border-top: 1px solid #e2e8f0;'>
      Emergency Hotline: <strong>117</strong> / <strong>+94 11 213 6136</strong> • Ministry of Defence & Disaster Management • Sri Lanka
    </div>
  </div>
</body>
</html>";
    }

    public async Task SendAsync(User to, string title, string body, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(to.Email)) return;

        var host = _config["Smtp:Host"] ?? Environment.GetEnvironmentVariable("SMTP_HOST") ?? "smtp.gmail.com";
        var user = GetSmtpUser();
        var pass = GetSmtpPass();
        var configuredFrom = _config["Smtp:FromEmail"] ?? Environment.GetEnvironmentVariable("SMTP_FROM");
        var fromName = _config["Smtp:FromName"] ?? "Sri Lanka Disaster Management Centre (DMC Alert)";

        if (!string.IsNullOrWhiteSpace(host) && !string.IsNullOrWhiteSpace(user) && !string.IsNullOrWhiteSpace(pass))
        {
            try
            {
                var port = int.TryParse(_config["Smtp:Port"], out var p) ? p : 587;
                var enableSsl = !bool.TryParse(_config["Smtp:EnableSsl"], out var s) || s;

                // For Gmail SMTP, envelope sender must be the authenticated user unless a verified alias is used
                var effectiveFrom = (!string.IsNullOrWhiteSpace(configuredFrom) && configuredFrom.Contains("@") && !configuredFrom.EndsWith("@dmc.gov.lk", StringComparison.OrdinalIgnoreCase))
                    ? configuredFrom
                    : user;

                using var client = new SmtpClient(host, port)
                {
                    Credentials = new NetworkCredential(user, pass),
                    EnableSsl = enableSsl,
                    Timeout = 15000
                };

                using var msg = new MailMessage
                {
                    From = new MailAddress(effectiveFrom, fromName),
                    Subject = $"[DMC EMERGENCY ALERT] {title}",
                    Body = GenerateHtmlEmail(title, body, to),
                    IsBodyHtml = true
                };
                msg.To.Add(new MailAddress(to.Email.Trim(), to.FullName ?? "Citizen Responder"));

                await client.SendMailAsync(msg, ct);
                _log.LogInformation("✓ Real emergency alert email dispatched to {Email} ({Title}) via {Host}", to.Email, title, host);
                return;
            }
            catch (Exception ex)
            {
                _log.LogError(ex, "Failed to send live email via SMTP to {Email}. Reason: {Msg}", to.Email, ex.Message);
                throw;
            }
        }
        else
        {
            _log.LogWarning("⚠️ SMTP credentials not configured (Host: {Host}, User: {User}). Live email to {Email} skipped.", host, user, to.Email);
            _log.LogInformation("📢 [SIMULATED EMERGENCY BROADCAST] -> Delivered to: {Email} ({Name}) | Subject: {Title} | Message: {Body}", to.Email, to.FullName, title, body);
        }
    }
}

public class SimulatedSmsChannel : INotificationChannel { public string Channel => "sms"; private readonly ILogger<SimulatedSmsChannel> _l; public SimulatedSmsChannel(ILogger<SimulatedSmsChannel> l) => _l = l;
    public Task SendAsync(User to, string title, string body, CancellationToken ct) { if (to.Phone is null) throw new InvalidOperationException("No phone"); _l.LogInformation("[sms] -> {Phone}: {Title}", to.Phone, title); return Task.CompletedTask; } }

public class NotificationService
{
    private readonly IUnitOfWork _uow;
    private readonly IAiEngine _ai;
    private readonly IEnumerable<INotificationChannel> _channels;
    private readonly AuditService _audit;
    private readonly IConfiguration _config;
    private readonly ILogger<NotificationService> _log;

    public NotificationService(
        IUnitOfWork uow,
        IAiEngine ai,
        IEnumerable<INotificationChannel> channels,
        AuditService audit,
        IConfiguration config,
        ILogger<NotificationService> log)
    {
        _uow = uow;
        _ai = ai;
        _channels = channels;
        _audit = audit;
        _config = config;
        _log = log;
    }

    /// <summary>Deliver emergency alert email broadcast directly to all recipients with detailed status feedback.</summary>
    public async Task<(int sent, int failed, string message)> DeliverEmergencyAlertAsync(
        IEnumerable<User> recipients,
        string title,
        string body,
        CancellationToken ct)
    {
        var emailChan = _channels.OfType<EmailNotificationChannel>().FirstOrDefault();
        var host = _config["Smtp:Host"] ?? "smtp.gmail.com";
        var user = emailChan?.GetSmtpUser();
        var pass = emailChan?.GetSmtpPass();
        var fromName = _config["Smtp:FromName"] ?? "Sri Lanka Disaster Management Centre (DMC Alert)";
        var configuredFrom = _config["Smtp:FromEmail"];

        var activeRecipients = recipients
            .Where(u => !string.IsNullOrWhiteSpace(u.Email))
            .GroupBy(u => u.Email.Trim().ToLowerInvariant())
            .Select(g => g.First())
            .ToList();

        if (activeRecipients.Count == 0)
        {
            return (0, 0, "No recipients with active email addresses found in the system.");
        }

        if (string.IsNullOrWhiteSpace(user) || string.IsNullOrWhiteSpace(pass))
        {
            _log.LogWarning("SMTP credentials missing: Smtp:UserName or Smtp:Password not configured in appsettings.json.");
            return (0, 0, $"SMTP_NOT_CONFIGURED: Gmail SMTP credentials (Smtp:UserName & 16-character Google App Password) are not configured in backend/appsettings.json. Real emails could not be sent to {activeRecipients.Count} users.");
        }

        var port = int.TryParse(_config["Smtp:Port"], out var p) ? p : 587;
        var enableSsl = !bool.TryParse(_config["Smtp:EnableSsl"], out var s) || s;
        var effectiveFrom = (!string.IsNullOrWhiteSpace(configuredFrom) && configuredFrom.Contains("@") && !configuredFrom.EndsWith("@dmc.gov.lk", StringComparison.OrdinalIgnoreCase))
            ? configuredFrom
            : user;

        int sent = 0;
        int failed = 0;
        string? lastError = null;

        try
        {
            using var client = new SmtpClient(host, port)
            {
                Credentials = new NetworkCredential(user, pass),
                EnableSsl = enableSsl,
                Timeout = 20000
            };

            foreach (var to in activeRecipients)
            {
                try
                {
                    using var msg = new MailMessage
                    {
                        From = new MailAddress(effectiveFrom, fromName),
                        Subject = $"[DMC EMERGENCY ALERT] {title}",
                        Body = EmailNotificationChannel.GenerateHtmlEmail(title, body, to),
                        IsBodyHtml = true
                    };
                    msg.To.Add(new MailAddress(to.Email.Trim(), to.FullName ?? "Citizen Responder"));

                    await client.SendMailAsync(msg, ct);
                    sent++;
                    _log.LogInformation("✓ Emergency alert dispatched to {Email} ({Title})", to.Email, title);
                }
                catch (Exception ex)
                {
                    failed++;
                    lastError = ex.Message;
                    _log.LogError(ex, "Failed to deliver alert email to {Email}", to.Email);
                }
            }
        }
        catch (Exception ex)
        {
            _log.LogError(ex, "SMTP connection or authentication failed for host {Host}", host);
            if (ex.Message.Contains("535") || ex.Message.Contains("Authentication") || ex.Message.Contains("BadCredentials"))
            {
                return (sent, activeRecipients.Count - sent, $"SMTP_AUTH_FAILED: Gmail SMTP authentication failed for account {user}. Please ensure a 16-character Google App Password is set in backend/appsettings.json.");
            }
            return (sent, activeRecipients.Count - sent, $"SMTP_ERROR: {ex.Message}");
        }

        if (sent > 0 && failed == 0)
        {
            return (sent, 0, $"SUCCESS: Emergency warning broadcast email delivered to all {sent} registered user(s) via Gmail SMTP!");
        }
        else if (sent > 0 && failed > 0)
        {
            return (sent, failed, $"PARTIAL_SUCCESS: Delivered to {sent} user(s), {failed} failed (Last error: {lastError}).");
        }
        else
        {
            return (0, failed, $"FAILED: Could not deliver emails to recipients (Last error: {lastError}).");
        }
    }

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
