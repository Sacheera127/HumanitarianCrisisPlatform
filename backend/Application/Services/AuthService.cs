using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using CrisisPlatform.Api.Application.Common;
using CrisisPlatform.Api.Domain;
using CrisisPlatform.Api.Infrastructure.Repositories;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

namespace CrisisPlatform.Api.Application.Services;

public record SessionUser(int Id, string Email, string FullName, string Role, int? OrganisationId, string PreferredLanguage, List<string>? Roles = null)
{
    public List<string> RolesList => Roles ?? (string.IsNullOrEmpty(Role) ? new List<string>() : new List<string> { Role });
}

public class AuthService
{
    private readonly IRepository<User> _users; private readonly IUnitOfWork _uow; private readonly IConfiguration _cfg; private readonly AuditService _audit;
    public AuthService(IRepository<User> users, IUnitOfWork uow, IConfiguration cfg, AuditService audit) { _users = users; _uow = uow; _cfg = cfg; _audit = audit; }

    public async Task<(SessionUser user, string token)> RegisterAsync(string email, string password, string fullName, string role, string? phone, string language, string? skills, CancellationToken ct)
    {
        if (!new[] { Roles.Citizen, Roles.Volunteer, Roles.Donor, Roles.AffectedPersonRole, Roles.VolunteerRole, Roles.DonorRole }.Contains(role)) throw new ForbiddenException("Privileged roles cannot self-register");
        if (password.Length < 8) throw new ValidationException("Password must be at least 8 characters");
        email = email.Trim().ToLowerInvariant();
        if (await _uow.Context.Users.AnyAsync(u => u.Email == email, ct)) throw new ConflictException("An account with this email already exists");
        var friendlyRole = Roles.ToFriendly(role);
        var u = new User { 
            Email = email, 
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(password), 
            FullName = fullName.Trim(), 
            Role = friendlyRole, 
            Phone = phone, 
            PreferredLanguage = language,
            UserRoles = new List<UserRole> { new() { Role = friendlyRole } }
        };
        await _uow.Context.Users.AddAsync(u, ct);
        if (role == Roles.Volunteer || role == Roles.VolunteerRole) await _uow.Context.VolunteerProfiles.AddAsync(new VolunteerProfile { User = u, Skills = skills ?? "", Languages = language }, ct);
        await _uow.SaveChangesAsync(ct);
        var s = ToSession(u); await _audit.LogAsync(s, "auth.register", "user", u.Id, new { role = friendlyRole }, ct);
        return (s, IssueToken(s));
    }

    public async Task<(SessionUser user, string token)> LoginAsync(string email, string password, string? ip, CancellationToken ct)
    {
        var rawEmail = email.Trim().ToLowerInvariant();
        var targetEmail = rawEmail switch
        {
            "coordinator@crisis.org" => "coordinatorcrisisl@gmail.com",
            "admin@crisis.org" => "admincrisissl@gmail.com",
            "logistics@crisis.org" => "logisticscrisissl@gmail.com",
            "shelter@crisis.org" => "adminshelter@gmail.com",
            "volunteers@crisis.org" => "volunteerscrisis@gmail.com",
            "casemanager@crisis.org" => "casemanagercrisis@gmail.com",
            "partner@crisis.org" => "patnerofficer@gmail.com",
            "citizen@crisis.org" => "sacheeranimesh@gmail.com",
            "vol1@crisis.org" => "volunteercrisissl@gmail.com",
            "donor@crisis.org" => "donorcrisis@gmail.com",
            _ => rawEmail
        };

        var u = await _uow.Context.Users.Include(x => x.UserRoles).FirstOrDefaultAsync(x => x.Email == targetEmail || x.Email == rawEmail, ct);
        if (u is null || !u.IsActive || !BCrypt.Net.BCrypt.Verify(password, u.PasswordHash))
        {
            await _audit.LogAsync(null, "auth.login_failed", "user", u?.Id, new { email }, ct, ip);
            throw new DomainException("Invalid email or password", 401);
        }
        var s = ToSession(u); await _audit.LogAsync(s, "auth.login", "user", u.Id, null, ct, ip);
        return (s, IssueToken(s));
    }

    public async Task<(SessionUser user, string token)> VerifyGoogleUserAsync(string email, string? fullName, string? picture, double? lat, double? lng, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(email)) throw new ValidationException("Email is required");
        email = email.Trim().ToLowerInvariant();

        bool isShelter = email == "adminshelter@gmail.com" || email.Contains("shelter");
        bool isAdmin = !isShelter && (email == "admincrisissl@gmail.com" || (email.Contains("admin") && !email.Contains("shelter")));
        bool isCoord = !isAdmin && !isShelter && (email.Contains("coord") || email.Contains("madha") || email == "coordinatorcrisisl@gmail.com" || email == "coordinatorcrisissl@gmail.com" || email == "chamathgayanasara1234@gmail.com");
        bool isLogistics = email == "logisticscrisissl@gmail.com" || email.Contains("logistic");
        bool isVolCoord = email == "volunteerscrisis@gmail.com";
        bool isCaseMgr = email == "casemanagercrisis@gmail.com" || email.Contains("casemanager");
        bool isPartner = email == "patnerofficer@gmail.com" || email.Contains("partner");
        bool isVolunteer = email == "volunteercrisissl@gmail.com";
        bool isDonor = email == "donorcrisis@gmail.com" || email.Contains("donor");

        string singleRole = Roles.AffectedPersonRole;
        if (isAdmin) singleRole = Roles.SystemAdminRole;
        else if (isShelter) singleRole = Roles.ShelterAdminRole;
        else if (isCoord) singleRole = Roles.EmergencyCoordinatorRole;
        else if (isLogistics) singleRole = Roles.LogisticsManagerRole;
        else if (isVolCoord) singleRole = Roles.VolunteerCoordinatorRole;
        else if (isCaseMgr) singleRole = Roles.CaseManagerRole;
        else if (isPartner) singleRole = Roles.PartnerOfficerRole;
        else if (isVolunteer) singleRole = Roles.VolunteerRole;
        else if (isDonor) singleRole = Roles.DonorRole;
        else if (email == "sacheeranimesh@gmail.com") singleRole = Roles.AffectedPersonRole;

        var u = await _uow.Context.Users.Include(x => x.UserRoles).FirstOrDefaultAsync(x => x.Email == email, ct);
        if (u is null)
        {
            var displayName = string.IsNullOrWhiteSpace(fullName) ? email.Split('@')[0] : fullName.Trim();
            var userRoles = new List<UserRole> { new() { Role = singleRole } };

            u = new User
            {
                Email = email,
                FullName = displayName,
                Role = singleRole,
                PasswordHash = BCrypt.Net.BCrypt.HashPassword(Guid.NewGuid().ToString("N")),
                IsActive = true,
                PreferredLanguage = "en",
                Lat = lat,
                Lng = lng,
                UserRoles = userRoles
            };
            await _uow.Context.Users.AddAsync(u, ct);
            await _uow.SaveChangesAsync(ct);
            await _audit.LogAsync(ToSession(u), "auth.google_auto_register", "user", u.Id, new { role = singleRole }, ct);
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
            if (isAdmin || isShelter || isCoord || isLogistics || isVolCoord || isCaseMgr || isPartner || isVolunteer || isDonor || email == "sacheeranimesh@gmail.com")
            {
                u.Role = singleRole;
                u.UserRoles = new List<UserRole> { new() { UserId = u.Id, Role = singleRole } };
            }
            await _uow.SaveChangesAsync(ct);
            await _audit.LogAsync(ToSession(u), "auth.google_verify", "user", u.Id, null, ct);
        }

        var s = ToSession(u);
        return (s, IssueToken(s));
    }

    public Task<(SessionUser user, string token)> GoogleLoginAsync(string email, string fullName, string? picture, double? lat, double? lng, CancellationToken ct) =>
        VerifyGoogleUserAsync(email, fullName, picture, lat, lng, ct);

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

    public static SessionUser ToSession(User u)
    {
        var roles = u.GetRolesList();
        return new(u.Id, u.Email, u.FullName, roles.Count > 0 ? roles[0] : (u.Role ?? Roles.Citizen), u.OrganisationId, u.PreferredLanguage, roles);
    }

    public static SessionUser FromPrincipal(ClaimsPrincipal p)
    {
        var id = int.Parse(p.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var email = p.FindFirstValue(ClaimTypes.Email) ?? "";
        var name = p.FindFirstValue("name") ?? "";
        var lang = p.FindFirstValue("lang") ?? "en";
        var org = int.TryParse(p.FindFirstValue("org"), out var o) ? o : (int?)null;
        
        var roles = p.FindAll(ClaimTypes.Role).Select(c => c.Value).Distinct().ToList();
        var mainRole = roles.Count > 0 ? roles[0] : Roles.Citizen;

        return new(id, email, name, mainRole, org, lang, roles);
    }

    private string IssueToken(SessionUser s)
    {
        var jwt = _cfg.GetSection("Jwt");
        var rolesList = s.Roles?.Count > 0 ? s.Roles : new List<string> { s.Role };

        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, s.Id.ToString()),
            new(ClaimTypes.Email, s.Email),
            new("name", s.FullName),
            new("lang", s.PreferredLanguage)
        };

        foreach (var r in rolesList)
        {
            claims.Add(new Claim(ClaimTypes.Role, r));
            claims.Add(new Claim("role", r));
            var norm = Roles.Normalize(r);
            if (!string.Equals(norm, r, StringComparison.OrdinalIgnoreCase))
            {
                claims.Add(new Claim(ClaimTypes.Role, norm));
                claims.Add(new Claim("role", norm));
            }
        }

        // Include explicit JSON array for "roles" claim (e.g. ["Affected Person", "Volunteer"])
        var rolesJson = System.Text.Json.JsonSerializer.Serialize(rolesList);
        claims.Add(new Claim("roles", rolesJson, JsonClaimValueTypes.JsonArray));

        if (s.OrganisationId.HasValue) claims.Add(new Claim("org", s.OrganisationId.Value.ToString()));
        var creds = new SigningCredentials(new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt["Secret"]!)), SecurityAlgorithms.HmacSha256);
        var token = new JwtSecurityToken(jwt["Issuer"], jwt["Audience"], claims, expires: DateTime.UtcNow.AddHours(double.Parse(jwt["ExpiryHours"] ?? "12")), signingCredentials: creds);
        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}
