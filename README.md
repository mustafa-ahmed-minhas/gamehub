# GameHub

GameHub is a sports-arena management platform organized as two independent applications
that share one backend API and one database.

| Application | Folder | Stack | Purpose |
|---|---|---|---|
| **Web App** | [`Web App/`](Web%20App/README.md) | ASP.NET Core MVC (.NET 10), EF Core 10, SQL Server | Public site, customer portal, admin back office and the mobile API |
| **Mobile App** | [`Mobile App/`](Mobile%20App/README.md) | Expo SDK 58 / React Native 0.88 / TypeScript | Read-only admin companion for on-the-go review |

The two apps live side by side and can be built, run and deployed independently.

## Repository layout

```
GameHub/
├── Web App/        # ASP.NET Core MVC application (backend + web UI + mobile API)
├── Mobile App/     # Expo / React Native admin app
├── README.md       # this file (repository overview)
├── .gitignore
└── .gitattributes
```

## Quick start

### Web App

```bash
cd "Web App"
dotnet restore
dotnet tool restore
dotnet run --launch-profile https
```

On startup the app applies EF Core migrations and seeds the portable demo dataset
(four sports, courts and PKR pricing, 20 customers, 20 employees, job postings and one
login per role). It is idempotent, so restarting never duplicates data. Then open
<https://localhost:7001> (or `http://localhost:5113`). See
[`Web App/README.md`](Web%20App/README.md) for prerequisites, configuration, demo
credentials, database reset/seeding and deployment notes.

### Mobile App

```bash
cd "Mobile App"
npm ci
cp .env.example .env    # set EXPO_PUBLIC_API_BASE_URL to the Web App backend
npm start
```

Then press `a` (Android) or `i` (iOS), or scan the QR code with Expo Go. See
[`Mobile App/README.md`](Mobile%20App/README.md) for full details.

## How the two connect

The mobile app is a read-only client of the mobile API hosted by the web app
(`/api/mobile/*`). It signs in with a JWT bearer token issued by
`POST /api/mobile/auth/login`; the web app must be running and have a JWT signing secret
configured (`Jwt__Secret`), otherwise sign-in fails closed with `503`.

## License

No open-source license is included in this repository. Licensing is to be decided by the
repository owner; do not assume reuse rights until a `LICENSE` file is added.
