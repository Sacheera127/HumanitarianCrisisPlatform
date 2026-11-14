using System.Text.Json;
using CrisisPlatform.Api.Application.Ai;
using CrisisPlatform.Api.Application.Common;
using CrisisPlatform.Api.Domain;
using CrisisPlatform.Api.Infrastructure.Repositories;
using Microsoft.EntityFrameworkCore;

namespace CrisisPlatform.Api.Application.Services;

public record SubmitRequestDto(string Category, string Title, string Description, int PeopleAffected, int SelfReportedUrgency, string LocationText, double Lat, double Lng, bool HasVulnerablePersons, bool MedicalEmergency, string? EvidenceUrl, string? Language, int? CrisisId);
public record CreateAssistanceRequestDto(string Category, string Title, string Description, int PeopleAffected, int SelfReportedUrgency, string LocationText, double Lat, double Lng, bool HasVulnerablePersons, bool MedicalEmergency, string? EvidenceUrl, string? Language, int? CrisisId);

public class RequestService
{
    private static readonly string[] Categories = { "food", "water", "medicine", "shelter", "transport", "rescue", "accessibility", "other" };
    private static readonly RequestStatus[] Open = { RequestStatus.Submitted, RequestStatus.UnderReview, RequestStatus.Verified, RequestStatus.Assigned, RequestStatus.InProgress };
    private static readonly Dictionary<RequestStatus, RequestStatus[]> Transitions = new()
    {
        [RequestStatus.Submitted] = new[] { RequestStatus.UnderReview, RequestStatus.Rejected },
        [RequestStatus.UnderReview] = new[] { RequestStatus.Verified, RequestStatus.Rejected, RequestStatus.Merged, RequestStatus.Assigned },
        [RequestStatus.Verified] = new[] { RequestStatus.Assigned, RequestStatus.Rejected, RequestStatus.Merged },
        [RequestStatus.Assigned] = new[] { RequestStatus.InProgress, RequestStatus.Verified, RequestStatus.Fulfilled },
        [RequestStatus.InProgress] = new[] { RequestStatus.Fulfilled, RequestStatus.Assigned },
        [RequestStatus.Fulfilled] = new[] { RequestStatus.Closed },
        [RequestStatus.Closed] = Array.Empty<RequestStatus>(), [RequestStatus.Rejected] = Array.Empty<RequestStatus>(), [RequestStatus.Merged] = Array.Empty<RequestStatus>(),
    };
    public static bool CanTransition(RequestStatus from, RequestStatus to) => Transitions.TryGetValue(from, out var t) && t.Contains(to);

    private readonly IUnitOfWork _uow; private readonly IAiEngine _ai; private readonly AuditService _audit; private readonly NotificationService _notify;
    public RequestService(IUnitOfWork uow, IAiEngine ai, AuditService audit, NotificationService notify) { _uow = uow; _ai = ai; _audit = audit; _notify = notify; }
    private Infrastructure.AppDbContext Db => _uow.Context;

    public async Task<AssistanceRequest> GetAsync(int id, CancellationToken ct) =>
        await Db.AssistanceRequests.Include(r => r.History).Include(r => r.Recommendations).FirstOrDefaultAsync(r => r.Id == id, ct) ?? throw new NotFoundException("Request not found");

    public async Task<AssistanceRequest> SubmitAsync(SessionUser actor, SubmitRequestDto d, CancellationToken ct)
    {
        if (!Categories.Contains(d.Category)) throw new ValidationException("Invalid category");
        if (d.Title.Trim().Length < 5 || d.Description.Trim().Length < 10) throw new ValidationException("Title (5+) and description (10+) are required");
        if (d.PeopleAffected < 1 || d.SelfReportedUrgency is < 1 or > 5) throw new ValidationException("peopleAffected >= 1 and urgency 1-5");
        if (d.Lat is < -90 or > 90 || d.Lng is < -180 or > 180) throw new ValidationException("Invalid coordinates");
        if (d.EvidenceUrl is not null && !d.EvidenceUrl.StartsWith("http")) throw new ValidationException("Evidence must be an http(s) link");

        var crisisId = d.CrisisId;
        if (crisisId is null)
        {
            var crises = await Db.CrisisEvents.Where(c => c.Status == "active").ToListAsync(ct);
            crisisId = crises.OrderBy(c => Geo.DistanceKm(d.Lat, d.Lng, c.CenterLat, c.CenterLng)).FirstOrDefault()?.Id;
        }
        var req = new AssistanceRequest
        {
            ReferenceCode = $"REQ-{DateTime.UtcNow:yyyyMMdd}-{Guid.NewGuid().ToString("N")[..5].ToUpperInvariant()}", RequesterId = actor.Id, CrisisId = crisisId,
            Category = d.Category, Title = Sanitise(d.Title), Description = Sanitise(d.Description), PeopleAffected = d.PeopleAffected, SelfReportedUrgency = d.SelfReportedUrgency,
            LocationText = Sanitise(d.LocationText), Lat = d.Lat, Lng = d.Lng, HasVulnerablePersons = d.HasVulnerablePersons, MedicalEmergency = d.MedicalEmergency, EvidenceUrl = d.EvidenceUrl, Language = d.Language ?? actor.PreferredLanguage,
        };
        req.History.Add(new RequestHistory { ActorId = actor.Id, Action = "submitted", ToStatus = RequestStatus.Submitted, Note = "Request submitted via citizen portal" });

        // Transactional outbox: request + job committed atomically
        await using var tx = await _uow.BeginTransactionAsync(ct);
        Db.AssistanceRequests.Add(req); await _uow.SaveChangesAsync(ct);
        await Outbox.EnqueueAsync(Db, "request.analyse", new { requestId = req.Id }, $"request.analyse:{req.Id}", ct);
        await _uow.SaveChangesAsync(ct); await tx.CommitAsync(ct);
        await _audit.LogAsync(actor, "request.submit", "assistance_request", req.Id, new { req.ReferenceCode, req.Category }, ct);
        return req;
    }

    /// <summary>Async AI pipeline — stores advisory recommendations only; never changes priority/category on its own.</summary>
    public async Task AnalyseAsync(int requestId, CancellationToken ct)
    {
        var req = await GetAsync(requestId, ct);
        if (req.Recommendations.Any(r => r.Type == "priority")) return; // duplicate-processing guard
        var crisis = req.CrisisId.HasValue ? await Db.CrisisEvents.FindAsync(new object[] { req.CrisisId.Value }, ct) : null;
        var cls = await _ai.ClassifyAsync(req, ct); var pri = await _ai.ScorePriorityAsync(req, crisis?.Severity ?? 3, ct);
        var since = DateTime.UtcNow.AddHours(-72);
        var candidates = await Db.AssistanceRequests.Where(r => r.Id != requestId && r.CreatedAt >= since && Open.Contains(r.Status)).ToListAsync(ct);
        var dup = _ai.DetectDuplicates(req, candidates);
        var anomaly = _ai.DetectAnomaly(req, candidates.Count(c => c.RequesterId == req.RequesterId && (DateTime.UtcNow - c.CreatedAt).TotalHours < 24), crisis);

        Db.AiRecommendations.AddRange(
            new AiRecommendation { RequestId = requestId, Type = "classification", Provider = cls.Provider, RecommendationJson = J.S(new { category = cls.Value.Category }), Confidence = cls.Confidence, Rationale = cls.Rationale },
            new AiRecommendation { RequestId = requestId, Type = "priority", Provider = pri.Provider, RecommendationJson = J.S(new { score = pri.Value.Score, level = pri.Value.Level, slaHours = pri.Value.SlaHours, factors = pri.Factors }), Confidence = pri.Confidence, Rationale = pri.Rationale });
        if (dup.Value.Count > 0) Db.AiRecommendations.Add(new AiRecommendation { RequestId = requestId, Type = "duplicate", Provider = dup.Provider, RecommendationJson = J.S(new { candidates = dup.Value }), Confidence = dup.Confidence, Rationale = dup.Rationale });
        if (anomaly.Value.Signals.Count > 0) Db.AiRecommendations.Add(new AiRecommendation { RequestId = requestId, Type = "anomaly", Provider = anomaly.Provider, RecommendationJson = J.S(anomaly.Value), Confidence = anomaly.Confidence, Rationale = anomaly.Rationale });

        req.Status = RequestStatus.UnderReview; req.Suspicious = anomaly.Value.Suspicious; req.DueAt = DateTime.UtcNow.AddHours(pri.Value.SlaHours); req.UpdatedAt = DateTime.UtcNow;
        req.History.Add(new RequestHistory { Action = "ai_analysed", FromStatus = RequestStatus.Submitted, ToStatus = RequestStatus.UnderReview, Note = $"AI suggested priority {pri.Value.Score} ({pri.Value.Level}), category {cls.Value.Category}{(dup.Value.Count > 0 ? $", {dup.Value.Count} possible duplicate(s)" : "")}{(anomaly.Value.Suspicious ? ", flagged for verification" : "")}" });
        await _uow.SaveChangesAsync(ct);
        await _audit.LogAsync(null, "ai.analyse", "assistance_request", requestId, new { priority = pri.Value, provider = pri.Provider, duplicates = dup.Value.Count, suspicious = anomaly.Value.Suspicious }, ct);
        await _notify.NotifyAsync(req.RequesterId, $"request:{requestId}:received", $"Your request {req.ReferenceCode} has been received", $"Your request \"{req.Title}\" has been received and is under review by the coordination team. Please stay safe.", new[] { "in_app", "email", "sms" }, ct);
    }

    public async Task NotifyStatusAsync(int requestId, string status, string? note, long version, CancellationToken ct)
    {
        var r = await GetAsync(requestId, ct);
        await _notify.NotifyAsync(r.RequesterId, $"request:{requestId}:status:{status}:{version}", $"Your request {r.ReferenceCode} status updated to {status.Replace('_', ' ')}", $"Your request \"{r.Title}\" status updated to {status.Replace('_', ' ')}. {note} Please stay safe.", new[] { "in_app", "email", "sms" }, ct);
    }

    /// <summary>Human-in-the-loop decision. Records original recommendation, confidence, decision, final value, user and timestamp.</summary>
    public async Task<AiRecommendation> DecideAsync(SessionUser actor, int recId, AiDecision decision, string? note, JsonElement? finalValue, CancellationToken ct)
    {
        if (!new[] { Roles.Coordinator, Roles.CaseManager, Roles.Admin }.Contains(actor.Role)) throw new ForbiddenException("Only coordinators/case managers may decide on AI recommendations");
        var rec = await Db.AiRecommendations.FindAsync(new object[] { recId }, ct) ?? throw new NotFoundException("Recommendation not found");
        if (rec.Decision is not (AiDecision.Pending or AiDecision.Deferred)) throw new ConflictException("Recommendation already decided");
        if (decision == AiDecision.Modified && finalValue is null) throw new ValidationException("finalValue required when modifying");
        var effective = decision == AiDecision.Approved ? JsonDocument.Parse(rec.RecommendationJson).RootElement : decision == AiDecision.Modified ? finalValue : null;

        await using var tx = await _uow.BeginTransactionAsync(ct);
        rec.Decision = decision; rec.DecisionById = actor.Id; rec.DecisionNote = note; rec.DecidedAt = DateTime.UtcNow; rec.FinalValueJson = effective?.GetRawText();
        if (rec.RequestId.HasValue)
        {
            var req = await GetAsync(rec.RequestId.Value, ct);
            if (effective is JsonElement e)
            {
                if (rec.Type == "priority" && e.TryGetProperty("score", out var s)) { req.PriorityScore = s.GetInt32(); var sc = s.GetInt32(); req.DueAt = DateTime.UtcNow.AddHours(e.TryGetProperty("slaHours", out var h) ? h.GetInt32() : sc >= 75 ? 2 : sc >= 55 ? 6 : 24); }
                if (rec.Type == "classification" && e.TryGetProperty("category", out var c)) req.Category = c.GetString()!;
                if (rec.Type == "anomaly" && e.TryGetProperty("suspicious", out var sp)) req.Suspicious = sp.GetBoolean();
            }
            if (rec.Type == "anomaly" && decision == AiDecision.Rejected) req.Suspicious = false;
            req.UpdatedAt = DateTime.UtcNow;
            req.History.Add(new RequestHistory { ActorId = actor.Id, Action = $"ai_{rec.Type}_{decision.ToString().ToLowerInvariant()}", Note = note ?? $"{decision} AI {rec.Type} recommendation (confidence {rec.Confidence:P0})" });
        }
        await _uow.SaveChangesAsync(ct); await tx.CommitAsync(ct);
        await _audit.LogAsync(actor, $"ai.decision.{decision.ToString().ToLowerInvariant()}", "ai_recommendation", recId, new { type = rec.Type, requestId = rec.RequestId, aiRecommendation = JsonDocument.Parse(rec.RecommendationJson).RootElement, confidence = rec.Confidence, humanDecision = decision.ToString(), finalValue = effective, note }, ct);
        return rec;
    }

    public async Task<AssistanceRequest> ChangeStatusAsync(SessionUser actor, int id, RequestStatus to, string? note, CancellationToken ct, Action<AssistanceRequest>? extra = null)
    {
        var req = await GetAsync(id, ct);
        if (!CanTransition(req.Status, to)) throw new ConflictException($"Cannot move from {req.Status} to {to}");
        var from = req.Status; var version = req.UpdatedAt.Ticks;
        await using var tx = await _uow.BeginTransactionAsync(ct);
        req.Status = to; req.UpdatedAt = DateTime.UtcNow; extra?.Invoke(req);
        if (to is RequestStatus.Verified or RequestStatus.Assigned) req.FirstResponseAt ??= DateTime.UtcNow;
        if (to is RequestStatus.Fulfilled or RequestStatus.Closed or RequestStatus.Rejected or RequestStatus.Merged) req.ResolvedAt ??= DateTime.UtcNow;
        req.History.Add(new RequestHistory { ActorId = actor.Id, Action = "status_change", FromStatus = from, ToStatus = to, Note = note });
        await Outbox.EnqueueAsync(Db, "request.status_notify", new { requestId = id, status = to.ToString().ToLowerInvariant(), note, version }, $"status_notify:{id}:{to}:{version}", ct);
        await _uow.SaveChangesAsync(ct); await tx.CommitAsync(ct);
        await _audit.LogAsync(actor, "request.status", "assistance_request", id, new { from = from.ToString(), to = to.ToString(), note }, ct);
        return req;
    }

    public async Task<AssistanceRequest> EscalateAsync(SessionUser actor, int id, string note, CancellationToken ct)
    {
        var req = await GetAsync(id, ct); req.Escalated = true; req.PriorityScore = Math.Max(req.PriorityScore ?? 0, 80); req.UpdatedAt = DateTime.UtcNow;
        req.History.Add(new RequestHistory { ActorId = actor.Id, Action = "escalated", FromStatus = req.Status, ToStatus = req.Status, Note = note });
        await _uow.SaveChangesAsync(ct); await _audit.LogAsync(actor, "request.escalate", "assistance_request", id, new { note }, ct); return req;
    }

    /// <summary>Non-destructive merge: duplicate is marked Merged and linked; both remain auditable.</summary>
    public async Task<AssistanceRequest> MergeAsync(SessionUser actor, int duplicateId, int primaryId, string? note, CancellationToken ct)
    {
        if (duplicateId == primaryId) throw new ValidationException("Cannot merge a request into itself");
        var primary = await GetAsync(primaryId, ct); var dup = await GetAsync(duplicateId, ct);
        if (!Open.Contains(primary.Status)) throw new ConflictException("Primary request is not open");
        await using var tx = await _uow.BeginTransactionAsync(ct);
        var from = dup.Status; dup.Status = RequestStatus.Merged; dup.MergedIntoId = primaryId; dup.ResolvedAt = DateTime.UtcNow; dup.UpdatedAt = DateTime.UtcNow;
        primary.PeopleAffected += dup.PeopleAffected; primary.UpdatedAt = DateTime.UtcNow;
        dup.History.Add(new RequestHistory { ActorId = actor.Id, Action = "merged", FromStatus = from, ToStatus = RequestStatus.Merged, Note = $"Merged into {primary.ReferenceCode}. {note}" });
        primary.History.Add(new RequestHistory { ActorId = actor.Id, Action = "merge_received", FromStatus = primary.Status, ToStatus = primary.Status, Note = $"Absorbed duplicate {dup.ReferenceCode}. {note}" });
        await Outbox.EnqueueAsync(Db, "request.status_notify", new { requestId = duplicateId, status = "merged", note = $"Combined with request {primary.ReferenceCode}.", version = DateTime.UtcNow.Ticks }, $"status_notify:{duplicateId}:merged", ct);
        await _uow.SaveChangesAsync(ct); await tx.CommitAsync(ct);
        await _audit.LogAsync(actor, "request.merge", "assistance_request", duplicateId, new { primaryId, note }, ct);
        return primary;
    }

    private static string Sanitise(string s) => s.Replace("<", "").Replace(">", "").Trim();
}
