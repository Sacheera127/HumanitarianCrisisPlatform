using System.Text.Json;
using CrisisPlatform.Api.Application.Common;

namespace CrisisPlatform.Api.Api;

/// <summary>Maps domain exceptions to a consistent { error, details } envelope with correct status codes.</summary>
public class ErrorHandlingMiddleware
{
    private readonly RequestDelegate _next; private readonly ILogger<ErrorHandlingMiddleware> _log;
    public ErrorHandlingMiddleware(RequestDelegate next, ILogger<ErrorHandlingMiddleware> log) { _next = next; _log = log; }
    public async Task Invoke(HttpContext ctx)
    {
        try { await _next(ctx); }
        catch (DomainException e)
        {
            ctx.Response.StatusCode = e.StatusCode; ctx.Response.ContentType = "application/json";
            await ctx.Response.WriteAsync(JsonSerializer.Serialize(new { error = e.Message, details = e.Details }));
        }
        catch (Exception e)
        {
            _log.LogError(e, "Unhandled exception");
            ctx.Response.StatusCode = 500; ctx.Response.ContentType = "application/json";
            await ctx.Response.WriteAsync(JsonSerializer.Serialize(new { error = "Internal server error" }));
        }
    }
}
