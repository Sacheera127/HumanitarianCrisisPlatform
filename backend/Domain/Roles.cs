namespace CrisisManagement.Api.Domain;

public static class Roles
{
    public const string Citizen = "citizen";
    public const string Coordinator = "coordinator";
    public const string CaseManager = "case_manager";
    public const string LogisticsManager = "logistics_manager";
    public const string ShelterAdmin = "shelter_admin";
    public const string VolunteerCoordinator = "volunteer_coordinator";
    public const string Volunteer = "volunteer";
    public const string Donor = "donor";
    public const string PartnerOfficer = "partner_officer";
    public const string Admin = "admin";

    public static readonly string[] All = { Citizen, Coordinator, CaseManager, LogisticsManager, ShelterAdmin, VolunteerCoordinator, Volunteer, Donor, PartnerOfficer, Admin };
    public static readonly string[] Staff = { Coordinator, CaseManager, LogisticsManager, ShelterAdmin, VolunteerCoordinator, Admin };
    public static readonly string[] Operations = { Coordinator, CaseManager, LogisticsManager, Admin };
}

public static class RequestStatus
{
    public const string Submitted = "submitted";
    public const string UnderReview = "under_review";
    public const string Verified = "verified";
    public const string Assigned = "assigned";
    public const string InProgress = "in_progress";
    public const string Fulfilled = "fulfilled";
    public const string Closed = "closed";
    public const string Rejected = "rejected";
    public const string Merged = "merged";
}

public static class AiDecision
{
    public const string Pending = "pending";
    public const string Approved = "approved";
    public const string Modified = "modified";
    public const string Rejected = "rejected";
    public const string Deferred = "deferred";
}

