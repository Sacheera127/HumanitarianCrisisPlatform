using CrisisPlatform.Api.Application.Ai;
using CrisisPlatform.Api.Domain;
using CrisisPlatform.Api.Infrastructure.Repositories;
using Microsoft.EntityFrameworkCore;

namespace CrisisPlatform.Api.Application.Services;

public class MetricsService
{
    private static readonly RequestStatus[] Open = { RequestStatus.Submitted, RequestStatus.UnderReview, RequestStatus.Verified, RequestStatus.Assigned, RequestStatus.InProgress };
    private readonly IUnitOfWork _uow; private readonly IAiEngine _ai; private readonly AuditService _audit;
    public MetricsService(IUnitOfWork uow, IAiEngine ai, AuditService audit) { _uow = uow; _ai = ai; _audit = audit; }
    private Infrastructure.AppDbContext Db => _uow.Context;

    /// <summary>Operational KPIs — unresolved cases, response times, utilisation, occupancy, AI override frequency, demand forecasts.</summary>
    public async Task<object> OperationalAsync(CancellationToken ct)
    {
        var now = DateTime.UtcNow;
        var reqs = await Db.AssistanceRequests.AsNoTracking().ToListAsync(ct);
        var open = reqs.Where(r => Open.Contains(r.Status)).ToList();
        var resolved = reqs.Where(r => r.ResolvedAt.HasValue && r.Status is RequestStatus.Fulfilled or RequestStatus.Closed).ToList();
        var shelters = await Db.Shelters.AsNoTracking().Where(s => s.Status != "closed").ToListAsync(ct);
        var res = await Db.Resources.AsNoTracking().ToListAsync(ct);
        var vols = await Db.VolunteerProfiles.AsNoTracking().ToListAsync(ct);
        var ai = await Db.AiRecommendations.AsNoTracking().ToListAsync(ct);
        var camps = await Db.Campaigns.AsNoTracking().ToListAsync(ct);
        var decided = ai.Count(a => a.Decision is AiDecision.Approved or AiDecision.Modified or AiDecision.Rejected);
        var overrides = ai.Count(a => a.Decision is AiDecision.Modified or AiDecision.Rejected);
        var cap = shelters.Sum(s => s.Capacity); var occ = shelters.Sum(s => s.Occupancy); var tot = res.Sum(r => r.QuantityTotal);
        var days = Enumerable.Range(0, 14).Select(i => now.Date.AddDays(-13 + i).ToString("yyyy-MM-dd")).ToArray();
        var forecasts = reqs.Where(r => r.CreatedAt >= now.AddDays(-14)).GroupBy(r => r.Category).Select(g =>
        {
            var hist = Enumerable.Range(0, 14).Select(i => g.Count(r => r.CreatedAt.Date == now.Date.AddDays(-13 + i))).ToArray();
            var f = _ai.ForecastDemand(hist); return new { category = g.Key, history = hist, forecast = f.Value.Forecast, trend = f.Value.Trend, baseline = f.Value.Baseline, confidence = f.Confidence, rationale = f.Rationale };
        }).ToList();
        var jobs = (await Db.OutboxJobs.AsNoTracking().GroupBy(j => j.Status).Select(g => new { g.Key, c = g.Count() }).ToListAsync(ct)).ToDictionary(x => x.Key.ToString().ToLowerInvariant(), x => x.c);
        return new
        {
            requests = new
            {
                total = reqs.Count, open = open.Count, critical = open.Count(r => r.PriorityScore >= 75), overdue = open.Count(r => r.DueAt < now), escalated = open.Count(r => r.Escalated), suspicious = open.Count(r => r.Suspicious),
                fulfilled = reqs.Count(r => r.Status is RequestStatus.Fulfilled or RequestStatus.Closed), awaitingTriage = open.Count(r => r.Status is RequestStatus.Submitted or RequestStatus.UnderReview),
                avgFirstResponseMin = (int)Math.Round(reqs.Where(r => r.FirstResponseAt.HasValue).Select(r => (r.FirstResponseAt!.Value - r.CreatedAt).TotalMinutes).DefaultIfEmpty(0).Average()),
                avgResolutionHours = Math.Round(resolved.Select(r => (r.ResolvedAt!.Value - r.CreatedAt).TotalHours).DefaultIfEmpty(0).Average(), 1),
                avgFeedback = reqs.Where(r => r.FeedbackRating.HasValue).Select(r => (double)r.FeedbackRating!.Value).DefaultIfEmpty(0).Average(),
                byCategory = open.GroupBy(r => r.Category).Select(g => new { category = g.Key, count = g.Count() }).ToList(),
                byStatus = reqs.GroupBy(r => r.Status).Select(g => new { status = Snake(g.Key.ToString()), count = g.Count() }).ToList(),
            },
            shelters = new { count = shelters.Count, capacity = cap, occupancy = occ, full = shelters.Count(s => s.Occupancy >= s.Capacity), occupancyPct = cap == 0 ? 0 : (int)Math.Round(100.0 * occ / cap) },
            resources = new { lines = res.Count, total = tot, available = res.Sum(r => r.QuantityAvailable), lowStock = res.Count(r => r.QuantityAvailable <= r.ReorderThreshold), utilisationPct = tot == 0 ? 0 : (int)Math.Round(100.0 * (tot - res.Sum(r => r.QuantityAvailable)) / tot) },
            volunteers = new { total = vols.Count, verified = vols.Count(v => v.Verified), available = vols.Count(v => v.Verified && v.Availability == "available") },
            ai = new { total = ai.Count, pending = ai.Count(a => a.Decision == AiDecision.Pending), approved = ai.Count(a => a.Decision == AiDecision.Approved), modified = ai.Count(a => a.Decision == AiDecision.Modified), rejected = ai.Count(a => a.Decision == AiDecision.Rejected), deferred = ai.Count(a => a.Decision == AiDecision.Deferred), overrideRatePct = decided == 0 ? 0 : (int)Math.Round(100.0 * overrides / decided), avgConfidencePct = (int)Math.Round(100 * ai.Select(a => a.Confidence).DefaultIfEmpty(0).Average()), provider = _ai.Name },
            donations = new { raised = camps.Sum(c => c.RaisedAmount), spent = camps.Sum(c => c.SpentAmount), goal = camps.Sum(c => c.GoalAmount) },
            forecast = new { days, forecasts },
            system = new { jobs, breakers = new Dictionary<string, object>(), channels = new { email = "simulated", sms = "simulated", push = "simulated" } },
        };
    }

    public async Task<object?> BriefingAsync(int crisisId, string lang, SessionUser me, CancellationToken ct)
    {
        var crisis = await Db.CrisisEvents.FindAsync(new object[] { crisisId }, ct); if (crisis is null) return null;
        var reqs = await Db.AssistanceRequests.AsNoTracking().Where(r => r.CrisisId == crisisId).ToListAsync(ct);
        var open = reqs.Where(r => Open.Contains(r.Status)).ToList();
        var sh = await Db.Shelters.AsNoTracking().Where(s => s.CrisisId == crisisId).ToListAsync(ct);
        var stats = new Dictionary<string, int> { ["open"] = open.Count, ["critical"] = open.Count(r => r.PriorityScore >= 75), ["overdue"] = open.Count(r => r.DueAt < DateTime.UtcNow), ["shelters"] = sh.Count, ["shelterOccupancyPct"] = sh.Sum(s => s.Capacity) == 0 ? 0 : (int)Math.Round(100.0 * sh.Sum(s => s.Occupancy) / sh.Sum(s => s.Capacity)), ["lowStock"] = await Db.Resources.CountAsync(r => r.CrisisId == crisisId && r.QuantityAvailable <= r.ReorderThreshold, ct), ["volunteersAvailable"] = await Db.VolunteerProfiles.CountAsync(v => v.Verified && v.Availability == "available", ct) };
        var top = open.Where(r => r.PriorityScore.HasValue).OrderByDescending(r => r.PriorityScore).Take(3).Select(r => $"{r.Title} ({r.LocationText}, priority {r.PriorityScore})");
        var summary = await _ai.SummariseAsync(crisis.Name, stats, top, ct);
        var translated = lang != "en" ? (await _ai.TranslateAsync(summary.Value, lang, ct)).Value : null;
        Db.AiRecommendations.Add(new AiRecommendation { Type = "summary", Provider = summary.Provider, RecommendationJson = Application.Common.J.S(new { crisisId, summary = summary.Value, language = lang, stats }), Confidence = summary.Confidence, Rationale = summary.Rationale, Decision = AiDecision.Approved, DecisionById = me.Id, DecidedAt = DateTime.UtcNow, DecisionNote = "Briefing generated on request" });
        await _uow.SaveChangesAsync(ct);
        await _audit.LogAsync(me, "ai.briefing", "crisis_event", crisisId, null, ct);
        return new { crisis, stats, summary = new { value = summary.Value, provider = summary.Provider, confidence = summary.Confidence }, translated };
    }

    private static string Snake(string s) => string.Concat(s.Select((c, i) => i > 0 && char.IsUpper(c) ? "_" + char.ToLowerInvariant(c) : char.ToLowerInvariant(c).ToString()));
}
