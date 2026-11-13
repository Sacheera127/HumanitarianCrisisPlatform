using CrisisManagement.Api.Data;
using CrisisManagement.Api.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CrisisManagement.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CrisesController : ControllerBase
{
    private readonly AppDbContext _db;
    public CrisesController(AppDbContext db) => _db = db;

    [HttpGet]
    public async Task<ActionResult<IEnumerable<Crisis>>> GetAll([FromQuery] string? status)
    {
        var query = _db.Crises.AsNoTracking().AsQueryable();
        if (!string.IsNullOrEmpty(status))
            query = query.Where(c => c.Status == status);

        return await query.OrderByDescending(c => c.StartDate).ToListAsync();
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<Crisis>> GetById(int id)
    {
        var crisis = await _db.Crises
            .AsNoTracking()
            .FirstOrDefaultAsync(c => c.Id == id);

        return crisis is null ? NotFound() : Ok(crisis);
    }
}

