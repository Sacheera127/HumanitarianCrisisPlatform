namespace CrisisPlatform.Api.DTOs;

/// <summary>
/// Data Transfer Object representing high-level real-time metrics and summary statistics for dashboard and landing page.
/// </summary>
public class DashboardStatsDto
{
    // Platform legacy metrics
    public int OpenRequests { get; set; }
    public int PeopleServed { get; set; }
    public int Volunteers { get; set; }

    // 4 New Real-time Metrics
    public int ActiveDangerZones { get; set; }
    public int DeployedResponders { get; set; }
    public int CriticalSosAlerts { get; set; }
    public decimal TotalReliefFunds { get; set; }
}

