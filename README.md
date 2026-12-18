# CareConnect

CareConnect is a full-stack donation and volunteer management platform built for an Indonesian community-aid workflow. Users can propose fundraising campaigns, submit donations with payment proof, register as volunteers, and track their activity. Administrators review campaigns, verify donations, and manage volunteer applications.

[![CI](https://github.com/Shapiere/Care-Connect/actions/workflows/ci.yml/badge.svg)](https://github.com/Shapiere/Care-Connect/actions/workflows/ci.yml)

> **Portfolio project:** CareConnect is designed as a complete local demonstration, not as a live fundraising service. All seeded accounts, campaigns, and transactions are fictional.

## Why this project stands out

- **End-to-end ownership:** product flow, bespoke interface system, API, database model, tests, security controls, and CI were implemented by [Shapiere Januar Rafiansyah](https://github.com/Shapiere).
- **Atlas Aksi Nusantara design system:** separates public persuasion pages (an interactive Natural Earth 1:10m Indonesia map hero, architectural **About** audit specification, and **Campaign Detail** field dossier) from clean operational workspaces and full-height split-screen authentication, documented in [`DESIGN.md`](DESIGN.md).
- **Real business workflow:** campaign review, donation proof verification, volunteer approval, audit metadata, and in-app notifications work together across three roles.
- **Data integrity by design:** verified donation totals are recalculated inside serializable database transactions, money uses PostgreSQL `Decimal`, and donation history cannot be orphaned by project deletion.
- **Security-focused uploads:** images are checked by file signature, decoded, stripped of metadata, re-encoded with Sharp, and served through authorization-aware routes.
- **Evidence-backed quality:** 125 automated tests (115 Vitest/Supertest backend tests and 10 Node.js frontend tests), 35 seeded API integration checks against PostgreSQL, linting, formatting, code-split production builds, and migration drift checks run in CI.

## Product workflow

```mermaid
flowchart LR
    U[User proposes campaign] --> R[Admin review]
    R -->|Approved| P[Public campaign]
    R -->|Rejected with reason| E[User edits and resubmits]
    P --> D[Donor uploads payment proof]
    D --> V[Admin verifies donation]
    V --> T[Verified total recalculated]
    P --> A[Volunteer application]
    A --> M[Admin accepts or rejects]
```

## Screenshots

<p align="center">
  <img src="docs/screenshots/home.png" alt="CareConnect homepage featuring the Jembatan Nusantara brand mark, seamless Deep Sea header, Natural Earth 1:10m Indonesia archipelago map, active campaign dossier, and verified accountability strip" width="49%" />
  <img src="docs/screenshots/projects.png" alt="Light editorial campaign directory masthead with fused URL-synced search, Radix sort selector, scrollable category tabs, and unobstructed documentary campaign cards" width="49%" />
</p>

<p align="center">
  <img src="docs/screenshots/project-detail.png" alt="Campaign detail field dossier with split masthead, unique reference code, multi-paragraph documentary report, Lokasi kegiatan di Atlas inset map, and donor and volunteer tabs" width="49%" />
  <img src="docs/screenshots/admin-donations.png" alt="Light administrator Kelola Donasi workbench with inline search, slide-over verification drawer, and Bank Nusa Digital payment proof receipt" width="49%" />
</p>

<p align="center">
  <img src="docs/screenshots/mobile-home.png" alt="Responsive CareConnect homepage on a 390px mobile viewport with single-row search, horizontal region selector chips, and above-the-fold campaign dossier" width="280" />
</p>

### Visitor

- Explore active campaigns on a statically projected **Natural Earth 1:10m** Indonesia archipelago map (`1000x390` Mercator viewBox, adapting to horizontal region chips on mobile) alongside live verified totals
- Browse, search, filter by category via horizontally scrollable tabs, and sort (`newest`, `ending_soon`, `most_funded`) from a unified light editorial directory with URL-synced state (`GET /api/projects?sort=`)
- Inspect each campaign's unique reference code (`CC-...`), multi-paragraph field report, `Lokasi kegiatan di Atlas` inset map, verified funding breakdown, public donor records, and the public `/relawan` volunteer directory
- Donate as a guest directly from the two-column donation modal with one-click simulated Bank Nusa Digital copy (`8801-2026-0419`), drag-and-drop transfer proof upload, live preview, and optional anonymity

### Registered user

- Sign in or register on full-height 50/50 split-screen `/login` and `/register` views (comparing `Tamu` vs `Terdaftar` capabilities) with one-click demo account autofill on `/login`
- Submit and manage fundraising proposals through a two-column submission modal with live `16:10` cover preview, and edit rejected proposals to return them to the review queue
- Track personal donations on the light `Riwayat Donasi` ledger and inspect uploaded payment proofs in an authorized edge-to-edge proof viewer
- Apply to volunteer and follow application statuses under `Pendaftaran Saya` on `/relawan`
- Receive in-app status notifications through an always-visible notification bell on desktop and mobile

### Administrator

- Work inside a light operational workbench (`Ringkasan`, `Kelola Kegiatan`, `Kelola Donasi`, `Kelola Relawan`) with a hairline-divided KPI strip, inline table search, fused status filters, live pending queue counts, and a direct desktop navbar shortcut
- Review campaigns in a slide-over drawer with authorization-aware cover previews for pending or rejected submissions, mandatory inline rejection reasons, and preview/public links
- Inspect payment proofs inline inside a slide-over donation verification drawer and commit decisions through explicit verify or destructive outline reject actions with an audit trail (replacing auto-commit dropdowns)
- Review volunteer applications in a slide-over drawer with one-click WhatsApp copy and explicit accept or reject actions alongside dashboard statistics across campaigns, donations, and volunteers

## Technology

| Area           | Technology                                                                                                                                  |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Frontend       | React 18, Vite 5 (`React.lazy` splitting + vendor chunks), React Router 7, Tailwind CSS v4, Radix UI, Motion, TanStack Query, Lucide, Sonner |
| Backend        | Node.js 20, Express 4                                                                                                                       |
| Data           | PostgreSQL, Prisma ORM, versioned migrations                                                                                                |
| Authentication | JWT (HS256), bcrypt                                                                                                                         |
| Validation     | Zod middleware                                                                                                                              |
| Security       | Helmet, CORS allowlist, rate limiting, Sharp image processing                                                                               |
| Testing        | Vitest, Supertest, Node.js test runner, PostgreSQL integration script                                                                       |
| Automation     | ESLint, Prettier, GitHub Actions                                                                                                            |

CSS Modules were replaced during the frontend redesign. CareConnect pairs unstyled Radix UI primitives with custom Tailwind CSS v4 tokens under the [Atlas Aksi Nusantara design system](DESIGN.md) rather than a pre-styled UI kit — separating Persuade routes (editorial colophon footer, seamless Deep Sea hero with a statically baked Natural Earth 1:10m Indonesia coastline) from Operate routes (light Linear/Wise-style utility headers and a slim status footer) and full-height split-screen authentication. Route-level `React.lazy()` splitting paired with Vite `manualChunks`, a bespoke geometric **Jembatan Nusantara** brand & PWA icon suite (`frontend/public/`), offline documentary seed covers from [`backend/prisma/seed-assets`](backend/prisma/seed-assets/README.md) re-encoded with Sharp, and staggered relative demo timestamps with two-paragraph field reports in [`backend/prisma/seed.js`](backend/prisma/seed.js) complete the end-to-end showcase.

## Architecture

```mermaid
flowchart LR
    B[React SPA] -->|JSON and multipart requests| API[Express API]
    API --> MW[Authentication, RBAC, validation, rate limits]
    MW --> C[Controllers and domain rules]
    C --> M[Data-access models]
    M --> P[Prisma ORM]
    P --> DB[(PostgreSQL)]
    C --> FS[Hardened local file storage]
```

Backend responsibilities are separated into routes, middleware, validators, controllers, data-access models, and file services. The Express application is constructed independently from the server entry point so the same app can be exercised by tests.

See [Architecture and engineering decisions](docs/ARCHITECTURE.md) for request flow, domain invariants, security boundaries, and testing strategy, and [DESIGN.md](DESIGN.md) for the Atlas Aksi Nusantara design system specification.

## Quality evidence

| Check                 | Coverage                                                         |
| --------------------- | ---------------------------------------------------------------- |
| Backend tests         | 115 Vitest/Supertest tests without an external database          |
| Frontend tests        | 10 dependency-free tests using the Node.js test runner           |
| API integration       | 35 checks through the real API and a seeded PostgreSQL database  |
| Database verification | Full migration history, schema drift check, and seed execution   |
| Static checks         | ESLint and Prettier for both applications                        |
| Build verification    | Code-split Vite production build (`React.lazy` + vendor chunks)  |

The [GitHub Actions workflow](.github/workflows/ci.yml) runs three independent jobs:

1. Backend lint, formatting, and tests
2. Frontend lint, formatting, tests, and production build
3. Prisma migrations, drift detection, seed, and API integration checks on PostgreSQL 16

### Important tested behavior

- Public registration cannot create an administrator.
- Unauthorized and cross-user access is rejected.
- Public donor and volunteer responses do not expose contact information.
- Donation verification records the administrator and synchronizes the campaign total.
- Concurrent verification uses a serializable transaction with conflict retry.
- Invalid, disguised, oversized, and path-traversal upload attempts are rejected.
- Internal errors do not leak stack traces or database details.
- Progress percentages remain between 0 and 100 in the interface.

## Run locally

### Prerequisites

- Node.js 20 or newer
- PostgreSQL 14 or newer

### 1. Clone the repository

```bash
git clone https://github.com/Shapiere/Care-Connect.git
cd Care-Connect
```

### 2. Start the backend

```bash
cd backend
npm install
cp .env.example .env
```

Set at least these values in `backend/.env`:

```dotenv
DATABASE_URL="postgresql://postgres:password@localhost:5432/careconnect"
JWT_SECRET="<a-random-secret-with-at-least-32-characters>"
CORS_ORIGINS=http://localhost:5173
```

Then prepare the database and start the API:

```bash
npx prisma migrate deploy
npm run seed
npm run dev
```

The API runs at `http://localhost:5000`.

### 3. Start the frontend

In a second terminal:

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:5173`. During local development, Vite proxies relative API requests to the backend.

### Demo accounts

The seed command creates fictional data, processes offline documentary cover images from [backend/prisma/seed-assets](backend/prisma/seed-assets/README.md) with Sharp, and adds these accounts:

| Role  | Email                  | Password   |
| ----- | ---------------------- | ---------- |
| Admin | `admin@careconnect.id` | `admin123` |
| User  | `budi@example.com`     | `user1234` |
| User  | `siti@example.com`     | `user1234` |

On the split-screen `/login` page, one-click demo autofill buttons in the local demo access panel fill in any of the three accounts above. Public registration always creates a regular user. Administrator access exists only in seeded data.

## Useful commands

Run commands from the corresponding `backend` or `frontend` directory.

| Command                | Backend                        | Frontend                |
| ---------------------- | ------------------------------ | ----------------------- |
| `npm run dev`          | Nodemon development server     | Vite development server |
| `npm run lint`         | ESLint                         | ESLint                  |
| `npm run format:check` | Prettier check                 | Prettier check          |
| `npm test`             | 115 Vitest/Supertest tests     | 10 Node.js tests        |
| `npm run test:e2e`     | 35 API/PostgreSQL checks       | -                       |
| `npm run build`        | -                              | Production build        |
| `npm run seed`         | Reset and seed demo data       | -                       |
| `npm run db:migrate`   | Create a development migration | -                       |
| `npm run db:studio`    | Open Prisma Studio             | -                       |

## API overview

The API base URL is `http://localhost:5000/api`. Successful and error responses use a consistent `{ status, message, data }` structure. List endpoints support bounded pagination.

| Scope           | Representative endpoints                                                                                                   |
| --------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Public          | health, statistics, authentication, approved projects (`search`, `category`, `sort`, `page`), public donors and volunteers |
| Authenticated   | profile, owned projects, donations, volunteer applications, notifications                                                  |
| Administrator   | dashboard statistics, campaign review, donation verification, volunteer review                                             |
| Protected files | approved campaign images and authorization-controlled payment proofs                                                       |

The route definitions in [`backend/src/routes`](backend/src/routes) are the source of truth for the complete API surface.

## Security highlights

- Passwords are hashed with bcrypt and are never selected into client responses.
- JWT configuration is validated at startup; short or missing secrets stop the server.
- Role and ownership checks are enforced server-side at route and controller boundaries.
- Authentication endpoints have stricter rate limits.
- Zod validates and coerces request parameters before controller execution.
- Public database queries use explicit field selection to prevent privacy regressions.
- Uploaded images are validated from their bytes and re-encoded with Sharp, removing metadata and polyglot payloads.
- Payment proof files require administrator or owner authorization.
- Production error responses hide internal implementation details.

More detail and the rationale behind these choices are documented in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Portfolio scope and trade-offs

CareConnect demonstrates application engineering rather than operating a real financial platform. It intentionally uses manual bank-transfer verification and local file storage so the repository can be run without paid third-party services.

A real launch would additionally require regulated payment processing, object storage, email verification and account recovery, operational monitoring, backups, legal/privacy review, and a production deployment strategy. Those are documented boundaries, not claims made by this portfolio project.

For authentic portfolio images, follow the [screenshot capture guide](docs/SCREENSHOTS.md). The guide uses only seeded data and avoids fabricating a deployed demo.

## Author

Designed and built independently by [Shapiere Januar Rafiansyah](https://github.com/Shapiere).
