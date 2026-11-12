namespace CrisisManagement.Api.DTOs;

public record CreateAssistanceRequestDto(string Title, string Description, int UrgencyLevel);
