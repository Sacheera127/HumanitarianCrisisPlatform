using CrisisPlatform.Api.Domain;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace CrisisPlatform.Api.Infrastructure;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<Organisation> Organisations => Set<Organisation>();
    public DbSet<User> Users => Set<User>();
    public DbSet<UserRole> UserRoles => Set<UserRole>();
    public DbSet<CrisisEvent> CrisisEvents => Set<CrisisEvent>();
    public DbSet<AssistanceRequest> AssistanceRequests => Set<AssistanceRequest>();
    public DbSet<RequestHistory> RequestHistory => Set<RequestHistory>();
    public DbSet<AiRecommendation> AiRecommendations => Set<AiRecommendation>();
    public DbSet<Shelter> Shelters => Set<Shelter>();
    public DbSet<ShelterAllocation> ShelterAllocations => Set<ShelterAllocation>();
    public DbSet<Resource> Resources => Set<Resource>();
    public DbSet<ResourceAllocation> ResourceAllocations => Set<ResourceAllocation>();
    public DbSet<VolunteerProfile> VolunteerProfiles => Set<VolunteerProfile>();
    public DbSet<VolunteerTask> VolunteerTasks => Set<VolunteerTask>();
    public DbSet<VolunteerApplication> VolunteerApplications => Set<VolunteerApplication>();
    public DbSet<Campaign> Campaigns => Set<Campaign>();
    public DbSet<Donation> Donations => Set<Donation>();
    public DbSet<Notification> Notifications => Set<Notification>();
    public DbSet<OutboxJob> OutboxJobs => Set<OutboxJob>();
    public DbSet<AuditEvent> AuditEvents => Set<AuditEvent>();
    public DbSet<IntegrationLog> IntegrationLogs => Set<IntegrationLog>();
    public DbSet<PublicAlert> PublicAlerts => Set<PublicAlert>();
    public DbSet<PartnerAssistanceRequest> PartnerAssistanceRequests => Set<PartnerAssistanceRequest>();
    public DbSet<Expenditure> Expenditures => Set<Expenditure>();

    private static string ToSnakeCase(string str) =>
        string.Concat(str.Select((x, i) => i > 0 && char.IsUpper(x) ? "_" + x : x.ToString())).ToLower();

    private static RequestStatus ParseRequestStatus(string? val) =>
        (val ?? "").Replace("_", "") switch {
            var s when string.Equals(s, "submitted", StringComparison.OrdinalIgnoreCase) => RequestStatus.Submitted,
            var s when string.Equals(s, "underreview", StringComparison.OrdinalIgnoreCase) => RequestStatus.UnderReview,
            var s when string.Equals(s, "verified", StringComparison.OrdinalIgnoreCase) => RequestStatus.Verified,
            var s when string.Equals(s, "assigned", StringComparison.OrdinalIgnoreCase) => RequestStatus.Assigned,
            var s when string.Equals(s, "inprogress", StringComparison.OrdinalIgnoreCase) => RequestStatus.InProgress,
            var s when string.Equals(s, "fulfilled", StringComparison.OrdinalIgnoreCase) => RequestStatus.Fulfilled,
            var s when string.Equals(s, "closed", StringComparison.OrdinalIgnoreCase) => RequestStatus.Closed,
            var s when string.Equals(s, "rejected", StringComparison.OrdinalIgnoreCase) => RequestStatus.Rejected,
            var s when string.Equals(s, "merged", StringComparison.OrdinalIgnoreCase) => RequestStatus.Merged,
            _ => RequestStatus.Submitted
        };

    private static AiDecision ParseAiDecision(string? val) =>
        (val ?? "") switch {
            var s when string.Equals(s, "pending", StringComparison.OrdinalIgnoreCase) => AiDecision.Pending,
            var s when string.Equals(s, "approved", StringComparison.OrdinalIgnoreCase) => AiDecision.Approved,
            var s when string.Equals(s, "modified", StringComparison.OrdinalIgnoreCase) => AiDecision.Modified,
            var s when string.Equals(s, "rejected", StringComparison.OrdinalIgnoreCase) => AiDecision.Rejected,
            var s when string.Equals(s, "deferred", StringComparison.OrdinalIgnoreCase) => AiDecision.Deferred,
            _ => AiDecision.Pending
        };

    private static JobStatus ParseJobStatus(string? val) =>
        (val ?? "") switch {
            var s when string.Equals(s, "pending", StringComparison.OrdinalIgnoreCase) => JobStatus.Pending,
            var s when string.Equals(s, "processing", StringComparison.OrdinalIgnoreCase) => JobStatus.Processing,
            var s when string.Equals(s, "done", StringComparison.OrdinalIgnoreCase) => JobStatus.Done,
            var s when string.Equals(s, "dead", StringComparison.OrdinalIgnoreCase) => JobStatus.Dead,
            _ => JobStatus.Pending
        };

    private static int? ParseNullableInt(string? val) =>
        string.IsNullOrEmpty(val) ? null : int.TryParse(val, out var i) ? i : null;

    protected override void OnModelCreating(ModelBuilder b)
    {
        var reqStatusConverter = new ValueConverter<RequestStatus, string>(
            v => ToSnakeCase(v.ToString()),
            v => ParseRequestStatus(v)
        );

        var reqStatusNullableConverter = new ValueConverter<RequestStatus?, string?>(
            v => v == null ? null : ToSnakeCase(v.ToString()!),
            v => string.IsNullOrEmpty(v) ? null : ParseRequestStatus(v)
        );

        var aiDecisionConverter = new ValueConverter<AiDecision, string>(
            v => ToSnakeCase(v.ToString()),
            v => ParseAiDecision(v)
        );

        var jobStatusConverter = new ValueConverter<JobStatus, string>(
            v => ToSnakeCase(v.ToString()),
            v => ParseJobStatus(v)
        );

        b.Entity<User>().HasIndex(u => u.Email).IsUnique();
        b.Entity<UserRole>().HasIndex(ur => new { ur.UserId, ur.Role });
        b.Entity<UserRole>().HasOne(ur => ur.User).WithMany(u => u.UserRoles).HasForeignKey(ur => ur.UserId).OnDelete(DeleteBehavior.Cascade);
        b.Entity<AssistanceRequest>().HasIndex(r => r.ReferenceCode).IsUnique();
        b.Entity<AssistanceRequest>().HasIndex(r => r.Status);
        b.Entity<AssistanceRequest>().Property(r => r.Status).HasConversion(reqStatusConverter).HasMaxLength(20);
        b.Entity<RequestHistory>().Property(r => r.FromStatus).HasConversion(reqStatusNullableConverter).HasMaxLength(20);
        b.Entity<RequestHistory>().Property(r => r.ToStatus).HasConversion(reqStatusNullableConverter).HasMaxLength(20);
        b.Entity<AiRecommendation>().Property(r => r.Decision).HasConversion(aiDecisionConverter).HasMaxLength(20);
        b.Entity<AiRecommendation>().HasIndex(r => new { r.RequestId, r.Type });
        b.Entity<Notification>().HasIndex(n => n.IdempotencyKey).IsUnique();
        b.Entity<OutboxJob>().HasIndex(j => j.DedupeKey).IsUnique();
        b.Entity<OutboxJob>().Property(j => j.Status).HasConversion(jobStatusConverter).HasMaxLength(20);
        var entityIdConverter = new ValueConverter<int?, string?>(
            v => v == null ? null : v.ToString(),
            v => ParseNullableInt(v)
        );

        b.Entity<AuditEvent>().Property(a => a.EntityId).HasConversion(entityIdConverter);
        b.Entity<AuditEvent>().HasIndex(a => new { a.EntityType, a.EntityId });
        b.Entity<VolunteerProfile>().HasIndex(v => v.UserId).IsUnique();
        b.Entity<VolunteerApplication>().HasIndex(v => v.ReferenceCode).IsUnique();
        b.Entity<VolunteerApplication>().HasIndex(v => v.Email);
        b.Entity<VolunteerApplication>().HasIndex(v => v.Status);
        b.Entity<Campaign>().Property(c => c.GoalAmount).HasPrecision(18, 2);
        b.Entity<Campaign>().Property(c => c.RaisedAmount).HasPrecision(18, 2);
        b.Entity<Campaign>().Property(c => c.SpentAmount).HasPrecision(18, 2);
        b.Entity<Donation>().Property(d => d.Amount).HasPrecision(18, 2);
        b.Entity<Expenditure>().Property(e => e.Amount).HasPrecision(18, 2);
        b.Entity<AssistanceRequest>().HasMany(r => r.History).WithOne().HasForeignKey(h => h.RequestId);
        b.Entity<AssistanceRequest>().HasMany(r => r.Recommendations).WithOne().HasForeignKey(a => a.RequestId);
    }
}
