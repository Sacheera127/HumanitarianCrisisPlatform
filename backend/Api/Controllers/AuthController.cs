using CrisisPlatform.Api.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace CrisisPlatform.Api.Api.Controllers;

public record RegisterDto(string Email, string Password, string FullName, string Role = "citizen", string? Phone = null, string PreferredLanguage = "en", string? Skills = null);
public record LoginDto(string Email, string Password);

[Route("api/auth")]
[EnableRateLimiting("auth")]
public class AuthController : ApiControllerBase
{
    private readonly AuthService _auth;
    public AuthController(AuthService auth) => _auth = auth;

    /// <summary>Register as citizen / volunteer / donor (privileged roles are admin-created).</summary>
    [HttpPost("register"), AllowAnonymous]
    public async Task<IActionResult> Register(RegisterDto d, CancellationToken ct) { var (u, t) = await _auth.RegisterAsync(d.Email, d.Password, d.FullName, d.Role, d.Phone, d.PreferredLanguage, d.Skills, ct); return Created(new { user = u, token = t }); }

    /// <summary>Login — returns a JWT bearer token (12h).</summary>
    [HttpPost("login"), AllowAnonymous]
    public async Task<IActionResult> Login(LoginDto d, CancellationToken ct) { var (u, t) = await _auth.LoginAsync(d.Email, d.Password, HttpContext.Connection.RemoteIpAddress?.ToString(), ct); return Ok(new { user = u, token = t }); }

    [HttpGet("me"), Authorize]
    public IActionResult MeInfo() => Ok(Me);
}
