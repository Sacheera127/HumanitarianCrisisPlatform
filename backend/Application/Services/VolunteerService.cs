using System.Text.Json;
using CrisisPlatform.Api.Application.Ai;
using CrisisPlatform.Api.Application.Common;
using CrisisPlatform.Api.Domain;
using CrisisPlatform.Api.Infrastructure.Repositories;
using Microsoft.EntityFrameworkCore;

namespace CrisisPlatform.Api.Application.Services;

public class VolunteerService
{
    private readonly IUnitOfWork _uow; private readonly IAiEngine _ai; private readonly AuditService _audit; private readonly NotificationService _notify;
    public VolunteerService(IUnitOfWork uow, IAiEngine ai, AuditService audit, NotificationService notify) { _uow = uow; _ai = ai; _audit = audit; _notify = notify; }
    private Infrastructure.AppDbContext Db => _uow.Context;

    public async Task<(int recommendationId, AiResult<(VolunteerMatch? Best, List<VolunteerMatch> Alternatives)> match)> MatchAsync(int taskId, CancellationToken ct)
    {
        var task = await Db.VolunteerTasks.FindAsync(new object[] { taskId }, ct) ?? throw new NotFoundException("Task not found");
        var vols = await Db.VolunteerProfiles.Include(v => v.User).ToListAsync(ct);
        var m = _ai.MatchVolunteers(task, vols);
        var rec = new AiRecommendation { RequestId = task.RequestId, Type = "volunteer_match", Provider = m.Provider, RecommendationJson = J.S(new { taskId, best = m.Value.Best, alternatives = m.Value.Alternatives }), Confidence = m.Confidence, Rationale = m.Rationale };
        Db.AiRecommendations.Add(rec); await _uow.SaveChangesAsync(ct);
        return (rec.Id, m);
    }

    /// <summary>Offer a task; if an AI recommendation id is supplied the human decision (approved vs. modified) is recorded automatically.</summary>
    public async Task<VolunteerTask> AssignAsync(SessionUser actor, int taskId, int volunteerId, int? recId, string? note, CancellationToken ct)
    {
        var v = await Db.VolunteerProfiles.FindAsync(new object[] { volunteerId }, ct) ?? throw new NotFoundException("Volunteer not found");
        if (!v.Verified) throw new ConflictException("Volunteer must be verified before assignment");
        var t = await Db.VolunteerTasks.FindAsync(new object[] { taskId }, ct) ?? throw new NotFoundException("Task not found");
        if (t.Status is not ("open" or "offered")) throw new ConflictException("Task is not open");
        t.VolunteerId = volunteerId; t.Status = "offered"; t.AiRecommendationId = recId;
        if (recId.HasValue)
        {
            var rec = await Db.AiRecommendations.FindAsync(new object[] { recId.Value }, ct);
            if (rec is { Decision: AiDecision.Pending })
            {
                var bestId = JsonDocument.Parse(rec.RecommendationJson).RootElement.TryGetProperty("best", out var b) && b.ValueKind == JsonValueKind.Object ? b.GetProperty("volunteerId").GetInt32() : (int?)null;
                rec.Decision = bestId == volunteerId ? AiDecision.Approved : AiDecision.Modified; rec.DecisionById = actor.Id; rec.DecidedAt = DateTime.UtcNow; rec.DecisionNote = note; rec.FinalValueJson = J.S(new { volunteerId });
                await _audit.LogAsync(actor, $"ai.decision.{rec.Decision.ToString().ToLowerInvariant()}", "ai_recommendation", rec.Id, new { type = "volunteer_match", confidence = rec.Confidence, finalValue = new { volunteerId } }, ct);
            }
        }
        await _uow.SaveChangesAsync(ct);
        await _audit.LogAsync(actor, "task.assign", "volunteer_task", taskId, new { volunteerId, recId }, ct);
        await _notify.NotifyAsync(v.UserId, $"task_offer:{taskId}:{volunteerId}", "New volunteer task offered", $"You have been offered the task \"{t.Title}\". Please accept or decline in your volunteer dashboard.", new[] { "in_app", "email", "sms" }, ct);
        return t;
    }

    public async Task<VolunteerTask> SetStatusAsync(SessionUser actor, int taskId, string status, CancellationToken ct)
    {
        var t = await Db.VolunteerTasks.FindAsync(new object[] { taskId }, ct) ?? throw new NotFoundException("Task not found");
        if (!Roles.Staff.Contains(actor.Role))
        {
            var p = await Db.VolunteerProfiles.FirstOrDefaultAsync(x => x.UserId == actor.Id, ct);
            if (p is null || p.Id != t.VolunteerId) throw new ForbiddenException("Not your task");
        }
        var flow = new Dictionary<string, string[]> { ["open"] = new[] { "cancelled" }, ["offered"] = new[] { "accepted", "open", "cancelled" }, ["accepted"] = new[] { "in_progress", "completed", "open", "cancelled" }, ["in_progress"] = new[] { "completed", "cancelled" }, ["completed"] = Array.Empty<string>(), ["cancelled"] = Array.Empty<string>() };
        if (!flow.TryGetValue(t.Status, out var allowed) || !allowed.Contains(status)) throw new ConflictException($"Cannot move task from {t.Status} to {status}");
        if (status == "open") t.VolunteerId = null;
        if (status == "completed" && t.VolunteerId.HasValue) { var p = await Db.VolunteerProfiles.FindAsync(new object[] { t.VolunteerId.Value }, ct); if (p is not null) p.CompletedTasks++; }
        t.Status = status; await _uow.SaveChangesAsync(ct);
        await _audit.LogAsync(actor, $"task.{status}", "volunteer_task", taskId, null, ct); return t;
    }
}
