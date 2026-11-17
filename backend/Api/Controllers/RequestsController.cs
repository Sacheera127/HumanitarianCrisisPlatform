using System.Text.Json;
using CrisisPlatform.Api.Application.Ai;
using CrisisPlatform.Api.Application.Common;
using CrisisPlatform.Api.Application.Services;
using CrisisPlatform.Api.Domain;
using CrisisPlatform.Api.Infrastructure;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;

namespace CrisisPlatform.Api.Api.Controllers;

public record StatusDto(RequestStatus Status, string? Note);
public record AssignDto(int? AssigneeId, int? OrganisationId, string? Note);
public record NoteDto(string Note);
public record MergeDto(int PrimaryId, string? Note);
public record FeedbackDto(int Rating, string? Comment);
public record DecideDto(AiDecision Decision, string? Note, JsonElement? FinalValue);
public record RequesterView(string FullName, string? Phone, string? Email, string? PreferredLanguage);

[Route("api/requests"), Authorize]
public class RequestsController : ApiControllerBase
{
    private readonly RequestService _svc; private readonly AppDbContext _db; private readonly IAiEngine _ai;
    public RequestsController(RequestService svc, AppDbContext db, IAiEngine ai) { _svc = svc; _db = db; _ai = ai; }

    /// <summary>List requests — citizens see their own; staff and registered volunteers see all. Filters: status=open|…, overdue=1, escalated=1, suspicious=1.</summary>
    [HttpGet]
    public async Task<IActionResult> List([FromQuery] string? status, [FromQuery] bool overdue = false, [FromQuery] bool escalated = false, [FromQuery] bool suspicious = false, CancellationToken ct = default)
    {
        var q = _db.AssistanceRequests.AsNoTracking().Include(r => r.Requester).AsQueryable();
        var isStaffOrVolunteer = Roles.Staff.Contains(Me.Role) || Me.Role.Equals(Roles.Volunteer, StringComparison.OrdinalIgnoreCase) || Me.Role.Equals(Roles.VolunteerRole, StringComparison.OrdinalIgnoreCase);
        if (!isStaffOrVolunteer) q = q.Where(r => r.RequesterId == Me.Id);
        var open = new[] { RequestStatus.Submitted, RequestStatus.UnderReview, RequestStatus.Verified, RequestStatus.Assigned, RequestStatus.InProgress };
        if (status == "open") q = q.Where(r => open.Contains(r.Status));
        else if (Enum.TryParse<RequestStatus>(status, true, out var st)) q = q.Where(r => r.Status == st);
        if (overdue) q = q.Where(r => r.DueAt < DateTime.UtcNow && open.Contains(r.Status));
        if (escalated) q = q.Where(r => r.Escalated); if (suspicious) q = q.Where(r => r.Suspicious);
        var rows = await q.OrderByDescending(r => r.PriorityScore).ThenByDescending(r => r.CreatedAt).Take(200)
            .Select(r => new { r.Id, r.ReferenceCode, r.Title, r.Category, r.Status, r.PriorityScore, r.PeopleAffected, r.LocationText, r.Lat, r.Lng, r.Escalated, r.Suspicious, r.MedicalEmergency, r.HasVulnerablePersons, r.DueAt, r.CreatedAt, RequesterName = r.Requester!.FullName }).ToListAsync(ct);
        return Ok(rows);
    }

    /// <summary>Submit assistance request — saves to DB, broadcasts to all registered volunteers, and enqueues AI analysis.</summary>
    [HttpPost, AllowAnonymous, EnableRateLimiting("submit")]
    public async Task<IActionResult> Submit(SubmitRequestDto d, CancellationToken ct)
    {
        SessionUser actor;
        if (User.Identity?.IsAuthenticated == true)
        {
            actor = Me;
            if (!string.IsNullOrWhiteSpace(d.Phone))
            {
                var dbUser = await _db.Users.FindAsync(new object[] { actor.Id }, ct);
                if (dbUser != null && string.IsNullOrWhiteSpace(dbUser.Phone))
                {
                    dbUser.Phone = d.Phone.Trim();
                    await _db.SaveChangesAsync(ct);
                }
            }
        }
        else
        {
            User? citizen = null;
            var emailClean = d.RequesterEmail?.Trim().ToLowerInvariant();
            if (!string.IsNullOrWhiteSpace(emailClean))
            {
                citizen = await _db.Users.FirstOrDefaultAsync(u => u.Email.ToLower() == emailClean, ct);
                if (citizen == null)
                {
                    citizen = new User
                    {
                        Email = emailClean,
                        FullName = string.IsNullOrWhiteSpace(d.RequesterName) ? "Verified Citizen" : d.RequesterName.Trim(),
                        Phone = d.Phone?.Trim(),
                        Role = Roles.AffectedPersonRole,
                        PasswordHash = BCrypt.Net.BCrypt.HashPassword(Guid.NewGuid().ToString("N")),
                        IsActive = true,
                        CreatedAt = DateTime.UtcNow,
                        UserRoles = new List<UserRole> { new() { Role = Roles.AffectedPersonRole } }
                    };
                    _db.Users.Add(citizen);
                    await _db.SaveChangesAsync(ct);
                }
                else if (!string.IsNullOrWhiteSpace(d.Phone) && string.IsNullOrWhiteSpace(citizen.Phone))
                {
                    citizen.Phone = d.Phone.Trim();
                    await _db.SaveChangesAsync(ct);
                }
            }

            if (citizen == null)
            {
                citizen = await _db.Users.FirstOrDefaultAsync(u => u.Email == "guest.citizen@crisis.org", ct)
                    ?? await _db.Users.FirstOrDefaultAsync(u => u.Role == Roles.Citizen || u.Role == Roles.AffectedPersonRole, ct);
                if (citizen == null)
                {
                    citizen = new User
                    {
                        Email = "guest.citizen@crisis.org",
                        FullName = string.IsNullOrWhiteSpace(d.RequesterName) ? "Public Citizen" : d.RequesterName.Trim(),
                        Phone = d.Phone?.Trim(),
                        Role = Roles.AffectedPersonRole,
                        PasswordHash = BCrypt.Net.BCrypt.HashPassword(Guid.NewGuid().ToString("N")),
                        IsActive = true,
                        CreatedAt = DateTime.UtcNow
                    };
                    _db.Users.Add(citizen);
                    await _db.SaveChangesAsync(ct);
                }
            }

            actor = new SessionUser(citizen.Id, citizen.Email, citizen.FullName, citizen.Role, citizen.OrganisationId, citizen.PreferredLanguage);
        }

        return Created(await _svc.SubmitAsync(actor, d, ct));
    }

    /// <summary>Detail with AI recommendations (staff only), timeline and allocations.</summary>
    [HttpGet("{id:int}")]
    public async Task<IActionResult> Get(int id, CancellationToken ct)
    {
        var r = await _svc.GetAsync(id, ct);
        var staff = Roles.Staff.Contains(Me.Role);
        var isVolunteer = Me.Role.Equals(Roles.Volunteer, StringComparison.OrdinalIgnoreCase) || Me.Role.Equals(Roles.VolunteerRole, StringComparison.OrdinalIgnoreCase);
        if (!staff && !isVolunteer && r.RequesterId != Me.Id) throw new ForbiddenException("Forbidden");
        var requester = await _db.Users.FindAsync(new object[] { r.RequesterId }, ct);
        return Ok(new
        {
            request = r, requester = (staff || isVolunteer) ? new RequesterView(requester!.FullName, requester.Phone, requester.Email, requester.PreferredLanguage) : new RequesterView(requester!.FullName, null, null, null),
            recommendations = staff ? r.Recommendations.OrderByDescending(a => a.CreatedAt).Select(a => new { a.Id, a.Type, a.Provider, recommendation = J.P(a.RecommendationJson), a.Confidence, a.Rationale, a.Decision, a.DecisionNote, finalValue = J.P(a.FinalValueJson), a.DecidedAt, a.CreatedAt, DeciderName = a.DecisionById == null ? null : _db.Users.Where(u => u.Id == a.DecisionById).Select(u => u.FullName).FirstOrDefault() }).ToList() : null,
            assignee = r.AssignedToId == null ? null : await _db.Users.Where(u => u.Id == r.AssignedToId).Select(u => new { u.FullName }).FirstOrDefaultAsync(ct),
            timeline = r.History.OrderByDescending(h => h.CreatedAt).Select(h => new { h.Id, h.Action, h.FromStatus, h.ToStatus, h.Note, h.CreatedAt, ActorName = h.ActorId == null ? null : _db.Users.Where(u => u.Id == h.ActorId).Select(u => u.FullName).FirstOrDefault(), ActorRole = h.ActorId == null ? "system" : _db.Users.Where(u => u.Id == h.ActorId).Select(u => u.Role).FirstOrDefault() }).ToList(),
            resourceAllocations = await _db.ResourceAllocations.Where(a => a.RequestId == id).Join(_db.Resources, a => a.ResourceId, x => x.Id, (a, x) => new { a.Id, a.Quantity, a.Status, ResourceName = x.Name, x.Unit }).ToListAsync(ct),
            shelterAllocations = await _db.ShelterAllocations.Where(a => a.RequestId == id).Join(_db.Shelters, a => a.ShelterId, s => s.Id, (a, s) => new { a.Id, a.People, a.Status, ShelterName = s.Name }).ToListAsync(ct),
            tasks = await _db.VolunteerTasks.Where(t => t.RequestId == id).ToListAsync(ct),
        });
    }

    [HttpPost("{id:int}/status"), Authorize(Policy = Policies.Staff)]
    public async Task<IActionResult> ChangeStatus(int id, StatusDto d, CancellationToken ct) => Ok(await _svc.ChangeStatusAsync(Me, id, d.Status, d.Note, ct));

    [HttpPost("{id:int}/assign"), Authorize(Policy = Policies.Decision)]
    public async Task<IActionResult> Assign(int id, AssignDto d, CancellationToken ct)
    {
        var r = await _svc.GetAsync(id, ct);
        if (r.Status is RequestStatus.Assigned or RequestStatus.InProgress) { r.AssignedToId = d.AssigneeId; r.AssignedOrganisationId = d.OrganisationId; await _db.SaveChangesAsync(ct); return Ok(r); }
        return Ok(await _svc.ChangeStatusAsync(Me, id, RequestStatus.Assigned, d.Note ?? "Assigned", ct, x => { x.AssignedToId = d.AssigneeId; x.AssignedOrganisationId = d.OrganisationId; }));
    }

    [HttpPost("{id:int}/escalate"), Authorize(Policy = Policies.Decision)]
    public async Task<IActionResult> Escalate(int id, NoteDto d, CancellationToken ct) => Ok(await _svc.EscalateAsync(Me, id, d.Note, ct));

    /// <summary>Merge this (duplicate) request into a primary — non-destructive.</summary>
    [HttpPost("{id:int}/merge"), Authorize(Policy = Policies.Decision)]
    public async Task<IActionResult> Merge(int id, MergeDto d, CancellationToken ct) => Ok(await _svc.MergeAsync(Me, id, d.PrimaryId, d.Note, ct));

    [HttpPost("{id:int}/feedback")]
    public async Task<IActionResult> Feedback(int id, FeedbackDto d, CancellationToken ct)
    {
        var r = await _svc.GetAsync(id, ct);
        if (r.RequesterId != Me.Id) throw new ForbiddenException("Only the requester can leave feedback");
        if (r.Status is not (RequestStatus.Fulfilled or RequestStatus.Closed)) throw new ConflictException("Feedback can be given once assistance is delivered");
        if (d.Rating is < 1 or > 5) throw new ValidationException("rating must be 1-5");
        r.FeedbackRating = d.Rating; r.FeedbackComment = d.Comment; await _db.SaveChangesAsync(ct); return Ok(r);
    }

    /// <summary>Advisory multi-constraint matching of resources and shelters.</summary>
    [HttpGet("{id:int}/matches"), Authorize(Policy = Policies.Staff)]
    public async Task<IActionResult> Matches(int id, [FromQuery] int? qty, CancellationToken ct)
    {
        var r = await _svc.GetAsync(id, ct);
        var res = _ai.MatchResources(r, await _db.Resources.AsNoTracking().ToListAsync(ct), qty ?? Math.Max(1, r.PeopleAffected));
        var sh = _ai.MatchShelters(r, await _db.Shelters.AsNoTracking().ToListAsync(ct), r.PeopleAffected, r.HasVulnerablePersons && r.Description.Contains("wheelchair", StringComparison.OrdinalIgnoreCase), r.MedicalEmergency);
        return Ok(new { resourceMatch = new { res.Value.Best, res.Value.Alternatives, res.Value.Shortage, res.Value.NeededQty, res.Confidence, res.Rationale }, shelterMatch = new { sh.Value.Best, sh.Value.Alternatives, sh.Confidence, sh.Rationale } });
    }
}

[Route("api/ai"), Authorize(Policy = Policies.Staff)]
public class AiController : ApiControllerBase
{
    private readonly RequestService _svc; private readonly AppDbContext _db; private readonly VolunteerService _vol;
    public AiController(RequestService svc, AppDbContext db, VolunteerService vol) { _svc = svc; _db = db; _vol = vol; }

    [HttpGet("recommendations")]
    public async Task<IActionResult> List([FromQuery] string decision = "pending", CancellationToken ct = default)
    {
        var q = _db.AiRecommendations.AsNoTracking().AsQueryable();
        if (decision != "all" && Enum.TryParse<AiDecision>(decision, true, out var d)) q = q.Where(a => a.Decision == d);
        var rows = await q.OrderByDescending(a => a.CreatedAt).Take(200).Select(a => new { a.Id, a.RequestId, a.Type, a.Provider, a.Confidence, a.Rationale, a.Decision, a.DecisionNote, a.DecidedAt, a.CreatedAt, a.RecommendationJson, a.FinalValueJson, Req = _db.AssistanceRequests.Where(r => r.Id == a.RequestId).Select(r => new { r.ReferenceCode, r.Title, r.Status }).FirstOrDefault() }).ToListAsync(ct);
        return Ok(rows.Select(a => new { a.Id, a.RequestId, a.Type, a.Provider, a.Confidence, a.Rationale, a.Decision, a.DecisionNote, a.DecidedAt, a.CreatedAt, recommendation = J.P(a.RecommendationJson), finalValue = J.P(a.FinalValueJson), referenceCode = a.Req?.ReferenceCode, title = a.Req?.Title, requestStatus = a.Req?.Status }));
    }

    /// <summary>Human decision on an AI recommendation (approved | modified | rejected | deferred). Audited.</summary>
    [HttpPost("recommendations/{id:int}/decide"), Authorize(Policy = Policies.Decision)]
    public async Task<IActionResult> Decide(int id, DecideDto d, CancellationToken ct) => Ok(await _svc.DecideAsync(Me, id, d.Decision, d.Note, d.FinalValue, ct));

    /// <summary>AI crisis briefing (multilingual) for authorised coordinators — logged as an approved "summary" recommendation.</summary>
    [HttpPost("briefing")]
    public async Task<IActionResult> Briefing([FromBody] JsonElement body, [FromServices] MetricsService metrics, CancellationToken ct)
    {
        var crisisId = body.GetProperty("crisisId").GetInt32(); var lang = body.TryGetProperty("language", out var l) ? l.GetString() ?? "en" : "en";
        var r = await metrics.BriefingAsync(crisisId, lang, Me, ct) ?? throw new NotFoundException("Crisis not found");
        return Ok(r);
    }

    [HttpPost("volunteer-match"), Authorize(Policy = Policies.VolunteerMgmt)]
    public async Task<IActionResult> VolunteerMatch([FromBody] JsonElement body, CancellationToken ct)
    { var (recId, m) = await _vol.MatchAsync(body.GetProperty("taskId").GetInt32(), ct); return Ok(new { recommendationId = recId, m.Value.Best, m.Value.Alternatives, m.Confidence, m.Rationale }); }
}
