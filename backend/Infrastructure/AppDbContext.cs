using CrisisPlatform.Api.Domain;
using Microsoft.EntityFrameworkCore;

namespace CrisisPlatform.Api.Infrastructure;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<Organisation> Organisations => Set<Organisation>();
    public DbSet<User> Users => Set<User>();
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
    public DbSet<Campaign> Campaigns => Set<Campaign>();
    public DbSet<Donation> Donations => Set<Donation>();
    public DbSet<Notification> Notifications => Set<Notification>();
    public DbSet<OutboxJob> OutboxJobs => Set<OutboxJob>();
    public DbSet<AuditEvent> AuditEvents => Set<AuditEvent>();
    public DbSet<IntegrationLog> IntegrationLogs => Set<IntegrationLog>();
    public DbSet<PublicAlert> PublicAlerts => Set<PublicAlert>();
    public DbSet<PartnerAssistanceRequest> PartnerAssistanceRequests => Set<PartnerAssistanceRequest>();
    public DbSet<Expenditure> Expenditures => Set<Expenditure>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        b.Entity<User>().HasIndex(u => u.Email).IsUnique();
        b.Entity<AssistanceRequest>().HasIndex(r => r.ReferenceCode).IsUnique();
        b.Entity<AssistanceRequest>().HasIndex(r => r.Status);
        b.Entity<AssistanceRequest>().Property(r => r.Status).HasConversion<string>().HasMaxLength(20);
        b.Entity<RequestHistory>().Property(r => r.FromStatus).HasConversion<string>().HasMaxLength(20);
        b.Entity<RequestHistory>().Property(r => r.ToStatus).HasConversion<string>().HasMaxLength(20);
        b.Entity<AiRecommendation>().Property(r => r.Decision).HasConversion<string>().HasMaxLength(20);
        b.Entity<AiRecommendation>().HasIndex(r => new { r.RequestId, r.Type });
        b.Entity<Notification>().HasIndex(n => n.IdempotencyKey).IsUnique();
        b.Entity<OutboxJob>().HasIndex(j => j.DedupeKey).IsUnique();
        b.Entity<OutboxJob>().Property(j => j.Status).HasConversion<string>().HasMaxLength(20);
        b.Entity<AuditEvent>().HasIndex(a => new { a.EntityType, a.EntityId });
        b.Entity<VolunteerProfile>().HasIndex(v => v.UserId).IsUnique();
        b.Entity<Campaign>().Property(c => c.GoalAmount).HasPrecision(18, 2);
        b.Entity<Campaign>().Property(c => c.RaisedAmount).HasPrecision(18, 2);
        b.Entity<Campaign>().Property(c => c.SpentAmount).HasPrecision(18, 2);
        b.Entity<Donation>().Property(d => d.Amount).HasPrecision(18, 2);
        b.Entity<Expenditure>().Property(e => e.Amount).HasPrecision(18, 2);
        b.Entity<AssistanceRequest>().HasMany(r => r.History).WithOne().HasForeignKey(h => h.RequestId);
        b.Entity<AssistanceRequest>().HasMany(r => r.Recommendations).WithOne().HasForeignKey(a => a.RequestId);
    }
}
