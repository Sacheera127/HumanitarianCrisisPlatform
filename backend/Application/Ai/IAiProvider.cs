using CrisisPlatform.Api.Domain;

namespace CrisisPlatform.Api.Application.Ai;

public record Factor(string Name, double Weight, double Contribution, string? Note = null);
public record AiResult<T>(T Value, double Confidence, string Rationale, string Provider, List<Factor>? Factors = null);
public record ClassificationValue(string Category, List<(string Category, double Score)> Alternatives);
public record PriorityValue(int Score, string Level, int SlaHours);
public record DuplicateCandidate(int RequestId, string ReferenceCode, double Similarity, List<string> Reasons);
public record AnomalyValue(bool Suspicious, int RiskScore, List<string> Signals);
public record ResourceMatch(int ResourceId, string Name, string Warehouse, double DistanceKm, int EtaMinutes, int Available, string Unit, int SuggestedQuantity, bool CanFulfil, double Score, List<Factor> Factors);
public record ShelterMatch(int ShelterId, string Name, double DistanceKm, int Free, int Capacity, bool Fits, bool AccessOk, bool MedOk, double Score, List<Factor> Factors);
public record VolunteerMatch(int VolunteerId, string Name, string Skills, double DistanceKm, bool InRange, double SkillFit, double Score, List<Factor> Factors);

/// <summary>Strategy interface — implementations: HeuristicAiProvider (always available), OpenAiProvider (external LLM).</summary>
public interface IAiProvider
{
    string Name { get; }
    Task<AiResult<ClassificationValue>> ClassifyAsync(AssistanceRequest req, CancellationToken ct);
    Task<AiResult<PriorityValue>> ScorePriorityAsync(AssistanceRequest req, int crisisSeverity, CancellationToken ct);
    Task<AiResult<string>> TranslateAsync(string text, string language, CancellationToken ct);
    Task<AiResult<string>> SummariseAsync(string crisisName, IDictionary<string, int> stats, IEnumerable<string> topRequests, CancellationToken ct);
}

/// <summary>Facade used by services. Adds deterministic matching/duplicate/anomaly/forecast algorithms and provider fallback.</summary>
public interface IAiEngine : IAiProvider
{
    AiResult<List<DuplicateCandidate>> DetectDuplicates(AssistanceRequest req, IEnumerable<AssistanceRequest> candidates);
    AiResult<AnomalyValue> DetectAnomaly(AssistanceRequest req, int recentByRequester, CrisisEvent? crisis);
    AiResult<(ResourceMatch? Best, List<ResourceMatch> Alternatives, bool Shortage, int NeededQty)> MatchResources(AssistanceRequest req, IEnumerable<Resource> pool, int neededQty);
    AiResult<(ShelterMatch? Best, List<ShelterMatch> Alternatives)> MatchShelters(AssistanceRequest req, IEnumerable<Shelter> pool, int people, bool needsAccessibility, bool needsMedical);
    AiResult<(VolunteerMatch? Best, List<VolunteerMatch> Alternatives)> MatchVolunteers(VolunteerTask task, IEnumerable<VolunteerProfile> volunteers);
    AiResult<(int[] Forecast, double Trend, double Baseline)> ForecastDemand(int[] dailyCounts, int horizonDays = 7);
}
