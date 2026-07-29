# CareConnect architecture

This document explains how CareConnect is structured, which invariants it protects, and where its portfolio scope ends.

## System context

```mermaid
flowchart TB
    Visitor[Visitor]
    User[Registered user]
    Admin[Administrator]
    SPA[React single-page application]
    API[Express REST API]
    Database[(PostgreSQL)]
    Files[(Local image storage)]

    Visitor --> SPA
    User --> SPA
    Admin --> SPA
    SPA -->|JSON and multipart/form-data| API
    API -->|Prisma queries and transactions| Database
    API -->|Validated and re-encoded images| Files
```

The browser never connects directly to the database or file directory. All access passes through the API, where authentication, authorization, validation, and response shaping are applied.

## Repository structure

```text
backend/
  index.js                 Environment validation, server startup, shutdown
  prisma/
    schema.prisma          Models, enums, indexes, and relations
    migrations/            Versioned database history
    seed.js                Deterministic portfolio data
  src/
    app.js                 Express application composition
    config/                Environment, Prisma, and upload configuration
    middleware/            Authentication, RBAC, validation, errors, limits
    validators/            Zod schemas grouped by domain
    controllers/           Authorization and business workflows
    models/                Database access through Prisma
    routes/                HTTP endpoints and middleware ordering
    services/              File validation, transformation, and storage
  scripts/e2e-check.js     Seeded API and PostgreSQL integration checks
  tests/                   Isolated request and unit tests

frontend/
  src/
    lib/api.js             Shared HTTP client and authentication handling
    lib/categories.js      Shared campaign category definitions
    lib/format.js          Currency, date, and progress formatting
    context/               Authentication state
    hooks/                 Shared interaction behavior
    components/            Reusable interface components
    pages/                 Route-level screens
  tests/                   Dependency-free logic tests
```

## Backend request lifecycle

```mermaid
flowchart LR
    Request --> Route
    Route --> Limit[Rate limit]
    Limit --> Auth[Authentication]
    Auth --> Role[Role and ownership checks]
    Role --> Upload[Optional upload parser]
    Upload --> Validation[Zod validation]
    Validation --> Controller
    Controller --> Model[Data-access model]
    Model --> Prisma
    Prisma --> DB[(PostgreSQL)]
    Controller -. error .-> Handler[Central error handler]
    Model -. error .-> Handler
```

Routes make the protection order visible. Controllers do not repeat HTTP error plumbing: asynchronous handlers forward failures to one error handler, which maps known application, validation, upload, and Prisma failures to safe responses.

The data-access layer is the only application layer that directly uses Prisma. This keeps query field selection and transaction behavior reviewable.

## Core workflows

### Campaign review

```mermaid
stateDiagram-v2
    [*] --> pending: User submits
    pending --> approved: Admin approves
    pending --> rejected: Admin rejects with reason
    rejected --> pending: Owner edits and resubmits
    approved --> approved: Admin correction only
```

Approved campaigns are locked from owner edits because donors act on the title, target, deadline, and story they reviewed. A rejected campaign can be corrected and returned to the pending queue.

### Donation verification

```mermaid
sequenceDiagram
    participant Donor
    participant API
    participant Admin
    participant DB as PostgreSQL

    Donor->>API: Submit donation and payment proof
    API->>DB: Store pending donation
    Admin->>API: Set verification status
    API->>DB: Begin serializable transaction
    API->>DB: Update status and audit fields
    API->>DB: Sum all successful donations
    API->>DB: Replace campaign current total
    DB-->>API: Commit
    API-->>Admin: Updated donation
```

The campaign total is never incremented optimistically. It is recalculated from successful donations in the same serializable transaction as the status change. Transaction conflicts are retried when Prisma reports `P2034`.

This design protects against:

- approving the same donation more than once;
- changing a donation from approved back to rejected;
- concurrent administrators producing a lost update;
- a cached total drifting from donation history.

## Data integrity rules

### Money

Donation amounts and campaign totals use `Decimal(15,2)`, not binary floating-point values. This avoids precision errors in stored financial values.

### Statuses

Campaign, donation, and volunteer statuses are PostgreSQL enums. Invalid state strings cannot be stored even if application validation is accidentally bypassed.

### History preservation

The database relation restricts deletion of a campaign that has donation records. The controller also checks first and returns a clear domain error. Donation history therefore cannot become orphaned or disappear through cascading deletion.

### Auditability

Donation verification records who reviewed the donation and when. Rejected campaign proposals retain the administrator's reason so the owner can make a specific correction.

## Security boundaries

### Authentication and authorization

- Passwords use bcrypt with cost 12.
- Public registration ignores a submitted role and creates only regular users.
- Administrative routes require both authentication and the administrator role.
- Owner-only resources are checked against the authenticated user.
- Login uses a comparison hash for unknown email addresses to reduce timing differences.
- Login and registration have dedicated rate limits.

### Response privacy

Public donor and volunteer queries select only fields intended for public display. Contact details and payment-proof filenames are omitted at query time rather than filtered from a broader object later.

Payment proofs are served only to an administrator or the donation owner. They are not exposed by a static directory.

### File processing

1. Multer enforces a single-file and size limit.
2. File type is determined from magic bytes, not the user-provided extension or MIME type.
3. Sharp decodes, rotates, strips metadata, and re-encodes the image.
4. The server generates the filename and validates it before constructing a path.
5. Authorized file routes send restrictive content headers.

Re-encoding removes EXIF location data and prevents a valid image header from hiding an HTML/script payload in the remaining bytes.

### Configuration and errors

The API refuses to start without a valid database URL and a JWT secret of at least 32 characters. CORS uses an origin allowlist. Unexpected production errors are logged server-side but returned as generic responses.

## Testing strategy

```mermaid
flowchart TB
    Static[Lint and formatting]
    Unit[Isolated unit and request tests]
    Frontend[Frontend logic tests]
    Integration[Seeded API integration]
    Database[Migration and drift verification]
    Build[Production frontend build]

    Static --> Unit
    Static --> Frontend
    Unit --> Integration
    Database --> Integration
    Frontend --> Build
```

| Layer            | Purpose                                                                                 |
| ---------------- | --------------------------------------------------------------------------------------- |
| Backend tests    | Fast authorization, validation, privacy, upload, and workflow checks with mocked Prisma |
| Frontend tests   | Stable redirect, progress, and category logic without a browser dependency              |
| API integration  | Real Express server, seeded data, real uploads, and PostgreSQL behavior                 |
| Migration job    | Rebuild schema from migration history and detect drift from `schema.prisma`             |
| Production build | Ensure the application bundles successfully                                             |

Fast tests give specific feedback; the PostgreSQL job proves that migrations, seed data, API wiring, and transaction-dependent workflows operate together.

## Deliberate portfolio boundaries

CareConnect is not presented as a live donation service. Its manual bank-transfer workflow and local filesystem keep the project self-contained for evaluation.

Before real users or real funds could be supported, the system would need:

- a regulated payment provider with signed, idempotent webhooks;
- durable object storage and lifecycle rules;
- verified email, account recovery, and stronger session management;
- backups, monitoring, alerting, structured audit retention, and incident procedures;
- accessibility and browser testing with representative users;
- privacy, legal, fraud, and financial-compliance review.

These boundaries are explicit so the repository demonstrates sound engineering judgment without overstating production readiness.
