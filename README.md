# Railway Booking System

A monorepo for a railway ticket booking platform: **Next.js (App Router) frontend** + **Express/MongoDB backend**, paying through **SSLCommerz hosted checkout**. Three roles: Passenger, Operator, Admin.

> **Phase status:** documentation-complete (docs/01–05), scaffolding-complete (folder structure + placeholders). **No business logic has been implemented yet** — implementation starts only after the documentation set is approved and the open questions are resolved.

## Repository layout

```
bus-ticket/
├── frontend/          Next.js App Router app (TypeScript, Tailwind, Shadcn UI)
├── backend/           Express + MongoDB API — native driver, no ODM (TypeScript, modular architecture)
├── docs/              The specification — source of truth for everything
│   ├── 01-requirements/   REQ-01…07: roles, 108 FRs, 63 NFRs, rules, use cases, ACs
│   ├── 02-planning/       PLAN-01…07: scope, MoSCoW, roadmap, milestones, risks
│   ├── 03-architecture/   ARCH-01…07: system, backend, frontend, payment, booking, security, ADRs
│   ├── 04-database/       DB-01…08: collections, schemas, relations, indexing, inventory/payments
│   ├── 05-api/            API-01…07 + openapi.yaml: implementation-ready HTTP contract
│   └── 06-ui-ux/          Reserved for the UI/UX phase (placeholder)
├── PROJECT_STRUCTURE.md    Directory responsibilities, request flow, where to add features
├── package.json            Workspace root (frontend + backend)
└── .gitignore
```

**Read order for new contributors:** `docs/01-requirements` → `docs/03-architecture` → `docs/04-database` → `docs/05-api` → `PROJECT_STRUCTURE.md`.

## Getting started (after implementation begins)

Dependencies are intentionally **not installed** during scaffolding.

```bash
npm install                # installs both workspaces

cp backend/.env.example  backend/.env      # fill in local values — never commit real credentials
cp frontend/.env.example frontend/.env.local

npm run dev:backend        # Express on :4000
npm run dev:frontend       # Next.js on :3000 (same-origin /api/v1 proxy)
```

Requirements: Node.js 20+, MongoDB (local or Atlas).

## Key rules (from the approved architecture)

| Rule | Source |
|---|---|
| Controllers stay thin; business logic lives in services | ARCH-02 §1.3/§1.4 |
| Availability = materialised counters with atomic conditional updates — never computed from bookings | ADR-004, ADR-011 |
| Sessions are server-side, `httpOnly` `sid` cookie — no bearer tokens | ADR-003 |
| Card data never enters our systems — SSLCommerz hosted page only; gateway calls isolated in `backend/src/integrations/sslcommerz/` | ADR-006, ARCH-04 |
| No `DELETE` endpoints — deactivate instead | FR-TR-04, FR-ST-03 |
| Role failure → 403; ownership/scope failure → 404 (IDOR defence) | ARCH-06 §3.2 |
| Every API response follows `{ data, meta? }` / `{ code, message, details? }` | API-01 §4, API-07 |

## Open questions

24 open questions (OQ-01…OQ-24) and 15 API decisions (API-OPEN-1…15) are tracked in the docs and gate parts of implementation — see `docs/01-requirements/business-rules.md`, `docs/03-architecture/architecture-decisions.md` (AD-OPEN-1…13) and `docs/05-api/api-overview.md` §11.
