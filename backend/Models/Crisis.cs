namespace CrisisManagement.Api.Models;

public class Crisis
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string CrisisType { get; set; } = "Flood"; // Flood, Landslide, Cyclone, Drought, Tsunami, Epidemic, Fire, Other
    public string Severity { get; set; } = "High"; // Low, Medium, High, Critical
    public string Status { get; set; } = "Active"; // Active, UnderControl, Resolved
    public string LocationName { get; set; } = string.Empty;
    public double Latitude { get; set; }
    public double Longitude { get; set; }
    public DateTime StartDate { get; set; } = DateTime.UtcNow;
    public DateTime? EndDate { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public ICollection<AssistanceRequest> Requests { get; set; } = new List<AssistanceRequest>();
    public ICollection<Shelter> Shelters { get; set; } = new List<Shelter>();
    public ICollection<EmergencyAlert> Alerts { get; set; } = new List<EmergencyAlert>();
}

