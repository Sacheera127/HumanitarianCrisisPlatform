using CrisisPlatform.Api.Domain;

namespace CrisisPlatform.Api.Application.Ai;

/// <summary>Deterministic, explainable keyword/weighted-rule model. Primary engine in the prototype and fallback for the LLM.</summary>
public class HeuristicAiProvider : IAiProvider
{
    public string Name => "heuristic-v1";

    private static readonly Dictionary<string, string[]> Keywords = new()
    {
        ["medicine"] = new[] { "medicine", "medical", "insulin", "injur", "bleed", "pregnan", "doctor", "hospital", "fever", "wound", "oxygen", "dialysis" },
        ["rescue"] = new[] { "trapped", "stranded", "rescue", "drowning", "collapsed", "roof", "rising water", "missing", "buried" },
        ["food"] = new[] { "food", "hungry", "starv", "meal", "rice", "baby formula", "eat" },
        ["water"] = new[] { "water", "thirst", "drinking", "dehydrat", "contaminated" },
        ["shelter"] = new[] { "shelter", "homeless", "house destroyed", "nowhere to stay", "evacuat", "tent", "flooded home" },
        ["transport"] = new[] { "transport", "vehicle", "boat", "evacuate", "ambulance", "truck" },
        ["accessibility"] = new[] { "wheelchair", "disabled", "blind", "deaf", "elderly", "mobility", "bedridden" },
    };

    private static readonly Dictionary<string, Dictionary<string, string>> Templates = new()
    {
        ["si"] = new() { ["Your request"] = "ඔබගේ ඉල්ලීම", ["has been received"] = "ලැබී ඇත", ["status updated to"] = "තත්ත්වය යාවත්කාලීන විය", ["Shelter allocated"] = "නවාතැන් වෙන් කර ඇත", ["Resources dispatched"] = "සම්පත් යවා ඇත", ["Please stay safe"] = "කරුණාකර ආරක්ෂිතව සිටින්න" },
        ["ta"] = new() { ["Your request"] = "உங்கள் கோரிக்கை", ["has been received"] = "பெறப்பட்டது", ["status updated to"] = "நிலை புதுப்பிக்கப்பட்டது", ["Shelter allocated"] = "தங்குமிடம் ஒதுக்கப்பட்டது", ["Resources dispatched"] = "வளங்கள் அனுப்பப்பட்டன", ["Please stay safe"] = "பாதுகாப்பாக இருங்கள்" },
        ["es"] = new() { ["Your request"] = "Su solicitud", ["has been received"] = "ha sido recibida", ["status updated to"] = "estado actualizado a", ["Shelter allocated"] = "Refugio asignado", ["Resources dispatched"] = "Recursos enviados", ["Please stay safe"] = "Por favor manténgase a salvo" },
    };

    public Task<AiResult<ClassificationValue>> ClassifyAsync(AssistanceRequest req, CancellationToken ct)
    {
        var text = $"{req.Title} {req.Description}".ToLowerInvariant();
        var scores = Keywords.ToDictionary(k => k.Key, k => (double)k.Value.Count(text.Contains));
        scores[req.Category] = scores.GetValueOrDefault(req.Category) + 1.5;
        var ranked = scores.OrderByDescending(s => s.Value).Select(s => (s.Key, s.Value)).ToList();
        var top = ranked[0]; var total = Math.Max(1, ranked.Sum(r => r.Value));
        var matched = Keywords.GetValueOrDefault(top.Key)?.Where(text.Contains).ToList() ?? new List<string>();
        var rationale = matched.Count > 0 ? $"Keyword evidence for \"{top.Key}\": {string.Join(", ", matched)}. Self-declared: {req.Category}."
                                          : $"No strong keyword signal; retaining self-declared category \"{req.Category}\".";
        return Task.FromResult(new AiResult<ClassificationValue>(new ClassificationValue(top.Key, ranked.Take(3).ToList()), Math.Min(0.97, 0.45 + top.Value / total), rationale, Name));
    }

    public Task<AiResult<PriorityValue>> ScorePriorityAsync(AssistanceRequest req, int crisisSeverity, CancellationToken ct)
    {
        var factors = new List<Factor>(); double score = 0;
        double Add(string name, double weight, double raw, string? note = null) { var c = Math.Round(weight * raw); factors.Add(new Factor(name, weight, c, note)); return c; }
        score += Add("Self-reported urgency", 6, req.SelfReportedUrgency, $"{req.SelfReportedUrgency}/5");
        score += Add("People affected", 2, Math.Min(req.PeopleAffected, 12), $"{req.PeopleAffected} people");
        score += Add("Medical emergency", 20, req.MedicalEmergency ? 1 : 0);
        score += Add("Vulnerable persons", 10, req.HasVulnerablePersons ? 1 : 0);
        var catW = new Dictionary<string, double> { ["rescue"] = 1, ["medicine"] = .85, ["water"] = .6, ["shelter"] = .55, ["food"] = .5, ["transport"] = .4, ["accessibility"] = .5, ["other"] = .2 };
        score += Add("Category criticality", 15, catW.GetValueOrDefault(req.Category, .2), req.Category);
        score += Add("Crisis severity", 2, crisisSeverity, $"{crisisSeverity}/5");
        var text = $"{req.Title} {req.Description}".ToLowerInvariant();
        var cues = new[] { "urgent", "immediately", "dying", "trapped", "now", "critical", "children", "baby" }.Where(text.Contains).ToList();
        score += Add("Textual urgency cues", 3, cues.Count, cues.Count > 0 ? string.Join(", ", cues) : "none");
        var s = (int)Math.Clamp(Math.Round(score), 0, 100);
        var level = s >= 75 ? "critical" : s >= 55 ? "high" : s >= 35 ? "medium" : "low";
        var sla = level switch { "critical" => 2, "high" => 6, "medium" => 24, _ => 72 };
        var conf = Math.Clamp(0.9 - (req.EvidenceUrl is null ? 0.08 : 0) - (req.Description.Length < 30 ? 0.12 : 0), 0.5, 0.95);
        var rationale = $"Weighted scoring: {string.Join(", ", factors.Where(f => f.Contribution > 0).Select(f => $"{f.Name} (+{f.Contribution})"))}. Level {level}, SLA {sla}h.";
        return Task.FromResult(new AiResult<PriorityValue>(new PriorityValue(s, level, sla), conf, rationale, Name, factors));
    }

    public Task<AiResult<string>> TranslateAsync(string text, string language, CancellationToken ct)
    {
        if (language == "en" || !Templates.TryGetValue(language, out var map)) return Task.FromResult(new AiResult<string>(text, 1, "No translation required", Name));
        var o = map.Aggregate(text, (acc, kv) => acc.Replace(kv.Key, kv.Value));
        return Task.FromResult(new AiResult<string>(o, 0.7, $"Template-based translation to {language}", Name));
    }

    public Task<AiResult<string>> SummariseAsync(string crisisName, IDictionary<string, int> s, IEnumerable<string> top, CancellationToken ct)
    {
        int G(string k) => s.TryGetValue(k, out var v) ? v : 0;
        var t = top.ToList();
        var text = $"Situation briefing — {crisisName}. {G("open")} open requests ({G("critical")} critical, {G("overdue")} overdue). Shelter occupancy {G("shelterOccupancyPct")}% across {G("shelters")} shelters. {G("lowStock")} resource lines below reorder threshold. {G("volunteersAvailable")} volunteers available." + (t.Count > 0 ? $" Highest-priority needs: {string.Join("; ", t)}." : "");
        return Task.FromResult(new AiResult<string>(text, 0.8, "Template summary from live metrics", Name));
    }
}
