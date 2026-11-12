namespace CrisisManagement.Api.Models;

public class AssistanceRequest
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public int UrgencyLevel { get; set; } // 1 (low) - 5 (critical)
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
