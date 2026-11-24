using System.Text.Json;
using CrisisPlatform.Api.Domain;
using CrisisPlatform.Api.Infrastructure;
using Microsoft.EntityFrameworkCore;

using CrisisPlatform.Api.Application.Common;

namespace CrisisPlatform.Api.Application.Services;

public static class Outbox
{
    /// <summary>Enqueue within the caller's transaction. DedupeKey (unique) prevents the same event being scheduled twice.</summary>
    public static async Task EnqueueAsync(AppDbContext db, string type, object payload, string dedupeKey, CancellationToken ct)
    {
        if (await db.OutboxJobs.AnyAsync(j => j.DedupeKey == dedupeKey, ct)) return;
        db.OutboxJobs.Add(new OutboxJob { Type = type, PayloadJson = J.S(payload), DedupeKey = dedupeKey });
    }
}

/// <summary>Event-driven background processor (hosted service). Claims jobs with UPDLOCK/READPAST to avoid double processing across instances.</summary>
public class OutboxWorker : BackgroundService
{
    private readonly IServiceScopeFactory _scopes; private readonly ILogger<OutboxWorker> _log;
    public OutboxWorker(IServiceScopeFactory scopes, ILogger<OutboxWorker> log) { _scopes = scopes; _log = log; }

    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        while (!ct.IsCancellationRequested)
        {
            try { var n = await ProcessBatchAsync(ct); if (n == 0) await Task.Delay(TimeSpan.FromSeconds(3), ct); }
            catch (OperationCanceledException) { }
            catch (Exception e) { try { _log.LogError(e, "Outbox worker loop error"); } catch {} await Task.Delay(TimeSpan.FromSeconds(5), ct); }
        }
    }

    public async Task<int> ProcessBatchAsync(CancellationToken ct, int limit = 10)
    {
        var processed = 0;
        for (var i = 0; i < limit; i++)
        {
            using var scope = _scopes.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            // Claim atomically: UPDLOCK/READPAST on SQL Server so parallel workers never pick the same job.
            await using var claim = db.Database.IsRelational() ? await db.Database.BeginTransactionAsync(ct) : null;
            var job = db.Database.IsSqlServer()
                ? await db.OutboxJobs.FromSqlRaw("SELECT TOP 1 * FROM OutboxJobs WITH (UPDLOCK, READPAST) WHERE Status = 'Pending' AND RunAfter <= SYSUTCDATETIME() ORDER BY Id").FirstOrDefaultAsync(ct)
                : await db.OutboxJobs.Where(j => j.Status == JobStatus.Pending && j.RunAfter <= DateTime.UtcNow).OrderBy(j => j.Id).FirstOrDefaultAsync(ct);
            if (job is null) break;
            job.Status = JobStatus.Processing; job.Attempts++; await db.SaveChangesAsync(ct);
            if (claim is not null) await claim.CommitAsync(ct);
            try
            {
                var payload = JsonDocument.Parse(job.PayloadJson).RootElement;
                switch (job.Type)
                {
                    case "request.analyse": await scope.ServiceProvider.GetRequiredService<RequestService>().AnalyseAsync(payload.GetProperty("requestId").GetInt32(), ct); break;
                    case "request.status_notify":
                        await scope.ServiceProvider.GetRequiredService<RequestService>().NotifyStatusAsync(payload.GetProperty("requestId").GetInt32(), payload.GetProperty("status").GetString()!, payload.TryGetProperty("note", out var n) ? n.GetString() : null, payload.GetProperty("version").GetInt64(), ct); break;
                    case "notification.deliver": break;
                    default: throw new InvalidOperationException($"No handler for {job.Type}");
                }
                await scope.ServiceProvider.GetRequiredService<NotificationService>().DeliverPendingAsync(ct);
                job.Status = JobStatus.Done; job.ProcessedAt = DateTime.UtcNow;
            }
            catch (Exception e)
            {
                job.LastError = e.Message; job.Status = job.Attempts >= job.MaxAttempts ? JobStatus.Dead : JobStatus.Pending;
                job.RunAfter = DateTime.UtcNow.AddSeconds(5 * Math.Pow(2, job.Attempts));
                _log.LogWarning(e, "Job {Id} ({Type}) failed, attempt {Attempt}", job.Id, job.Type, job.Attempts);
            }
            await db.SaveChangesAsync(ct); processed++;
        }
        return processed;
    }
}
