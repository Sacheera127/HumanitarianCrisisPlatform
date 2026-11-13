using CrisisManagement.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace CrisisManagement.Api.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<User> Users => Set<User>();
    public DbSet<Crisis> Crises => Set<Crisis>();
    public DbSet<AssistanceRequest> AssistanceRequests => Set<AssistanceRequest>();
    public DbSet<Shelter> Shelters => Set<Shelter>();
    public DbSet<Supply> Supplies => Set<Supply>();
    public DbSet<AidDispatch> AidDispatches => Set<AidDispatch>();
    public DbSet<EmergencyAlert> EmergencyAlerts => Set<EmergencyAlert>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // User
        modelBuilder.Entity<User>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.FullName).HasMaxLength(150).IsRequired();
            e.Property(x => x.Email).HasMaxLength(150).IsRequired();
            e.HasIndex(x => x.Email).IsUnique();
            e.Property(x => x.PhoneNumber).HasMaxLength(30);
            e.Property(x => x.Role).HasMaxLength(50).IsRequired();
            e.Property(x => x.Organization).HasMaxLength(150);
        });

        // Crisis
        modelBuilder.Entity<Crisis>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.Title).HasMaxLength(200).IsRequired();
            e.Property(x => x.Description).HasMaxLength(2000);
            e.Property(x => x.CrisisType).HasMaxLength(50).IsRequired();
            e.Property(x => x.Severity).HasMaxLength(50).IsRequired();
            e.Property(x => x.Status).HasMaxLength(50).IsRequired();
            e.Property(x => x.LocationName).HasMaxLength(200);
        });

        // AssistanceRequest
        modelBuilder.Entity<AssistanceRequest>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.Title).HasMaxLength(200).IsRequired();
            e.Property(x => x.Description).HasMaxLength(2000);
            e.Property(x => x.Category).HasMaxLength(50).IsRequired();
            e.Property(x => x.Status).HasMaxLength(50).IsRequired();
            e.Property(x => x.RequesterName).HasMaxLength(150);
            e.Property(x => x.RequesterPhone).HasMaxLength(30);
            e.Property(x => x.Address).HasMaxLength(300);

            e.HasOne(x => x.Crisis)
                .WithMany(c => c.Requests)
                .HasForeignKey(x => x.CrisisId)
                .OnDelete(DeleteBehavior.SetNull);

            e.HasOne(x => x.AssignedResponder)
                .WithMany(u => u.AssignedRequests)
                .HasForeignKey(x => x.AssignedResponderId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        // Shelter
        modelBuilder.Entity<Shelter>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.Name).HasMaxLength(150).IsRequired();
            e.Property(x => x.Address).HasMaxLength(300);
            e.Property(x => x.District).HasMaxLength(100);
            e.Property(x => x.ContactPerson).HasMaxLength(150);
            e.Property(x => x.ContactPhone).HasMaxLength(30);
            e.Property(x => x.Status).HasMaxLength(50).IsRequired();

            e.HasOne(x => x.Crisis)
                .WithMany(c => c.Shelters)
                .HasForeignKey(x => x.CrisisId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        // Supply
        modelBuilder.Entity<Supply>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.ItemName).HasMaxLength(150).IsRequired();
            e.Property(x => x.Category).HasMaxLength(50).IsRequired();
            e.Property(x => x.Unit).HasMaxLength(30).IsRequired();

            e.HasOne(x => x.Shelter)
                .WithMany(s => s.Supplies)
                .HasForeignKey(x => x.ShelterId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        // AidDispatch
        modelBuilder.Entity<AidDispatch>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.Status).HasMaxLength(50).IsRequired();
            e.Property(x => x.Notes).HasMaxLength(500);

            e.HasOne(x => x.AssistanceRequest)
                .WithMany(r => r.Dispatches)
                .HasForeignKey(x => x.AssistanceRequestId)
                .OnDelete(DeleteBehavior.Cascade);

            e.HasOne(x => x.Supply)
                .WithMany(s => s.Dispatches)
                .HasForeignKey(x => x.SupplyId)
                .OnDelete(DeleteBehavior.Restrict);

            e.HasOne(x => x.DispatchedByUser)
                .WithMany(u => u.Dispatches)
                .HasForeignKey(x => x.DispatchedByUserId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        // EmergencyAlert
        modelBuilder.Entity<EmergencyAlert>(e =>
        {
            e.HasKey(x => x.Id);
            e.Property(x => x.Title).HasMaxLength(200).IsRequired();
            e.Property(x => x.Message).HasMaxLength(1000).IsRequired();
            e.Property(x => x.Severity).HasMaxLength(50).IsRequired();
            e.Property(x => x.TargetArea).HasMaxLength(150);

            e.HasOne(x => x.Crisis)
                .WithMany(c => c.Alerts)
                .HasForeignKey(x => x.CrisisId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        SeedData(modelBuilder);
    }

    private static void SeedData(ModelBuilder modelBuilder)
    {
        var fixedDate = new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc);

        // Seed Users
        modelBuilder.Entity<User>().HasData(
            new User
            {
                Id = 1,
                FullName = "System Administrator",
                Email = "admin@crisisplatform.lk",
                PasswordHash = "AQAAAAIAAYagAAAAEJr9examplehash",
                PhoneNumber = "+94771234567",
                Role = "Admin",
                Organization = "Disaster Management Centre (DMC)",
                IsActive = true,
                CreatedAt = fixedDate
            },
            new User
            {
                Id = 2,
                FullName = "Kasun Perera (Field Responder)",
                Email = "kasun@redcross.lk",
                PasswordHash = "AQAAAAIAAYagAAAAEJr9examplehash",
                PhoneNumber = "+94772345678",
                Role = "Responder",
                Organization = "Sri Lanka Red Cross Society",
                IsActive = true,
                CreatedAt = fixedDate
            },
            new User
            {
                Id = 3,
                FullName = "Nuwan Bandara (Citizen)",
                Email = "nuwan@gmail.com",
                PasswordHash = "AQAAAAIAAYagAAAAEJr9examplehash",
                PhoneNumber = "+94773456789",
                Role = "Citizen",
                Organization = null,
                IsActive = true,
                CreatedAt = fixedDate
            }
        );

        // Seed Crises
        modelBuilder.Entity<Crisis>().HasData(
            new Crisis
            {
                Id = 1,
                Title = "Kelani River Basin Flash Floods",
                Description = "Heavy monsoon rainfall has caused severe water level rising along Kelani river banks affecting lowlands.",
                CrisisType = "Flood",
                Severity = "Critical",
                Status = "Active",
                LocationName = "Colombo & Gampaha Districts",
                Latitude = 6.9538,
                Longitude = 79.9168,
                StartDate = fixedDate,
                CreatedAt = fixedDate
            },
            new Crisis
            {
                Id = 2,
                Title = "Ratnapura Landslide Risk Alert",
                Description = "Sabaragamuwa hill slopes identified with high risk of landslide after continuous 150mm rainfall.",
                CrisisType = "Landslide",
                Severity = "High",
                Status = "Active",
                LocationName = "Ratnapura & Kalawana",
                Latitude = 6.6828,
                Longitude = 80.3992,
                StartDate = fixedDate,
                CreatedAt = fixedDate
            }
        );

        // Seed Shelters
        modelBuilder.Entity<Shelter>().HasData(
            new Shelter
            {
                Id = 1,
                Name = "Kolonnawa Central Relief Camp",
                Address = "Kolonnawa Maha Vidyalaya Ground, Kolonnawa",
                District = "Colombo",
                Latitude = 6.9382,
                Longitude = 79.8890,
                Capacity = 500,
                CurrentOccupancy = 180,
                ContactPerson = "Sunil Wijesinghe",
                ContactPhone = "+94112578910",
                Status = "Open",
                CrisisId = 1,
                CreatedAt = fixedDate
            },
            new Shelter
            {
                Id = 2,
                Name = "Ratnapura Community Hall Safe Haven",
                Address = "Main Street, Ratnapura",
                District = "Ratnapura",
                Latitude = 6.6850,
                Longitude = 80.4020,
                Capacity = 300,
                CurrentOccupancy = 75,
                ContactPerson = "Malini Jayawardena",
                ContactPhone = "+94452223456",
                Status = "Open",
                CrisisId = 2,
                CreatedAt = fixedDate
            }
        );

        // Seed Supplies
        modelBuilder.Entity<Supply>().HasData(
            new Supply
            {
                Id = 1,
                ItemName = "Emergency Dry Ration Packs",
                Category = "Food",
                Quantity = 1200,
                Unit = "packs",
                ShelterId = 1,
                LastUpdated = fixedDate
            },
            new Supply
            {
                Id = 2,
                ItemName = "Purified Bottled Drinking Water 5L",
                Category = "Water",
                Quantity = 3500,
                Unit = "bottles",
                ShelterId = 1,
                LastUpdated = fixedDate
            },
            new Supply
            {
                Id = 3,
                ItemName = "First Aid & Emergency Trauma Kits",
                Category = "Medical",
                Quantity = 450,
                Unit = "kits",
                ShelterId = 2,
                LastUpdated = fixedDate
            },
            new Supply
            {
                Id = 4,
                ItemName = "Thermal Blankets & Mats",
                Category = "Bedding",
                Quantity = 800,
                Unit = "sets",
                ShelterId = 2,
                LastUpdated = fixedDate
            }
        );

        // Seed Emergency Alerts
        modelBuilder.Entity<EmergencyAlert>().HasData(
            new EmergencyAlert
            {
                Id = 1,
                Title = "Kelani River Major Flood Warning",
                Message = "Water levels at Nagalagam Street gauge have crossed minor flood level. Residents in low-lying areas requested to move to high ground or designated shelters.",
                Severity = "Severe",
                TargetArea = "Kolonnawa, Kelaniya, Wellampitiya",
                CrisisId = 1,
                IssuedAt = fixedDate,
                IsActive = true
            },
            new EmergencyAlert
            {
                Id = 2,
                Title = "NBRO Red Alert - Landslide Danger",
                Message = "Level 3 evacuation notice issued for Kalawana and Pelmadulla divisional secretariat divisions.",
                Severity = "Extreme",
                TargetArea = "Ratnapura District",
                CrisisId = 2,
                IssuedAt = fixedDate,
                IsActive = true
            }
        );

        // Seed Sample Requests
        modelBuilder.Entity<AssistanceRequest>().HasData(
            new AssistanceRequest
            {
                Id = 1,
                Title = "Urgent drinking water and infant formula required",
                Description = "12 family members stranded on upper floor due to water level rising 4 feet on ground floor. Contains 2 infants.",
                UrgencyLevel = 5,
                Category = "Water",
                Status = "InProgress",
                RequesterName = "Sunil Gamage",
                RequesterPhone = "+94711234567",
                PeopleCount = 12,
                Address = "45/2 River View Lane, Kelaniya",
                Latitude = 6.9580,
                Longitude = 79.9190,
                CrisisId = 1,
                AssignedResponderId = 2,
                CreatedAt = fixedDate
            },
            new AssistanceRequest
            {
                Id = 2,
                Title = "Boat evacuation assistance needed for elderly citizen",
                Description = "78-year-old bedridden diabetic patient needs immediate transfer to medical facility.",
                UrgencyLevel = 5,
                Category = "Rescue",
                Status = "Pending",
                RequesterName = "Kamani Silva",
                RequesterPhone = "+94712345678",
                PeopleCount = 3,
                Address = "88 Ferry Road, Kolonnawa",
                Latitude = 6.9410,
                Longitude = 79.8920,
                CrisisId = 1,
                AssignedResponderId = null,
                CreatedAt = fixedDate
            }
        );
    }
}
