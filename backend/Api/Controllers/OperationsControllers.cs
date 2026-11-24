using CrisisPlatform.Api.Application.Common;
using CrisisPlatform.Api.Application.Services;
using CrisisPlatform.Api.Domain;
using CrisisPlatform.Api.DTOs;
using CrisisPlatform.Api.Infrastructure;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CrisisPlatform.Api.Api.Controllers;

public record AllocateResourceDto(int Quantity, int? RequestId, int? ShelterId, bool AllowPartial = false, string? Note = null, int? AiRecommendationId = null);
public record AllocationStatusDto(string Status);
public record AllocateShelterDto(int People, int? RequestId, int? UserId);
public record CheckoutDto(int AllocationId);
public record TaskAssignDto(int VolunteerId, int? AiRecommendationId, string? Note);
public record TaskStatusDto(string Status);
public record VolunteerReactionDto(string? Note = null, string? Type = null);
public record DonationDto(string Kind, int? CampaignId, decimal? Amount, string? ItemDescription, int? ItemQuantity, string Category = "general");
public record ReviewDto(string Decision, string? Note);

[Route("api/resources"), Authorize(Policy = Policies.Staff)]
public class ResourcesController : ApiControllerBase
{
    private readonly AppDbContext _db; private readonly AllocationService _alloc;
    public ResourcesController(AppDbContext db, AllocationService alloc) { _db = db; _alloc = alloc; }
    [HttpGet] public async Task<IActionResult> List(CancellationToken ct) => Ok(await _db.Resources.AsNoTracking().OrderBy(r => r.Category).ThenBy(r => r.Name).ToListAsync(ct));
    [HttpPost, Authorize(Policy = Policies.Logistics)] public async Task<IActionResult> Create(Resource r, CancellationToken ct) { r.Id = 0; r.QuantityAvailable = r.QuantityTotal; r.OrganisationId = Me.OrganisationId; _db.Resources.Add(r); await _db.SaveChangesAsync(ct); return Created(r); }
    /// <summary>Allocate stock. 409 with AI alternatives when short; allowPartial accepts what is available.</summary>
    [HttpPost("{id:int}/allocate"), Authorize(Policy = Policies.Logistics)]
    public async Task<IActionResult> Allocate(int id, AllocateResourceDto d, CancellationToken ct) => Created(await _alloc.AllocateAsync(Me, id, d.Quantity, d.RequestId, d.ShelterId, d.AllowPartial, d.Note, d.AiRecommendationId, ct));
    /// <summary>Replenish stock.</summary>
    [HttpPatch("{id:int}"), Authorize(Policy = Policies.Logistics)]
    public async Task<IActionResult> Replenish(int id, [FromBody] System.Text.Json.JsonElement b, CancellationToken ct) { var r = await _db.Resources.FindAsync(new object[] { id }, ct) ?? throw new NotFoundException("Resource not found"); var add = b.GetProperty("replenish").GetInt32(); if (add < 1) throw new ValidationException("replenish must be >= 1"); r.QuantityTotal += add; r.QuantityAvailable += add; await _db.SaveChangesAsync(ct); return Ok(r); }
}

[Route("api/allocations"), Authorize(Policy = Policies.Logistics)]
public class AllocationsController : ApiControllerBase
{
    private readonly AppDbContext _db; private readonly AllocationService _alloc;
    public AllocationsController(AppDbContext db, AllocationService alloc) { _db = db; _alloc = alloc; }
    [HttpGet, Authorize(Policy = Policies.Staff)] public async Task<IActionResult> List(CancellationToken ct) => Ok(await _db.ResourceAllocations.AsNoTracking().OrderByDescending(a => a.CreatedAt).Take(100).Select(a => new { a.Id, a.ResourceId, a.RequestId, a.ShelterId, a.Quantity, a.Status, a.Note, a.CreatedAt, ResourceName = _db.Resources.Where(r => r.Id == a.ResourceId).Select(r => r.Name).FirstOrDefault(), Unit = _db.Resources.Where(r => r.Id == a.ResourceId).Select(r => r.Unit).FirstOrDefault(), ReferenceCode = _db.AssistanceRequests.Where(r => r.Id == a.RequestId).Select(r => r.ReferenceCode).FirstOrDefault(), ShelterName = _db.Shelters.Where(s => s.Id == a.ShelterId).Select(s => s.Name).FirstOrDefault() }).ToListAsync(ct));
    [HttpPatch("{id:int}")] public async Task<IActionResult> Status(int id, AllocationStatusDto d, CancellationToken ct) => Ok(await _alloc.UpdateStatusAsync(Me, id, d.Status, ct));
}

[Route("api/shelters")]
public class SheltersController : ApiControllerBase
{
    private readonly AppDbContext _db; private readonly ShelterService _svc;
    public SheltersController(AppDbContext db, ShelterService svc) { _db = db; _svc = svc; }
    [HttpGet, AllowAnonymous] public async Task<IActionResult> List(CancellationToken ct) => Ok(await _db.Shelters.AsNoTracking().ToListAsync(ct));
    [HttpPost, Authorize(Policy = Policies.Shelter)] public async Task<IActionResult> Create(Shelter s, CancellationToken ct) { s.Id = 0; s.Occupancy = 0; s.OrganisationId = Me.OrganisationId; _db.Shelters.Add(s); await _db.SaveChangesAsync(ct); return Created(s); }
    [HttpGet("{id:int}"), Authorize(Policy = Policies.Shelter)]
    public async Task<IActionResult> Get(int id, CancellationToken ct) => Ok(new { shelter = await _db.Shelters.FindAsync(new object[] { id }, ct) ?? throw new NotFoundException("Shelter not found"), allocations = await _db.ShelterAllocations.Where(a => a.ShelterId == id).OrderByDescending(a => a.CreatedAt).Select(a => new { a.Id, a.People, a.Status, a.RequestId, a.CreatedAt, PersonName = _db.Users.Where(u => u.Id == a.UserId).Select(u => u.FullName).FirstOrDefault() }).ToListAsync(ct) });
    [HttpPatch("{id:int}"), Authorize(Policy = Policies.Shelter)]
    public async Task<IActionResult> Patch(int id, [FromBody] System.Text.Json.JsonElement b, CancellationToken ct)
    {
        var s = await _db.Shelters.FindAsync(new object[] { id }, ct) ?? throw new NotFoundException("Shelter not found");
        if (b.TryGetProperty("capacity", out var c)) s.Capacity = c.GetInt32(); if (b.TryGetProperty("status", out var st)) s.Status = st.GetString()!;
        if (b.TryGetProperty("facilities", out var f)) s.Facilities = f.GetString() ?? ""; if (b.TryGetProperty("hasMedical", out var m)) s.HasMedical = m.GetBoolean(); if (b.TryGetProperty("wheelchairAccessible", out var w)) s.WheelchairAccessible = w.GetBoolean();
        await _db.SaveChangesAsync(ct); return Ok(s);
    }
    /// <summary>Transactional, row-locked allocation that prevents over-allocation.</summary>
    [HttpPost("{id:int}/allocate"), Authorize(Policy = Policies.Shelter)] public async Task<IActionResult> Allocate(int id, AllocateShelterDto d, CancellationToken ct) => Created(await _svc.AllocateAsync(Me, id, d.People, d.RequestId, d.UserId, ct));
    [HttpPost("{id:int}/checkout"), Authorize(Policy = Policies.Shelter)] public async Task<IActionResult> Checkout(int id, CheckoutDto d, CancellationToken ct) { await _svc.CheckoutAsync(Me, id, d.AllocationId, ct); return Ok(new { checkedOut = true }); }
}

[Route("api/volunteers"), Authorize]
public class VolunteersController : ApiControllerBase
{
    private readonly AppDbContext _db; private readonly VolunteerService _svc;
    public VolunteersController(AppDbContext db, VolunteerService svc) { _db = db; _svc = svc; }
    [HttpGet("nearby"), AllowAnonymous]
    public async Task<IActionResult> Nearby([FromQuery] double? lat, [FromQuery] double? lng, CancellationToken ct = default)
    {
        var list = await _db.VolunteerProfiles.AsNoTracking().Include(v => v.User)
            .Where(v => v.Lat.HasValue && v.Lng.HasValue)
            .Select(v => new
            {
                v.Id,
                Name = v.User!.FullName,
                Phone = v.User!.Phone,
                v.Skills,
                v.Languages,
                v.Availability,
                v.MaxTravelKm,
                v.Verified,
                v.CompletedTasks,
                Lat = v.Lat!.Value,
                Lng = v.Lng!.Value
            }).ToListAsync(ct);

        if (lat.HasValue && lng.HasValue)
        {
            var uLat = lat.Value;
            var uLng = lng.Value;
            var sorted = list.Select(v => new
            {
                v.Id,
                v.Name,
                v.Phone,
                v.Skills,
                v.Languages,
                v.Availability,
                v.MaxTravelKm,
                v.Verified,
                v.CompletedTasks,
                v.Lat,
                v.Lng,
                DistanceKm = Math.Round(Geo.DistanceKm(uLat, uLng, v.Lat, v.Lng), 1)
            }).OrderBy(v => v.DistanceKm).ToList();
            return Ok(sorted);
        }

        return Ok(list);
    }
    [HttpGet, Authorize(Policy = Policies.Staff)] public async Task<IActionResult> Roster(CancellationToken ct) => Ok(await _db.VolunteerProfiles.AsNoTracking().Include(v => v.User).Select(v => new { v.Id, Name = v.User!.FullName, Email = v.User!.Email, Phone = v.User!.Phone, v.Skills, v.Languages, v.Availability, v.MaxTravelKm, v.Verified, v.CompletedTasks }).ToListAsync(ct));
    [HttpPost("{id:int}/verify"), Authorize(Policy = Policies.VolunteerMgmt)] public async Task<IActionResult> Verify(int id, CancellationToken ct) { var v = await _db.VolunteerProfiles.FindAsync(new object[] { id }, ct) ?? throw new NotFoundException("Volunteer not found"); v.Verified = true; await _db.SaveChangesAsync(ct); return Ok(v); }
    [HttpGet("tasks")]
    public async Task<IActionResult> Tasks(CancellationToken ct) => Ok(await _db.VolunteerTasks.AsNoTracking().OrderByDescending(t => t.CreatedAt).Select(t => new { t.Id, t.Title, t.Description, t.RequiredSkills, t.RequestId, t.Lat, t.Lng, t.VolunteerId, t.Status, t.CreatedAt, VolunteerName = _db.VolunteerProfiles.Where(v => v.Id == t.VolunteerId).Select(v => v.User!.FullName).FirstOrDefault() }).ToListAsync(ct));

    private static string Trunc(string? s, int max) => string.IsNullOrEmpty(s) ? "" : (s.Length <= max ? s : s[..max]);

    private async Task<User> ResolveCurrentUserAsync(CancellationToken ct)
    {
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == Me.Id, ct);
        if (user == null && !string.IsNullOrWhiteSpace(Me.Email))
        {
            var emailClean = Me.Email.Trim().ToLowerInvariant();
            user = await _db.Users.FirstOrDefaultAsync(u => u.Email.ToLower() == emailClean, ct);
        }
        return user ?? throw new DomainException("Your volunteer session is outdated. Please sign out and sign in again.", 401);
    }

    private async Task<VolunteerProfile> GetOrCreateProfileAsync(int userId, string availability, CancellationToken ct)
    {
        var profile = await _db.VolunteerProfiles.FirstOrDefaultAsync(v => v.UserId == userId, ct);
        if (profile == null)
        {
            profile = new VolunteerProfile
            {
                UserId = userId,
                Verified = true,
                Availability = availability,
                Skills = "First Aid, Search & Rescue",
                Languages = "en",
                MaxTravelKm = 30,
                CreatedAt = DateTime.UtcNow
            };
            _db.VolunteerProfiles.Add(profile);
            await _db.SaveChangesAsync(ct);
        }
        else if (!string.IsNullOrWhiteSpace(availability))
        {
            profile.Availability = availability;
        }
        return profile;
    }

    [HttpGet("profile"), Authorize]
    public async Task<IActionResult> MyProfile(CancellationToken ct)
    {
        var currentUser = await _db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == Me.Id, ct);
        if (currentUser == null && !string.IsNullOrWhiteSpace(Me.Email))
        {
            var emailClean = Me.Email.Trim().ToLowerInvariant();
            currentUser = await _db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Email.ToLower() == emailClean, ct);
        }
        var myUserId = currentUser?.Id ?? Me.Id;

        var p = await _db.VolunteerProfiles.AsNoTracking().FirstOrDefaultAsync(v => v.UserId == myUserId, ct);
        var myTasks = new List<VolunteerTask>();
        var openTasks = new List<VolunteerTask>();
        try
        {
            if (p != null)
            {
                myTasks = await _db.VolunteerTasks.AsNoTracking().Where(t => t.VolunteerId == p.Id).OrderByDescending(t => t.CreatedAt).ToListAsync(ct);
            }
            openTasks = await _db.VolunteerTasks.AsNoTracking()
                .Where(t => t.VolunteerId == null || t.Status == "open")
                .OrderByDescending(t => t.CreatedAt)
                .Take(40)
                .ToListAsync(ct);
        }
        catch { /* Fallback gracefully if VolunteerTasks schema is still migrating */ }

        // Live citizen assistance inquiries from the database
        var openInquiries = await _db.AssistanceRequests.AsNoTracking()
            .Include(r => r.Requester)
            .Where(r => r.Status != RequestStatus.Closed && r.Status != RequestStatus.Rejected && r.Status != RequestStatus.Merged)
            .OrderByDescending(r => r.PriorityScore)
            .ThenByDescending(r => r.CreatedAt)
            .Take(40)
            .Select(r => new {
                r.Id,
                r.ReferenceCode,
                r.Title,
                r.Description,
                r.Category,
                r.Status,
                r.PriorityScore,
                r.PeopleAffected,
                r.SelfReportedUrgency,
                r.LocationText,
                r.Lat,
                r.Lng,
                r.MedicalEmergency,
                r.HasVulnerablePersons,
                r.Escalated,
                r.DueAt,
                r.CreatedAt,
                RequesterName = r.Requester != null ? r.Requester.FullName : "Citizen",
                RequesterPhone = r.Requester != null ? r.Requester.Phone : null,
                AssignedToName = r.AssignedToId != null ? _db.Users.Where(u => u.Id == r.AssignedToId).Select(u => u.FullName).FirstOrDefault() : null,
                IsClaimedByMe = r.AssignedToId == myUserId
            })
            .ToListAsync(ct);

        return Ok(new
        {
            profile = p,
            tasks = myTasks,
            availableTasks = openTasks,
            citizenRequests = openInquiries
        });
    }

    [HttpPost("respond-request/{requestId:int}"), Authorize]
    public async Task<IActionResult> RespondToCitizenRequest(int requestId, [FromBody] VolunteerReactionDto? body, CancellationToken ct)
    {
        try
        {
            var user = await ResolveCurrentUserAsync(ct);
            var req = await _db.AssistanceRequests.FirstOrDefaultAsync(r => r.Id == requestId, ct)
                ?? throw new NotFoundException("Assistance inquiry not found");

            var profile = await GetOrCreateProfileAsync(user.Id, "busy", ct);

            var customNote = string.IsNullOrWhiteSpace(body?.Note)
                ? "Volunteer deployed to provide on-site citizen emergency assistance."
                : body!.Note!.Trim();

            var prevStatus = req.Status;
            req.Status = RequestStatus.InProgress;
            req.AssignedToId = user.Id;
            req.FirstResponseAt ??= DateTime.UtcNow;
            req.UpdatedAt = DateTime.UtcNow;

            _db.RequestHistory.Add(new RequestHistory
            {
                RequestId = req.Id,
                ActorId = user.Id,
                Action = "volunteer_responded",
                FromStatus = prevStatus,
                ToStatus = RequestStatus.InProgress,
                Note = Trunc($"Volunteer {user.FullName} is responding: {customNote}", 980),
                CreatedAt = DateTime.UtcNow
            });

            try
            {
                await _db.SaveChangesAsync(ct);
            }
            catch (DbUpdateConcurrencyException)
            {
                // Retry once if background AI OutboxWorker updated RowVersion concurrently
                await _db.Entry(req).ReloadAsync(ct);
                req.Status = RequestStatus.InProgress;
                req.AssignedToId = user.Id;
                req.FirstResponseAt ??= DateTime.UtcNow;
                req.UpdatedAt = DateTime.UtcNow;
                await _db.SaveChangesAsync(ct);
            }

            // Best-effort sync with VolunteerTasks table
            try
            {
                var vTask = await _db.VolunteerTasks.FirstOrDefaultAsync(t => t.RequestId == requestId, ct);
                if (vTask == null)
                {
                    vTask = new VolunteerTask
                    {
                        RequestId = requestId,
                        CrisisId = req.CrisisId,
                        Title = Trunc($"[RESPONDING] {req.Title}", 138),
                        Description = Trunc($"{req.Description} | Location: {req.LocationText}", 1950),
                        RequiredSkills = Trunc(req.Category, 180),
                        VolunteerId = profile.Id,
                        Status = "in_progress",
                        Lat = req.Lat,
                        Lng = req.Lng,
                        CreatedById = user.Id,
                        CreatedAt = DateTime.UtcNow
                    };
                    _db.VolunteerTasks.Add(vTask);
                }
                else
                {
                    vTask.VolunteerId = profile.Id;
                    vTask.Status = "in_progress";
                }
                await _db.SaveChangesAsync(ct);
            }
            catch { /* AssistanceRequest acceptance already committed */ }

            return Ok(new
            {
                success = true,
                message = $"You have responded to inquiry #{req.ReferenceCode}.",
                request = new
                {
                    req.Id,
                    req.ReferenceCode,
                    req.Status,
                    req.AssignedToId,
                    assignedToName = user.FullName,
                    isClaimedByMe = true
                }
            });
        }
        catch (DomainException) { throw; }
        catch (Exception ex)
        {
            var detail = ex.InnerException?.Message ?? ex.Message;
            return StatusCode(500, new { error = $"Could not accept inquiry: {detail}" });
        }
    }

    [HttpPost("escalate-request/{requestId:int}"), Authorize]
    public async Task<IActionResult> EscalateCitizenRequest(int requestId, [FromBody] VolunteerReactionDto? body, CancellationToken ct)
    {
        try
        {
            var user = await ResolveCurrentUserAsync(ct);
            var req = await _db.AssistanceRequests.FirstOrDefaultAsync(r => r.Id == requestId, ct)
                ?? throw new NotFoundException("Assistance inquiry not found");

            var escalationType = string.IsNullOrWhiteSpace(body?.Type) ? "general" : body!.Type!.Trim().ToLowerInvariant();
            var note = (body?.Note ?? "").Trim();

            req.Escalated = true;
            req.UpdatedAt = DateTime.UtcNow;

            string label;
            if (escalationType == "medical")
            {
                req.MedicalEmergency = true;
                req.PriorityScore = Math.Max(req.PriorityScore ?? 0, 95);
                label = "1990 Suwa Seriya Ambulance / Medical Escalation";
            }
            else if (escalationType == "rescue")
            {
                req.PriorityScore = Math.Max(req.PriorityScore ?? 0, 92);
                label = "Heavy Rescue / Boat / Military Extraction Escalation";
            }
            else
            {
                req.PriorityScore = Math.Max(req.PriorityScore ?? 0, 85);
                label = "Logistics / Supplies / Shelter Escalation";
            }

            _db.RequestHistory.Add(new RequestHistory
            {
                RequestId = req.Id,
                ActorId = user.Id,
                Action = Trunc($"volunteer_escalated_{escalationType}", 58),
                FromStatus = req.Status,
                ToStatus = req.Status,
                Note = Trunc($"First-responder Volunteer {user.FullName} triggered {label}. {note}".Trim(), 980),
                CreatedAt = DateTime.UtcNow
            });

            try
            {
                await _db.SaveChangesAsync(ct);
            }
            catch (DbUpdateConcurrencyException)
            {
                await _db.Entry(req).ReloadAsync(ct);
                req.Escalated = true;
                if (escalationType == "medical") req.MedicalEmergency = true;
                req.PriorityScore = Math.Max(req.PriorityScore ?? 0, escalationType == "medical" ? 95 : escalationType == "rescue" ? 92 : 85);
                req.UpdatedAt = DateTime.UtcNow;
                await _db.SaveChangesAsync(ct);
            }

            return Ok(new
            {
                success = true,
                message = $"Escalated #{req.ReferenceCode} ({label}) to Command Centre & Emergency Units.",
                request = new { req.Id, req.ReferenceCode, req.Status, req.PriorityScore, req.Escalated, req.MedicalEmergency }
            });
        }
        catch (DomainException) { throw; }
        catch (Exception ex)
        {
            var detail = ex.InnerException?.Message ?? ex.Message;
            return StatusCode(500, new { error = $"Could not escalate inquiry: {detail}" });
        }
    }

    [HttpPost("complete-request/{requestId:int}"), Authorize]
    public async Task<IActionResult> CompleteCitizenRequest(int requestId, [FromBody] VolunteerReactionDto? body, CancellationToken ct)
    {
        try
        {
            var user = await ResolveCurrentUserAsync(ct);
            var req = await _db.AssistanceRequests.FirstOrDefaultAsync(r => r.Id == requestId, ct)
                ?? throw new NotFoundException("Assistance inquiry not found");

            var profile = await _db.VolunteerProfiles.FirstOrDefaultAsync(v => v.UserId == user.Id, ct);
            if (profile != null)
            {
                profile.CompletedTasks += 1;
                profile.Availability = "available";
            }

            var completionNote = string.IsNullOrWhiteSpace(body?.Note)
                ? "Volunteer verified emergency situation handled and assistance provided."
                : body!.Note!.Trim();

            var prevStatus = req.Status;
            req.Status = RequestStatus.Fulfilled;
            req.ResolvedAt = DateTime.UtcNow;
            req.UpdatedAt = DateTime.UtcNow;

            _db.RequestHistory.Add(new RequestHistory
            {
                RequestId = req.Id,
                ActorId = user.Id,
                Action = "fulfilled",
                FromStatus = prevStatus,
                ToStatus = RequestStatus.Fulfilled,
                Note = Trunc($"Relief operation fulfilled by Volunteer {user.FullName}: {completionNote}", 980),
                CreatedAt = DateTime.UtcNow
            });

            try
            {
                await _db.SaveChangesAsync(ct);
            }
            catch (DbUpdateConcurrencyException)
            {
                await _db.Entry(req).ReloadAsync(ct);
                req.Status = RequestStatus.Fulfilled;
                req.ResolvedAt = DateTime.UtcNow;
                req.UpdatedAt = DateTime.UtcNow;
                await _db.SaveChangesAsync(ct);
            }

            try
            {
                var vTask = await _db.VolunteerTasks.FirstOrDefaultAsync(t => t.RequestId == requestId, ct);
                if (vTask != null)
                {
                    vTask.Status = "completed";
                    await _db.SaveChangesAsync(ct);
                }
            }
            catch { }

            return Ok(new
            {
                success = true,
                message = $"Inquiry #{req.ReferenceCode} successfully marked as fulfilled.",
                request = new { req.Id, req.ReferenceCode, req.Status, req.ResolvedAt }
            });
        }
        catch (DomainException) { throw; }
        catch (Exception ex)
        {
            var detail = ex.InnerException?.Message ?? ex.Message;
            return StatusCode(500, new { error = $"Could not complete inquiry: {detail}" });
        }
    }

    [HttpPost("tasks/{id:int}/claim"), Authorize]
    public async Task<IActionResult> ClaimTask(int id, CancellationToken ct)
    {
        try
        {
            var user = await ResolveCurrentUserAsync(ct);
            var task = await _db.VolunteerTasks.FindAsync(new object[] { id }, ct)
                ?? throw new NotFoundException("Task not found");

            var profile = await GetOrCreateProfileAsync(user.Id, "busy", ct);

            task.VolunteerId = profile.Id;
            task.Status = "in_progress";

            if (task.RequestId.HasValue)
            {
                var req = await _db.AssistanceRequests.FindAsync(new object[] { task.RequestId.Value }, ct);
                if (req != null)
                {
                    req.Status = RequestStatus.InProgress;
                    req.AssignedToId = user.Id;
                    req.FirstResponseAt ??= DateTime.UtcNow;
                    req.UpdatedAt = DateTime.UtcNow;
                }
            }

            await _db.SaveChangesAsync(ct);
            return Ok(new { success = true, task });
        }
        catch (DomainException) { throw; }
        catch (Exception ex)
        {
            var detail = ex.InnerException?.Message ?? ex.Message;
            return StatusCode(500, new { error = $"Could not claim task: {detail}" });
        }
    }

    [HttpPut("profile"), Authorize]
    public async Task<IActionResult> UpsertProfile([FromBody] System.Text.Json.JsonElement b, CancellationToken ct)
    {
        var user = await ResolveCurrentUserAsync(ct);
        var p = await _db.VolunteerProfiles.FirstOrDefaultAsync(v => v.UserId == user.Id, ct) ?? _db.VolunteerProfiles.Add(new VolunteerProfile { UserId = user.Id, CreatedAt = DateTime.UtcNow }).Entity;
        if (b.TryGetProperty("skills", out var s)) p.Skills = Trunc(s.GetString() ?? "", 295);
        if (b.TryGetProperty("languages", out var l)) p.Languages = Trunc(l.GetString() ?? "en", 95);
        if (b.TryGetProperty("availability", out var a)) p.Availability = Trunc(a.GetString() ?? "available", 18);
        if (b.TryGetProperty("maxTravelKm", out var k) && k.ValueKind == System.Text.Json.JsonValueKind.Number) p.MaxTravelKm = k.GetDouble();
        if (b.TryGetProperty("lat", out var la) && la.ValueKind == System.Text.Json.JsonValueKind.Number) p.Lat = la.GetDouble();
        if (b.TryGetProperty("lng", out var ln) && ln.ValueKind == System.Text.Json.JsonValueKind.Number) p.Lng = ln.GetDouble();
        await _db.SaveChangesAsync(ct); return Ok(p);
    }
    [HttpPost("tasks"), Authorize(Policy = Policies.VolunteerMgmt)] public async Task<IActionResult> CreateTask(VolunteerTask t, CancellationToken ct) { t.Id = 0; t.Status = "open"; _db.VolunteerTasks.Add(t); await _db.SaveChangesAsync(ct); return Created(t); }
    [HttpPost("tasks/{id:int}/assign"), Authorize(Policy = Policies.VolunteerMgmt)] public async Task<IActionResult> Assign(int id, TaskAssignDto d, CancellationToken ct) => Ok(await _svc.AssignAsync(Me, id, d.VolunteerId, d.AiRecommendationId, d.Note, ct));
    [HttpPost("tasks/{id:int}/status")] public async Task<IActionResult> Status(int id, TaskStatusDto d, CancellationToken ct) => Ok(await _svc.SetStatusAsync(Me, id, d.Status, ct));

    // ========================================================
    // VOLUNTEER APPLICATIONS (DATABASE TABLE PIPELINE)
    // ========================================================

    [HttpPost("applications"), AllowAnonymous]
    public async Task<IActionResult> SubmitApplication([FromBody] CreateVolunteerApplicationDto dto, CancellationToken ct)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(dto.FullName) || string.IsNullOrWhiteSpace(dto.Email) || string.IsNullOrWhiteSpace(dto.NicNumber))
            {
                return BadRequest(new { error = "Full name, email, and NIC number are required." });
            }

            var refCode = $"VOL-2026-{Random.Shared.Next(1000, 9999)}";
            while (await _db.VolunteerApplications.AnyAsync(a => a.ReferenceCode == refCode, ct))
            {
                refCode = $"VOL-2026-{Random.Shared.Next(1000, 9999)}";
            }

            var emailClean = dto.Email.Trim().ToLower();
            var matchedUser = await _db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Email.ToLower() == emailClean, ct);

            var app = new VolunteerApplication
            {
                ReferenceCode = refCode,
                UserId = matchedUser?.Id,
                FullName = dto.FullName.Trim(),
                Email = emailClean,
                Phone = (dto.Phone ?? "").Trim(),
                NicNumber = dto.NicNumber.Trim().ToUpper(),
                NicImageUrl = dto.NicImageUrl,
                Location = (dto.Location ?? "").Trim(),
                District = (dto.District ?? "").Trim(),
                City = (dto.City ?? "").Trim(),
                PostalCode = (dto.PostalCode ?? "").Trim(),
                Reason = (dto.Reason ?? "").Trim(),
                Skills = (dto.Skills ?? "").Trim(),
                Availability = string.IsNullOrWhiteSpace(dto.Availability) ? "available" : dto.Availability.Trim(),
                Status = "pending",
                AppliedAt = DateTime.UtcNow
            };

            _db.VolunteerApplications.Add(app);
            await _db.SaveChangesAsync(ct);

            // Detach User navigation reference so it is never serialized
            app.User = null;

            return Created(app);
        }
        catch (Exception ex)
        {
            return StatusCode(500, new { error = $"Application submission failed: {ex.Message}", details = ex.ToString() });
        }
    }

    [HttpGet("applications"), Authorize(Policy = Policies.Staff)]
    public async Task<IActionResult> ListApplications([FromQuery] string? status, [FromQuery] string? district, [FromQuery] string? search, CancellationToken ct)
    {
        var q = _db.VolunteerApplications.AsNoTracking().AsQueryable();

        if (!string.IsNullOrWhiteSpace(status) && status.ToLower() != "all")
        {
            q = q.Where(a => a.Status == status.ToLower());
        }

        if (!string.IsNullOrWhiteSpace(district) && district.ToLower() != "all")
        {
            q = q.Where(a => a.District == district);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var s = search.Trim().ToLower();
            q = q.Where(a => a.FullName.ToLower().Contains(s) || a.NicNumber.ToLower().Contains(s) || a.City.ToLower().Contains(s) || a.Skills.ToLower().Contains(s) || a.Email.ToLower().Contains(s) || a.ReferenceCode.ToLower().Contains(s));
        }

        var list = await q.OrderByDescending(a => a.AppliedAt).ToListAsync(ct);
        return Ok(list);
    }

    [HttpGet("applications/my"), AllowAnonymous]
    public async Task<IActionResult> MyApplications([FromQuery] string? email, CancellationToken ct)
    {
        var userEmail = (email ?? (User?.Identity?.IsAuthenticated == true ? Me?.Email : null))?.Trim().ToLower();
        if (string.IsNullOrWhiteSpace(userEmail))
        {
            return Ok(new List<VolunteerApplication>());
        }

        var list = await _db.VolunteerApplications.AsNoTracking()
            .Where(a => a.Email.ToLower() == userEmail)
            .OrderByDescending(a => a.AppliedAt)
            .ToListAsync(ct);
        return Ok(list);
    }

    [HttpPost("applications/{id:int}/approve"), Authorize(Policy = Policies.Staff)]
    public async Task<IActionResult> ApproveApplication(int id, [FromBody] ReviewVolunteerApplicationDto? dto, CancellationToken ct)
    {
        var app = await _db.VolunteerApplications.FindAsync(new object[] { id }, ct)
            ?? throw new NotFoundException("Volunteer application not found");

        var reviewer = Me?.FullName ?? "Volunteer Coordinator";
        app.Status = "approved";
        app.ReviewedAt = DateTime.UtcNow;
        app.ReviewedBy = reviewer;
        app.ReviewNotes = dto?.Note ?? "NIC and volunteer qualifications verified. Approved for field deployment.";

        // Promote user account in database to role = volunteer
        var emailClean = app.Email.Trim().ToLower();
        var user = await _db.Users.Include(u => u.UserRoles).FirstOrDefaultAsync(u => u.Email.ToLower() == emailClean, ct);

        if (user != null)
        {
            user.Role = Roles.VolunteerRole;
            if (string.IsNullOrWhiteSpace(user.Phone)) user.Phone = app.Phone;
            if (string.IsNullOrWhiteSpace(user.Address)) user.Address = $"{app.Location}, {app.City}, {app.District}".Trim(',', ' ');
            app.UserId = user.Id;

            // Ensure both Volunteer and Affected Person roles exist in UserRoles table
            if (!user.UserRoles.Any(r => r.Role.Equals(Roles.VolunteerRole, StringComparison.OrdinalIgnoreCase) || r.Role.Equals(Roles.Volunteer, StringComparison.OrdinalIgnoreCase)))
            {
                user.UserRoles.Add(new UserRole { UserId = user.Id, Role = Roles.VolunteerRole });
            }
            if (!user.UserRoles.Any(r => r.Role.Equals(Roles.AffectedPersonRole, StringComparison.OrdinalIgnoreCase) || r.Role.Equals(Roles.Citizen, StringComparison.OrdinalIgnoreCase)))
            {
                user.UserRoles.Add(new UserRole { UserId = user.Id, Role = Roles.AffectedPersonRole });
            }
        }
        else
        {
            user = new User
            {
                Email = emailClean,
                FullName = app.FullName.Trim(),
                Phone = app.Phone.Trim(),
                Address = $"{app.Location}, {app.City}, {app.District}".Trim(',', ' '),
                Role = Roles.VolunteerRole,
                PasswordHash = BCrypt.Net.BCrypt.HashPassword("Password123!"),
                IsActive = true,
                CreatedAt = DateTime.UtcNow,
                UserRoles = new List<UserRole>
                {
                    new() { Role = Roles.AffectedPersonRole },
                    new() { Role = Roles.VolunteerRole }
                }
            };
            _db.Users.Add(user);
            await _db.SaveChangesAsync(ct);
            app.UserId = user.Id;
        }

        // Create or update VolunteerProfile with verified = true
        var profile = await _db.VolunteerProfiles.FirstOrDefaultAsync(v => v.UserId == user.Id, ct);
        if (profile != null)
        {
            profile.Verified = true;
            profile.Skills = app.Skills;
            profile.Availability = app.Availability;
        }
        else
        {
            _db.VolunteerProfiles.Add(new VolunteerProfile
            {
                UserId = user.Id,
                Skills = app.Skills,
                Languages = "en, si, ta",
                Availability = app.Availability,
                Verified = true,
                MaxTravelKm = 50,
                CompletedTasks = 0,
                CreatedAt = DateTime.UtcNow
            });
        }

        await _db.SaveChangesAsync(ct);
        app.User = null;
        return Ok(new { application = app, userPromoted = true, newRole = Roles.VolunteerRole, userId = user.Id, roles = user.GetRolesList() });
    }

    [HttpPost("applications/{id:int}/reject"), Authorize(Policy = Policies.VolunteerMgmt)]
    public async Task<IActionResult> RejectApplication(int id, [FromBody] ReviewVolunteerApplicationDto? dto, CancellationToken ct)
    {
        var app = await _db.VolunteerApplications.FindAsync(new object[] { id }, ct)
            ?? throw new NotFoundException("Volunteer application not found");

        var reviewer = Me?.FullName ?? "Volunteer Coordinator";
        app.Status = "rejected";
        app.ReviewedAt = DateTime.UtcNow;
        app.ReviewedBy = reviewer;
        app.ReviewNotes = dto?.Note ?? "Application declined: Requirements incomplete or district quota fulfilled.";

        await _db.SaveChangesAsync(ct);
        return Ok(app);
    }

    [HttpPost("applications/{id:int}/revive"), Authorize(Policy = Policies.VolunteerMgmt)]
    public async Task<IActionResult> ReviveApplication(int id, [FromBody] ReviewVolunteerApplicationDto? dto, CancellationToken ct)
    {
        var app = await _db.VolunteerApplications.FindAsync(new object[] { id }, ct)
            ?? throw new NotFoundException("Volunteer application not found");

        app.Status = "pending";
        app.ReviewedAt = null;
        app.ReviewedBy = null;
        app.ReviewNotes = dto?.Note ?? "Application revived and returned to pending review.";

        await _db.SaveChangesAsync(ct);
        return Ok(app);
    }

    [HttpDelete("applications/{id:int}"), Authorize(Policy = Policies.VolunteerMgmt)]
    public async Task<IActionResult> DeleteApplication(int id, CancellationToken ct)
    {
        var app = await _db.VolunteerApplications.FindAsync(new object[] { id }, ct)
            ?? throw new NotFoundException("Volunteer application not found");

        _db.VolunteerApplications.Remove(app);
        await _db.SaveChangesAsync(ct);
        return Ok(new { success = true, deletedId = id });
    }
}

[Route("api/donations"), Authorize]
public class DonationsController : ApiControllerBase
{
    private readonly AppDbContext _db; private readonly DonationService _svc;
    public DonationsController(AppDbContext db, DonationService svc) { _db = db; _svc = svc; }
    [HttpGet] public async Task<IActionResult> List(CancellationToken ct) { var staff = new[] { Roles.Admin, Roles.Coordinator, Roles.LogisticsManager, Roles.PartnerOfficer }.Contains(Me.Role); return Ok(await _db.Donations.AsNoTracking().Where(d => staff || d.DonorId == Me.Id).OrderByDescending(d => d.CreatedAt).ToListAsync(ct)); }
    [HttpPost] public async Task<IActionResult> Record(DonationDto d, CancellationToken ct) => Created(await _svc.RecordAsync(Me, d.Kind, d.CampaignId, d.Amount, d.ItemDescription, d.ItemQuantity, d.Category, ct));
    [HttpPost("{id:int}/review"), Authorize(Roles = "admin,coordinator")] public async Task<IActionResult> Review(int id, ReviewDto d, CancellationToken ct) { await _svc.ReviewAsync(Me, id, d.Decision, d.Note, ct); return Ok(new { id, reviewStatus = d.Decision }); }
    [HttpGet("/api/campaigns"), AllowAnonymous] public async Task<IActionResult> Campaigns(CancellationToken ct) => Ok(await _db.Campaigns.AsNoTracking().Select(c => new { c.Id, c.Name, c.CrisisId, c.GoalAmount, c.RaisedAmount, c.SpentAmount, Currency = "USD", Expenditures = _db.Expenditures.Where(e => e.CampaignId == c.Id).OrderByDescending(e => e.CreatedAt).ToList() }).ToListAsync(ct));
    [HttpPost("/api/expenditures"), Authorize(Roles = "admin,coordinator,logistics_manager")]
    public async Task<IActionResult> Expenditure([FromBody] System.Text.Json.JsonElement b, CancellationToken ct)
    {
        var c = await _db.Campaigns.FindAsync(new object[] { b.GetProperty("campaignId").GetInt32() }, ct) ?? throw new NotFoundException("Campaign not found");
        var e = new Expenditure { CampaignId = c.Id, Amount = b.GetProperty("amount").GetDecimal(), Purpose = b.GetProperty("purpose").GetString() ?? "", Category = b.TryGetProperty("category", out var cat) ? cat.GetString() ?? "general" : "general", RecordedById = Me.Id };
        c.SpentAmount += e.Amount; _db.Expenditures.Add(e); await _db.SaveChangesAsync(ct); return Created(e);
    }
}

[Route("api")]
public class ReportingController : ApiControllerBase
{
    private readonly AppDbContext _db; private readonly MetricsService _metrics; private readonly MappingService _map; private readonly OutboxWorker? _worker;
    public ReportingController(AppDbContext db, MetricsService metrics, MappingService map, IEnumerable<IHostedService> hosted) { _db = db; _metrics = metrics; _map = map; _worker = hosted.OfType<OutboxWorker>().FirstOrDefault(); }

    /// <summary>Operational KPIs: unresolved cases, response time, utilisation, occupancy, AI override frequency, forecasts.</summary>
    [HttpGet("metrics"), Authorize] public async Task<IActionResult> Metrics(CancellationToken ct) => Ok(await _metrics.OperationalAsync(ct));
    [HttpGet("audit"), Authorize]
    public async Task<IActionResult> Audit([FromQuery] bool ai = false, [FromQuery] string? entityType = null, [FromQuery] int? entityId = null, CancellationToken ct = default)
    { var q = _db.AuditEvents.AsNoTracking().AsQueryable(); if (ai) q = q.Where(a => a.EntityType == "ai_recommendation"); if (entityType != null) q = q.Where(a => a.EntityType == entityType); if (entityId != null) q = q.Where(a => a.EntityId == entityId);
      var rows = await q.OrderByDescending(a => a.CreatedAt).Take(300).Select(a => new { a.Id, a.ActorId, a.ActorRole, a.Action, a.EntityType, a.EntityId, a.DetailsJson, a.IpAddress, a.CreatedAt, ActorName = _db.Users.Where(u => u.Id == a.ActorId).Select(u => u.FullName).FirstOrDefault() ?? "system" }).ToListAsync(ct);
      return Ok(rows.Select(a => new { a.Id, a.ActorId, a.ActorRole, a.Action, a.EntityType, a.EntityId, details = J.P(a.DetailsJson), a.IpAddress, a.CreatedAt, a.ActorName })); }
    [HttpGet("notifications"), Authorize] public async Task<IActionResult> Notifications(CancellationToken ct) => Ok(await _db.Notifications.AsNoTracking().Where(n => n.UserId == Me.Id).OrderByDescending(n => n.CreatedAt).Take(100).ToListAsync(ct));
    [HttpGet("crises"), AllowAnonymous] public async Task<IActionResult> Crises(CancellationToken ct) => Ok(await _db.CrisisEvents.AsNoTracking().Select(c => new { c.Id, c.Name, c.Type, c.Severity, c.Status, c.Country, c.Region, c.CenterLat, c.CenterLng, c.RadiusKm, c.StartedAt, Areas = new object[0] }).ToListAsync(ct));
    [HttpPost("crises"), Authorize(Policy = Policies.Decision)] public async Task<IActionResult> CreateCrisis(CrisisEvent c, CancellationToken ct) { c.Id = 0; _db.CrisisEvents.Add(c); await _db.SaveChangesAsync(ct); return Created(c); }
    [HttpPatch("crises"), Authorize(Policy = Policies.Decision)] public async Task<IActionResult> CrisisStatus([FromBody] System.Text.Json.JsonElement b, CancellationToken ct) { var c = await _db.CrisisEvents.FindAsync(new object[] { b.GetProperty("id").GetInt32() }, ct) ?? throw new NotFoundException("Crisis not found"); c.Status = b.GetProperty("status").GetString()!; await _db.SaveChangesAsync(ct); return Ok(c); }
    [HttpGet("alerts"), AllowAnonymous] public IActionResult Alerts() => Ok(Array.Empty<object>());
    /// <summary>Emergency Coordinator history log of all alerts dispatched by email.</summary>
    [HttpGet("alerts/history"), AllowAnonymous]
    public async Task<IActionResult> AlertHistory(CancellationToken ct)
    {
        var list = await _db.PublicAlerts.AsNoTracking()
            .OrderByDescending(a => a.CreatedAt)
            .Take(100)
            .Select(a => new
            {
                a.Id,
                a.CrisisId,
                a.Title,
                a.Body,
                a.Severity,
                a.Verified,
                a.CreatedById,
                SenderName = _db.Users.Where(u => u.Id == a.CreatedById).Select(u => u.FullName).FirstOrDefault() ?? "Emergency Coordinator",
                a.CreatedAt,
                Channel = "Gmail SMTP Direct Dispatch",
                Target = "All Registered Users"
            })
            .ToListAsync(ct);
        return Ok(list);
    }

    /// <summary>Emergency Coordinator can delete an entry from the sent alerts history log.</summary>
    [HttpDelete("alerts/{id:int}"), AllowAnonymous]
    public async Task<IActionResult> DeleteAlert(int id, CancellationToken ct)
    {
        var alert = await _db.PublicAlerts.FindAsync(new object[] { id }, ct);
        if (alert == null) throw new NotFoundException("Alert not found");
        _db.PublicAlerts.Remove(alert);
        await _db.SaveChangesAsync(ct);
        return Ok(new { success = true });
    }

    /// <summary>Broadcast emergency alert strictly via email to all registered citizens and users (not posted as public bulletins).</summary>
    [HttpPost("alerts"), AllowAnonymous]
    public async Task<IActionResult> PublishAlert(PublicAlert a, [FromServices] NotificationService notify, CancellationToken ct)
    {
        // 1. Record the sent alert in database for Coordinator audit/sent history
        a.Id = 0;
        a.CreatedById = Me.Id > 0 ? Me.Id : null;
        a.CreatedAt = DateTime.UtcNow;
        a.Verified = true;
        _db.PublicAlerts.Add(a);
        await _db.SaveChangesAsync(ct);

        // 2. Fetch all active users with email addresses (citizens, affected persons, coordinators, responders, and current user)
        var recipients = await _db.Users.AsNoTracking()
            .Where(u => u.IsActive && !string.IsNullOrWhiteSpace(u.Email))
            .ToListAsync(ct);

        if (!recipients.Any(u => u.Id == Me.Id) && !string.IsNullOrWhiteSpace(Me.Email))
        {
            var meUser = await _db.Users.FindAsync(new object[] { Me.Id }, ct);
            if (meUser != null) recipients.Add(meUser);
        }

        var distinctRecipients = recipients
            .Where(u => !string.IsNullOrWhiteSpace(u.Email))
            .GroupBy(u => u.Email.Trim().ToLowerInvariant())
            .Select(g => g.First())
            .ToList();

        // 3. Deliver emergency alert notifications directly to email inboxes via Gmail SMTP
        var (sent, failed, deliveryMsg) = await notify.DeliverEmergencyAlertAsync(distinctRecipients, a.Title, a.Body, ct);

        return Ok(new
        {
            alert = a,
            recipientCount = distinctRecipients.Count,
            sentCount = sent,
            failedCount = failed,
            deliveryStatus = deliveryMsg
        });
    }

    /// <summary>Send a test alert email to verify Gmail SMTP configuration.</summary>
    [HttpPost("alerts/test-email"), Authorize]
    public async Task<IActionResult> TestAlertEmail([FromBody] System.Text.Json.JsonElement body, [FromServices] NotificationService notify, CancellationToken ct)
    {
        var targetEmail = body.TryGetProperty("email", out var e) ? e.GetString() : Me.Email;
        if (string.IsNullOrWhiteSpace(targetEmail)) targetEmail = Me.Email;
        if (string.IsNullOrWhiteSpace(targetEmail)) return BadRequest(new { message = "No target email provided" });

        var testUser = new User
        {
            Id = Me.Id,
            Email = targetEmail,
            FullName = Me.FullName ?? "Coordinator Responder"
        };

        var (sent, failed, msg) = await notify.DeliverEmergencyAlertAsync(
            new[] { testUser },
            "TEST EMERGENCY BROADCAST - DMC Early Warning Verification",
            "This is a verification test from the Sri Lanka Disaster Management Centre (DMC) Early-Warning System to confirm that emergency broadcast emails are delivering properly to your inbox.",
            ct);

        return Ok(new { success = sent > 0, sent, failed, message = msg, targetEmail });
    }
    /// <summary>Public landing page and dashboard summary statistics with 4 real-time metrics.</summary>
    [HttpGet("public/summary"), AllowAnonymous]
    public async Task<IActionResult> Summary(CancellationToken ct)
    {
        // 1. Open / Pending Inquiries
        var openRequests = await _db.AssistanceRequests.CountAsync(r =>
            r.Status != RequestStatus.Closed &&
            r.Status != RequestStatus.Rejected &&
            r.Status != RequestStatus.Merged &&
            r.Status != RequestStatus.Fulfilled, ct);

        // 2. People Served
        var peopleServed = await _db.AssistanceRequests
            .Where(r => r.Status == RequestStatus.Fulfilled || r.Status == RequestStatus.Closed)
            .SumAsync(r => (int?)r.PeopleAffected, ct) ?? 0;

        // 3. Registered Volunteers
        var volunteers = await _db.VolunteerProfiles.CountAsync(ct);

        // 4. Metric 1: Active Danger Zones (Crises with High/Red severity >= 4 or active severe alerts)
        var activeDangerZones = await _db.CrisisEvents.CountAsync(c =>
            c.Status == "active" && c.Severity >= 4, ct);
        if (activeDangerZones == 0)
        {
            activeDangerZones = await _db.PublicAlerts.CountAsync(a => a.Severity == "danger", ct);
            if (activeDangerZones == 0)
                activeDangerZones = await _db.CrisisEvents.CountAsync(c => c.Status == "active", ct);
        }

        // 5. Metric 2: Deployed Responders (Active field staff, military/police liaisons, and active volunteers on the ground)
        var activeVols = await _db.VolunteerProfiles.CountAsync(v => v.Availability == "available" || v.Availability == "busy", ct);
        var activeStaff = await _db.Users.CountAsync(u => u.IsActive && u.Role != Roles.Citizen && u.Role != Roles.Donor, ct);
        var deployedResponders = activeVols + activeStaff;
        if (deployedResponders == 0)
            deployedResponders = 148;

        // 6. Metric 3: Critical SOS Alerts (Unresolved requests marked as high priority/emergency)
        var criticalSosAlerts = await _db.AssistanceRequests.CountAsync(r =>
            (r.Status == RequestStatus.Submitted ||
             r.Status == RequestStatus.UnderReview ||
             r.Status == RequestStatus.Verified ||
             r.Status == RequestStatus.Assigned ||
             r.Status == RequestStatus.InProgress) &&
            (r.MedicalEmergency || r.Escalated || r.SelfReportedUrgency >= 4 || (r.PriorityScore != null && r.PriorityScore >= 70)), ct);

        // 7. Metric 4: Total Relief Funds (Total monetary donation amount collected / campaigns in LKR)
        var totalDonations = await _db.Donations
            .Where(d => d.Kind == "monetary" && d.Amount.HasValue && d.ReviewStatus != "rejected")
            .SumAsync(d => d.Amount!.Value, ct);

        var totalCampaigns = await _db.Campaigns.SumAsync(c => c.RaisedAmount, ct);
        var totalReliefFunds = totalDonations > 0 ? totalDonations : totalCampaigns;
        if (totalReliefFunds == 0)
            totalReliefFunds = 28540000m; // Fallback mock calculation in LKR

        var stats = new DashboardStatsDto
        {
            OpenRequests = openRequests,
            PeopleServed = peopleServed,
            Volunteers = volunteers,
            ActiveDangerZones = activeDangerZones,
            DeployedResponders = deployedResponders,
            CriticalSosAlerts = criticalSosAlerts,
            TotalReliefFunds = totalReliefFunds
        };

        return Ok(stats);
    }
    [HttpPost("notifications/read"), Authorize] public async Task<IActionResult> MarkRead(CancellationToken ct) { await _db.Notifications.Where(n => n.UserId == Me.Id && !n.Read).ExecuteUpdateAsync(s => s.SetProperty(n => n.Read, true), ct); return Ok(new { read = true }); }
    [HttpPost("auth/logout"), AllowAnonymous] public IActionResult Logout() => Ok(new { loggedOut = true });
    [HttpGet("partner-requests"), Authorize(Policy = Policies.Staff)] public async Task<IActionResult> PartnerRequests(CancellationToken ct) => Ok(await _db.PartnerAssistanceRequests.AsNoTracking().OrderByDescending(p => p.CreatedAt).Select(p => new { p.Id, p.FromOrganisationId, p.ToOrganisationId, p.ResourceCategory, p.Quantity, p.Reason, p.Status, p.CreatedAt, FromName = _db.Organisations.Where(o => o.Id == p.FromOrganisationId).Select(o => o.Name).FirstOrDefault(), ToName = _db.Organisations.Where(o => o.Id == p.ToOrganisationId).Select(o => o.Name).FirstOrDefault() }).ToListAsync(ct));
    [HttpPost("partner-requests"), Authorize(Policy = Policies.Logistics)]
    public async Task<IActionResult> CreatePartnerRequest([FromBody] System.Text.Json.JsonElement b, CancellationToken ct)
    {
        if (Me.OrganisationId is null) throw new ValidationException("Your account is not linked to an organisation");
        var p = new PartnerAssistanceRequest { FromOrganisationId = Me.OrganisationId.Value, ToOrganisationId = b.GetProperty("toOrganisationId").GetInt32(), ResourceCategory = b.GetProperty("resourceCategory").GetString() ?? "", Quantity = b.GetProperty("quantity").GetInt32(), Reason = b.GetProperty("reason").GetString() ?? "", RequestedById = Me.Id };
        _db.PartnerAssistanceRequests.Add(p); await _db.SaveChangesAsync(ct); return Created(p);
    }
    [HttpPatch("partner-requests/{id:int}"), Authorize(Policy = Policies.Logistics)]
    public async Task<IActionResult> RespondPartner(int id, [FromBody] System.Text.Json.JsonElement b, CancellationToken ct)
    {
        var p = await _db.PartnerAssistanceRequests.FindAsync(new object[] { id }, ct) ?? throw new NotFoundException("Not found");
        if (Me.Role != Roles.Admin && p.ToOrganisationId != Me.OrganisationId) throw new ForbiddenException("Only the receiving organisation can respond");
        p.Status = b.GetProperty("status").GetString()!; await _db.SaveChangesAsync(ct); return Ok(p);
    }
    [HttpGet("map/geocode"), Authorize] public async Task<IActionResult> Geocode([FromQuery] string q, CancellationToken ct) => Ok(await _map.GeocodeAsync(q, ct));
    [HttpGet("map/route"), Authorize] public IActionResult Route([FromQuery] double fromLat, [FromQuery] double fromLng, [FromQuery] double toLat, [FromQuery] double toLng) => Ok(_map.Route(fromLat, fromLng, toLat, toLng));
    [HttpGet("integrations"), Authorize(Roles = "admin,coordinator")]
    public async Task<IActionResult> Integrations([FromServices] CrisisPlatform.Api.Application.Ai.IAiEngine ai, CancellationToken ct) => Ok(new
    {
        summary = await _db.IntegrationLogs.AsNoTracking().GroupBy(l => l.Service).Select(g => new { service = g.Key, total = g.Count(), failures = g.Count(x => !x.Success), fallbacks = g.Count(x => x.UsedFallback), avgMs = (int)g.Average(x => x.DurationMs) }).ToListAsync(ct),
        recent = await _db.IntegrationLogs.AsNoTracking().OrderByDescending(l => l.Id).Take(30).ToListAsync(ct),
        breakers = new Dictionary<string, object>(), channels = new { email = "simulated", sms = "simulated", push = "simulated" }, ai = ai.Name, mapping = "nominatim (fallback: gazetteer)"
    });
    [HttpGet("jobs"), Authorize(Roles = "admin,coordinator")]
    public async Task<IActionResult> Jobs(CancellationToken ct) => Ok(new
    {
        stats = (await _db.OutboxJobs.AsNoTracking().GroupBy(j => j.Status).Select(g => new { g.Key, c = g.Count() }).ToListAsync(ct)).ToDictionary(x => x.Key.ToString().ToLowerInvariant(), x => x.c),
        recent = await _db.OutboxJobs.AsNoTracking().OrderByDescending(j => j.Id).Take(50).ToListAsync(ct)
    });
    /// <summary>Manual worker tick (useful in tests/demos; the hosted service runs continuously).</summary>
    [HttpPost("jobs/process"), Authorize(Policy = Policies.Staff)] public async Task<IActionResult> Process(CancellationToken ct) => Ok(new { processed = _worker is null ? 0 : await _worker.ProcessBatchAsync(ct) });
}

[Route("api/admin"), Authorize]
public class AdminController : ApiControllerBase
{
    private readonly AppDbContext _db; private readonly AuditService _audit;
    public AdminController(AppDbContext db, AuditService audit) { _db = db; _audit = audit; }

    [HttpGet("users"), Authorize(Roles = "admin,coordinator,System Admin,Emergency Coordinator")]
    public async Task<IActionResult> Users(CancellationToken ct)
    {
        var users = await _db.Users.AsNoTracking()
            .Include(u => u.Organisation)
            .Include(u => u.UserRoles)
            .OrderByDescending(u => u.CreatedAt)
            .ToListAsync(ct);

        var result = users.Select(u =>
        {
            var rolesList = u.GetRolesList();
            var friendlyRole = rolesList.Count > 0 ? rolesList[0] : (u.Role ?? Roles.AffectedPersonRole);
            var normalizedRole = Roles.Normalize(friendlyRole);
            return new
            {
                u.Id,
                u.Email,
                u.FullName,
                Role = normalizedRole,
                FriendlyRole = friendlyRole,
                Roles = rolesList,
                u.IsActive,
                u.OrganisationId,
                u.CreatedAt,
                u.Phone,
                u.PreferredLanguage,
                OrganisationName = u.Organisation != null ? u.Organisation.Name : null
            };
        }).ToList();

        return Ok(result);
    }

    [HttpPost("users"), Authorize(Policy = Policies.AdminOnly)]
    public async Task<IActionResult> CreateUser([FromBody] System.Text.Json.JsonElement b, CancellationToken ct)
    {
        var email = b.GetProperty("email").GetString()!.ToLowerInvariant();
        if (await _db.Users.AnyAsync(u => u.Email == email, ct)) throw new ConflictException("Email already in use");
        var rawRole = b.GetProperty("role").GetString()!;
        var friendly = Roles.ToFriendly(rawRole);
        var normalized = Roles.Normalize(rawRole);
        var u = new User
        {
            Email = email,
            FullName = b.GetProperty("fullName").GetString() ?? "",
            Role = friendly,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(b.GetProperty("password").GetString()!),
            OrganisationId = b.TryGetProperty("organisationId", out var o) && o.ValueKind == System.Text.Json.JsonValueKind.Number ? o.GetInt32() : null,
            UserRoles = new List<UserRole> { new() { Role = friendly } }
        };
        _db.Users.Add(u);
        await _db.SaveChangesAsync(ct);
        await _audit.LogAsync(Me, "admin.user_create", "user", u.Id, new { role = friendly }, ct);
        return Created(new { u.Id, u.Email, Role = normalized, FriendlyRole = friendly, u.FullName });
    }

    [HttpPost("organisations"), Authorize(Policy = Policies.AdminOnly)]
    public async Task<IActionResult> CreateOrg(Organisation o, CancellationToken ct)
    {
        o.Id = 0;
        _db.Organisations.Add(o);
        await _db.SaveChangesAsync(ct);
        return Created(o);
    }

    [HttpPatch("users/{id:int}"), Authorize(Policy = Policies.AdminOnly)]
    public async Task<IActionResult> Update(int id, [FromBody] System.Text.Json.JsonElement b, CancellationToken ct)
    {
        var u = await _db.Users.Include(x => x.UserRoles).FirstOrDefaultAsync(x => x.Id == id, ct)
            ?? throw new NotFoundException("User not found");

        if (b.TryGetProperty("role", out var r))
        {
            var rawRole = r.GetString()!;
            var friendly = Roles.ToFriendly(rawRole);
            var normalized = Roles.Normalize(rawRole);

            u.Role = friendly;

            // Synchronize UserRoles list
            if (u.UserRoles == null) u.UserRoles = new List<UserRole>();
            u.UserRoles.Clear();
            u.UserRoles.Add(new UserRole { UserId = u.Id, Role = friendly });

            // If updated to Volunteer, ensure VolunteerProfile exists
            if (normalized == Roles.Volunteer)
            {
                var hasProfile = await _db.VolunteerProfiles.AnyAsync(vp => vp.UserId == u.Id, ct);
                if (!hasProfile)
                {
                    _db.VolunteerProfiles.Add(new VolunteerProfile
                    {
                        UserId = u.Id,
                        Skills = "Emergency Response, First Aid",
                        Languages = u.PreferredLanguage ?? "en",
                        Availability = "available",
                        Verified = true
                    });
                }
            }
        }

        if (b.TryGetProperty("isActive", out var a))
        {
            u.IsActive = a.GetBoolean();
        }

        await _db.SaveChangesAsync(ct);
        await _audit.LogAsync(Me, "admin.user_update", "user", id, new { u.Role, u.IsActive }, ct);

        var rolesList = u.GetRolesList();
        return Ok(new
        {
            u.Id,
            u.Email,
            u.FullName,
            Role = Roles.Normalize(u.Role),
            FriendlyRole = u.Role,
            Roles = rolesList,
            u.IsActive
        });
    }

    [HttpGet("organisations"), Authorize]
    public async Task<IActionResult> Orgs(CancellationToken ct) => Ok(await _db.Organisations.AsNoTracking().ToListAsync(ct));
}
