namespace CrisisManagement.Api.Models;

public class Shelter
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Address { get; set; } = string.Empty;
    public string District { get; set; } = string.Empty;
    public double Latitude { get; set; }
    public double Longitude { get; set; }
    public int Capacity { get; set; }
    public int CurrentOccupancy { get; set; }
    public string ContactPerson { get; set; } = string.Empty;
    public string ContactPhone { get; set; } = string.Empty;
    public string Status { get; set; } = "Open"; // Open, Full, Closed
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public int? CrisisId { get; set; }
    public Crisis? Crisis { get; set; }

    public ICollection<Supply> Supplies { get; set; } = new List<Supply>();
}

