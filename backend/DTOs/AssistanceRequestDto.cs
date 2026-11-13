namespace CrisisManagement.Api.DTOs;

public record CreateAssistanceRequestDto(
    string Title,
    string Description,
    int UrgencyLevel,
    string? Category = "General",
    string? RequesterName = null,
    string? RequesterPhone = null,
    int? PeopleCount = 1,
    string? Address = null,
    double? Latitude = null,
    double? Longitude = null,
    int? CrisisId = null
);
