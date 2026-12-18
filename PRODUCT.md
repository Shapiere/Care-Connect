# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary (product roles):**
  - **Indonesian visitors & donors** browsing local social campaigns on desktop or mobile, checking fund progress and legitimacy, and donating (as guests or registered users) by uploading transfer proof.
  - **Volunteers & campaign organizers** registering for field social activities, proposing fundraising campaigns, tracking review status, and fixing rejected submissions.
  - **Platform administrators** triaging campaign proposals, inspecting payment transfer proofs, verifying or rejecting donations, and reviewing volunteer applications.
- **Secondary (portfolio evaluators):** Technical recruiters, hiring managers, and senior engineers evaluating this repository locally or via README screenshots as a flagship full-stack portfolio project.

## Product Purpose

CareConnect is a full-stack Indonesian community donation and volunteer management platform built around verifiable accountability: users propose campaigns, admins review them before publication, donors submit transfer proofs, and admins manually verify every donation before it counts toward campaign progress. Success for this redesign means delivering a studio-grade, non-generic portfolio flagship that makes every role effortless to evaluate locally and produces standout README screenshots.

## Positioning

Unlike donation platforms that optimistically increment counters or expose donor contact details, CareConnect recalculates verified campaign totals inside serializable PostgreSQL transactions (`SUM(amount) WHERE status = 'success'`), locks approved campaigns against bait-and-switch edits, enforces explicit public/private data boundaries, and protects uploaded payment proofs behind owner/admin authorization and Sharp metadata-stripping re-encoding.

## Operating Context

- **Public discovery surfaces (Persuade):** Browsed in everyday daylight conditions on desktop and mobile; visitors need immediate comprehension of active Indonesian causes, visible proof of verification rigor, and direct access to donate or volunteer without friction.
- **Operational workspaces (Operate):** `AdminPanel`, `Riwayat Donasi`, `Galang Dana Saya`, and `Relawan` personal tracking; used to inspect proofs, verify transactions, handle rejections with mandatory reasons, and monitor queues accurately without misclicks.
- **Demo environment:** Runs locally with Vite (`:5173`), Express (`:5000`), and PostgreSQL seeded with 3 role accounts (`admin@careconnect.id`, `budi@example.com`, `siti@example.com`), 8 Indonesian campaigns, 12 donations, and 3 volunteer applications.

## Capabilities and Constraints

- **Frontend stack:** React 18, Vite 5, React Router 7, Tailwind CSS v4, Radix UI primitives (`src/components/ui/`), Motion, TanStack Query, Lucide React, and Sonner (JavaScript).
- **Backend boundary:** Express 4 + PostgreSQL + Prisma API remains authoritative; safe, non-breaking enhancements (e.g., richer offline campaign seed assets, staggered seed dates, and optional `sort` query on `GET /api/projects`) are permitted while keeping all 115 backend unit tests, 35 E2E integration checks, and security invariants intact.
- **Confirmed UX scope:**
  - Slim 4-link primary navbar (`Beranda`, `Kegiatan`, `Relawan`, `Tentang`), Avatar Account Dropdown, direct desktop `Admin` shortcut for admins, and always-visible mobile notification bell.
  - Public `/relawan` browsing + personal application history via `GET /api/volunteers/me`.
  - Direct guest donation from both `ProjectCard` and `ProjectDetail` via `DonationModal` (with simulated Bank Nusa Digital transfer details and uploaded proof preview); `/donasi` redirects cleanly to `/projects` (or `/projects/:id?donate=1`).
  - `Riwayat Donasi` includes owner proof viewing (`GET /api/files/proofs/:filename`); `ProjectDetail` exposes public volunteers (`GET /api/volunteers?project_id=`) alongside donors.
  - `AdminPage` uses Slide-over Review Drawers with explicit Verify/Reject actions, live pending tab counters, Indonesian status labels, and mobile card views.
  - `/login` includes 1-click demo account autofill (`Admin`, `Budi`, `Siti`) and password visibility toggle.
- **Quality & CI:** Must pass ESLint 9, Prettier `format:check`, `npm test`, and `npm run build` in GitHub Actions; UI copy is in Bahasa Indonesia (`lang="id"`).

## Brand Commitments

- Brand name: **CareConnect**.
- Honest portfolio framing: transparently framed as a local full-stack demonstration with fictional seeded campaigns and simulated transfer verification (no live fundraising claims).
- Full creative freedom to replace all legacy frontend layouts, components, and visual elements.

## Evidence on Hand

- Seeded PostgreSQL dataset (`backend/prisma/seed.js`): 7 approved + 1 pending Indonesian campaigns across 8 categories (*Bencana Alam, Pendidikan, Infrastruktur, Panti Asuhan, Lingkungan, Kesehatan, Sosial, Lainnya*), 12 donations (including deterministic m-banking proof receipts), 3 volunteer applications.
- Automated quality evidence: 115 Vitest/Supertest backend tests, 35 PostgreSQL E2E API checks, 10 Node.js frontend logic tests, GitHub Actions CI.
- Existing screenshots in `docs/screenshots/` (for before/after reference only).
- **Absences not to fabricate:** Live production deployment URL, real payment gateway integration, real donor testimonials, or external charity accreditation seals.

## Product Principles

1. **Verification is the product, not fine print:** Make the link between uploaded proof, admin review, and verified campaign totals unmistakably visible.
2. **Two-mode clarity:** Public pages carry distinct Indonesian civic warmth and storytelling; operational pages prioritize scanability, safe explicit actions, and speed.
3. **Honest demo fidelity:** Present realistic, complete workflows while keeping local-demo boundaries clear and respectful.
4. **Privacy and integrity by default:** Never leak contact data or allow ambiguous destructive/financial actions without clear confirmation.

## Accessibility & Inclusion

- WCAG AA contrast (4.5:1 body/placeholder, 3:1 large text and interactive controls).
- Semantic HTML landmarks (single `<main>`), visible `:focus-visible` states, full keyboard navigation, `prefers-reduced-motion` support, and full mobile usability down to 360px viewports.
