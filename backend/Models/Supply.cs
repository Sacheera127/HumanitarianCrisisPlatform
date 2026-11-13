namespace CrisisManagement.Api.Models;

public class Supply
{
    public int Id { get; set; }
    public string ItemName { get; set; } = string.Empty;
    public string Category { get; set; } = "General"; // Food, Water, Medical, Bedding, Clothing, Equipment
    public int Quantity { get; set; }
    public string Unit { get; set; } = "units"; // packs, liters, boxes, kg, units
    public DateTime LastUpdated { get; set; } = DateTime.UtcNow;

    public int? ShelterId { get; set; }
    public Shelter? Shelter { get; set; }

    public ICollection<AidDispatch> Dispatches { get; set; } = new List<AidDispatch>();
}

