# CareConnect

CareConnect is a full-stack donation and volunteer management platform built for an Indonesian community-aid workflow. Users can propose fundraising campaigns, submit donations with payment proof, register as volunteers, and track their activity. Administrators review campaigns, verify donations, and manage volunteer applications.

[![CI](https://github.com/Shapiere/Care-Connect/actions/workflows/ci.yml/badge.svg)](https://github.com/Shapiere/Care-Connect/actions/workflows/ci.yml)

> **Portfolio project:** CareConnect is designed as a complete local demonstration, not as a live fundraising service. All seeded accounts, campaigns, and transactions are fictional.

## Why this project stands out

- **End-to-end ownership:** product flow, interface, API, database model, tests, security controls, and CI were implemented by [Shapiere Januar Rafiansyah](https://github.com/Shapiere).
- **Real business workflow:** campaign review, donation proof verification, volunteer approval, audit metadata, and in-app notifications work together across three roles.
- **Data integrity by design:** verified donation totals are recalculated inside serializable database transactions, money uses PostgreSQL `Decimal`, and donation history cannot be orphaned by project deletion.
- **Security-focused uploads:** images are checked by file signature, decoded, stripped of metadata, re-encoded, and served through authorization-aware routes.
- **Evidence-backed quality:** 116 automated tests, 35 seeded API integration checks against PostgreSQL, linting, formatting, production builds, and migration drift checks run in CI.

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
  <img src="docs/screenshots/home.png" alt="CareConnect homepage with featured campaign and impact record" width="49%" />
  <img src="docs/screenshots/projects.png" alt="Campaign directory with search, category filters, and verified progress" width="49%" />
</p>

<p align="center">
  <img src="docs/screenshots/project-detail.png" alt="Campaign detail with fundraising progress, donation, and volunteer actions" width="49%" />
  <img src="docs/screenshots/admin-donations.png" alt="Administrator donation review table filtered to pending records" width="49%" />
</p>

<p align="center">
  <img src="docs/screenshots/mobile-home.png" alt="Responsive CareConnect homepage on a mobile viewport" width="280" />
</p>

### Visitor

- Browse, search, and filter approved campaigns
- View verified fundraising progress and public donor information
- Donate as a guest with payment proof

### Registered user

- Submit and manage fundraising proposals
- Edit rejected proposals and return them to the review queue
- Track donation and volunteer application history
- Receive in-app status notifications

### Administrator

- Review campaigns and provide mandatory rejection reasons
- Inspect payment proof and verify donations with an audit trail
- Review volunteer applications
- View dashboard statistics for pending and verified funds

## Technology

| Area           | Technology                                                            |
| -------------- | --------------------------------------------------------------------- |
| Frontend       | React 18, Vite 5, React Router 7, CSS Modules                         |
| Backend        | Node.js 20, Express 4                                                 |
| Data           | PostgreSQL, Prisma ORM, versioned migrations                          |
| Authentication | JWT (HS256), bcrypt                                                   |
| Validation     | Zod middleware                                                        |
| Security       | Helmet, CORS allowlist, rate limiting, hardened image processing      |
| Testing        | Vitest, Supertest, Node.js test runner, PostgreSQL integration script |
| Automation     | ESLint, Prettier, GitHub Actions                                      |

The interface uses no component library; its components and responsive styling were built specifically for this project.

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

See [Architecture and engineering decisions](docs/ARCHITECTURE.md) for request flow, domain invariants, security boundaries, and testing strategy.

## Quality evidence

| Check                 | Coverage                                                        |
| --------------------- | --------------------------------------------------------------- |
| Backend tests         | 109 Vitest/Supertest tests without an external database         |
| Frontend tests        | 7 dependency-free tests using the Node.js test runner           |
| API integration       | 35 checks through the real API and a seeded PostgreSQL database |
| Database verification | Full migration history, schema drift check, and seed execution  |
| Static checks         | ESLint and Prettier for both applications                       |
| Build verification    | Vite production build                                           |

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

The seed command creates fictional data and these accounts:

| Role  | Email                  | Password   |
| ----- | ---------------------- | ---------- |
| Admin | `admin@careconnect.id` | `admin123` |
| User  | `budi@example.com`     | `user1234` |
| User  | `siti@example.com`     | `user1234` |

Public registration always creates a regular user. Administrator access exists only in seeded data.

## Useful commands

Run commands from the corresponding `backend` or `frontend` directory.

| Command                | Backend                        | Frontend                |
| ---------------------- | ------------------------------ | ----------------------- |
| `npm run dev`          | Nodemon development server     | Vite development server |
| `npm run lint`         | ESLint                         | ESLint                  |
| `npm run format:check` | Prettier check                 | Prettier check          |
| `npm test`             | 109 Vitest/Supertest tests     | 7 Node.js tests         |
| `npm run test:e2e`     | 35 API/PostgreSQL checks       | -                       |
| `npm run build`        | -                              | Production build        |
| `npm run seed`         | Reset and seed demo data       | -                       |
| `npm run db:migrate`   | Create a development migration | -                       |
| `npm run db:studio`    | Open Prisma Studio             | -                       |

## API overview

The API base URL is `http://localhost:5000/api`. Successful and error responses use a consistent `{ status, message, data }` structure. List endpoints support bounded pagination.

| Scope           | Representative endpoints                                                            |
| --------------- | ----------------------------------------------------------------------------------- |
| Public          | health, statistics, authentication, approved projects, public donors and volunteers |
| Authenticated   | profile, owned projects, donations, volunteer applications, notifications           |
| Administrator   | dashboard statistics, campaign review, donation verification, volunteer review      |
| Protected files | approved campaign images and authorization-controlled payment proofs                |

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
