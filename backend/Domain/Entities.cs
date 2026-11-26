using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace CrisisPlatform.Api.Domain;

// Core role definitions and normalization mapping for identity and access management.
public static class Roles
{
    public const string Citizen = "citizen", Coordinator = "coordinator", CaseManager = "case_manager", LogisticsManager = "logistics_manager",
        ShelterAdmin = "shelter_admin", VolunteerCoordinator = "volunteer_coordinator", Volunteer = "volunteer", Donor = "donor",
        PartnerOfficer = "partner_officer", Admin = "admin";

    // Standard human-readable role display names
    public const string AffectedPersonRole = "Affected Person";
    public const string EmergencyCoordinatorRole = "Emergency Coordinator";
    public const string LogisticsManagerRole = "Logistics Manager";
    public const string VolunteerCoordinatorRole = "Volunteer Coordinator";
    public const string CaseManagerRole = "Case Manager";
    public const string SystemAdminRole = "System Admin";
    public const string ShelterAdminRole = "Shelter Admin";
    public const string PartnerOfficerRole = "Partner Officer";
    public const string VolunteerRole = "Volunteer";
    public const string DonorRole = "Donor";

    public static readonly string[] All = { 
        Citizen, Coordinator, CaseManager, LogisticsManager, ShelterAdmin, VolunteerCoordinator, Volunteer, Donor, PartnerOfficer, Admin,
        AffectedPersonRole, EmergencyCoordinatorRole, LogisticsManagerRole, VolunteerCoordinatorRole, CaseManagerRole, SystemAdminRole, ShelterAdminRole, PartnerOfficerRole, VolunteerRole, DonorRole
    };
    public static readonly string[] Staff = { 
        Coordinator, CaseManager, LogisticsManager, ShelterAdmin, VolunteerCoordinator, PartnerOfficer, Admin,
        EmergencyCoordinatorRole, LogisticsManagerRole, VolunteerCoordinatorRole, CaseManagerRole, SystemAdminRole, ShelterAdminRole, PartnerOfficerRole
    };

    public static string Normalize(string? role) => (role ?? "").Trim() switch
    {
        "Affected Person" => Citizen,
        "Emergency Coordinator" => Coordinator,
        "Logistics Manager" => LogisticsManager,
        "Volunteer Coordinator" => VolunteerCoordinator,
        "Case Manager" => CaseManager,
        "System Admin" => Admin,
        "Shelter Admin" => ShelterAdmin,
        "Partner Officer" => PartnerOfficer,
        "Volunteer" => Volunteer,
        "Donor" => Donor,
        _ => role ?? Citizen
    };

    public static string ToFriendly(string? role) => (role ?? "").Trim() switch
    {
        Citizen => AffectedPersonRole,
        Coordinator => EmergencyCoordinatorRole,
        LogisticsManager => LogisticsManagerRole,
        VolunteerCoordinator => VolunteerCoordinatorRole,
        CaseManager => CaseManagerRole,
        Admin => SystemAdminRole,
        ShelterAdmin => ShelterAdminRole,
        PartnerOfficer => PartnerOfficerRole,
        Volunteer => VolunteerRole,
        Donor => DonorRole,
        _ => role ?? AffectedPersonRole
    };
}
public static class Policies
{
    public const string Staff = "Staff", Decision = "Decision", Logistics = "Logistics", Shelter = "Shelter", VolunteerMgmt = "VolunteerMgmt", AdminOnly = "AdminOnly";
}

public enum RequestStatus { Submitted, UnderReview, Verified, Assigned, InProgress, Fulfilled, Closed, Rejected, Merged }
public enum AiDecision { Pending, Approved, Modified, Rejected, Deferred }
public enum JobStatus { Pending, Processing, Done, Dead }

public class UserRole
{
    public int Id { get; set; }
    public int UserId { get; set; }
    [JsonIgnore] public User? User { get; set; }
    [MaxLength(50)] public string Role { get; set; } = "";
}

public class Organisation
{
    public int Id { get; set; }
    [MaxLength(160)] public string Name { get; set; } = "";
    [MaxLength(40)] public string Type { get; set; } = "ngo";
    [MaxLength(80)] public string Country { get; set; } = "";
    [MaxLength(120)] public string? ContactEmail { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

// Represents an authenticated system actor, associated organization, and permission scopes.
public class User
{
    public int Id { get; set; }
    [MaxLength(200)] public string Email { get; set; } = "";
    [JsonIgnore] public string PasswordHash { get; set; } = "";
    [MaxLength(120)] public string FullName { get; set; } = "";
    [MaxLength(50)] public string Role { get; set; } = Roles.Citizen;
    public List<UserRole> UserRoles { get; set; } = new();
    public int? OrganisationId { get; set; }
    public Organisation? Organisation { get; set; }
    [MaxLength(30)] public string? Phone { get; set; }
    [MaxLength(8)] public string PreferredLanguage { get; set; } = "en";
    [MaxLength(300)] public string? Address { get; set; }
    public double? Lat { get; set; }
    public double? Lng { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public List<string> GetRolesList()
    {
        var list = new List<string>();
        if (!string.IsNullOrWhiteSpace(Role))
        {
            var friendly = Roles.ToFriendly(Role);
            if (!list.Contains(friendly)) list.Add(friendly);
        }
        if (UserRoles != null)
        {
            foreach (var ur in UserRoles)
            {
                if (!string.IsNullOrWhiteSpace(ur.Role))
                {
                    var friendly = Roles.ToFriendly(ur.Role);
                    if (!list.Contains(friendly)) list.Add(friendly);
                }
            }
        }
        if (list.Count == 0) list.Add(Roles.AffectedPersonRole);
        return list;
    }
}

// Disaster incident entity capturing geographic perimeter, type, and operational severity.
public class CrisisEvent
{
    public int Id { get; set; }
    [MaxLength(160)] public string Name { get; set; } = "";
    [MaxLength(40)] public string Type { get; set; } = "flood";
    public int Severity { get; set; } = 3;
    [MaxLength(20)] public string Status { get; set; } = "active";
    [MaxLength(80)] public string Country { get; set; } = "";
    [MaxLength(120)] public string Region { get; set; } = "";
    public string? Description { get; set; }
    public double CenterLat { get; set; }
    public double CenterLng { get; set; }
    public double RadiusKm { get; set; } = 25;
    public DateTime StartedAt { get; set; } = DateTime.UtcNow;
    public int? CreatedById { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

// Inbound emergency assistance request detailing location, victim count, and SLA targets.
public class AssistanceRequest
{
    public int Id { get; set; }
    [MaxLength(40)] public string ReferenceCode { get; set; } = "";
    public int RequesterId { get; set; }
    public User? Requester { get; set; }
    public int? CrisisId { get; set; }
    [MaxLength(30)] public string Category { get; set; } = "other";
    [MaxLength(140)] public string Title { get; set; } = "";
    [MaxLength(3000)] public string Description { get; set; } = "";
    public int PeopleAffected { get; set; } = 1;
    public int SelfReportedUrgency { get; set; } = 3;
    public int? PriorityScore { get; set; }
    public RequestStatus Status { get; set; } = RequestStatus.Submitted;
    [MaxLength(300)] public string LocationText { get; set; } = "";
    public double Lat { get; set; }
    public double Lng { get; set; }
    public bool HasVulnerablePersons { get; set; }
    public bool MedicalEmergency { get; set; }
    [MaxLength(500)] public string? EvidenceUrl { get; set; }
    [MaxLength(8)] public string Language { get; set; } = "en";
    public int? AssignedToId { get; set; }
    public int? AssignedOrganisationId { get; set; }
    public int? MergedIntoId { get; set; }
    public bool Escalated { get; set; }
    public bool Suspicious { get; set; }
    public DateTime? DueAt { get; set; }
    public DateTime? FirstResponseAt { get; set; }
    public DateTime? ResolvedAt { get; set; }
    public int? FeedbackRating { get; set; }
    [MaxLength(1000)] public string? FeedbackComment { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    [Timestamp] public byte[]? RowVersion { get; set; } // Concurrency token used for optimistic concurrency detection
    public List<RequestHistory> History { get; set; } = new();
    public List<AiRecommendation> Recommendations { get; set; } = new();
}

public class RequestHistory
{
    public int Id { get; set; }
    public int RequestId { get; set; }
    public int? ActorId { get; set; }
    [MaxLength(60)] public string Action { get; set; } = "";
    public RequestStatus? FromStatus { get; set; }
    public RequestStatus? ToStatus { get; set; }
    [MaxLength(1000)] public string? Note { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

/// <summary>Audits machine-generated recommendations alongside verified human operator decisions.</summary>
public class AiRecommendation
{
    public int Id { get; set; }
    public int? RequestId { get; set; }
    [MaxLength(40)] public string Type { get; set; } = "";          // Permitted values: classification | priority | duplicate | anomaly | resource_match | shelter_match | volunteer_match | summary
    [MaxLength(60)] public string Provider { get; set; } = "";
    public string RecommendationJson { get; set; } = "{}";
    public double Confidence { get; set; }
    [MaxLength(2000)] public string Rationale { get; set; } = "";
    public AiDecision Decision { get; set; } = AiDecision.Pending;
    public int? DecisionById { get; set; }
    [MaxLength(1000)] public string? DecisionNote { get; set; }
    public string? FinalValueJson { get; set; }
    public DateTime? DecidedAt { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

// Evacuation shelter profile managing maximum capacity, occupancy, and medical readiness.
public class Shelter
{
    public int Id { get; set; }
    [MaxLength(140)] public string Name { get; set; } = "";
    public int? CrisisId { get; set; }
    public int? OrganisationId { get; set; }
    [MaxLength(300)] public string Address { get; set; } = "";
    public double Lat { get; set; }
    public double Lng { get; set; }
    public int Capacity { get; set; }
    public int Occupancy { get; set; }
    public bool WheelchairAccessible { get; set; }
    public bool HasMedical { get; set; }
    public bool FamilyFriendly { get; set; } = true;
    [MaxLength(500)] public string Facilities { get; set; } = "";
    [MaxLength(20)] public string Status { get; set; } = "open";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    [Timestamp] public byte[]? RowVersion { get; set; }
}

public class ShelterAllocation
{
    public int Id { get; set; }
    public int ShelterId { get; set; }
    public int? RequestId { get; set; }
    public int? UserId { get; set; }
    public int People { get; set; } = 1;
    [MaxLength(20)] public string Status { get; set; } = "active";
    public int? AllocatedById { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class Resource
{
    public int Id { get; set; }
    [MaxLength(140)] public string Name { get; set; } = "";
    [MaxLength(30)] public string Category { get; set; } = "food";
    [MaxLength(30)] public string Unit { get; set; } = "units";
    public int QuantityTotal { get; set; }
    public int QuantityAvailable { get; set; }
    public int ReorderThreshold { get; set; } = 10;
    public int? OrganisationId { get; set; }
    public int? CrisisId { get; set; }
    [MaxLength(140)] public string WarehouseName { get; set; } = "";
    public double? Lat { get; set; }
    public double? Lng { get; set; }
    public DateTime? ExpiresAt { get; set; }
    public bool ColdChain { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    [Timestamp] public byte[]? RowVersion { get; set; }
}

public class ResourceAllocation
{
    public int Id { get; set; }
    public int ResourceId { get; set; }
    public int? RequestId { get; set; }
    public int? ShelterId { get; set; }
    public int Quantity { get; set; }
    [MaxLength(20)] public string Status { get; set; } = "allocated"; // Permitted transitions: allocated | dispatched | delivered | cancelled
    public int? AllocatedById { get; set; }
    public int? AiRecommendationId { get; set; }
    [MaxLength(500)] public string? Note { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class VolunteerProfile
{
    public int Id { get; set; }
    public int UserId { get; set; }
    [JsonIgnore] public User? User { get; set; }
    [MaxLength(300)] public string Skills { get; set; } = "";
    [MaxLength(100)] public string Languages { get; set; } = "en";
    [MaxLength(20)] public string Availability { get; set; } = "available";
    public double MaxTravelKm { get; set; } = 30;
    public bool Verified { get; set; }
    public double? Lat { get; set; }
    public double? Lng { get; set; }
    public int CompletedTasks { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class VolunteerTask
{
    public int Id { get; set; }
    [MaxLength(140)] public string Title { get; set; } = "";
    [MaxLength(2000)] public string Description { get; set; } = "";
    [MaxLength(200)] public string RequiredSkills { get; set; } = "";
    public int? RequestId { get; set; }
    public int? ShelterId { get; set; }
    public int? CrisisId { get; set; }
    public double? Lat { get; set; }
    public double? Lng { get; set; }
    public int? VolunteerId { get; set; }
    [MaxLength(20)] public string Status { get; set; } = "open";
    public int? CreatedById { get; set; }
    public int? AiRecommendationId { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class VolunteerApplication
{
    public int Id { get; set; }
    [MaxLength(50)] public string ReferenceCode { get; set; } = "";
    public int? UserId { get; set; }
    [JsonIgnore] public User? User { get; set; }
    [MaxLength(200)] public string FullName { get; set; } = "";
    [MaxLength(200)] public string Email { get; set; } = "";
    [MaxLength(50)] public string Phone { get; set; } = "";
    [MaxLength(50)] public string NicNumber { get; set; } = "";
    public string? NicImageUrl { get; set; }
    [MaxLength(300)] public string Location { get; set; } = "";
    [MaxLength(100)] public string District { get; set; } = "";
    [MaxLength(100)] public string City { get; set; } = "";
    [MaxLength(20)] public string PostalCode { get; set; } = "";
    public string Reason { get; set; } = "";
    [MaxLength(500)] public string Skills { get; set; } = "";
    [MaxLength(50)] public string Availability { get; set; } = "available";
    [MaxLength(20)] public string Status { get; set; } = "pending"; // Review status: pending | approved | rejected
    public DateTime AppliedAt { get; set; } = DateTime.UtcNow;
    public DateTime? ReviewedAt { get; set; }
    [MaxLength(120)] public string? ReviewedBy { get; set; }
    public string? ReviewNotes { get; set; }
}

public class Campaign
{
    public int Id { get; set; }
    [MaxLength(160)] public string Name { get; set; } = "";
    public int? CrisisId { get; set; }
    public decimal GoalAmount { get; set; }
    public decimal RaisedAmount { get; set; }
    public decimal SpentAmount { get; set; }
    [MaxLength(10)] public string Currency { get; set; } = "USD";
    [MaxLength(20)] public string Status { get; set; } = "active";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class Donation
{
    public int Id { get; set; }
    public int? DonorId { get; set; }
    [MaxLength(120)] public string? DonorName { get; set; }
    public int? CampaignId { get; set; }
    [MaxLength(20)] public string? Kind { get; set; } = "monetary";
    public decimal? Amount { get; set; }
    [MaxLength(10)] public string Currency { get; set; } = "USD";
    [MaxLength(300)] public string? ItemDescription { get; set; }
    public int? ItemQuantity { get; set; }
    [MaxLength(40)] public string? Category { get; set; } = "general";
    public bool Flagged { get; set; }
    [MaxLength(500)] public string? FlagReason { get; set; }
    [MaxLength(20)] public string? ReviewStatus { get; set; } = "accepted";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

/// <summary>Ensures idempotent message delivery by using a unique idempotency key to prevent duplication.</summary>
public class Notification
{
    public int Id { get; set; }
    public int UserId { get; set; }
    [MaxLength(200)] public string IdempotencyKey { get; set; } = "";
    [MaxLength(20)] public string Channel { get; set; } = "in_app";
    [MaxLength(200)] public string Title { get; set; } = "";
    [MaxLength(2000)] public string Body { get; set; } = "";
    [MaxLength(8)] public string Language { get; set; } = "en";
    [MaxLength(20)] public string Status { get; set; } = "pending";
    public int Attempts { get; set; }
    [MaxLength(500)] public string? LastError { get; set; }
    public bool Read { get; set; }
    public DateTime? SentAt { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

/// <summary>Implements the transactional outbox pattern to guarantee reliable background processing by OutboxWorker.</summary>
public class OutboxJob
{
    public int Id { get; set; }
    [MaxLength(60)] public string Type { get; set; } = "";
    public string PayloadJson { get; set; } = "{}";
    [MaxLength(200)] public string DedupeKey { get; set; } = "";
    public JobStatus Status { get; set; } = JobStatus.Pending;
    public int Attempts { get; set; }
    public int MaxAttempts { get; set; } = 3;
    [MaxLength(1000)] public string? LastError { get; set; }
    public DateTime RunAfter { get; set; } = DateTime.UtcNow;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? ProcessedAt { get; set; }
}

public class AuditEvent
{
    public int Id { get; set; }
    public int? ActorId { get; set; }
    [MaxLength(40)] public string? ActorRole { get; set; }
    [MaxLength(80)] public string Action { get; set; } = "";
    [MaxLength(60)] public string EntityType { get; set; } = "";
    public int? EntityId { get; set; }
    public string? DetailsJson { get; set; }
    [MaxLength(64)] public string? IpAddress { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class PublicAlert
{
    public int Id { get; set; }
    public int? CrisisId { get; set; }
    [MaxLength(160)] public string Title { get; set; } = "";
    [MaxLength(2000)] public string Body { get; set; } = "";
    [MaxLength(20)] public string Severity { get; set; } = "info";
    public bool Verified { get; set; } = true;
    public int? CreatedById { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class PartnerAssistanceRequest
{
    public int Id { get; set; }
    public int FromOrganisationId { get; set; }
    public int ToOrganisationId { get; set; }
    [MaxLength(40)] public string ResourceCategory { get; set; } = "";
    public int Quantity { get; set; }
    [MaxLength(1000)] public string Reason { get; set; } = "";
    [MaxLength(20)] public string Status { get; set; } = "pending";
    public int? RequestedById { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class Expenditure
{
    public int Id { get; set; }
    public int CampaignId { get; set; }
    public decimal Amount { get; set; }
    [MaxLength(300)] public string Purpose { get; set; } = "";
    [MaxLength(40)] public string Category { get; set; } = "general";
    public int? RecordedById { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class IntegrationLog
{
    public int Id { get; set; }
    [MaxLength(30)] public string Service { get; set; } = "";
    [MaxLength(40)] public string Operation { get; set; } = "";
    public bool Success { get; set; }
    public bool UsedFallback { get; set; }
    public int DurationMs { get; set; }
    [MaxLength(500)] public string? Error { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
