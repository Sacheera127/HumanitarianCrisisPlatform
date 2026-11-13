using CrisisManagement.Api.Data;
using CrisisManagement.Api.DTOs;
using CrisisManagement.Api.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CrisisManagement.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AssistanceRequestsController : ControllerBase
{
    private readonly AppDbContext _db;
    public AssistanceRequestsController(AppDbContext db) => _db = db;

    [HttpGet]
    public async Task<ActionResult<IEnumerable<AssistanceRequest>>> GetAll([FromQuery] string? status, [FromQuery] int? crisisId)
    {
        var query = _db.AssistanceRequests
            .AsNoTracking()
            .AsQueryable();

        if (!string.IsNullOrEmpty(status))
            query = query.Where(r => r.Status == status);

        if (crisisId.HasValue)
            query = query.Where(r => r.CrisisId == crisisId.Value);

        return await query.OrderByDescending(r => r.CreatedAt).ToListAsync();
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<AssistanceRequest>> GetById(int id)
    {
        var item = await _db.AssistanceRequests
            .AsNoTracking()
            .FirstOrDefaultAsync(r => r.Id == id);

        return item is null ? NotFound() : Ok(item);
    }

    [HttpPost]
    public async Task<ActionResult<AssistanceRequest>> Create(CreateAssistanceRequestDto dto)
    {
        var entity = new AssistanceRequest
        {
            Title = dto.Title,
            Description = dto.Description,
            UrgencyLevel = dto.UrgencyLevel,
            Category = string.IsNullOrWhiteSpace(dto.Category) ? "General" : dto.Category,
            RequesterName = dto.RequesterName ?? string.Empty,
            RequesterPhone = dto.RequesterPhone ?? string.Empty,
            PeopleCount = dto.PeopleCount.GetValueOrDefault(1),
            Address = dto.Address ?? string.Empty,
            Latitude = dto.Latitude,
            Longitude = dto.Longitude,
            CrisisId = dto.CrisisId,
            Status = "Pending",
            CreatedAt = DateTime.UtcNow
        };
        _db.AssistanceRequests.Add(entity);
        await _db.SaveChangesAsync();
        return CreatedAtAction(nameof(GetById), new { id = entity.Id }, entity);
    }

    [HttpPatch("{id:int}/status")]
    public async Task<IActionResult> UpdateStatus(int id, [FromBody] UpdateStatusDto dto)
    {
        var request = await _db.AssistanceRequests.FindAsync(id);
        if (request is null) return NotFound();

        request.Status = dto.Status;
        if (dto.AssignedResponderId.HasValue)
            request.AssignedResponderId = dto.AssignedResponderId;
        request.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        return NoContent();
    }
}

public record UpdateStatusDto(string Status, int? AssignedResponderId = null);
