using System.Text.Json;
using CrisisPlatform.Api.Domain;
using CrisisPlatform.Api.Infrastructure.Repositories;

using CrisisPlatform.Api.Application.Common;

namespace CrisisPlatform.Api.Application.Services;

public class AuditService
{
    private readonly IUnitOfWork _uow;
    public AuditService(IUnitOfWork uow) => _uow = uow;
    public async Task LogAsync(SessionUser? actor, string action, string entityType, int? entityId, object? details, CancellationToken ct, string? ip = null)
    {
        await _uow.Context.AuditEvents.AddAsync(new AuditEvent { ActorId = actor?.Id, ActorRole = actor?.Role ?? "system", Action = action, EntityType = entityType, EntityId = entityId, DetailsJson = details is null ? null : J.S(details), IpAddress = ip }, ct);
        await _uow.SaveChangesAsync(ct);
    }
    public async Task LogIntegrationAsync(string service, string op, bool success, int ms, bool fallback = false, string? error = null, CancellationToken ct = default)
    {
        await _uow.Context.IntegrationLogs.AddAsync(new IntegrationLog { Service = service, Operation = op, Success = success, DurationMs = ms, UsedFallback = fallback, Error = error }, ct);
        await _uow.SaveChangesAsync(ct);
    }
}
