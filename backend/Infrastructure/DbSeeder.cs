using CrisisPlatform.Api.Domain;
using Microsoft.EntityFrameworkCore;

namespace CrisisPlatform.Api.Infrastructure;

public static class DbSeeder
{
    public const string DemoPassword = "Password123!";

    public static async Task ClearAllDataAsync(AppDbContext db)
    {
        await db.Database.ExecuteSqlRawAsync(@"
            EXEC sp_MSforeachtable 'ALTER TABLE ? NOCHECK CONSTRAINT all';
            IF OBJECT_ID('VolunteerApplications', 'U') IS NOT NULL DELETE FROM VolunteerApplications;
            IF OBJECT_ID('UserRoles', 'U') IS NOT NULL DELETE FROM UserRoles;
            DELETE FROM RequestHistory;
            DELETE FROM AiRecommendations;
            DELETE FROM ShelterAllocations;
            DELETE FROM ResourceAllocations;
            DELETE FROM VolunteerTasks;
            DELETE FROM VolunteerProfiles;
            DELETE FROM PartnerAssistanceRequests;
            DELETE FROM AssistanceRequests;
            DELETE FROM Resources;
            DELETE FROM Shelters;
            DELETE FROM Donations;
            DELETE FROM Expenditures;
            DELETE FROM Campaigns;
            DELETE FROM PublicAlerts;
            DELETE FROM OutboxJobs;
            DELETE FROM Notifications;
            DELETE FROM AuditEvents;
            DELETE FROM IntegrationLogs;
            DELETE FROM CrisisEvents;
            DELETE FROM Users;
            DELETE FROM Organisations;
            EXEC sp_MSforeachtable 'ALTER TABLE ? WITH CHECK CHECK CONSTRAINT all';
        ");
    }

    public static async Task EnsureSchemaAsync(AppDbContext db)
    {
        await db.Database.ExecuteSqlRawAsync(@"
            IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'UserRoles')
            BEGIN
                CREATE TABLE UserRoles (
                    Id INT IDENTITY(1,1) PRIMARY KEY,
                    UserId INT NOT NULL FOREIGN KEY REFERENCES Users(Id) ON DELETE CASCADE,
                    Role NVARCHAR(50) NOT NULL
                );
                CREATE INDEX IX_UserRoles_UserId ON UserRoles(UserId);
                CREATE INDEX IX_UserRoles_Role ON UserRoles(Role);
            END

            IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'VolunteerApplications')
            BEGIN
                CREATE TABLE VolunteerApplications (
                    Id INT IDENTITY(1,1) PRIMARY KEY,
                    ReferenceCode NVARCHAR(50) NOT NULL,
                    UserId INT NULL FOREIGN KEY REFERENCES Users(Id),
                    FullName NVARCHAR(200) NOT NULL,
                    Email NVARCHAR(200) NOT NULL,
                    Phone NVARCHAR(50) NOT NULL,
                    NicNumber NVARCHAR(50) NOT NULL,
                    NicImageUrl NVARCHAR(MAX) NULL,
                    Location NVARCHAR(300) NOT NULL,
                    District NVARCHAR(100) NOT NULL,
                    City NVARCHAR(100) NOT NULL,
                    PostalCode NVARCHAR(20) NOT NULL,
                    Reason NVARCHAR(MAX) NOT NULL,
                    Skills NVARCHAR(500) NOT NULL,
                    Availability NVARCHAR(50) NOT NULL DEFAULT 'available',
                    Status NVARCHAR(20) NOT NULL DEFAULT 'pending',
                    AppliedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
                    ReviewedAt DATETIME2 NULL,
                    ReviewedBy NVARCHAR(120) NULL,
                    ReviewNotes NVARCHAR(MAX) NULL
                );
                CREATE UNIQUE INDEX IX_VolunteerApplications_ReferenceCode ON VolunteerApplications(ReferenceCode);
                CREATE INDEX IX_VolunteerApplications_Email ON VolunteerApplications(Email);
                CREATE INDEX IX_VolunteerApplications_Status ON VolunteerApplications(Status);
            END
            ELSE
            BEGIN
                IF COL_LENGTH('VolunteerApplications', 'NicImageUrl') IS NULL
                    ALTER TABLE VolunteerApplications ADD NicImageUrl NVARCHAR(MAX) NULL;
                IF COL_LENGTH('VolunteerApplications', 'UserId') IS NULL
                    ALTER TABLE VolunteerApplications ADD UserId INT NULL;
                IF COL_LENGTH('VolunteerApplications', 'ReferenceCode') IS NULL
                    ALTER TABLE VolunteerApplications ADD ReferenceCode NVARCHAR(50) NOT NULL DEFAULT '';
                IF COL_LENGTH('VolunteerApplications', 'Phone') IS NULL
                    ALTER TABLE VolunteerApplications ADD Phone NVARCHAR(50) NOT NULL DEFAULT '';
                IF COL_LENGTH('VolunteerApplications', 'District') IS NULL
                    ALTER TABLE VolunteerApplications ADD District NVARCHAR(100) NOT NULL DEFAULT '';
                IF COL_LENGTH('VolunteerApplications', 'City') IS NULL
                    ALTER TABLE VolunteerApplications ADD City NVARCHAR(100) NOT NULL DEFAULT '';
                IF COL_LENGTH('VolunteerApplications', 'PostalCode') IS NULL
                    ALTER TABLE VolunteerApplications ADD PostalCode NVARCHAR(20) NOT NULL DEFAULT '';
                IF COL_LENGTH('VolunteerApplications', 'Reason') IS NULL
                    ALTER TABLE VolunteerApplications ADD Reason NVARCHAR(MAX) NOT NULL DEFAULT '';
                IF COL_LENGTH('VolunteerApplications', 'Skills') IS NULL
                    ALTER TABLE VolunteerApplications ADD Skills NVARCHAR(500) NOT NULL DEFAULT '';
                IF COL_LENGTH('VolunteerApplications', 'Availability') IS NULL
                    ALTER TABLE VolunteerApplications ADD Availability NVARCHAR(50) NOT NULL DEFAULT 'available';
                IF COL_LENGTH('VolunteerApplications', 'Status') IS NULL
                    ALTER TABLE VolunteerApplications ADD Status NVARCHAR(20) NOT NULL DEFAULT 'pending';
                IF COL_LENGTH('VolunteerApplications', 'AppliedAt') IS NULL
                    ALTER TABLE VolunteerApplications ADD AppliedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE();
                IF COL_LENGTH('VolunteerApplications', 'ReviewedAt') IS NULL
                    ALTER TABLE VolunteerApplications ADD ReviewedAt DATETIME2 NULL;
                IF COL_LENGTH('VolunteerApplications', 'ReviewedBy') IS NULL
                    ALTER TABLE VolunteerApplications ADD ReviewedBy NVARCHAR(120) NULL;
                IF COL_LENGTH('VolunteerApplications', 'ReviewNotes') IS NULL
                    ALTER TABLE VolunteerApplications ADD ReviewNotes NVARCHAR(MAX) NULL;
            END

            IF OBJECT_ID('VolunteerTasks', 'U') IS NOT NULL
            BEGIN
                IF COL_LENGTH('VolunteerTasks', 'ShelterId') IS NULL
                    ALTER TABLE VolunteerTasks ADD ShelterId INT NULL;
                IF COL_LENGTH('VolunteerTasks', 'CrisisId') IS NULL
                    ALTER TABLE VolunteerTasks ADD CrisisId INT NULL;
                IF COL_LENGTH('VolunteerTasks', 'CreatedById') IS NULL
                    ALTER TABLE VolunteerTasks ADD CreatedById INT NULL;
            END

            IF OBJECT_ID('VolunteerProfiles', 'U') IS NOT NULL
            BEGIN
                IF COL_LENGTH('VolunteerProfiles', 'CreatedAt') IS NULL
                    ALTER TABLE VolunteerProfiles ADD CreatedAt DATETIME2 NOT NULL DEFAULT GETUTCDATE();
            END

            -- Ensure test & development accounts have their single designated roles
            UPDATE Users SET Role = 'Emergency Coordinator' WHERE (Email LIKE '%coord%' OR Email LIKE '%madha%') AND Role = 'Affected Person';
            IF OBJECT_ID('UserRoles', 'U') IS NOT NULL
            BEGIN
                -- Clean up any dual-role bleeding where coordinators were given System Admin
                DELETE ur FROM UserRoles ur
                JOIN Users u ON u.Id = ur.UserId
                WHERE (u.Email LIKE '%coord%' OR u.Email LIKE '%madha%') AND ur.Role = 'System Admin';

                INSERT INTO UserRoles (UserId, Role)
                SELECT u.Id, 'Emergency Coordinator'
                FROM Users u
                WHERE (u.Email LIKE '%coord%' OR u.Email LIKE '%madha%')
                  AND NOT EXISTS (SELECT 1 FROM UserRoles ur WHERE ur.UserId = u.Id AND ur.Role = 'Emergency Coordinator');

                INSERT INTO UserRoles (UserId, Role)
                SELECT u.Id, 'System Admin'
                FROM Users u
                WHERE u.Email LIKE '%admin%'
                  AND NOT EXISTS (SELECT 1 FROM UserRoles ur WHERE ur.UserId = u.Id AND ur.Role = 'System Admin');
            END
        ");
    }

    public static async Task SeedAsync(AppDbContext db)
    {
        await EnsureSchemaAsync(db);

        var hasOldCrisisUsers = await db.Users.AnyAsync(u => u.Email.Contains("@crisis.org"));
        var hasGmailAdmin = await db.Users.AnyAsync(u => u.Email == "admincrisissl@gmail.com");
        var hasUserRoles = await db.UserRoles.AnyAsync();

        if (!hasOldCrisisUsers && hasGmailAdmin && hasUserRoles && await db.CrisisEvents.AnyAsync())
        {
            return;
        }

        await ClearAllDataAsync(db);

        var pw = BCrypt.Net.BCrypt.HashPassword(DemoPassword);

        // 1. Organisations
        var grco = new Organisation { Name = "Global Relief Coordination Office", Type = "un", Country = "International", ContactEmail = "ops@grco.org" };
        var rc = new Organisation { Name = "Red Crescent Response Team", Type = "ngo", Country = "Sri Lanka", ContactEmail = "dispatch@rcrt.lk" };
        var gov = new Organisation { Name = "Disaster Management Centre (Gov)", Type = "government", Country = "Sri Lanka", ContactEmail = "dmc@gov.lk" };
        var map = new Organisation { Name = "Medical Aid Partners", Type = "ngo", Country = "Sri Lanka", ContactEmail = "field@map.org" };
        db.Organisations.AddRange(grco, rc, gov, map);
        await db.SaveChangesAsync();

        // 2. Users (10 authorized accounts)
        User U(string e, string n, string friendlyRole, int? orgId = null, string? ph = null) =>
            new() {
                Email = e.Trim().ToLowerInvariant(),
                FullName = n,
                Role = friendlyRole,
                OrganisationId = orgId,
                Phone = ph,
                PasswordHash = pw,
                PreferredLanguage = "en",
                UserRoles = new List<UserRole> { new() { Role = friendlyRole } }
            };

        var admin = U("admincrisissl@gmail.com", "System Admin", Roles.SystemAdminRole, grco.Id, "+94770000001");
        var coord = U("coordinatorcrisissl@gmail.com", "Emergency Coordinator", Roles.EmergencyCoordinatorRole, grco.Id, "+94770000002");
        var coord2 = U("coordinatorcrisisl@gmail.com", "Emergency Coordinator", Roles.EmergencyCoordinatorRole, grco.Id, "+94770000002");
        var caseMgr = U("casemanagercrisis@gmail.com", "Case Manager", Roles.CaseManagerRole, gov.Id, "+94770000003");
        var logistics = U("logisticscrisissl@gmail.com", "Logistics Manager", Roles.LogisticsManagerRole, rc.Id, "+94770000004");
        var shelterAdmin = U("adminshelter@gmail.com", "Shelter Admin", Roles.ShelterAdminRole, gov.Id, "+94770000005");
        var volCoord = U("volunteerscrisis@gmail.com", "Volunteer Coordinator", Roles.VolunteerCoordinatorRole, rc.Id, "+94770000006");
        var donorUser = U("donorcrisis@gmail.com", "Donor", Roles.DonorRole, null, "+94770000007");
        var partnerOfficer = U("patnerofficer@gmail.com", "Partner Officer", Roles.PartnerOfficerRole, map.Id, "+94770000008");
        var citizen = U("sacheeranimesh@gmail.com", "Sacheera Nimesh", Roles.AffectedPersonRole, null, "+94771234567");
        var vol1 = U("volunteercrisissl@gmail.com", "Volunteer Officer", Roles.VolunteerRole, null, "+94772000001");

        var users = new[] { admin, coord, coord2, caseMgr, logistics, shelterAdmin, volCoord, donorUser, partnerOfficer, citizen, vol1 };
        db.Users.AddRange(users);
        await db.SaveChangesAsync();

        // 3. Crisis Events (2 events)
        var flood = new CrisisEvent
        {
            Name = "Kalu Ganga Monsoon Flooding 2026",
            Type = "flood",
            Severity = 4,
            Status = "active",
            Country = "Sri Lanka",
            Region = "Sabaragamuwa / Western",
            Description = "Severe monsoon flooding and landslides along the Kalu Ganga basin affecting Ratnapura and Kalutara districts.",
            CenterLat = 6.66,
            CenterLng = 80.15,
            RadiusKm = 45,
            CreatedById = coord.Id
        };
        var landslide = new CrisisEvent
        {
            Name = "Central Highlands Landslide Watch",
            Type = "landslide",
            Severity = 3,
            Status = "monitoring",
            Country = "Sri Lanka",
            Region = "Central",
            Description = "Landslide early-warning zones around Kegalle and Kandy after sustained rainfall.",
            CenterLat = 7.25,
            CenterLng = 80.45,
            RadiusKm = 30,
            CreatedById = coord.Id
        };
        db.CrisisEvents.AddRange(flood, landslide);
        await db.SaveChangesAsync();

        // 4. Shelters (Sri Lanka)
        var shelters = new[]
        {
            new Shelter { Name = "Ratnapura Central College Shelter", CrisisId = flood.Id, OrganisationId = gov.Id, Address = "Main St, Ratnapura", Lat = 6.6847, Lng = 80.4025, Capacity = 300, Occupancy = 212, WheelchairAccessible = true, HasMedical = true, FamilyFriendly = true, Facilities = "kitchen,medical post,generator,water tanks", Status = "open" },
            new Shelter { Name = "Kalutara Community Hall", CrisisId = flood.Id, OrganisationId = rc.Id, Address = "Galle Rd, Kalutara", Lat = 6.5862, Lng = 79.9615, Capacity = 150, Occupancy = 148, WheelchairAccessible = false, HasMedical = false, FamilyFriendly = true, Facilities = "kitchen,toilets", Status = "open" },
            new Shelter { Name = "Horana Temple Grounds", CrisisId = flood.Id, OrganisationId = map.Id, Address = "Temple Rd, Horana", Lat = 6.7155, Lng = 80.0622, Capacity = 120, Occupancy = 40, WheelchairAccessible = true, HasMedical = false, FamilyFriendly = true, Facilities = "toilets,water tanks", Status = "open" },
            new Shelter { Name = "Eheliyagoda Sports Complex", CrisisId = flood.Id, OrganisationId = gov.Id, Address = "Eheliyagoda", Lat = 6.8477, Lng = 80.2622, Capacity = 400, Occupancy = 95, WheelchairAccessible = true, HasMedical = true, FamilyFriendly = true, Facilities = "kitchen,medical post,generator,showers", Status = "open" }
        };
        db.Shelters.AddRange(shelters);

        // 5. Resources (13 in Sri Lanka)
        db.Resources.AddRange(
            new Resource { Name = "Dry ration packs (family, 3 days)", Category = "food", Unit = "packs", QuantityTotal = 1200, QuantityAvailable = 310, ReorderThreshold = 200, OrganisationId = rc.Id, CrisisId = flood.Id, WarehouseName = "Ratnapura Depot", Lat = 6.69, Lng = 80.39, ExpiresAt = DateTime.UtcNow.AddDays(60) },
            new Resource { Name = "Ready-to-eat meals", Category = "food", Unit = "meals", QuantityTotal = 5000, QuantityAvailable = 1800, ReorderThreshold = 500, OrganisationId = gov.Id, CrisisId = flood.Id, WarehouseName = "Kalutara Warehouse", Lat = 6.59, Lng = 79.97, ExpiresAt = DateTime.UtcNow.AddDays(10) },
            new Resource { Name = "Bottled water (1L)", Category = "water", Unit = "bottles", QuantityTotal = 20000, QuantityAvailable = 4200, ReorderThreshold = 3000, OrganisationId = rc.Id, CrisisId = flood.Id, WarehouseName = "Ratnapura Depot", Lat = 6.69, Lng = 80.39 },
            new Resource { Name = "Water purification tablets", Category = "water", Unit = "strips", QuantityTotal = 3000, QuantityAvailable = 2600, ReorderThreshold = 300, OrganisationId = map.Id, CrisisId = flood.Id, WarehouseName = "Horana Field Store", Lat = 6.71, Lng = 80.06 },
            new Resource { Name = "Emergency medical kits", Category = "medicine", Unit = "kits", QuantityTotal = 200, QuantityAvailable = 18, ReorderThreshold = 25, OrganisationId = map.Id, CrisisId = flood.Id, WarehouseName = "Horana Field Store", Lat = 6.71, Lng = 80.06 },
            new Resource { Name = "Insulin (cold chain)", Category = "medicine", Unit = "vials", QuantityTotal = 120, QuantityAvailable = 36, ReorderThreshold = 30, OrganisationId = map.Id, CrisisId = flood.Id, WarehouseName = "Colombo Medical Hub", Lat = 6.92, Lng = 79.86, ColdChain = true, ExpiresAt = DateTime.UtcNow.AddDays(20) },
            new Resource { Name = "Antibiotics (general)", Category = "medicine", Unit = "courses", QuantityTotal = 600, QuantityAvailable = 410, ReorderThreshold = 100, OrganisationId = gov.Id, CrisisId = flood.Id, WarehouseName = "Kalutara Warehouse", Lat = 6.59, Lng = 79.97 },
            new Resource { Name = "4x4 rescue trucks", Category = "vehicle", Unit = "vehicles", QuantityTotal = 8, QuantityAvailable = 2, ReorderThreshold = 2, OrganisationId = gov.Id, CrisisId = flood.Id, WarehouseName = "DMC Motor Pool Ratnapura", Lat = 6.68, Lng = 80.41 },
            new Resource { Name = "Inflatable rescue boats", Category = "vehicle", Unit = "boats", QuantityTotal = 6, QuantityAvailable = 1, ReorderThreshold = 2, OrganisationId = rc.Id, CrisisId = flood.Id, WarehouseName = "Kalutara Warehouse", Lat = 6.59, Lng = 79.97 },
            new Resource { Name = "Ambulances", Category = "vehicle", Unit = "vehicles", QuantityTotal = 4, QuantityAvailable = 1, ReorderThreshold = 1, OrganisationId = map.Id, CrisisId = flood.Id, WarehouseName = "Colombo Medical Hub", Lat = 6.92, Lng = 79.86 },
            new Resource { Name = "Family tents", Category = "equipment", Unit = "tents", QuantityTotal = 500, QuantityAvailable = 140, ReorderThreshold = 100, OrganisationId = grco.Id, CrisisId = flood.Id, WarehouseName = "Eheliyagoda Hub", Lat = 6.85, Lng = 80.26 },
            new Resource { Name = "Wheelchairs / mobility aids", Category = "equipment", Unit = "units", QuantityTotal = 40, QuantityAvailable = 12, ReorderThreshold = 10, OrganisationId = grco.Id, CrisisId = flood.Id, WarehouseName = "Eheliyagoda Hub", Lat = 6.85, Lng = 80.26 },
            new Resource { Name = "Search & rescue teams", Category = "personnel", Unit = "teams", QuantityTotal = 5, QuantityAvailable = 1, ReorderThreshold = 1, OrganisationId = gov.Id, CrisisId = flood.Id, WarehouseName = "DMC Motor Pool Ratnapura", Lat = 6.68, Lng = 80.41 }
        );

        // 6. Volunteer Profiles
        db.VolunteerProfiles.AddRange(
            new VolunteerProfile { UserId = vol1.Id, Skills = "medical,counselling,translation,driving,search_rescue", Languages = "en,si,ta", Availability = "available", MaxTravelKm = 40, Verified = true, Lat = 6.7, Lng = 80.38, CompletedTasks = 7 }
        );

        // 7. Campaigns & Donations
        var camp1 = new Campaign { Name = "Kalu Ganga Flood Relief Appeal", CrisisId = flood.Id, GoalAmount = 250000, RaisedAmount = 86500, SpentAmount = 41200, Currency = "USD", Status = "active" };
        var camp2 = new Campaign { Name = "Shelter Winterisation Fund", CrisisId = flood.Id, GoalAmount = 60000, RaisedAmount = 12000, SpentAmount = 3000, Currency = "USD", Status = "active" };
        db.Campaigns.AddRange(camp1, camp2);
        await db.SaveChangesAsync();

        db.Donations.AddRange(
            new Donation { DonorId = donorUser.Id, DonorName = "Priya Raman", CampaignId = camp1.Id, Kind = "monetary", Amount = 5000, Currency = "USD", Category = "general", ReviewStatus = "accepted" },
            new Donation { DonorName = "Anonymous corporate donor", CampaignId = camp1.Id, Kind = "monetary", Amount = 50000, Currency = "USD", Category = "medical", ReviewStatus = "accepted" },
            new Donation { DonorName = "Colombo Rotary Club", CampaignId = camp1.Id, Kind = "material", Currency = "USD", ItemDescription = "Dry ration packs", ItemQuantity = 400, Category = "food", ReviewStatus = "accepted" },
            new Donation { DonorName = "Unknown offshore entity", CampaignId = camp1.Id, Kind = "monetary", Amount = 31500, Currency = "USD", Category = "general", Flagged = true, FlagReason = "Large amount from unverified donor with no contact details; 3 similar transfers in 10 minutes", ReviewStatus = "under_review" }
        );

        // 8. Public Alerts
        db.PublicAlerts.AddRange(
            new PublicAlert { CrisisId = flood.Id, Title = "Kalu Ganga water level RED alert", Body = "River levels at Ratnapura gauge exceed major flood level. Residents in low-lying areas of Ratnapura town should move to designated shelters immediately.", Severity = "danger", CreatedById = coord.Id },
            new PublicAlert { CrisisId = flood.Id, Title = "Boil water advisory – Kalutara", Body = "Municipal water supply may be contaminated. Boil water for at least one minute before drinking. Purification tablets are available at Kalutara Community Hall.", Severity = "warning", CreatedById = coord.Id },
            new PublicAlert { CrisisId = flood.Id, Title = "New shelter opened: Eheliyagoda Sports Complex", Body = "Capacity 400 with medical post and accessible facilities. Free transport from Ratnapura bus stand every 2 hours.", Severity = "info", CreatedById = shelterAdmin.Id }
        );

        // 9. Assistance Requests (12 Sri Lanka requests for Sacheera Nimesh)
        var now = DateTime.UtcNow;
        DateTime Ago(double hours) => now.AddHours(-hours);

        var reqs = new[]
        {
            new AssistanceRequest { ReferenceCode = "REQ-SEED-001", RequesterId = citizen.Id, CrisisId = flood.Id, Category = "rescue", Title = "Family trapped on roof, water rising", Description = "We are 4 people including my elderly mother trapped on the roof near the Ratnapura bridge. Water is rising fast, we need a boat urgently.", PeopleAffected = 4, SelfReportedUrgency = 5, LocationText = "Near Ratnapura bridge, Kalu Ganga bank", Lat = 6.6805, Lng = 80.3985, HasVulnerablePersons = true, MedicalEmergency = false, Status = RequestStatus.Verified, PriorityScore = 92, Escalated = true, CreatedAt = Ago(3), FirstResponseAt = Ago(2.5), DueAt = Ago(1), UpdatedAt = Ago(3) },
            new AssistanceRequest { ReferenceCode = "REQ-SEED-002", RequesterId = citizen.Id, CrisisId = flood.Id, Category = "medicine", Title = "Insulin needed for diabetic child", Description = "My 9 year old daughter is diabetic and we lost her insulin in the flood. She needs insulin within the day. We are at Kalutara Community Hall.", PeopleAffected = 2, SelfReportedUrgency = 5, LocationText = "Kalutara Community Hall", Lat = 6.5862, Lng = 79.9615, HasVulnerablePersons = true, MedicalEmergency = true, Status = RequestStatus.Assigned, PriorityScore = 88, Language = "en", AssignedToId = caseMgr.Id, AssignedOrganisationId = map.Id, CreatedAt = Ago(6), FirstResponseAt = Ago(5), DueAt = Ago(4), UpdatedAt = Ago(6) },
            new AssistanceRequest { ReferenceCode = "REQ-SEED-003", RequesterId = citizen.Id, CrisisId = flood.Id, Category = "shelter", Title = "House flooded, need temporary shelter for 6", Description = "Ground floor fully flooded, we cannot stay. Six people including two children and my father who uses a wheelchair.", PeopleAffected = 6, SelfReportedUrgency = 4, LocationText = "Muwagama, Ratnapura", Lat = 6.6701, Lng = 80.3812, HasVulnerablePersons = true, MedicalEmergency = false, Status = RequestStatus.UnderReview, PriorityScore = null, CreatedAt = Ago(1.5), DueAt = now.AddHours(4.5), UpdatedAt = Ago(1.5) },
            new AssistanceRequest { ReferenceCode = "REQ-SEED-004", RequesterId = citizen.Id, CrisisId = flood.Id, Category = "food", Title = "No food for 3 days in Panadura settlement", Description = "Around 25 families cut off in the settlement. No food supplies have reached us for three days. Many children.", PeopleAffected = 80, SelfReportedUrgency = 4, LocationText = "Wadduwa settlement, Panadura", Lat = 6.6633, Lng = 79.9294, HasVulnerablePersons = true, MedicalEmergency = false, Status = RequestStatus.Verified, PriorityScore = 71, CreatedAt = Ago(20), FirstResponseAt = Ago(18), DueAt = now.AddHours(2), UpdatedAt = Ago(20) },
            new AssistanceRequest { ReferenceCode = "REQ-SEED-005", RequesterId = citizen.Id, CrisisId = flood.Id, Category = "water", Title = "Drinking water for displaced group", Description = "About 40 people sheltering at the temple with no clean drinking water. Well is contaminated.", PeopleAffected = 40, SelfReportedUrgency = 4, LocationText = "Horana temple grounds", Lat = 6.7155, Lng = 80.0622, HasVulnerablePersons = false, MedicalEmergency = false, Status = RequestStatus.InProgress, PriorityScore = 64, AssignedToId = caseMgr.Id, AssignedOrganisationId = rc.Id, CreatedAt = Ago(30), FirstResponseAt = Ago(27), DueAt = now.AddHours(10), UpdatedAt = Ago(30) },
            new AssistanceRequest { ReferenceCode = "REQ-SEED-006", RequesterId = citizen.Id, CrisisId = flood.Id, Category = "transport", Title = "Transport to shelter for elderly couple", Description = "My grandparents aged 80+ cannot walk to the shelter. Need vehicle pickup from Dodangoda.", PeopleAffected = 2, SelfReportedUrgency = 3, LocationText = "Dodangoda, Kalutara", Lat = 6.5603, Lng = 80.0381, HasVulnerablePersons = true, MedicalEmergency = false, Status = RequestStatus.Fulfilled, PriorityScore = 58, CreatedAt = Ago(50), FirstResponseAt = Ago(46), ResolvedAt = Ago(40), DueAt = Ago(26), FeedbackRating = 5, FeedbackComment = "Volunteers arrived within two hours. Thank you.", UpdatedAt = Ago(50) },
            new AssistanceRequest { ReferenceCode = "REQ-SEED-007", RequesterId = citizen.Id, CrisisId = flood.Id, Category = "food", Title = "Food packs for 12 families", Description = "Twelve families marooned at Kiriella, need dry rations.", PeopleAffected = 48, SelfReportedUrgency = 3, LocationText = "Kiriella", Lat = 6.7406, Lng = 80.3139, HasVulnerablePersons = false, MedicalEmergency = false, Status = RequestStatus.Closed, PriorityScore = 52, CreatedAt = Ago(80), FirstResponseAt = Ago(75), ResolvedAt = Ago(60), DueAt = Ago(56), FeedbackRating = 4, UpdatedAt = Ago(80) },
            new AssistanceRequest { ReferenceCode = "REQ-SEED-008", RequesterId = citizen.Id, CrisisId = flood.Id, Category = "medicine", Title = "Fever and diarrhoea spreading in shelter", Description = "Several children at the hall have fever and diarrhoea. Need medical team and oral rehydration salts.", PeopleAffected = 15, SelfReportedUrgency = 4, LocationText = "Kalutara Community Hall", Lat = 6.5862, Lng = 79.9615, HasVulnerablePersons = true, MedicalEmergency = true, Status = RequestStatus.Closed, PriorityScore = 79, CreatedAt = Ago(110), FirstResponseAt = Ago(108), ResolvedAt = Ago(96), DueAt = Ago(108), FeedbackRating = 5, UpdatedAt = Ago(110) },
            new AssistanceRequest { ReferenceCode = "REQ-SEED-009", RequesterId = citizen.Id, CrisisId = flood.Id, Category = "water", Title = "Water supply for Elapatha village", Description = "Village of 200 people, water line broken by landslide.", PeopleAffected = 200, SelfReportedUrgency = 3, LocationText = "Elapatha", Lat = 6.6219, Lng = 80.3272, HasVulnerablePersons = false, MedicalEmergency = false, Status = RequestStatus.Fulfilled, PriorityScore = 60, CreatedAt = Ago(140), FirstResponseAt = Ago(130), ResolvedAt = Ago(100), DueAt = Ago(116), FeedbackRating = 3, UpdatedAt = Ago(140) },
            new AssistanceRequest { ReferenceCode = "REQ-SEED-010", RequesterId = citizen.Id, CrisisId = flood.Id, Category = "food", Title = "Baby formula urgently needed", Description = "Two infants under 6 months with no formula at the Beruwala evacuation point.", PeopleAffected = 4, SelfReportedUrgency = 5, LocationText = "Beruwala evacuation point", Lat = 6.4788, Lng = 79.9828, HasVulnerablePersons = true, MedicalEmergency = false, Status = RequestStatus.Closed, PriorityScore = 74, CreatedAt = Ago(170), FirstResponseAt = Ago(168), ResolvedAt = Ago(160), DueAt = Ago(164), FeedbackRating = 5, UpdatedAt = Ago(170) },
            new AssistanceRequest { ReferenceCode = "REQ-SEED-011", RequesterId = citizen.Id, CrisisId = flood.Id, Category = "shelter", Title = "Roof blown off, need tents", Description = "Storm removed our roof; 3 families need tents in Pelmadulla.", PeopleAffected = 11, SelfReportedUrgency = 3, LocationText = "Pelmadulla", Lat = 6.6219, Lng = 80.5386, HasVulnerablePersons = false, MedicalEmergency = false, Status = RequestStatus.Closed, PriorityScore = 49, CreatedAt = Ago(200), FirstResponseAt = Ago(190), ResolvedAt = Ago(150), DueAt = Ago(176), FeedbackRating = 4, UpdatedAt = Ago(200) },
            new AssistanceRequest { ReferenceCode = "REQ-SEED-012", RequesterId = citizen.Id, CrisisId = flood.Id, Category = "rescue", Title = "Car swept into canal, driver missing", Description = "A car was swept into the canal at Bulathsinhala, driver missing.", PeopleAffected = 1, SelfReportedUrgency = 5, LocationText = "Bulathsinhala", Lat = 6.6633, Lng = 80.1763, HasVulnerablePersons = false, MedicalEmergency = true, Status = RequestStatus.Closed, PriorityScore = 95, CreatedAt = Ago(260), FirstResponseAt = Ago(259.5), ResolvedAt = Ago(250), DueAt = Ago(258), FeedbackRating = 4, UpdatedAt = Ago(260) }
        };
        db.AssistanceRequests.AddRange(reqs);
        await db.SaveChangesAsync();

        // 10. Request History
        foreach (var r in reqs)
        {
            db.RequestHistory.Add(new RequestHistory
            {
                RequestId = r.Id,
                ActorId = r.RequesterId,
                Action = "submitted",
                FromStatus = null,
                ToStatus = RequestStatus.Submitted,
                Note = "Seeded request submission",
                CreatedAt = r.CreatedAt
            });
        }
        await db.SaveChangesAsync();

        // 11. Volunteer Tasks
        db.VolunteerTasks.AddRange(
            new VolunteerTask
            {
                Title = "Distribute water at Horana temple",
                Description = "Deliver and distribute 400 bottles of water; coordinate with temple committee.",
                RequiredSkills = "driving,logistics",
                RequestId = reqs[4].Id,
                CrisisId = flood.Id,
                Lat = 6.7155,
                Lng = 80.0622,
                Status = "open",
                CreatedById = volCoord.Id
            },
            new VolunteerTask
            {
                Title = "Medical screening at Kalutara hall",
                Description = "Assist medical team with triage and translation for Spanish/Tamil speaking families.",
                RequiredSkills = "medical,translation",
                ShelterId = shelters[1].Id,
                CrisisId = flood.Id,
                Lat = 6.5862,
                Lng = 79.9615,
                Status = "open",
                CreatedById = volCoord.Id
            }
        );
        await db.SaveChangesAsync();

        // 12. Outbox Jobs
        var pending = await db.AssistanceRequests.Where(r => r.Status == RequestStatus.Submitted || r.Status == RequestStatus.UnderReview).ToListAsync();
        foreach (var r in pending)
        {
            db.OutboxJobs.Add(new OutboxJob
            {
                Type = "request.analyse",
                PayloadJson = $"{{\"requestId\":{r.Id}}}",
                DedupeKey = $"request.analyse:{r.Id}"
            });
        }
        await db.SaveChangesAsync();
    }
}
