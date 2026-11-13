using CrisisPlatform.Api.Application.Common;
using CrisisPlatform.Api.Domain;
using CrisisPlatform.Api.Infrastructure.Repositories;
using Microsoft.EntityFrameworkCore;

namespace CrisisPlatform.Api.Application.Services;

public class DonationService
{
    private readonly IUnitOfWork _uow; private readonly AuditService _audit; private readonly NotificationService _notify;
    public DonationService(IUnitOfWork uow, AuditService audit, NotificationService notify) { _uow = uow; _audit = audit; _notify = notify; }
    private Infrastructure.AppDbContext Db => _uow.Context;

    /// <summary>Sandbox donation record with suspicious-activity heuristics (no real payment processing).</summary>
    public async Task<Donation> RecordAsync(SessionUser actor, string kind, int? campaignId, decimal? amount, string? itemDescription, int? itemQuantity, string category, CancellationToken ct)
    {
        if (kind == "monetary" && (amount is null or < 1)) throw new ValidationException("amount must be >= 1");
        if (kind == "material" && (string.IsNullOrWhiteSpace(itemDescription) || itemQuantity is null or < 1)) throw new ValidationException("itemDescription and itemQuantity required");
        var since = DateTime.UtcNow.AddMinutes(-10);
        var recent = await Db.Donations.CountAsync(d => d.DonorId == actor.Id && d.CreatedAt >= since, ct);
        var signals = new List<string>();
        if (amount >= 25000) signals.Add("large single amount");
        if (recent >= 3) signals.Add($"{recent} donations in 10 minutes");
        var flagged = signals.Count > 0;
        await using var tx = await _uow.BeginTransactionAsync(ct);
        var d = new Donation { DonorId = actor.Id, DonorName = actor.FullName, CampaignId = campaignId, Kind = kind, Amount = amount, ItemDescription = itemDescription, ItemQuantity = itemQuantity, Category = category, Flagged = flagged, FlagReason = flagged ? string.Join("; ", signals) : null, ReviewStatus = flagged ? "under_review" : "accepted" };
        Db.Donations.Add(d);
        if (campaignId.HasValue && amount.HasValue && !flagged) { var c = await Db.Campaigns.FindAsync(new object[] { campaignId.Value }, ct); if (c is not null) c.RaisedAmount += amount.Value; }
        await _uow.SaveChangesAsync(ct); await tx.CommitAsync(ct);
        await _audit.LogAsync(actor, "donation.record", "donation", d.Id, new { kind, amount, flagged, signals }, ct);
        await _notify.NotifyAsync(actor.Id, $"donation:{d.Id}", "Thank you for your donation", flagged ? "Your donation has been received and is pending a routine verification review." : "Your donation has been recorded. A transparency report is available in your donor dashboard.", new[] { "in_app", "email" }, ct);
        return d;
    }

    public async Task ReviewAsync(SessionUser actor, int id, string decision, string? note, CancellationToken ct)
    {
        var d = await Db.Donations.FindAsync(new object[] { id }, ct) ?? throw new NotFoundException("Donation not found");
        if (d.ReviewStatus != "under_review") throw new ConflictException("Donation is not under review");
        await using var tx = await _uow.BeginTransactionAsync(ct);
        d.ReviewStatus = decision; d.FlagReason = $"{d.FlagReason} | Review: {note}";
        if (decision == "accepted" && d.CampaignId.HasValue && d.Amount.HasValue) { var c = await Db.Campaigns.FindAsync(new object[] { d.CampaignId.Value }, ct); if (c is not null) c.RaisedAmount += d.Amount.Value; }
        await _uow.SaveChangesAsync(ct); await tx.CommitAsync(ct);
        await _audit.LogAsync(actor, $"donation.review.{decision}", "donation", id, new { note }, ct);
    }
}
