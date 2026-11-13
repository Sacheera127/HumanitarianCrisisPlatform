using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using CrisisPlatform.Api.Domain;

namespace CrisisPlatform.Api.Application.Ai;

/// <summary>External LLM provider (OpenAI chat completions). Retry + circuit breaker are configured on the typed HttpClient via Polly.</summary>
public class OpenAiProvider : IAiProvider
{
    private readonly HttpClient _http; private readonly string? _key; private readonly string _model;
    public string Name => "openai";
    public bool Configured => !string.IsNullOrWhiteSpace(_key);

    public OpenAiProvider(HttpClient http, IConfiguration cfg)
    {
        _http = http; _key = cfg["Ai:OpenAiApiKey"]; _model = cfg["Ai:Model"] ?? "gpt-4o-mini";
        if (Configured) _http.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", _key);
    }

    private async Task<JsonElement> JsonAsync(string system, string user, CancellationToken ct)
    {
        var body = JsonSerializer.Serialize(new { model = _model, temperature = 0.1, response_format = new { type = "json_object" }, messages = new object[] { new { role = "system", content = system }, new { role = "user", content = user } } });
        var res = await _http.PostAsync("https://api.openai.com/v1/chat/completions", new StringContent(body, Encoding.UTF8, "application/json"), ct);
        res.EnsureSuccessStatusCode();
        using var doc = JsonDocument.Parse(await res.Content.ReadAsStringAsync(ct));
        var content = doc.RootElement.GetProperty("choices")[0].GetProperty("message").GetProperty("content").GetString()!;
        return JsonDocument.Parse(content).RootElement.Clone();
    }

    public async Task<AiResult<ClassificationValue>> ClassifyAsync(AssistanceRequest req, CancellationToken ct)
    {
        var r = await JsonAsync("Classify humanitarian assistance requests into one of: food, water, medicine, shelter, transport, rescue, accessibility, other. Reply JSON {category, confidence, rationale}.", $"Title: {req.Title}\nDescription: {req.Description}\nSelf-declared: {req.Category}", ct);
        return new AiResult<ClassificationValue>(new ClassificationValue(r.GetProperty("category").GetString()!, new()), r.GetProperty("confidence").GetDouble(), r.GetProperty("rationale").GetString() ?? "", Name);
    }
    public async Task<AiResult<PriorityValue>> ScorePriorityAsync(AssistanceRequest req, int sev, CancellationToken ct)
    {
        var r = await JsonAsync("Estimate urgency of humanitarian requests 0-100. Reply JSON {score, confidence, rationale}.", $"Category {req.Category}; people {req.PeopleAffected}; self-urgency {req.SelfReportedUrgency}/5; medical {req.MedicalEmergency}; vulnerable {req.HasVulnerablePersons}; severity {sev}/5.\n{req.Title}\n{req.Description}", ct);
        var s = Math.Clamp((int)Math.Round(r.GetProperty("score").GetDouble()), 0, 100);
        var level = s >= 75 ? "critical" : s >= 55 ? "high" : s >= 35 ? "medium" : "low";
        return new AiResult<PriorityValue>(new PriorityValue(s, level, level switch { "critical" => 2, "high" => 6, "medium" => 24, _ => 72 }), r.GetProperty("confidence").GetDouble(), r.GetProperty("rationale").GetString() ?? "", Name);
    }
    public async Task<AiResult<string>> TranslateAsync(string text, string language, CancellationToken ct)
    {
        if (language == "en") return new AiResult<string>(text, 1, "No translation needed", Name);
        var r = await JsonAsync($"Translate the user text to language code \"{language}\". Reply JSON {{text}}.", text, ct);
        return new AiResult<string>(r.GetProperty("text").GetString() ?? text, 0.9, "LLM translation", Name);
    }
    public async Task<AiResult<string>> SummariseAsync(string crisisName, IDictionary<string, int> stats, IEnumerable<string> top, CancellationToken ct)
    {
        var r = await JsonAsync("Write a concise (max 120 words) operational crisis briefing for humanitarian coordinators. Reply JSON {summary}.", JsonSerializer.Serialize(new { crisisName, stats, topRequests = top }), ct);
        return new AiResult<string>(r.GetProperty("summary").GetString() ?? "", 0.85, "LLM-generated briefing", Name);
    }
}
