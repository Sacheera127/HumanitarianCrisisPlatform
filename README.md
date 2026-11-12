# Humanitarian Crisis Platform
AI-Powered Humanitarian Crisis Management Platform — `/backend` (ASP.NET Core Web API + EF Core + SQL Server) and `/frontend` (Next.js 16 + React 19 + Tailwind v4).

## Backend
```
cd backend
dotnet restore
dotnet tool install --global dotnet-ef   # once
dotnet ef migrations add InitialCreate
dotnet ef database update
dotnet run
```
API: http://localhost:5000 · `GET /api/health`, `GET/POST /api/assistancerequests`

## Frontend
```
cd frontend
cp .env.example .env.local
npm install
npm run dev
```
