namespace CrisisPlatform.Api.Application.Common;

public static class J
{
    public static readonly System.Text.Json.JsonSerializerOptions Web = new(System.Text.Json.JsonSerializerDefaults.Web);
    public static string S(object? o) => System.Text.Json.JsonSerializer.Serialize(o, Web);
    public static System.Text.Json.JsonElement? P(string? json)
    {
        if (string.IsNullOrWhiteSpace(json)) return null;
        try { return System.Text.Json.JsonDocument.Parse(json).RootElement.Clone(); }
        catch { return null; }
    }
}

public class DomainException : Exception { public int StatusCode { get; } public object? Details { get; }
    public DomainException(string message, int statusCode = 400, object? details = null) : base(message) { StatusCode = statusCode; Details = details; } }
public class NotFoundException : DomainException { public NotFoundException(string m) : base(m, 404) { } }
public class ConflictException : DomainException { public ConflictException(string m, object? details = null) : base(m, 409, details) { } }
public class ForbiddenException : DomainException { public ForbiddenException(string m) : base(m, 403) { } }
public class ValidationException : DomainException { public ValidationException(string m, object? details = null) : base(m, 400, details) { } }

public static class Geo
{
    public static double DistanceKm(double lat1, double lng1, double lat2, double lng2)
    {
        const double R = 6371; double ToRad(double d) => d * Math.PI / 180;
        var dLat = ToRad(lat2 - lat1); var dLng = ToRad(lng2 - lng1);
        var a = Math.Pow(Math.Sin(dLat / 2), 2) + Math.Cos(ToRad(lat1)) * Math.Cos(ToRad(lat2)) * Math.Pow(Math.Sin(dLng / 2), 2);
        return 2 * R * Math.Asin(Math.Sqrt(a));
    }
    public static int EtaMinutes(double km, double avgSpeedKmh = 35) => (int)Math.Round(km * 1.3 / avgSpeedKmh * 60);
}
