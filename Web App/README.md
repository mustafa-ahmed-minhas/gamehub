# GameHub — Web App

A web-based management system for a sports arena, covering court booking, membership
management, CRM, sales, invoicing, payments and reporting — with separate public,
customer and administrative experiences.

> This folder contains the GameHub **web application** (ASP.NET Core MVC). For the
> repository overview see [../README.md](../README.md); for the read-only mobile
> companion see [../Mobile App/README.md](../Mobile%20App/README.md).

---

## Project Overview

GameHub is a server-rendered ASP.NET Core MVC application that manages the full
operational lifecycle of a sports arena:

- **Public site** — marketing home page, court catalogue, how-it-works, inquiries
- **Online booking** — court selection, live slot availability, checkout and payment
- **Customer portal** — account profile, booking history, memberships, invoices,
  payments and notifications
- **Admin back office** — dashboard, arena setup (sports, facilities, courts, pricing,
  schedules), customers, bookings, memberships, payments, invoices, sales
  quotations, sales orders, CRM (leads, opportunities, activity, follow-ups), reports
  and system settings

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | ASP.NET Core MVC on **.NET 10** (`net10.0`) |
| Views | Razor (`.cshtml`), 6 layouts |
| ORM | Entity Framework Core **10.0.10** (`UseSqlServer`) |
| Database | SQL Server / SQL Server Express LocalDB |
| Authentication | ASP.NET Core Cookie Authentication, dual scheme (admin + customer) |
| Session | Distributed Memory Cache + Session |
| Frontend | Hand-written CSS and JavaScript in `wwwroot` (no build step) |
| Third-party UI | Bootstrap 5.3.3, Bootstrap Icons, Chart.js 4.4.9, FullCalendar 6, jQuery Validation (loaded from CDN) |

## Related Applications

This web app lives in the `Web App/` folder of the GameHub repository. See the repository
overview at [../README.md](../README.md) and the read-only mobile companion at
[../Mobile App/README.md](../Mobile%20App/README.md).

## Prerequisites

1. **.NET 10 SDK** (10.0.301 or later)
   Verify with `dotnet --list-sdks`
2. **SQL Server Express LocalDB** (Windows only) — used by the default connection string
   Verify with `sqllocaldb info`
3. **Git**
4. Internet access — NuGet restore, the local `dotnet-ef` tool restore, and CDN assets
   (Bootstrap, Chart.js, FullCalendar, Google Fonts) are fetched at runtime

### Database connection

The tracked `appsettings.json` points at SQL Server Express LocalDB:

```
Server=(localdb)\MSSQLLocalDB;Database=GameHubFYPDb;Trusted_Connection=True;...
```

Override it **without editing any tracked file**, in increasing order of precedence:

1. `appsettings.json`
2. `appsettings.{Environment}.json`
3. `appsettings.{Environment}.Local.json` (git-ignored; not copied to build or publish output)
4. Environment variables, e.g. `ConnectionStrings__DefaultConnection=<your connection string>`
5. Command-line arguments

At startup the application logs the resolved target without credentials:

```
GameHub database target: server '(localdb)\MSSQLLocalDB', database 'GameHubFYPDb'.
```

Always check this line: a different machine (or a different user profile) normally means a
**different SQL Server instance and therefore a different database**. Resetting data on one
instance does not change any other instance.

## Setup

```bash
git clone <repository-url> GameHub
cd "GameHub/Web App"
dotnet restore
dotnet tool restore
```

`dotnet tool restore` installs the repository-pinned `dotnet-ef` tool declared in
`.config/dotnet-tools.json`. No global tool installation is required.

## Database Migrations

From this `Web App/` folder, apply the EF Core migrations to create/update the
`GameHubFYPDb` database:

```bash
dotnet ef database update
```

Migrations resolve the same connection string as the application (including the local
override and environment variables). They create or update the **schema only**; they do
not seed demo data. The repository does not ship a database file, so master data
(sports, facilities, courts, pricing, schedules, membership plans, settings) must already
exist in the target database, for example by restoring the delivered backup.

## Reset Transactional Data

To permanently clear CRM, Sales, Operations and HR transactional records and reseed their
identity columns while keeping master data, system settings and users/roles:

1. Stop the application.
2. Take a backup of the target database.
3. Confirm the target printed by the script matches the startup log line above.
4. Run the script **against that database**:

```bash
sqlcmd -S "<server>" -d "<database>" -E -C -b -i scripts/reset-transactional-data.sql
```

For the default LocalDB setup:

```bash
sqlcmd -S "(localdb)\MSSQLLocalDB" -d GameHubFYPDb -E -C -b -i scripts/reset-transactional-data.sql
```

The script is idempotent, prints the target server/database, preserves master and
administration data, and ends with a verification result set. Run it separately on every
SQL Server instance that hosts a copy of the application database; it cannot reach other
machines' LocalDB instances.

## Run

Run the following from this `Web App/` folder:

```bash
dotnet run --launch-profile https
```

Then open **https://localhost:7001** (or `http://localhost:5113`).

On first run you may need to trust the local HTTPS development certificate:

```bash
dotnet dev-certs https --trust
```

### Development environment

The `Properties/launchSettings.json` profiles (`http` and `https`) set
`ASPNETCORE_ENVIRONMENT=Development`. On startup the application only ensures the
built-in administrator exists (`Data/AdminAccountInitializer.cs`); it does not seed
demo data. The historical demo seeder (`Data/DatabaseSeeder.cs`) remains in the
repository for reference but is not invoked by `Program.cs`.

## Default Admin Login

| Role | Email | Password |
|---|---|---|
| Admin | `admin@gamehub.com` | `Admin@123` |

On a brand-new database created only by migrations, the administrator is created by
`AdminAccountInitializer` with the password `GameHub@123`; change it after the first
sign-in.

> Change the default password immediately before any real deployment.

---

## Web App Structure

Paths below are relative to this `Web App/` folder.

```
GameHub.sln                  Visual Studio solution
GameHub.csproj               Project file
Program.cs                   Application host and middleware pipeline
.config/dotnet-tools.json     Local tool manifest (dotnet-ef)
Controllers/                 HTTP endpoints, grouped by module
Models/
  Entities/                  EF Core entity classes
  Enums/                     Domain enumerations
  ViewModels/                View and form models
  Checkout/                  Booking and membership checkout sessions
Views/                       Razor views and shared layouts
Services/
  Interfaces/                Service contracts
  Implementations/           Service implementations
Filters/                     Authorization and validation attributes
Helpers/                     Password, token, enum and UI helpers
Data/                        DbContext and demo data seeder
Migrations/                  EF Core migrations and model snapshot
mobile/                      Expo / React Native admin app (see mobile/README.md)
wwwroot/
  css/  js/                  Static stylesheets and scripts
  images/                    Image asset folders
  uploads/                   Customer-uploaded files (runtime only, not in Git)
```

## Notes for the Client

- Customer-uploaded files are written to `wwwroot/uploads/` at runtime and are
  **not** tracked in Git. The folder structure is preserved with `.gitkeep` files
  so the paths exist after cloning.
- Build output, logs, IDE settings, screenshots and internal documentation are
  excluded from the repository via `.gitignore`.
- Line endings are normalised to LF via the repository-root `.gitattributes`.
