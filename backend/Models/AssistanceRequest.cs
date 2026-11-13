namespace CrisisManagement.Api.Models;

public class AssistanceRequest
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public int UrgencyLevel { get; set; } // 1 (low) - 5 (critical)
    public string Category { get; set; } = "General"; // Food, CleanWater, Medical, Shelter, Rescue, Sanitation, Other
    public string Status { get; set; } = "Pending"; // Pending, Assigned, InProgress, Fulfilled, Cancelled
    public string RequesterName { get; set; } = string.Empty;
    public string RequesterPhone { get; set; } = string.Empty;
    public int PeopleCount { get; set; } = 1;
    public string Address { get; set; } = string.Empty;
    public double? Latitude { get; set; }
    public double? Longitude { get; set; }

    public int? CrisisId { get; set; }
    public Crisis? Crisis { get; set; }

    public int? AssignedResponderId { get; set; }
    public User? AssignedResponder { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }

    public ICollection<AidDispatch> Dispatches { get; set; } = new List<AidDispatch>();
}
