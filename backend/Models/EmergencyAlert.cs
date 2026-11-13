namespace CrisisManagement.Api.Models;

public class EmergencyAlert
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Message { get; set; } = string.Empty;
    public string Severity { get; set; } = "Warning"; // Info, Warning, Severe, Extreme
    public string TargetArea { get; set; } = string.Empty;
    public DateTime IssuedAt { get; set; } = DateTime.UtcNow;
    public DateTime? ExpiresAt { get; set; }
    public bool IsActive { get; set; } = true;

    public int? CrisisId { get; set; }
    public Crisis? Crisis { get; set; }
}

