using CrisisPlatform.Api.Application.Ai;
using CrisisPlatform.Api.Application.Common;
using CrisisPlatform.Api.Domain;
using CrisisPlatform.Api.Infrastructure.Repositories;
using Microsoft.EntityFrameworkCore;

namespace CrisisPlatform.Api.Application.Services;

/// <summary>Resource allocation with pessimistic row lock (UPDLOCK) — handles shortages where several urgent requests compete for the same stock.</summary>
public class AllocationService
{
    private readonly IUnitOfWork _uow; private readonly IAiEngine _ai; private readonly AuditService _audit; private readonly NotificationService _notify;
    public AllocationService(IUnitOfWork uow, IAiEngine ai, AuditService audit, NotificationService notify) { _uow = uow; _ai = ai; _audit = audit; _notify = notify; }
    private Infrastructure.AppDbContext Db => _uow.Context;

    public async Task<ResourceAllocation> AllocateAsync(SessionUser actor, int resourceId, int quantity, int? requestId, int? shelterId, bool allowPartial, string? note, int? aiRecommendationId, CancellationToken ct)
    {
        if (quantity < 1) throw new ValidationException("quantity must be >= 1");
        await using var tx = await _uow.BeginTransactionAsync(ct);
        var r = (Db.Database.IsSqlServer()
            ? await Db.Resources.FromSqlInterpolated($"SELECT * FROM Resources WITH (UPDLOCK, ROWLOCK) WHERE Id = {resourceId}").FirstOrDefaultAsync(ct)
            : await Db.Resources.FindAsync(new object[] { resourceId }, ct)) ?? throw new NotFoundException("Resource not found");
        var qty = quantity;
        if (r.QuantityAvailable < quantity)
        {
            if (!allowPartial || r.QuantityAvailable == 0)
            {
                await tx.RollbackAsync(ct);
                // Shortage scenario: return AI alternatives instead of silently partially filling
                object? alternatives = null;
                if (requestId.HasValue)
                {
                    var rq = await Db.AssistanceRequests.FindAsync(new object[] { requestId.Value }, ct);
                    var pool = await Db.Resources.Where(p => p.Id != resourceId).ToListAsync(ct);
                    if (rq is not null) { var m = _ai.MatchResources(rq, pool, quantity); alternatives = new { best = m.Value.Best, m.Value.Alternatives, m.Rationale }; }
                }
                await _audit.LogAsync(actor, "resource.allocate_shortage", "resource", resourceId, new { requested = quantity, available = r.QuantityAvailable, requestId }, ct);
                throw new ConflictException($"Shortage: only {r.QuantityAvailable} {r.Unit} of {r.Name} available (requested {quantity}).", new { available = r.QuantityAvailable, alternatives });
            }
            qty = r.QuantityAvailable;
        }
        var alloc = new ResourceAllocation { ResourceId = resourceId, RequestId = requestId, ShelterId = shelterId, Quantity = qty, AllocatedById = actor.Id, AiRecommendationId = aiRecommendationId, Note = qty < quantity ? $"PARTIAL: {qty}/{quantity}. {note}" : note };
        r.QuantityAvailable -= qty; Db.ResourceAllocations.Add(alloc);
        int? requesterId = null;
        if (requestId.HasValue)
        {
            var rq = await Db.AssistanceRequests.FindAsync(new object[] { requestId.Value }, ct);
            if (rq is not null)
            {
                requesterId = rq.RequesterId; var from = rq.Status; var advance = rq.Status is RequestStatus.UnderReview or RequestStatus.Verified;
                if (advance) rq.Status = RequestStatus.Assigned; rq.FirstResponseAt ??= DateTime.UtcNow; rq.UpdatedAt = DateTime.UtcNow;
                Db.RequestHistory.Add(new RequestHistory { RequestId = rq.Id, ActorId = actor.Id, Action = "resource_allocated", FromStatus = from, ToStatus = rq.Status, Note = $"{qty} {r.Unit} of {r.Name} allocated{(qty < quantity ? " (partial)" : "")}" });
            }
        }
        await _uow.SaveChangesAsync(ct); await tx.CommitAsync(ct);
        await _audit.LogAsync(actor, "resource.allocate", "resource_allocation", alloc.Id, new { resourceId, alloc.Quantity, requestId, shelterId, lowStock = r.QuantityAvailable <= r.ReorderThreshold, partial = qty < quantity, aiRecommendationId }, ct);
        if (requesterId.HasValue) await _notify.NotifyAsync(requesterId.Value, $"res_alloc:{alloc.Id}", "Resources dispatched", $"Resources dispatched: {alloc.Quantity} {r.Unit} of {r.Name} have been allocated to your request. Please stay safe.", new[] { "in_app", "email", "sms" }, ct);
        return alloc;
    }

    public async Task<ResourceAllocation> UpdateStatusAsync(SessionUser actor, int id, string status, CancellationToken ct)
    {
        var flow = new Dictionary<string, string[]> { ["allocated"] = new[] { "dispatched", "cancelled" }, ["dispatched"] = new[] { "delivered", "cancelled" }, ["delivered"] = Array.Empty<string>(), ["cancelled"] = Array.Empty<string>() };
        await using var tx = await _uow.BeginTransactionAsync(ct);
        var a = await Db.ResourceAllocations.FindAsync(new object[] { id }, ct) ?? throw new NotFoundException("Allocation not found");
        if (!flow[a.Status].Contains(status)) throw new ConflictException($"Cannot move allocation from {a.Status} to {status}");
        if (status == "cancelled") { var r = await Db.Resources.FindAsync(new object[] { a.ResourceId }, ct); if (r is not null) r.QuantityAvailable += a.Quantity; }
        a.Status = status; await _uow.SaveChangesAsync(ct); await tx.CommitAsync(ct);
        await _audit.LogAsync(actor, $"allocation.{status}", "resource_allocation", id, null, ct); return a;
    }
}
