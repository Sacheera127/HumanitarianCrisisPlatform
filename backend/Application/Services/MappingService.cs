using System.Text.Json;
using CrisisPlatform.Api.Application.Common;

namespace CrisisPlatform.Api.Application.Services;

/// <summary>Nominatim (OpenStreetMap) geocoding through a Polly-protected HttpClient; offline gazetteer fallback.</summary>
public class MappingService
{
    private static readonly (string Name, double Lat, double Lng)[] Gazetteer = { ("Colombo", 6.9271, 79.8612), ("Ratnapura", 6.6828, 80.3992), ("Kalutara", 6.5854, 79.9607), ("Galle", 6.0535, 80.221), ("Kandy", 7.2906, 80.6337), ("Gampaha", 7.0917, 79.9999), ("Kegalle", 7.2513, 80.3464) };
    private readonly IHttpClientFactory _http; private readonly AuditService _audit;
    public MappingService(IHttpClientFactory http, AuditService audit) { _http = http; _audit = audit; }

    public async Task<object?> GeocodeAsync(string q, CancellationToken ct)
    {
        var sw = System.Diagnostics.Stopwatch.StartNew();
        try
        {
            var res = await _http.CreateClient("nominatim").GetAsync($"search?format=json&limit=1&q={Uri.EscapeDataString(q)}", ct);
            res.EnsureSuccessStatusCode();
            var arr = JsonDocument.Parse(await res.Content.ReadAsStringAsync(ct)).RootElement;
            await _audit.LogIntegrationAsync("geocoding", "geocode", true, (int)sw.ElapsedMilliseconds, ct: ct);
            if (arr.GetArrayLength() > 0) { var e = arr[0]; return new { lat = double.Parse(e.GetProperty("lat").GetString()!, System.Globalization.CultureInfo.InvariantCulture), lng = double.Parse(e.GetProperty("lon").GetString()!, System.Globalization.CultureInfo.InvariantCulture), displayName = e.GetProperty("display_name").GetString(), source = "nominatim" }; }
        }
        catch (Exception e) { await _audit.LogIntegrationAsync("geocoding", "geocode", false, (int)sw.ElapsedMilliseconds, true, e.Message, ct); }
        var hit = Gazetteer.FirstOrDefault(g => q.Contains(g.Name, StringComparison.OrdinalIgnoreCase));
        return hit.Name is null ? null : new { lat = hit.Lat, lng = hit.Lng, displayName = $"{hit.Name} (approximate, offline gazetteer)", source = "gazetteer" };
    }

    public object Route(double fromLat, double fromLng, double toLat, double toLng)
    {
        var km = Geo.DistanceKm(fromLat, fromLng, toLat, toLng);
        return new { distanceKm = Math.Round(km, 1), etaMinutes = Geo.EtaMinutes(km), method = "haversine+road-factor" };
    }
}
