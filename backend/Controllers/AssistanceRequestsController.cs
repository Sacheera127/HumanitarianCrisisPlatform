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
    public async Task<ActionResult<IEnumerable<AssistanceRequest>>> GetAll() =>
        await _db.AssistanceRequests.OrderByDescending(r => r.CreatedAt).ToListAsync();

    [HttpPost]
    public async Task<ActionResult<AssistanceRequest>> Create(CreateAssistanceRequestDto dto)
    {
        var entity = new AssistanceRequest
        {
            Title = dto.Title,
            Description = dto.Description,
            UrgencyLevel = dto.UrgencyLevel
        };
        _db.AssistanceRequests.Add(entity);
        await _db.SaveChangesAsync();
        return CreatedAtAction(nameof(GetAll), new { id = entity.Id }, entity);
    }
}
