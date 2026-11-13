using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace CrisisManagement.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddCrisisPlatformSchema : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Address",
                table: "AssistanceRequests",
                type: "nvarchar(300)",
                maxLength: 300,
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<int>(
                name: "AssignedResponderId",
                table: "AssistanceRequests",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Category",
                table: "AssistanceRequests",
                type: "nvarchar(50)",
                maxLength: 50,
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<int>(
                name: "CrisisId",
                table: "AssistanceRequests",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<double>(
                name: "Latitude",
                table: "AssistanceRequests",
                type: "float",
                nullable: true);

            migrationBuilder.AddColumn<double>(
                name: "Longitude",
                table: "AssistanceRequests",
                type: "float",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "PeopleCount",
                table: "AssistanceRequests",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<string>(
                name: "RequesterName",
                table: "AssistanceRequests",
                type: "nvarchar(150)",
                maxLength: 150,
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "RequesterPhone",
                table: "AssistanceRequests",
                type: "nvarchar(30)",
                maxLength: 30,
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "Status",
                table: "AssistanceRequests",
                type: "nvarchar(50)",
                maxLength: 50,
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<DateTime>(
                name: "UpdatedAt",
                table: "AssistanceRequests",
                type: "datetime2",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "Crises",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Title = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Description = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: false),
                    CrisisType = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    Severity = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    Status = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    LocationName = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Latitude = table.Column<double>(type: "float", nullable: false),
                    Longitude = table.Column<double>(type: "float", nullable: false),
                    StartDate = table.Column<DateTime>(type: "datetime2", nullable: false),
                    EndDate = table.Column<DateTime>(type: "datetime2", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Crises", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "Users",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    FullName = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    Email = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    PasswordHash = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    PhoneNumber = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false),
                    Role = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    Organization = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: true),
                    IsActive = table.Column<bool>(type: "bit", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Users", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "EmergencyAlerts",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Title = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Message = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: false),
                    Severity = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    TargetArea = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    IssuedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    ExpiresAt = table.Column<DateTime>(type: "datetime2", nullable: true),
                    IsActive = table.Column<bool>(type: "bit", nullable: false),
                    CrisisId = table.Column<int>(type: "int", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_EmergencyAlerts", x => x.Id);
                    table.ForeignKey(
                        name: "FK_EmergencyAlerts_Crises_CrisisId",
                        column: x => x.CrisisId,
                        principalTable: "Crises",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "Shelters",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Name = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    Address = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: false),
                    District = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    Latitude = table.Column<double>(type: "float", nullable: false),
                    Longitude = table.Column<double>(type: "float", nullable: false),
                    Capacity = table.Column<int>(type: "int", nullable: false),
                    CurrentOccupancy = table.Column<int>(type: "int", nullable: false),
                    ContactPerson = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    ContactPhone = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false),
                    Status = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    CrisisId = table.Column<int>(type: "int", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Shelters", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Shelters_Crises_CrisisId",
                        column: x => x.CrisisId,
                        principalTable: "Crises",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "Supplies",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    ItemName = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    Category = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    Quantity = table.Column<int>(type: "int", nullable: false),
                    Unit = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false),
                    LastUpdated = table.Column<DateTime>(type: "datetime2", nullable: false),
                    ShelterId = table.Column<int>(type: "int", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Supplies", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Supplies_Shelters_ShelterId",
                        column: x => x.ShelterId,
                        principalTable: "Shelters",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateTable(
                name: "AidDispatches",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    AssistanceRequestId = table.Column<int>(type: "int", nullable: false),
                    SupplyId = table.Column<int>(type: "int", nullable: false),
                    Quantity = table.Column<int>(type: "int", nullable: false),
                    DispatchedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    DispatchedByUserId = table.Column<int>(type: "int", nullable: true),
                    Status = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    Notes = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AidDispatches", x => x.Id);
                    table.ForeignKey(
                        name: "FK_AidDispatches_AssistanceRequests_AssistanceRequestId",
                        column: x => x.AssistanceRequestId,
                        principalTable: "AssistanceRequests",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_AidDispatches_Supplies_SupplyId",
                        column: x => x.SupplyId,
                        principalTable: "Supplies",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_AidDispatches_Users_DispatchedByUserId",
                        column: x => x.DispatchedByUserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.InsertData(
                table: "Crises",
                columns: new[] { "Id", "CreatedAt", "CrisisType", "Description", "EndDate", "Latitude", "LocationName", "Longitude", "Severity", "StartDate", "Status", "Title" },
                values: new object[,]
                {
                    { 1, new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Flood", "Heavy monsoon rainfall has caused severe water level rising along Kelani river banks affecting lowlands.", null, 6.9538000000000002, "Colombo & Gampaha Districts", 79.916799999999995, "Critical", new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Active", "Kelani River Basin Flash Floods" },
                    { 2, new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Landslide", "Sabaragamuwa hill slopes identified with high risk of landslide after continuous 150mm rainfall.", null, 6.6828000000000003, "Ratnapura & Kalawana", 80.399199999999993, "High", new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Active", "Ratnapura Landslide Risk Alert" }
                });

            migrationBuilder.InsertData(
                table: "Users",
                columns: new[] { "Id", "CreatedAt", "Email", "FullName", "IsActive", "Organization", "PasswordHash", "PhoneNumber", "Role" },
                values: new object[,]
                {
                    { 1, new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "admin@crisisplatform.lk", "System Administrator", true, "Disaster Management Centre (DMC)", "AQAAAAIAAYagAAAAEJr9examplehash", "+94771234567", "Admin" },
                    { 2, new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "kasun@redcross.lk", "Kasun Perera (Field Responder)", true, "Sri Lanka Red Cross Society", "AQAAAAIAAYagAAAAEJr9examplehash", "+94772345678", "Responder" },
                    { 3, new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "nuwan@gmail.com", "Nuwan Bandara (Citizen)", true, null, "AQAAAAIAAYagAAAAEJr9examplehash", "+94773456789", "Citizen" }
                });

            migrationBuilder.InsertData(
                table: "AssistanceRequests",
                columns: new[] { "Id", "Address", "AssignedResponderId", "Category", "CreatedAt", "CrisisId", "Description", "Latitude", "Longitude", "PeopleCount", "RequesterName", "RequesterPhone", "Status", "Title", "UpdatedAt", "UrgencyLevel" },
                values: new object[,]
                {
                    { 1, "45/2 River View Lane, Kelaniya", 2, "Water", new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), 1, "12 family members stranded on upper floor due to water level rising 4 feet on ground floor. Contains 2 infants.", 6.9580000000000002, 79.918999999999997, 12, "Sunil Gamage", "+94711234567", "InProgress", "Urgent drinking water and infant formula required", null, 5 },
                    { 2, "88 Ferry Road, Kolonnawa", null, "Rescue", new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), 1, "78-year-old bedridden diabetic patient needs immediate transfer to medical facility.", 6.9409999999999998, 79.891999999999996, 3, "Kamani Silva", "+94712345678", "Pending", "Boat evacuation assistance needed for elderly citizen", null, 5 }
                });

            migrationBuilder.InsertData(
                table: "EmergencyAlerts",
                columns: new[] { "Id", "CrisisId", "ExpiresAt", "IsActive", "IssuedAt", "Message", "Severity", "TargetArea", "Title" },
                values: new object[,]
                {
                    { 1, 1, null, true, new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Water levels at Nagalagam Street gauge have crossed minor flood level. Residents in low-lying areas requested to move to high ground or designated shelters.", "Severe", "Kolonnawa, Kelaniya, Wellampitiya", "Kelani River Major Flood Warning" },
                    { 2, 2, null, true, new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), "Level 3 evacuation notice issued for Kalawana and Pelmadulla divisional secretariat divisions.", "Extreme", "Ratnapura District", "NBRO Red Alert - Landslide Danger" }
                });

            migrationBuilder.InsertData(
                table: "Shelters",
                columns: new[] { "Id", "Address", "Capacity", "ContactPerson", "ContactPhone", "CreatedAt", "CrisisId", "CurrentOccupancy", "District", "Latitude", "Longitude", "Name", "Status" },
                values: new object[,]
                {
                    { 1, "Kolonnawa Maha Vidyalaya Ground, Kolonnawa", 500, "Sunil Wijesinghe", "+94112578910", new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), 1, 180, "Colombo", 6.9382000000000001, 79.888999999999996, "Kolonnawa Central Relief Camp", "Open" },
                    { 2, "Main Street, Ratnapura", 300, "Malini Jayawardena", "+94452223456", new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), 2, 75, "Ratnapura", 6.6849999999999996, 80.402000000000001, "Ratnapura Community Hall Safe Haven", "Open" }
                });

            migrationBuilder.InsertData(
                table: "Supplies",
                columns: new[] { "Id", "Category", "ItemName", "LastUpdated", "Quantity", "ShelterId", "Unit" },
                values: new object[,]
                {
                    { 1, "Food", "Emergency Dry Ration Packs", new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), 1200, 1, "packs" },
                    { 2, "Water", "Purified Bottled Drinking Water 5L", new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), 3500, 1, "bottles" },
                    { 3, "Medical", "First Aid & Emergency Trauma Kits", new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), 450, 2, "kits" },
                    { 4, "Bedding", "Thermal Blankets & Mats", new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), 800, 2, "sets" }
                });

            migrationBuilder.CreateIndex(
                name: "IX_AssistanceRequests_AssignedResponderId",
                table: "AssistanceRequests",
                column: "AssignedResponderId");

            migrationBuilder.CreateIndex(
                name: "IX_AssistanceRequests_CrisisId",
                table: "AssistanceRequests",
                column: "CrisisId");

            migrationBuilder.CreateIndex(
                name: "IX_AidDispatches_AssistanceRequestId",
                table: "AidDispatches",
                column: "AssistanceRequestId");

            migrationBuilder.CreateIndex(
                name: "IX_AidDispatches_DispatchedByUserId",
                table: "AidDispatches",
                column: "DispatchedByUserId");

            migrationBuilder.CreateIndex(
                name: "IX_AidDispatches_SupplyId",
                table: "AidDispatches",
                column: "SupplyId");

            migrationBuilder.CreateIndex(
                name: "IX_EmergencyAlerts_CrisisId",
                table: "EmergencyAlerts",
                column: "CrisisId");

            migrationBuilder.CreateIndex(
                name: "IX_Shelters_CrisisId",
                table: "Shelters",
                column: "CrisisId");

            migrationBuilder.CreateIndex(
                name: "IX_Supplies_ShelterId",
                table: "Supplies",
                column: "ShelterId");

            migrationBuilder.CreateIndex(
                name: "IX_Users_Email",
                table: "Users",
                column: "Email",
                unique: true);

            migrationBuilder.AddForeignKey(
                name: "FK_AssistanceRequests_Crises_CrisisId",
                table: "AssistanceRequests",
                column: "CrisisId",
                principalTable: "Crises",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);

            migrationBuilder.AddForeignKey(
                name: "FK_AssistanceRequests_Users_AssignedResponderId",
                table: "AssistanceRequests",
                column: "AssignedResponderId",
                principalTable: "Users",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_AssistanceRequests_Crises_CrisisId",
                table: "AssistanceRequests");

            migrationBuilder.DropForeignKey(
                name: "FK_AssistanceRequests_Users_AssignedResponderId",
                table: "AssistanceRequests");

            migrationBuilder.DropTable(
                name: "AidDispatches");

            migrationBuilder.DropTable(
                name: "EmergencyAlerts");

            migrationBuilder.DropTable(
                name: "Supplies");

            migrationBuilder.DropTable(
                name: "Users");

            migrationBuilder.DropTable(
                name: "Shelters");

            migrationBuilder.DropTable(
                name: "Crises");

            migrationBuilder.DropIndex(
                name: "IX_AssistanceRequests_AssignedResponderId",
                table: "AssistanceRequests");

            migrationBuilder.DropIndex(
                name: "IX_AssistanceRequests_CrisisId",
                table: "AssistanceRequests");

            migrationBuilder.DeleteData(
                table: "AssistanceRequests",
                keyColumn: "Id",
                keyValue: 1);

            migrationBuilder.DeleteData(
                table: "AssistanceRequests",
                keyColumn: "Id",
                keyValue: 2);

            migrationBuilder.DropColumn(
                name: "Address",
                table: "AssistanceRequests");

            migrationBuilder.DropColumn(
                name: "AssignedResponderId",
                table: "AssistanceRequests");

            migrationBuilder.DropColumn(
                name: "Category",
                table: "AssistanceRequests");

            migrationBuilder.DropColumn(
                name: "CrisisId",
                table: "AssistanceRequests");

            migrationBuilder.DropColumn(
                name: "Latitude",
                table: "AssistanceRequests");

            migrationBuilder.DropColumn(
                name: "Longitude",
                table: "AssistanceRequests");

            migrationBuilder.DropColumn(
                name: "PeopleCount",
                table: "AssistanceRequests");

            migrationBuilder.DropColumn(
                name: "RequesterName",
                table: "AssistanceRequests");

            migrationBuilder.DropColumn(
                name: "RequesterPhone",
                table: "AssistanceRequests");

            migrationBuilder.DropColumn(
                name: "Status",
                table: "AssistanceRequests");

            migrationBuilder.DropColumn(
                name: "UpdatedAt",
                table: "AssistanceRequests");
        }
    }
}
