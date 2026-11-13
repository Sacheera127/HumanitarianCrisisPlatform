using CrisisPlatform.Api.Application.Common;
using CrisisPlatform.Api.Domain;
using CrisisPlatform.Api.Infrastructure.Repositories;
using Microsoft.EntityFrameworkCore;

namespace CrisisPlatform.Api.Application.Services;

public class ShelterService
{
    private readonly IUnitOfWork _uow; private readonly AuditService _audit; private readonly NotificationService _notify;
    public ShelterService(IUnitOfWork uow, AuditService audit, NotificationService notify) { _uow = uow; _audit = audit; _notify = notify; }
    private Infrastructure.AppDbContext Db => _uow.Context;

    /// <summary>Row-locked allocation: prevents over-allocation under concurrent requests.</summary>
    public async Task<ShelterAllocation> AllocateAsync(SessionUser actor, int shelterId, int people, int? requestId, int? userId, CancellationToken ct)
    {
        if (people < 1) throw new ValidationException("people must be >= 1");
        await using var tx = await _uow.BeginTransactionAsync(ct);
        var s = (Db.Database.IsSqlServer()
            ? await Db.Shelters.FromSqlInterpolated($"SELECT * FROM Shelters WITH (UPDLOCK, ROWLOCK) WHERE Id = {shelterId}").FirstOrDefaultAsync(ct)
            : await Db.Shelters.FindAsync(new object[] { shelterId }, ct)) ?? throw new NotFoundException("Shelter not found");
        if (s.Status == "closed") throw new ConflictException("Shelter is closed");
        if (s.Occupancy + people > s.Capacity) throw new ConflictException($"Over-allocation prevented: only {s.Capacity - s.Occupancy} places free at {s.Name}");
        AssistanceRequest? rq = requestId.HasValue ? await Db.AssistanceRequests.FindAsync(new object[] { requestId.Value }, ct) ?? throw new NotFoundException("Request not found") : null;
        var alloc = new ShelterAllocation { ShelterId = shelterId, RequestId = requestId, UserId = userId ?? rq?.RequesterId, People = people, AllocatedById = actor.Id };
        s.Occupancy += people; s.Status = s.Occupancy >= s.Capacity ? "full" : "open"; Db.ShelterAllocations.Add(alloc);
        if (rq is not null)
        {
            var from = rq.Status; var advance = rq.Status is RequestStatus.UnderReview or RequestStatus.Verified;
            if (advance) rq.Status = RequestStatus.Assigned; rq.FirstResponseAt ??= DateTime.UtcNow; rq.UpdatedAt = DateTime.UtcNow;
            Db.RequestHistory.Add(new RequestHistory { RequestId = rq.Id, ActorId = actor.Id, Action = "shelter_allocated", FromStatus = from, ToStatus = rq.Status, Note = $"{people} place(s) allocated at {s.Name}" });
        }
        await _uow.SaveChangesAsync(ct); await tx.CommitAsync(ct);
        await _audit.LogAsync(actor, "shelter.allocate", "shelter_allocation", alloc.Id, new { shelterId, people, requestId }, ct);
        var target = rq?.RequesterId ?? userId;
        if (target.HasValue) await _notify.NotifyAsync(target.Value, $"shelter_alloc:{alloc.Id}", "Shelter allocated", $"Shelter allocated: {people} place(s) at {s.Name}. Please proceed there and show your request reference on arrival. Please stay safe.", new[] { "in_app", "email", "sms" }, ct);
        return alloc;
    }

    public async Task CheckoutAsync(SessionUser actor, int shelterId, int allocationId, CancellationToken ct)
    {
        await using var tx = await _uow.BeginTransactionAsync(ct);
        var a = await Db.ShelterAllocations.FirstOrDefaultAsync(x => x.Id == allocationId && x.ShelterId == shelterId && x.Status == "active", ct) ?? throw new NotFoundException("Active allocation not found");
        var s = await Db.Shelters.FindAsync(new object[] { shelterId }, ct) ?? throw new NotFoundException("Shelter not found");
        a.Status = "checked_out"; s.Occupancy = Math.Max(0, s.Occupancy - a.People); s.Status = "open";
        await _uow.SaveChangesAsync(ct); await tx.CommitAsync(ct);
        await _audit.LogAsync(actor, "shelter.checkout", "shelter_allocation", allocationId, new { shelterId }, ct);
    }
}
