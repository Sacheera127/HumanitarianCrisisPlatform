namespace CrisisPlatform.Api.DTOs;

public class CreateVolunteerApplicationDto
{
    public string FullName { get; set; } = "";
    public string Email { get; set; } = "";
    public string Phone { get; set; } = "";
    public string NicNumber { get; set; } = "";
    public string? NicImageUrl { get; set; }
    public string Location { get; set; } = "";
    public string District { get; set; } = "";
    public string City { get; set; } = "";
    public string PostalCode { get; set; } = "";
    public string Reason { get; set; } = "";
    public string Skills { get; set; } = "";
    public string Availability { get; set; } = "available";
}

public class ReviewVolunteerApplicationDto
{
    public string? Note { get; set; }
}
