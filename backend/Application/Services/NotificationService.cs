using CrisisPlatform.Api.Application.Ai;
using CrisisPlatform.Api.Domain;
using CrisisPlatform.Api.Infrastructure.Repositories;
using Microsoft.EntityFrameworkCore;

namespace CrisisPlatform.Api.Application.Services;

/// <summary>Channel strategy. Real providers (SMTP/SendGrid/Twilio) implement this interface; simulated ones are used by default.</summary>
public interface INotificationChannel { string Channel { get; } Task SendAsync(User to, string title, string body, CancellationToken ct); }
public class SimulatedEmailChannel : INotificationChannel { public string Channel => "email"; private readonly ILogger<SimulatedEmailChannel> _l; public SimulatedEmailChannel(ILogger<SimulatedEmailChannel> l) => _l = l;
    public Task SendAsync(User to, string title, string body, CancellationToken ct) { _l.LogInformation("[email] -> {Email}: {Title}", to.Email, title); return Task.CompletedTask; } }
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
