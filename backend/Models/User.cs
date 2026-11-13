namespace CrisisManagement.Api.Models;

public class User
{
    public int Id { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;
    public string PhoneNumber { get; set; } = string.Empty;
    public string Role { get; set; } = "Citizen"; // Admin, Responder, Citizen
    public string? Organization { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public ICollection<AssistanceRequest> AssignedRequests { get; set; } = new List<AssistanceRequest>();
    public ICollection<AidDispatch> Dispatches { get; set; } = new List<AidDispatch>();
}

