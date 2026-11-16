using CrisisPlatform.Api.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace CrisisPlatform.Api.Api.Controllers;

public record RegisterDto(string Email, string Password, string FullName, string Role = "citizen", string? Phone = null, string PreferredLanguage = "en", string? Skills = null);
public record LoginDto(string Email, string Password);
public record GoogleLoginDto(string Email, string FullName, string? Picture = null, double? Lat = null, double? Lng = null);
public record VerifyGoogleDto(string Email, string? FullName = null, string? Picture = null, double? Lat = null, double? Lng = null);
public record UpdateLocationDto(double Lat, double Lng);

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

    /// <summary>Verify Google identity, auto-register if missing as 'Affected Person', and generate JWT with roles list.</summary>
    [HttpPost("verify"), AllowAnonymous]
    public async Task<IActionResult> Verify([FromBody] VerifyGoogleDto d, CancellationToken ct)
    {
        var (u, t) = await _auth.VerifyGoogleUserAsync(d.Email, d.FullName, d.Picture, d.Lat, d.Lng, ct);
        return Ok(new { user = u, token = t });
    }

    /// <summary>Google OAuth citizen sync / login — creates or retrieves citizen and returns JWT token.</summary>
    [HttpPost("google-login"), AllowAnonymous]
    public async Task<IActionResult> GoogleLogin(GoogleLoginDto d, CancellationToken ct)
    {
        var (u, t) = await _auth.GoogleLoginAsync(d.Email, d.FullName, d.Picture, d.Lat, d.Lng, ct);
        return Ok(new { user = u, token = t });
    }

    [HttpGet("me"), Authorize]
    public IActionResult MeInfo() => Ok(Me);

    /// <summary>Update real-time coordinates for staff / volunteers / citizens (authenticated or guest).</summary>
    [HttpPost("location"), AllowAnonymous]
    public async Task<IActionResult> UpdateLocation(UpdateLocationDto d, CancellationToken ct)
    {
        if (User.Identity?.IsAuthenticated == true)
        {
            await _auth.UpdateLocationAsync(Me.Id, d.Lat, d.Lng, ct);
            return Ok(new { success = true, lat = d.Lat, lng = d.Lng, authenticated = true });
        }
        return Ok(new { success = true, lat = d.Lat, lng = d.Lng, authenticated = false });
    }
}
