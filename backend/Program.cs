using System.Text;
using System.Threading.RateLimiting;
using CrisisPlatform.Api.Application.Ai;
using CrisisPlatform.Api.Application.Services;
using CrisisPlatform.Api.Domain;
using System.Text.Json;
using System.Text.Json.Serialization;
using CrisisPlatform.Api.Infrastructure;
using CrisisPlatform.Api.Infrastructure.Repositories;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Polly;
using Polly.Extensions.Http;

var builder = WebApplication.CreateBuilder(args);
builder.WebHost.UseUrls("http://localhost:5000");

// ---------------------------------------------------------------- Persistence (SQL Server)
builder.Services.AddDbContext<AppDbContext>(o =>
    o.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection") ?? builder.Configuration.GetConnectionString("Default")));

// ---------------------------------------------------------------- Repository / Unit of Work
builder.Services.AddScoped(typeof(IRepository<>), typeof(EfRepository<>));
builder.Services.AddScoped<IUnitOfWork, EfUnitOfWork>();

// ---------------------------------------------------------------- Application services (DI)
builder.Services.AddScoped<AuthService>();
builder.Services.AddScoped<AuditService>();
builder.Services.AddScoped<RequestService>();
builder.Services.AddScoped<AllocationService>();
builder.Services.AddScoped<ShelterService>();
builder.Services.AddScoped<VolunteerService>();
builder.Services.AddScoped<DonationService>();
builder.Services.AddScoped<NotificationService>();
builder.Services.AddScoped<MetricsService>();
builder.Services.AddScoped<MappingService>();

// AI: Strategy + Factory — external provider only when configured, heuristic always registered as fallback
builder.Services.AddSingleton<HeuristicAiProvider>();
builder.Services.AddHttpClient<OpenAiProvider>(c => { c.Timeout = TimeSpan.FromSeconds(8); })
    .AddPolicyHandler(HttpPolicyExtensions.HandleTransientHttpError()
        .WaitAndRetryAsync(2, i => TimeSpan.FromMilliseconds(200 * Math.Pow(2, i))))
    .AddPolicyHandler(HttpPolicyExtensions.HandleTransientHttpError()
        .CircuitBreakerAsync(3, TimeSpan.FromSeconds(30)));
builder.Services.AddSingleton<IAiEngine, AiEngine>();

// Mapping (Nominatim) with retry + circuit breaker
builder.Services.AddHttpClient("nominatim", c =>
{
    c.BaseAddress = new Uri("https://nominatim.openstreetmap.org/");
    c.Timeout = TimeSpan.FromSeconds(4);
    c.DefaultRequestHeaders.UserAgent.ParseAdd("HumanitarianCrisisPlatform/1.0 (coursework)");
})
.AddPolicyHandler(HttpPolicyExtensions.HandleTransientHttpError().WaitAndRetryAsync(2, i => TimeSpan.FromMilliseconds(150 * i)))
.AddPolicyHandler(HttpPolicyExtensions.HandleTransientHttpError().CircuitBreakerAsync(3, TimeSpan.FromSeconds(30)));

// Notification channels (Strategy)
builder.Services.AddSingleton<INotificationChannel, EmailNotificationChannel>();
builder.Services.AddSingleton<INotificationChannel, SimulatedSmsChannel>();

// Event-driven outbox worker (asynchronous processing of request analysis + notification delivery)
builder.Services.AddHostedService<OutboxWorker>();

// ---------------------------------------------------------------- Auth: JWT + RBAC policies
var jwt = builder.Configuration.GetSection("Jwt");
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme).AddJwtBearer(o =>
{
    o.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true, ValidIssuer = jwt["Issuer"],
        ValidateAudience = true, ValidAudience = jwt["Audience"],
        ValidateIssuerSigningKey = true,
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt["Secret"]!)),
        ValidateLifetime = true, ClockSkew = TimeSpan.FromMinutes(1)
    };
});
builder.Services.AddAuthorization(o =>
{
    o.AddPolicy(Policies.Staff, p => p.RequireRole(
        Roles.Coordinator, Roles.CaseManager, Roles.LogisticsManager, Roles.ShelterAdmin, Roles.VolunteerCoordinator, Roles.Admin, Roles.PartnerOfficer,
        Roles.EmergencyCoordinatorRole, Roles.CaseManagerRole, Roles.LogisticsManagerRole, Roles.ShelterAdminRole, Roles.VolunteerCoordinatorRole, Roles.SystemAdminRole, Roles.PartnerOfficerRole));
    o.AddPolicy(Policies.Decision, p => p.RequireRole(
        Roles.Coordinator, Roles.CaseManager, Roles.Admin,
        Roles.EmergencyCoordinatorRole, Roles.CaseManagerRole, Roles.SystemAdminRole));
    o.AddPolicy(Policies.Logistics, p => p.RequireRole(
        Roles.LogisticsManager, Roles.Coordinator, Roles.Admin, Roles.PartnerOfficer,
        Roles.LogisticsManagerRole, Roles.EmergencyCoordinatorRole, Roles.SystemAdminRole, Roles.PartnerOfficerRole));
    o.AddPolicy(Policies.Shelter, p => p.RequireRole(
        Roles.ShelterAdmin, Roles.Coordinator, Roles.Admin,
        Roles.ShelterAdminRole, Roles.EmergencyCoordinatorRole, Roles.SystemAdminRole));
    o.AddPolicy(Policies.VolunteerMgmt, p => p.RequireRole(
        Roles.VolunteerCoordinator, Roles.Coordinator, Roles.Admin,
        Roles.VolunteerCoordinatorRole, Roles.EmergencyCoordinatorRole, Roles.SystemAdminRole));
    o.AddPolicy(Policies.AdminOnly, p => p.RequireRole(
        Roles.Admin, Roles.SystemAdminRole));
});

// ---------------------------------------------------------------- Abuse protection
builder.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    o.AddPolicy("auth", ctx => RateLimitPartition.GetFixedWindowLimiter(ctx.Connection.RemoteIpAddress?.ToString() ?? "ip",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 120, Window = TimeSpan.FromMinutes(1) }));
    o.AddPolicy("submit", ctx => RateLimitPartition.GetFixedWindowLimiter(ctx.User.Identity?.Name ?? ctx.Connection.RemoteIpAddress?.ToString() ?? "ip",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 60, Window = TimeSpan.FromMinutes(1) }));
});

builder.Services.AddCors(o => o.AddDefaultPolicy(p => p
    .WithOrigins(builder.Configuration.GetSection("Cors:Origins").Get<string[]>() ?? new[] { "http://localhost:3000" })
    .AllowAnyHeader().AllowAnyMethod().AllowCredentials()));

builder.Services.AddControllers().AddJsonOptions(o =>
{
    // enums as snake_case strings (e.g. "under_review"), case-insensitive on input — matches the web client
    o.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter(JsonNamingPolicy.SnakeCaseLower));
    o.JsonSerializerOptions.DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull;
    o.JsonSerializerOptions.ReferenceHandler = ReferenceHandler.IgnoreCycles;
});
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var app = builder.Build();

// ---------------------------------------------------------------- Seed
using (var scope = app.Services.CreateScope())
{
    try
    {
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        await DbSeeder.SeedAsync(db);
    }
    catch (Exception ex)
    {
        Console.WriteLine($"[NOTICE] Database seeder connection warning: {ex.Message}. Starting web server anyway.");
    }
}

app.UseMiddleware<CrisisPlatform.Api.Api.ErrorHandlingMiddleware>();
app.UseSwagger();
app.UseSwaggerUI();
app.UseCors();
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
app.MapGet("/api/health", () => Results.Ok(new { ok = true }));

app.Run();

public partial class Program { }
