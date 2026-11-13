using CrisisPlatform.Api.Domain;
using Microsoft.EntityFrameworkCore;

namespace CrisisPlatform.Api.Infrastructure;

public static class DbSeeder
{
    public const string DemoPassword = "Password123!";
    public static async Task SeedAsync(AppDbContext db)
    {
        if (await db.Users.AnyAsync()) return;
        var pw = BCrypt.Net.BCrypt.HashPassword(DemoPassword);
        var grco = new Organisation { Name = "Global Relief Coordination Office", Type = "un", Country = "International" };
        var rc = new Organisation { Name = "Red Crescent Response Team", Type = "ngo", Country = "Sri Lanka" };
        var gov = new Organisation { Name = "Disaster Management Centre (Gov)", Type = "government", Country = "Sri Lanka" };
        var map = new Organisation { Name = "Medical Aid Partners", Type = "ngo", Country = "Sri Lanka" };
        db.Organisations.AddRange(grco, rc, gov, map);
        User U(string e, string n, string r, Organisation? o = null, string? ph = null, string lang = "en") => new() { Email = e, FullName = n, Role = r, Organisation = o, Phone = ph, PasswordHash = pw, PreferredLanguage = lang };
        var users = new[] {
            U("admin@crisis.org", "Ava Systems", Roles.Admin, grco, "+94770000001"), U("coordinator@crisis.org", "Nadia Perera", Roles.Coordinator, grco, "+94770000002"), U("casemanager@crisis.org", "Kamal Jayasuriya", Roles.CaseManager, gov, "+94770000003"),
            U("logistics@crisis.org", "Ruwan Silva", Roles.LogisticsManager, rc, "+94770000004"), U("shelter@crisis.org", "Dilani Fernando", Roles.ShelterAdmin, gov, "+94770000005"), U("volunteers@crisis.org", "Tharindu Bandara", Roles.VolunteerCoordinator, rc, "+94770000006"),
            U("donor@crisis.org", "Priya Raman", Roles.Donor, null, "+94770000007"), U("partner@crisis.org", "Dr. Imran Khan", Roles.PartnerOfficer, map, "+94770000008"), U("citizen@crisis.org", "Sunil Wickrama", Roles.Citizen, null, "+94771234567"),
            U("maria@crisis.org", "Maria Gomez", Roles.Citizen, null, "+94771234568", "es"), U("vol1@crisis.org", "Asha Kumari", Roles.Volunteer, null, "+94772000001"), U("vol2@crisis.org", "Nimal Dias", Roles.Volunteer, null, "+94772000002") };
        db.Users.AddRange(users);
        var flood = new CrisisEvent { Name = "Kalu Ganga Monsoon Flooding 2026", Type = "flood", Severity = 4, Country = "Sri Lanka", Region = "Sabaragamuwa / Western", CenterLat = 6.66, CenterLng = 80.15, RadiusKm = 45 };
        db.CrisisEvents.Add(flood);
        await db.SaveChangesAsync();
        db.Shelters.AddRange(
            new Shelter { Name = "Ratnapura Central College Shelter", CrisisId = flood.Id, OrganisationId = gov.Id, Address = "Main St, Ratnapura", Lat = 6.6847, Lng = 80.4025, Capacity = 300, Occupancy = 212, WheelchairAccessible = true, HasMedical = true, Facilities = "kitchen,medical post,generator" },
            new Shelter { Name = "Kalutara Community Hall", CrisisId = flood.Id, OrganisationId = rc.Id, Address = "Galle Rd, Kalutara", Lat = 6.5862, Lng = 79.9615, Capacity = 150, Occupancy = 148, Facilities = "kitchen,toilets" },
            new Shelter { Name = "Horana Temple Grounds", CrisisId = flood.Id, OrganisationId = map.Id, Address = "Temple Rd, Horana", Lat = 6.7155, Lng = 80.0622, Capacity = 120, Occupancy = 40, WheelchairAccessible = true, Facilities = "toilets,water tanks" },
            new Shelter { Name = "Eheliyagoda Sports Complex", CrisisId = flood.Id, OrganisationId = gov.Id, Address = "Eheliyagoda", Lat = 6.8477, Lng = 80.2622, Capacity = 400, Occupancy = 95, WheelchairAccessible = true, HasMedical = true, Facilities = "kitchen,medical post,showers" });
        db.Resources.AddRange(
            new Resource { Name = "Dry ration packs (family, 3 days)", Category = "food", Unit = "packs", QuantityTotal = 1200, QuantityAvailable = 310, ReorderThreshold = 200, OrganisationId = rc.Id, CrisisId = flood.Id, WarehouseName = "Ratnapura Depot", Lat = 6.69, Lng = 80.39 },
            new Resource { Name = "Bottled water (1L)", Category = "water", Unit = "bottles", QuantityTotal = 20000, QuantityAvailable = 4200, ReorderThreshold = 3000, OrganisationId = rc.Id, CrisisId = flood.Id, WarehouseName = "Ratnapura Depot", Lat = 6.69, Lng = 80.39 },
            new Resource { Name = "Emergency medical kits", Category = "medicine", Unit = "kits", QuantityTotal = 200, QuantityAvailable = 18, ReorderThreshold = 25, OrganisationId = map.Id, CrisisId = flood.Id, WarehouseName = "Horana Field Store", Lat = 6.71, Lng = 80.06 },
            new Resource { Name = "Insulin (cold chain)", Category = "medicine", Unit = "vials", QuantityTotal = 120, QuantityAvailable = 36, ReorderThreshold = 30, OrganisationId = map.Id, CrisisId = flood.Id, WarehouseName = "Colombo Medical Hub", Lat = 6.92, Lng = 79.86, ColdChain = true, ExpiresAt = DateTime.UtcNow.AddDays(20) },
            new Resource { Name = "Antibiotics (general)", Category = "medicine", Unit = "courses", QuantityTotal = 600, QuantityAvailable = 410, ReorderThreshold = 100, OrganisationId = gov.Id, CrisisId = flood.Id, WarehouseName = "Kalutara Warehouse", Lat = 6.59, Lng = 79.97 },
            new Resource { Name = "Inflatable rescue boats", Category = "vehicle", Unit = "boats", QuantityTotal = 6, QuantityAvailable = 1, ReorderThreshold = 2, OrganisationId = rc.Id, CrisisId = flood.Id, WarehouseName = "Kalutara Warehouse", Lat = 6.59, Lng = 79.97 },
            new Resource { Name = "Family tents", Category = "equipment", Unit = "tents", QuantityTotal = 500, QuantityAvailable = 140, ReorderThreshold = 100, OrganisationId = grco.Id, CrisisId = flood.Id, WarehouseName = "Eheliyagoda Hub", Lat = 6.85, Lng = 80.26 });
        db.VolunteerProfiles.AddRange(
            new VolunteerProfile { UserId = users[10].Id, Skills = "medical,counselling,translation", Languages = "en,si", Verified = true, MaxTravelKm = 40, Lat = 6.7, Lng = 80.38, CompletedTasks = 7 },
            new VolunteerProfile { UserId = users[11].Id, Skills = "driving,logistics,search_rescue", Languages = "en,si,ta", Verified = true, MaxTravelKm = 60, Lat = 6.6, Lng = 79.97, CompletedTasks = 12 });
        db.PublicAlerts.AddRange(
            new PublicAlert { CrisisId = flood.Id, Title = "Kalu Ganga water level RED alert", Body = "River levels at Ratnapura gauge exceed major flood level. Residents in low-lying areas should move to designated shelters immediately.", Severity = "danger" },
            new PublicAlert { CrisisId = flood.Id, Title = "Boil water advisory – Kalutara", Body = "Municipal water supply may be contaminated. Boil water for at least one minute before drinking.", Severity = "warning" },
            new PublicAlert { CrisisId = flood.Id, Title = "New shelter opened: Eheliyagoda Sports Complex", Body = "Capacity 400 with medical post and accessible facilities.", Severity = "info" });
        db.Campaigns.Add(new Campaign { Name = "Kalu Ganga Flood Relief Appeal", CrisisId = flood.Id, GoalAmount = 250000, RaisedAmount = 86500, SpentAmount = 41200 });
        var citizen = users[8]; var maria = users[9];
        db.AssistanceRequests.AddRange(
            new AssistanceRequest { ReferenceCode = "REQ-SEED-001", RequesterId = citizen.Id, CrisisId = flood.Id, Category = "rescue", Title = "Family trapped on roof, water rising", Description = "We are 4 people including my elderly mother trapped on the roof near the Ratnapura bridge. Water is rising fast, we need a boat urgently.", PeopleAffected = 4, SelfReportedUrgency = 5, LocationText = "Near Ratnapura bridge", Lat = 6.6805, Lng = 80.3985, HasVulnerablePersons = true, Status = RequestStatus.Verified, PriorityScore = 92, Escalated = true, CreatedAt = DateTime.UtcNow.AddHours(-3), DueAt = DateTime.UtcNow.AddHours(-1), FirstResponseAt = DateTime.UtcNow.AddHours(-2.5) },
            new AssistanceRequest { ReferenceCode = "REQ-SEED-002", RequesterId = maria.Id, CrisisId = flood.Id, Category = "medicine", Title = "Insulin needed for diabetic child", Description = "My 9 year old daughter is diabetic and we lost her insulin in the flood. She needs insulin within the day. We are at Kalutara Community Hall.", PeopleAffected = 2, SelfReportedUrgency = 5, LocationText = "Kalutara Community Hall", Lat = 6.5862, Lng = 79.9615, HasVulnerablePersons = true, MedicalEmergency = true, Status = RequestStatus.Assigned, PriorityScore = 88, Language = "es", CreatedAt = DateTime.UtcNow.AddHours(-6), DueAt = DateTime.UtcNow.AddHours(-4), FirstResponseAt = DateTime.UtcNow.AddHours(-5) },
            new AssistanceRequest { ReferenceCode = "REQ-SEED-003", RequesterId = citizen.Id, CrisisId = flood.Id, Category = "shelter", Title = "House flooded, need temporary shelter for 6", Description = "Ground floor fully flooded, we cannot stay. Six people including two children and my father who uses a wheelchair.", PeopleAffected = 6, SelfReportedUrgency = 4, LocationText = "Muwagama, Ratnapura", Lat = 6.6701, Lng = 80.3812, HasVulnerablePersons = true, Status = RequestStatus.Submitted, CreatedAt = DateTime.UtcNow.AddHours(-1.5) });
        await db.SaveChangesAsync();
        var pending = await db.AssistanceRequests.Where(r => r.Status == RequestStatus.Submitted).ToListAsync();
        foreach (var r in pending) db.OutboxJobs.Add(new OutboxJob { Type = "request.analyse", PayloadJson = $"{{\"requestId\":{r.Id}}}", DedupeKey = $"request.analyse:{r.Id}" });
        await db.SaveChangesAsync();
    }
}
