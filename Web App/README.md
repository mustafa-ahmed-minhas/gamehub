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
| Database | SQL Server / SQL Server Express (LocalDB supported via override) |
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
2. **SQL Server Express** with the default instance name `SQLEXPRESS` — used by the
   tracked connection string. Any SQL Server edition works if you point the app at it
   through a connection-string override (see below).
   Verify with `sqlcmd -S ".\SQLEXPRESS" -E -Q "SELECT @@VERSION"`
3. **Git**
4. Internet access — NuGet restore, the local `dotnet-ef` tool restore, and CDN assets
   (Bootstrap, Chart.js, FullCalendar, Google Fonts) are fetched at runtime

### Database connection

The tracked `appsettings.json` points at the default SQL Server Express instance:

```
Server=.\SQLEXPRESS;Database=GameHubFYPDb;Trusted_Connection=True;...
```

Override it **without editing any tracked file**, in increasing order of precedence:

1. `appsettings.json`
2. `appsettings.{Environment}.json`
3. `appsettings.{Environment}.Local.json` (git-ignored; not copied to build or publish output)
4. Environment variables, e.g. `ConnectionStrings__DefaultConnection=<your connection string>`
5. Command-line arguments

At startup the application logs the resolved target without credentials:

```
GameHub database target: server '<MACHINE>\SQLEXPRESS', database 'GameHubFYPDb'.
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

## Database Migrations and Demo Seeding

Startup applies everything automatically. On every run the application:

1. Applies any pending EF Core migrations (`Database.MigrateAsync`), creating the
   database and schema on a fresh SQL Server instance.
2. Ensures the built-in administrator exists (`Data/AdminAccountInitializer.cs`).
3. Seeds the portable demo dataset (`Data/DemoDataSeeder.cs`).

The seeder matches every record by a natural key (sport/facility/court code, customer
code, employee number, job reference, e-mail address), so repeated starts never create
duplicates and existing records are left untouched. It is safe to run against a brand-new
database or an already populated one.

Seeded demo data:

| Area | Content |
|---|---|
| Sports | Padel, Badminton, Football, Cricket (exactly these four) |
| Facilities | GameHub Indoor Arena, GameHub Outdoor Complex |
| Courts | 2 padel, 2 badminton, 1 football turf, 1 cricket pitch |
| Pricing | PKR rates for 60 and 120-minute bookings, off-peak and peak (17:00 onward) |
| Schedules | 06:00–23:59 daily, 60-minute slots |
| CRM | 20 customers (Pakistani names, unique codes/phones/e-mails/CNICs) |
| HR | 20 employees across 9 departments, reporting lines, 3 open job postings |
| Users | One login per role (see credentials below) |

To apply migrations manually (optional):

```bash
dotnet ef database update
```

The demo password defaults to `Demo@123`. Override it before first start if needed
without editing tracked files:

```bash
set Demo__SeedPassword=YourDemoPassword
```

The built-in administrator password is not configurable here; it is created only once by
`AdminAccountInitializer` and is never changed by the demo seeder.

## Reset Demo Data

`scripts/reset-transactional-data.sql` returns the database to an empty demo baseline:

- Clears transactional/operational data (bookings, payments, invoices, sales, CRM, HR,
  customers) and resets their identity columns.
- Clears arena master data (sports, facilities, courts, pricing, schedules) so the
  seeder can re-create the canonical four-sport setup.
- Deletes every user **except** `admin@gamehub.com`.
- Preserves the schema, `SystemSettings`, membership plans and the built-in Admin.

1. Stop the application.
2. Take a backup of the target database.
3. Confirm the target printed by the script matches the startup log line above.
4. Run the script **against that database**:

```bash
sqlcmd -S ".\SQLEXPRESS" -d GameHubFYPDb -E -C -b -i scripts/reset-transactional-data.sql
```

5. Start the application again. Migrations are already applied; the demo dataset and the
   business role accounts are re-created automatically.

The script is idempotent, prints the target server/database and ends with a verification
result set. Run it separately on every SQL Server instance that hosts a copy of the
application database.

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
`ASPNETCORE_ENVIRONMENT=Development`. Startup applies migrations and runs the demo
seeder in every environment, so a clean clone is immediately usable. The historical
`Data/DatabaseSeeder.cs` remains in the repository for reference but is not invoked.

## Demo Login Credentials

Every application role has one account. Business accounts all share the demo password
(`Demo@123` unless overridden with `Demo:SeedPassword`); the built-in administrator keeps
its own password.

| Role | Email | Password |
|---|---|---|
| Admin | `admin@gamehub.com` | `GameHub@123` |
| Manager | `manager@gamehub.com` | `Demo@123` |
| Receptionist | `reception@gamehub.com` | `Demo@123` |
| Finance | `finance@gamehub.com` | `Demo@123` |
| Sales | `sales@gamehub.com` | `Demo@123` |
| CRM | `crm@gamehub.com` | `Demo@123` |
| HR | `hr@gamehub.com` | `Demo@123` |
| Operations | `operations@gamehub.com` | `Demo@123` |

On a brand-new database the administrator is created by `AdminAccountInitializer` with
`GameHub@123`. On an existing database the administrator row is preserved untouched, so
its current password remains in force (the long-lived development database in this
repository still uses the older `Admin@123`).

> These are demo credentials for the client demonstration. Change the administrator
> password and the demo password before any real deployment.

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
