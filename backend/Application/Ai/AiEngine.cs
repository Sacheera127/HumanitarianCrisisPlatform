using CrisisPlatform.Api.Application.Common;
using CrisisPlatform.Api.Domain;

namespace CrisisPlatform.Api.Application.Ai;

/// <summary>
/// Factory + resilient facade. Uses the external provider when configured and degrades gracefully
/// to the heuristic engine on timeout / HTTP failure / open circuit. Deterministic algorithms
/// (duplicates, anomaly, matching, forecasting) always run locally and are fully explainable.
/// </summary>
public class AiEngine : IAiEngine
{
    private readonly HeuristicAiProvider _heuristic; private readonly OpenAiProvider _external; private readonly ILogger<AiEngine> _log;
    public AiEngine(HeuristicAiProvider heuristic, OpenAiProvider external, ILogger<AiEngine> log) { _heuristic = heuristic; _external = external; _log = log; }
    public string Name => _external.Configured ? $"openai (fallback: {_heuristic.Name})" : _heuristic.Name;

    private async Task<AiResult<T>> Run<T>(string op, Func<IAiProvider, Task<AiResult<T>>> fn)
    {
        if (_external.Configured)
        {
            try { return await fn(_external); }
            catch (Exception e) { _log.LogWarning(e, "AI provider failed for {Op}; falling back to heuristic", op); }
        }
        var r = await fn(_heuristic);
        return _external.Configured ? r with { Provider = r.Provider + " (fallback)" } : r;
    }

    public Task<AiResult<ClassificationValue>> ClassifyAsync(AssistanceRequest req, CancellationToken ct) => Run("classify", p => p.ClassifyAsync(req, ct));
    public Task<AiResult<PriorityValue>> ScorePriorityAsync(AssistanceRequest req, int sev, CancellationToken ct) => Run("priority", p => p.ScorePriorityAsync(req, sev, ct));
    public Task<AiResult<string>> TranslateAsync(string text, string lang, CancellationToken ct) => Run("translate", p => p.TranslateAsync(text, lang, ct));
    public Task<AiResult<string>> SummariseAsync(string c, IDictionary<string, int> s, IEnumerable<string> t, CancellationToken ct) => Run("summary", p => p.SummariseAsync(c, s, t, ct));

    private static HashSet<string> Tokens(string s) => s.ToLowerInvariant().Split(new[] { ' ', ',', '.', ';', ':', '!', '?', '\n', '(', ')' }, StringSplitOptions.RemoveEmptyEntries).Where(w => w.Length > 3).ToHashSet();

    public AiResult<List<DuplicateCandidate>> DetectDuplicates(AssistanceRequest req, IEnumerable<AssistanceRequest> candidates)
    {
        var a = Tokens($"{req.Title} {req.Description}"); var outList = new List<DuplicateCandidate>();
        foreach (var c in candidates.Where(c => c.Id != req.Id))
        {
            var b = Tokens($"{c.Title} {c.Description}");
            var jaccard = a.Intersect(b).Count() / (double)Math.Max(1, a.Union(b).Count());
            var km = Geo.DistanceKm(req.Lat, req.Lng, c.Lat, c.Lng);
            var proximity = km < .5 ? 1 : km < 2 ? .6 : km < 5 ? .3 : 0;
            var sameCat = c.Category == req.Category ? 1 : 0; var sameReq = c.RequesterId == req.RequesterId ? 1 : 0;
            var hours = Math.Abs((DateTime.UtcNow - c.CreatedAt).TotalHours); var recency = hours < 24 ? 1 : hours < 72 ? .5 : .2;
            var sim = .45 * jaccard + .25 * proximity + .15 * sameCat + .1 * sameReq + .05 * recency;
            if (sim < .35) continue;
            var reasons = new List<string>();
            if (jaccard > .2) reasons.Add($"text overlap {jaccard:P0}"); if (proximity > 0) reasons.Add($"{km:F1} km apart");
            if (sameCat == 1) reasons.Add("same category"); if (sameReq == 1) reasons.Add("same requester"); if (recency == 1) reasons.Add("within 24h");
            outList.Add(new DuplicateCandidate(c.Id, c.ReferenceCode, Math.Round(sim, 2), reasons));
        }
        outList = outList.OrderByDescending(x => x.Similarity).Take(5).ToList();
        return new(outList, outList.Count > 0 ? Math.Min(.95, outList[0].Similarity + .15) : .9,
            outList.Count > 0 ? $"{outList.Count} potential duplicate(s) via text similarity, proximity, category and recency. Human review required before merging." : "No similar open requests found nearby.", "heuristic-v1");
    }

    public AiResult<AnomalyValue> DetectAnomaly(AssistanceRequest req, int recentByRequester, CrisisEvent? crisis)
    {
        var signals = new List<string>(); var risk = 0;
        if (recentByRequester >= 3) { signals.Add($"{recentByRequester} requests from same account in 24h"); risk += 30; }
        if (req.PeopleAffected > 40) { signals.Add($"implausibly large household ({req.PeopleAffected})"); risk += 25; }
        if (req.Description.Trim().Length < 15) { signals.Add("very short description"); risk += 10; }
        if (crisis is not null) { var km = Geo.DistanceKm(req.Lat, req.Lng, crisis.CenterLat, crisis.CenterLng); if (km > crisis.RadiusKm * 1.5) { signals.Add($"location {km:F0} km outside crisis zone"); risk += 30; } }
        if (req.SelfReportedUrgency == 5 && !req.MedicalEmergency && !req.HasVulnerablePersons && req.Category == "other") { signals.Add("maximum urgency without supporting indicators"); risk += 15; }
        if (System.Text.RegularExpressions.Regex.IsMatch($"{req.Title} {req.Description}".ToLowerInvariant(), "bank|transfer|crypto|bitcoin|send money|wire")) { signals.Add("financial keywords present"); risk += 25; }
        risk = Math.Min(100, risk);
        return new(new AnomalyValue(risk >= 40, risk, signals), signals.Count > 0 ? .75 : .9,
            signals.Count > 0 ? $"Risk {risk}/100 from signals: {string.Join("; ", signals)}. Flagged for human verification only — request is not blocked." : "No anomaly signals detected.", "heuristic-v1");
    }

    public AiResult<(ResourceMatch? Best, List<ResourceMatch> Alternatives, bool Shortage, int NeededQty)> MatchResources(AssistanceRequest req, IEnumerable<Resource> pool, int needed)
    {
        var map = new Dictionary<string, string[]> { ["food"] = new[] { "food" }, ["water"] = new[] { "water" }, ["medicine"] = new[] { "medicine" }, ["shelter"] = new[] { "equipment", "food", "water" }, ["transport"] = new[] { "vehicle" }, ["rescue"] = new[] { "vehicle", "personnel", "equipment" }, ["accessibility"] = new[] { "equipment", "personnel", "vehicle" }, ["other"] = new[] { "food", "water", "equipment" } };
        var wanted = map.GetValueOrDefault(req.Category, new[] { "food" });
        var ranked = pool.Where(r => wanted.Contains(r.Category)).Select(r =>
        {
            var km = r.Lat.HasValue && r.Lng.HasValue ? Geo.DistanceKm(req.Lat, req.Lng, r.Lat.Value, r.Lng.Value) : 25.0; var eta = Geo.EtaMinutes(km);
            var coverage = Math.Min(1, r.QuantityAvailable / (double)Math.Max(1, needed));
            var expiring = r.ExpiresAt.HasValue && (r.ExpiresAt.Value - DateTime.UtcNow).TotalDays < 14;
            var pressure = r.QuantityAvailable / (double)Math.Max(1, r.QuantityTotal);
            var belowReorder = r.QuantityAvailable - needed < r.ReorderThreshold;
            var fit = Array.IndexOf(wanted, r.Category) == 0 ? 1 : .6;
            var f = new List<Factor> {
                new("Category fit", 30, Math.Round(30 * fit)), new("Distance/ETA", 25, Math.Round(25 * Math.Max(0, 1 - km / 60)), $"{km:F1} km, ~{eta} min"),
                new("Quantity coverage", 25, Math.Round(25 * coverage), $"{r.QuantityAvailable} {r.Unit} / {needed} needed"), new("Use expiring stock first", 8, expiring ? 8 : 0),
                new("Preserve scarce stock", 7, Math.Round(7 * pressure)), new("Avoid dropping below reorder threshold", 5, belowReorder ? 0 : 5) };
            return new ResourceMatch(r.Id, r.Name, r.WarehouseName, Math.Round(km, 1), eta, r.QuantityAvailable, r.Unit, Math.Min(r.QuantityAvailable, needed), r.QuantityAvailable >= needed, f.Sum(x => x.Contribution), f);
        }).OrderByDescending(m => m.Score).ToList();
        var best = ranked.FirstOrDefault(); var shortage = !ranked.Any(m => m.CanFulfil);
        var rationale = best is null ? "No matching resources in inventory for this category." :
            $"Ranked {ranked.Count} candidates by category fit, distance, coverage, expiry, scarcity and reorder constraints. " + (shortage ? $"SHORTAGE: no single resource covers {needed} {best.Unit}; consider split allocation or a partner request." : $"Best option {best.Name} at {best.Warehouse} ({best.DistanceKm} km).");
        return new((best, ranked.Skip(1).Take(3).ToList(), shortage, needed), best is null ? .3 : Math.Min(.95, .5 + best.Score / 200), rationale, "heuristic-v1");
    }

    public AiResult<(ShelterMatch? Best, List<ShelterMatch> Alternatives)> MatchShelters(AssistanceRequest req, IEnumerable<Shelter> pool, int people, bool needsAccess, bool needsMedical)
    {
        var ranked = pool.Where(s => s.Status != "closed").Select(s =>
        {
            var free = s.Capacity - s.Occupancy; var km = Geo.DistanceKm(req.Lat, req.Lng, s.Lat, s.Lng);
            var fits = free >= people; var accessOk = !needsAccess || s.WheelchairAccessible; var medOk = !needsMedical || s.HasMedical;
            var f = new List<Factor> { new("Capacity available", 35, fits ? 35 : Math.Round(35 * Math.Max(0, free / (double)people)), $"{free} free of {s.Capacity}"), new("Distance", 25, Math.Round(25 * Math.Max(0, 1 - km / 40)), $"{km:F1} km"), new("Accessibility match", 15, accessOk ? 15 : 0), new("Medical facilities", 15, medOk ? 15 : 0), new("Family friendly", 10, people == 1 || s.FamilyFriendly ? 10 : 0) };
            return new ShelterMatch(s.Id, s.Name, Math.Round(km, 1), free, s.Capacity, fits, accessOk, medOk, f.Sum(x => x.Contribution), f);
        }).OrderByDescending(m => m.Score).ToList();
        var best = ranked.FirstOrDefault();
        return new((best, ranked.Skip(1).Take(3).ToList()), best is null ? .3 : Math.Min(.95, .5 + best.Score / 200), best is null ? "No open shelters available." : $"{best.Name} ranked highest ({best.Free} places free, {best.DistanceKm} km).", "heuristic-v1");
    }

    public AiResult<(VolunteerMatch? Best, List<VolunteerMatch> Alternatives)> MatchVolunteers(VolunteerTask task, IEnumerable<VolunteerProfile> vols)
    {
        var need = task.RequiredSkills.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
        var ranked = vols.Where(v => v.Availability == "available" && v.Verified).Select(v =>
        {
            var have = v.Skills.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
            var matched = need.Where(have.Contains).ToList(); var fit = need.Length == 0 ? 1 : matched.Count / (double)need.Length;
            var km = v.Lat.HasValue && v.Lng.HasValue && task.Lat.HasValue && task.Lng.HasValue ? Geo.DistanceKm(task.Lat.Value, task.Lng.Value, v.Lat.Value, v.Lng.Value) : 999; var inRange = km <= v.MaxTravelKm;
            var f = new List<Factor> { new("Skill match", 50, Math.Round(50 * fit), matched.Count > 0 ? string.Join(", ", matched) : "none"), new("Within travel range", 20, inRange ? 20 : 0, $"{km:F1} km / max {v.MaxTravelKm}"), new("Proximity", 20, Math.Round(20 * Math.Max(0, 1 - km / 50))), new("Experience", 10, Math.Min(10, v.CompletedTasks)) };
            return new VolunteerMatch(v.Id, v.User?.FullName ?? $"Volunteer #{v.Id}", v.Skills, Math.Round(km, 1), inRange, Math.Round(fit, 2), f.Sum(x => x.Contribution), f);
        }).OrderByDescending(m => m.Score).ToList();
        var best = ranked.FirstOrDefault();
        return new((best, ranked.Skip(1).Take(3).ToList()), best is null ? .3 : Math.Min(.95, .4 + best.Score / 150), best is null ? "No available verified volunteers." : $"{best.Name} best fits [{task.RequiredSkills}] with {best.SkillFit:P0} match at {best.DistanceKm} km.", "heuristic-v1");
    }

    public AiResult<(int[] Forecast, double Trend, double Baseline)> ForecastDemand(int[] daily, int horizon = 7)
    {
        var n = daily.Length; if (n == 0) return new((new int[horizon], 0, 0), .3, "Insufficient history", "heuristic-v1");
        var wsum = n * (n + 1) / 2.0; var wma = daily.Select((c, i) => c * (i + 1.0)).Sum() / wsum;
        var half = n / 2; var first = half == 0 ? 0 : daily.Take(half).Average(); var second = daily.Skip(half).DefaultIfEmpty(0).Average();
        var trend = (second - first) / Math.Max(1, n / 2.0);
        var forecast = Enumerable.Range(1, horizon).Select(d => (int)Math.Max(0, Math.Round(wma + trend * d))).ToArray();
        return new((forecast, Math.Round(trend, 2), Math.Round(wma, 1)), Math.Min(.85, .4 + n / 30.0), $"Weighted moving average {wma:F1}/day with trend {trend:+0.00;-0.00}/day over {n} days.", "heuristic-v1");
    }
}
