using CrisisManagement.Api.Data;
using CrisisManagement.Api.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CrisisManagement.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class EmergencyAlertsController : ControllerBase
{
    private readonly AppDbContext _db;
    public EmergencyAlertsController(AppDbContext db) => _db = db;

    [HttpGet]
    public async Task<ActionResult<IEnumerable<EmergencyAlert>>> GetAll([FromQuery] bool activeOnly = true)
    {
        var query = _db.EmergencyAlerts.AsNoTracking().AsQueryable();
        if (activeOnly)
            query = query.Where(a => a.IsActive);

        return await query.OrderByDescending(a => a.IssuedAt).ToListAsync();
    }
}

