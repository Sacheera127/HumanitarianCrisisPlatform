using CrisisManagement.Api.Data;
using CrisisManagement.Api.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CrisisManagement.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class SheltersController : ControllerBase
{
    private readonly AppDbContext _db;
    public SheltersController(AppDbContext db) => _db = db;

    [HttpGet]
    public async Task<ActionResult<IEnumerable<Shelter>>> GetAll([FromQuery] string? district)
    {
        var query = _db.Shelters.AsNoTracking().AsQueryable();
        if (!string.IsNullOrEmpty(district))
            query = query.Where(s => s.District == district);

        return await query.ToListAsync();
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<Shelter>> GetById(int id)
    {
        var shelter = await _db.Shelters
            .Include(s => s.Supplies)
            .AsNoTracking()
            .FirstOrDefaultAsync(s => s.Id == id);

        return shelter is null ? NotFound() : Ok(shelter);
    }
}

