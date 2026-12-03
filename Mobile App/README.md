# GameHub Mobile

A companion **read-only admin app** for the GameHub sports-arena ERP. It lets an
administrator sign in and review live operational data — dashboard metrics, bookings,
CRM, and sales — from a phone, backed by the same ASP.NET Core API that powers the
web back office.

This app is intentionally read-only: it surfaces data for on-the-go decision making and
does not create, edit, approve, cancel, or take payments. All writes stay in the web app.

---

## Table of Contents

- [Features](#features)
- [Screenshots](#screenshots)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Backend Integration](#backend-integration)
- [Scripts](#scripts)
- [Building and Releasing](#building-and-releasing)
- [Supported Platforms](#supported-platforms)
- [Troubleshooting](#troubleshooting)
- [Contributing](#contributing)
- [License](#license)

## Features

- **Administrator sign-in** — email/password against the backend, issuing a JWT bearer
  token. Only active administrators are allowed in (inactive or non-admin accounts are
  rejected with a clear message).
- **Secure session** — the access token is stored in the device keychain/keystore via
  `expo-secure-store` and attached to every API request.
- **Dashboard** — headline metrics fetched live from the backend.
- **Bookings** — view grouped bookings across the All / Pending Approvals / Confirmed &
  Upcoming / Completed / Cancelled listings, with server-side search, status filters, and
  pagination. Multi-court / multi-slot bookings that belong to one `BookingGroup` are
  presented as a single logical record with combined court, slot, payment and booking data.
- **CRM** — leads, customers, opportunities, inquiries and follow-ups with detail screens.
- **Sales** — quotations, sales orders, invoices and payments with detail screens.
- **Profile** — a session summary (full name, email, role, account ID) reached from the
  top bar, plus sign out.
- **Premium dark UI** — custom theme (colors, spacing, typography, shadows) with a
  consistent layout, loading, empty, and error/retry states on every data screen.

## Screenshots

Screenshots are not committed yet. To add them, place PNGs under `Mobile App/screenshots/`
and reference them here, for example:

```
![Login](screenshots/login.png)
![Bookings](screenshots/bookings.png)
```

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Expo SDK **58** (`expo` ~58.1.0) |
| Runtime | React Native **0.88.1**, React **19.3.0** |
| Language | TypeScript **~6.0.3** (`strict` mode) |
| Navigation | In-app state/stack navigation (no external router) |
| Fonts | `@expo-google-fonts/bebas-neue`, `@expo-google-fonts/manrope`, `expo-font` |
| UI assets | `@expo/vector-icons`, `expo-linear-gradient` |
| Storage | `expo-secure-store` (access token) |
| Device APIs | `react-native-safe-area-context`, `expo-status-bar` |
| Build / release | Expo Application Services (EAS) — `eas.json` |

## Architecture

The app is a small, typed client with a clean separation of concerns:

- **Entry / shell** — `App.tsx` loads fonts, gates the UI behind sign-in, and renders
  either `AdminLoginScreen` or `AppShell` (tabs + header) based on session state.
- **Screens** — grouped by module under `src/screens/` (`booking/`, `crm/`, `sales/`),
  each with list/detail screens and a module home. Screens are pure presentation and
  delegate data loading to services.
- **Services** — `src/services/` wraps every backend call. `auth.ts` handles login and
  error mapping; `session.ts` owns token storage; `bookings.ts`, `crm.ts`, `sales.ts` and
  `dashboard.ts` call typed endpoints and parse the JSON envelope.
- **Config** — `src/config/env.ts` resolves `API_BASE_URL` from
  `EXPO_PUBLIC_API_BASE_URL` (inlined at bundle time) with a fallback to the value baked
  into `extra` by `app.config.ts`.
- **Theme** — `src/theme/` centralizes colors, spacing, typography and shadows.

### Authentication flow

1. The user submits email/password on `AdminLoginScreen`.
2. `services/auth.ts` calls `POST /api/mobile/auth/login` and maps responses into typed
   errors (invalid credentials, forbidden, network, timeout, etc.).
3. On success the token is persisted with `expo-secure-store` and the signed-in user is
   lifted into `App.tsx`.
4. Protected service calls send `Authorization: Bearer <token>`; an expired or invalid
   token results in a `401`, which the UI surfaces as a session-expired state.

## Project Structure

```
Mobile App/
├── App.tsx                 Root component: fonts, auth gate, status bar
├── index.ts                Expo entry (registerRootComponent)
├── app.json                Expo app config (name, icons, plugins, EAS id)
├── app.config.ts           Dynamic config: API URL + cleartext policy
├── eas.json                EAS build/submit profiles
├── tsconfig.json           TypeScript config (extends expo/tsconfig.base, strict)
├── .env.example            Sample local environment file
├── package.json            Dependencies and scripts
├── assets/                 App icons, adaptive icon, splash, favicon
└── src/
    ├── components/         Reusable UI (header, cards, fields, buttons, badges)
    ├── config/             Environment/API base URL resolution
    ├── navigation/         AppShell, tab definitions
    ├── screens/            Screen modules
    │   ├── AdminLoginScreen.tsx
    │   ├── DashboardScreen.tsx
    │   ├── booking/        Booking home, listings, shared types
    │   ├── crm/            Leads, customers, opportunities, inquiries, follow-ups
    │   └── sales/          Quotations, orders, invoices, payments
    ├── services/           Typed API clients and session storage
    └── theme/              Colors, spacing, typography, shadows
```

## Prerequisites

- **Node.js 20+** and **npm** (the project ships a `package-lock.json`; use `npm`).
- **Expo Go** app on a device, or an **Android emulator** / **iOS simulator**.
  For a full native Android build you also need a configured Android SDK.
- The **GameHub backend** running and reachable from the device:
  `dotnet run --launch-profile http` from the `Web App/` folder (listens on port `5113`).
- A JWT signing secret configured on the backend (`Jwt__Secret`), otherwise the login
  endpoint fails closed and returns `503`.

## Getting Started

From the `Mobile App/` directory:

```bash
# 1. Install dependencies (lockfile-exact)
npm ci

# 2. Create your local environment file and set the backend URL
cp .env.example .env
# edit .env → EXPO_PUBLIC_API_BASE_URL=http://10.0.2.2:5113   (Android emulator)

# 3. Start the dev server
npm start
```

Then press `a` (Android) or `i` (iOS) in the Expo CLI, or scan the QR code with Expo Go.

> After changing `.env`, restart Metro (clear the cache if needed) or rebuild — the API
> URL is inlined at bundle time.

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `EXPO_PUBLIC_API_BASE_URL` | Yes | Base URL of the GameHub backend, e.g. `http://10.0.2.2:5113`. No trailing slash. |

Choose the URL for your situation:

- **Android emulator:** `http://10.0.2.2:5113` (maps to the host machine's localhost).
- **iOS simulator:** `http://localhost:5113`.
- **Physical device:** `http://<your-computer-LAN-IP>:5113` — the phone and computer must
  be on the same Wi-Fi, and the backend must bind to `0.0.0.0` (the `http` launch profile
  does).
- **Production:** your HTTPS deployment URL.

The app deliberately has **no emulator fallback**: an unset or invalid URL fails fast
with a clear message instead of silently timing out.

## Backend Integration

The mobile app talks to the same ASP.NET Core (`net10.0`) backend that serves the web
back office. Relevant pieces:

- **Login:** `POST /api/mobile/auth/login` — anonymous; validates credentials against the
  ERP user table, requires an active `Admin`, and returns
  `{ success, message, data: { accessToken, expiresAtUtc, expiresInSeconds, user } }`.
- **Protected APIs:** controllers under `Controllers/Api/` (dashboard, bookings, CRM,
  sales) accept the JWT bearer token and re-verify that the account is still an active
  admin on each request.
- **Token settings:** `Jwt:Issuer` (`GameHub`), `Jwt:Audience` (`GameHub.Mobile`),
  `Jwt:AccessTokenMinutes` in the backend `appsettings.json`. The signing secret is **not**
  stored in source — supply it via `Jwt__Secret` or a git-ignored
  `appsettings.*.Local.json`.
- **HTTP during development:** `app.config.ts` enables Android cleartext traffic for
  non-production builds only, so local `http://…:5113` works. Production builds expect
  HTTPS and keep Android's cleartext block in place.

## Scripts

| Command | Description |
|---|---|
| `npm start` | Start the Expo/Metro dev server. |
| `npm run android` | Start and open on an Android emulator/device. |
| `npm run ios` | Start and open on an iOS simulator (macOS). |
| `npm run web` | Start the web target. |
| `npm run typecheck` | Run the TypeScript compiler in check-only mode (`tsc --noEmit`). |

There is no separate unit-test suite in this app; `npm run typecheck` and a successful
bundle/export are the primary automated checks.

## Building and Releasing

Builds are produced with **EAS** (configured in `eas.json`):

```bash
# Install the EAS CLI once
npm install -g eas-cli

# Sign in to the Expo account that owns the project
eas login

# Internal preview build (APK) — for testers
eas build --profile preview --platform android

# Production build (auto-increments version)
eas build --profile production --platform android
```

To produce a local JS bundle without uploading (useful as a smoke check):

```bash
npx expo export --platform android
```

The output is written to `dist/` (git-ignored).

## Supported Platforms

- **Android** — primary target (`package` `com.gamehub.mobile`). Adaptive icon and
  monochrome icon are configured in `app.json`.
- **iOS** — supported (tablet-friendly); building requires macOS + Xcode or EAS cloud
  builds.
- **Web** — runs via `expo start --web` for quick previews; it is not a shipped target.

No minimum OS versions are pinned in this repository; Expo SDK 58 defaults apply
(Android 7.0 / API 24+, iOS 15.1+).

## Troubleshooting

- **"This app build has no API server configured"** — `EXPO_PUBLIC_API_BASE_URL` is unset.
  Create `Mobile App/.env` from `.env.example`, set the URL, and restart Metro.
- **Connection refused / timeout** — confirm the backend is running, the URL/port is
  correct (`5113`), and a physical device is on the same Wi-Fi as the computer.
- **"blocks plain HTTP connections"** — you are running a production-mode build against an
  `http://` URL. Use HTTPS, or build a dev/preview profile for local testing.
- **Login returns `503`** — the backend has no JWT secret. Set `Jwt__Secret` and restart
  the backend.
- **`403` on login** — the account is inactive or is not an administrator. The mobile app
  admits active admins only.

## Contributing

1. Create a feature branch from the default branch.
2. Keep changes scoped and typed; run `npm run typecheck` before committing.
3. Do not commit `.env` files, `node_modules/`, build output, or native `ios/`/`android/`
   folders (all are git-ignored).
4. Open a pull request with a clear description and screenshots for UI changes.

## License

No open-source license is included in this repository. Licensing is to be decided by the
repository owner; do not assume reuse rights until a `LICENSE` file is added.
