using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using CrisisPlatform.Api.Application.Common;
using CrisisPlatform.Api.Domain;
using CrisisPlatform.Api.Infrastructure.Repositories;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

namespace CrisisPlatform.Api.Application.Services;

public record SessionUser(int Id, string Email, string FullName, string Role, int? OrganisationId, string PreferredLanguage);

public class AuthService
{
    private readonly IRepository<User> _users; private readonly IUnitOfWork _uow; private readonly IConfiguration _cfg; private readonly AuditService _audit;
    public AuthService(IRepository<User> users, IUnitOfWork uow, IConfiguration cfg, AuditService audit) { _users = users; _uow = uow; _cfg = cfg; _audit = audit; }

    public async Task<(SessionUser user, string token)> RegisterAsync(string email, string password, string fullName, string role, string? phone, string language, string? skills, CancellationToken ct)
    {
        if (!new[] { Roles.Citizen, Roles.Volunteer, Roles.Donor }.Contains(role)) throw new ForbiddenException("Privileged roles cannot self-register");
        if (password.Length < 8) throw new ValidationException("Password must be at least 8 characters");
        email = email.Trim().ToLowerInvariant();
        if (await _users.Query().AnyAsync(u => u.Email == email, ct)) throw new ConflictException("An account with this email already exists");
        var u = new User { Email = email, PasswordHash = BCrypt.Net.BCrypt.HashPassword(password), FullName = fullName.Trim(), Role = role, Phone = phone, PreferredLanguage = language };
        await _users.AddAsync(u, ct);
        if (role == Roles.Volunteer) await _uow.Context.VolunteerProfiles.AddAsync(new VolunteerProfile { User = u, Skills = skills ?? "", Languages = language }, ct);
        await _uow.SaveChangesAsync(ct);
        var s = ToSession(u); await _audit.LogAsync(s, "auth.register", "user", u.Id, new { role }, ct);
        return (s, IssueToken(s));
    }

    public async Task<(SessionUser user, string token)> LoginAsync(string email, string password, string? ip, CancellationToken ct)
    {
        var u = await _users.Query().FirstOrDefaultAsync(x => x.Email == email.Trim().ToLowerInvariant(), ct);
        if (u is null || !u.IsActive || !BCrypt.Net.BCrypt.Verify(password, u.PasswordHash))
        {
            await _audit.LogAsync(null, "auth.login_failed", "user", u?.Id, new { email }, ct, ip);
            throw new DomainException("Invalid email or password", 401);
        }
        var s = ToSession(u); await _audit.LogAsync(s, "auth.login", "user", u.Id, null, ct, ip);
        return (s, IssueToken(s));
    }

    public async Task<(SessionUser user, string token)> GoogleLoginAsync(string email, string fullName, string? picture, double? lat, double? lng, CancellationToken ct)
    {
        email = email.Trim().ToLowerInvariant();
        var u = await _users.Query().FirstOrDefaultAsync(x => x.Email == email, ct);
        if (u is null)
        {
            u = new User
            {
                Email = email,
                FullName = string.IsNullOrWhiteSpace(fullName) ? email.Split('@')[0] : fullName.Trim(),
                Role = Roles.Citizen,
                PasswordHash = BCrypt.Net.BCrypt.HashPassword(Guid.NewGuid().ToString("N")),
                IsActive = true,
                PreferredLanguage = "en",
                Lat = lat,
                Lng = lng
            };
            await _users.AddAsync(u, ct);
            await _uow.SaveChangesAsync(ct);
            await _audit.LogAsync(ToSession(u), "auth.google_register", "user", u.Id, new { role = Roles.Citizen }, ct);
        }
        else
        {
            if (lat.HasValue && lng.HasValue)
            {
                u.Lat = lat.Value;
                u.Lng = lng.Value;
            }
            if (!string.IsNullOrWhiteSpace(fullName) && u.FullName != fullName.Trim())
            {
                u.FullName = fullName.Trim();
            }
            _users.Update(u);
            await _uow.SaveChangesAsync(ct);
            await _audit.LogAsync(ToSession(u), "auth.google_login", "user", u.Id, null, ct);
        }

        var s = ToSession(u);
        return (s, IssueToken(s));
    }

    public async Task UpdateLocationAsync(int userId, double lat, double lng, CancellationToken ct)
    {
        var u = await _users.GetAsync(userId, ct);
        if (u is not null)
        {
            u.Lat = lat;
            u.Lng = lng;
            _users.Update(u);
        }
        var vol = await _uow.Context.VolunteerProfiles.FirstOrDefaultAsync(v => v.UserId == userId, ct);
        if (vol is not null)
        {
            vol.Lat = lat;
            vol.Lng = lng;
        }
        await _uow.SaveChangesAsync(ct);
    }

    public static SessionUser ToSession(User u) => new(u.Id, u.Email, u.FullName, u.Role, u.OrganisationId, u.PreferredLanguage);

    public static SessionUser FromPrincipal(ClaimsPrincipal p) => new(
        int.Parse(p.FindFirstValue(ClaimTypes.NameIdentifier)!), p.FindFirstValue(ClaimTypes.Email) ?? "", p.FindFirstValue("name") ?? "",
        p.FindFirstValue(ClaimTypes.Role) ?? Roles.Citizen, int.TryParse(p.FindFirstValue("org"), out var o) ? o : null, p.FindFirstValue("lang") ?? "en");

    private string IssueToken(SessionUser s)
    {
        var jwt = _cfg.GetSection("Jwt");
        var claims = new List<Claim> { new(ClaimTypes.NameIdentifier, s.Id.ToString()), new(ClaimTypes.Email, s.Email), new("name", s.FullName), new(ClaimTypes.Role, s.Role), new("lang", s.PreferredLanguage) };
        if (s.OrganisationId.HasValue) claims.Add(new Claim("org", s.OrganisationId.Value.ToString()));
        var creds = new SigningCredentials(new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt["Secret"]!)), SecurityAlgorithms.HmacSha256);
        var token = new JwtSecurityToken(jwt["Issuer"], jwt["Audience"], claims, expires: DateTime.UtcNow.AddHours(double.Parse(jwt["ExpiryHours"] ?? "12")), signingCredentials: creds);
        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}
