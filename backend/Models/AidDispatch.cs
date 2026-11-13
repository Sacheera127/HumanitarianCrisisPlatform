namespace CrisisManagement.Api.Models;

public class AidDispatch
{
    public int Id { get; set; }

    public int AssistanceRequestId { get; set; }
    public AssistanceRequest? AssistanceRequest { get; set; }

    public int SupplyId { get; set; }
    public Supply? Supply { get; set; }

    public int Quantity { get; set; }
    public DateTime DispatchedAt { get; set; } = DateTime.UtcNow;

    public int? DispatchedByUserId { get; set; }
    public User? DispatchedByUser { get; set; }

    public string Status { get; set; } = "Dispatched"; // Dispatched, Delivered, Cancelled
    public string Notes { get; set; } = string.Empty;
}

