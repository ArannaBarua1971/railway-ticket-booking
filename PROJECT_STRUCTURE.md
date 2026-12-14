# PROJECT_STRUCTURE.md — Railway Booking System

| Field | Value |
|---|---|
| Version | 0.1 |
| Date | 2026-12-13 |
| Phase | Scaffolding — folder structure + essential placeholders only |
| Sources (binding) | ARCH-01…ARCH-07 (esp. ARCH-02 backend, ARCH-03 frontend) · DB-01 §3 (collections) · API-01 (endpoint inventory) · REQ-02 (roles) |
| Status | Structure complete; **no business logic implemented** |

---

## 1. Scaffolding decisions

| Decision | Choice | Why |
|---|---|---|
| Language | **TypeScript** (`.ts`/`.tsx`) | Selected for this project; type safety across the API contract in `docs/05-api/openapi.yaml` |
| Layout | `frontend/` + `backend/` + `docs/` monorepo with npm workspaces | Prompt requirement; two independent apps, one repo |
| Backend modules | **All modules stored in one folder**: `backend/src/modules/` | Per stakeholder choice — single place to find every business module |
| Module set | **Hybrid**: the 13 prompt-required modules **plus** the modules the approved API contract needs (`search`, `refunds`, `notifications`, `dashboard`, `settings`, `platform`, `audit`) | The prompt's module list and ARCH-02's module map differ; both are satisfied literally — see §4 |
| File naming | Flat per module (`bookings/booking.model.ts`) | Prompt's example convention wins over ARCH-02's nested shape; noted here so the divergence is explicit |
| Dependencies | **Not installed** — `package.json` declares them, `npm install` runs later | "Do not install unnecessary dependencies" |
| Tailwind | v4 CSS-first (`@import "tailwindcss"`, `@tailwindcss/postcss`) | Assumption — confirm when deps are installed; switch to v3 config if chosen |
| Validation library | **Not decided** (docs never chose one) | `*.validation.ts` and `src/validators/` are placeholders; pick zod/express-validator at implementation |

Nothing in this scaffold contradicts docs 01–05; `docs/01-requirements/` … `docs/05-api/` were **not modified**.

---

## 2. Directory responsibilities

```
bus-ticket/
├── README.md                     Repo overview, quick start, key architecture rules
├── PROJECT_STRUCTURE.md          This file
├── package.json                  npm workspaces root (frontend, backend)
├── .gitignore                    node_modules, builds, .env (examples are kept)
├── docs/                         The specification — source of truth, never code
│   ├── 01-requirements/          REQ-01…07
│   ├── 02-planning/              PLAN-01…07
│   ├── 03-architecture/          ARCH-01…07 + ADRs
│   ├── 04-database/              DB-01…08
│   ├── 05-api/                   API-01…07 + openapi.yaml (63 operations)
│   └── 06-ui-ux/                 Reserved placeholder (UI/UX phase has not run)
├── backend/                      Express + MongoDB API — native driver, no ODM
│   ├── package.json              deps: express, mongodb, better-auth, @better-auth/mongo-adapter, cors, dotenv, sslcommerz-lts
│   ├── tsconfig.json             strict, CommonJS, outDir dist/
│   ├── .env.example              env template — placeholders only, no real credentials
│   ├── scripts/                  seed data (milestone 0.5) — seed-trains.ts → npm run seed:trains
│   └── src/
│       ├── server.ts             bootstrap: config → DB connect → listen → graceful shutdown
│       ├── app.ts                express assembly: json → correlation → /api/v1 → 404 → error handler
│       ├── routes/index.ts       mounts every module router under /api/v1 (one line per module)
│       ├── config/               env reader, MongoDB connection (native driver), logger
│       ├── middleware/           correlation, authenticate, authorize, validate, rate-limit, error-handler, not-found
│       ├── modules/              ← all business modules, one folder (§4)
│       ├── utils/                ApiError, async-handler, pagination, date helpers
│       ├── constants/            roles, booking/payment status enums, error-code note
│       ├── validators/           shared ObjectId / pagination / date-range checks
│       ├── integrations/sslcommerz/  ONLY place allowed to call SSLCommerz (ARCH-04)
│       ├── jobs/                 in-process scheduler entries (booking expiry, ADR-005)
│       └── tests/                README — test layout plan (no framework chosen yet)
└── frontend/                     Next.js App Router app
    ├── package.json              next, react, tailwind, shadcn primitives
    ├── tsconfig.json             strict, bundler resolution, @/* → ./src/*
    ├── next.config.mjs           same-origin proxy placeholder (ARCH-01 §3)
    ├── postcss.config.mjs        Tailwind v4 plugin
    ├── .env.example              NEXT_PUBLIC_* only — no secrets in the browser
    └── src/
        ├── app/                  route groups: (public) (passenger) (operator) (admin)
        ├── components/           ui/ (shadcn) · shared/ · layout/ — READMEs state the rules
        ├── features/             domain folders (auth, search, trains, stations, schedules,
        │                         bookings, payments, tickets, dashboard, notifications)
        ├── hooks/                use-api (generic fetching)
        ├── lib/                  api-client (single fetch point), session, utils
        ├── services/             one typed function per API endpoint
        ├── types/                api envelope, auth, booking, payment — mirror openapi.yaml
        └── constants/            roles, route paths, status labels
```

**No empty folders exist** — every directory contains at least one placeholder with a stated purpose.

---

## 3. Backend request flow

```
HTTP request
  │
  ├─ app.ts            express.json (100kb) → correlation (X-Correlation-Id)
  │
  ├─ routes/index.ts   /api/v1 → <module>.route.ts
  │
  ├─ <module>.route.ts method + path + middleware composition ONLY
  │      ├─ validate.ts        400 VALIDATION_ERROR + details[]   (Gate 0)
  │      ├─ authenticate.ts    401 AUTH_REQUIRED / SESSION_EXPIRED (session, ADR-003)
  │      └─ authorize.ts       403 FORBIDDEN — role from REQ-02 §5  (Gate 1)
  │
  ├─ <module>.controller.ts    thin: parse request → call service → shape envelope
  │
  ├─ <module>.service.ts       business logic, state transitions,
  │      │                     ownership/scope check → 404 NOT_FOUND (Gate 2, IDOR),
  │      │                     cross-module calls service-to-service
  │      └─ <module>.model.ts  schema + indexes; atomic conditional updates (ADR-004)
  │                            [modules without a model read other modules' collections]
  │      └─ integrations/sslcommerz/*   every outbound gateway call (init/validate/refund)
  │
  └─ errors → ApiError → middleware/error-handler.ts → { code, message, details? }
              (unknown errors → 500 INTERNAL, correlation id logged, no stack traces)
```

Side paths:

- **Gateway intake** (`/payments/callbacks/*`, `/payments/ipn`) enters through the payments module with *no* auth/CSRF (untrusted by design, API-06 §1) and is rate-limit exempt (ARCH-04 §6.1).
- **Jobs** (`src/jobs/`) run the booking-expiry sweep (ADR-005) using the same service/model layer — no private back doors.
- **Audit** writes (`modules/audit/`) are triggered from services for privileged actions (NFR-SEC-10); its viewer endpoint is GATED (API-OPEN-12), hence no route/controller yet.

---

## 4. Module organization (the hybrid, explained)

All modules live in **one folder**: `backend/src/modules/<module>/` with a consistent file pattern:

| File | Layer | Rule |
|---|---|---|
| `<x>.model.ts` | data | Structure/indexes only — **only for modules that own a collection** |
| `<x>.route.ts` | HTTP | Paths + middleware composition; no logic |
| `<x>.controller.ts` | HTTP | Thin; never contains business rules (ARCH-02 §1.3) |
| `<x>.service.ts` | domain | All business logic and data access (ARCH-02 §1.4) |
| `<x>.validation.ts` | HTTP | Request schemas from DB-03/API docs; 400 + `details[]` |

### 4.1 The 13 prompt-required modules

| Module | Model? | Collection (if any) | Notes |
|---|---|---|---|
| `auth` | ✅ `session.model.ts` | `sessions` (DB-03 §9) | login/logout/me/password; staff creation lives in `users` (FR-AU-02) |
| `users` | ✅ | `users` | all three roles; deactivate, never delete |
| `stations` | ✅ | `stations` | public picker + staff CRUD |
| `trains` | ✅ | `trains` | catalogue, deactivate instead of delete |
| `routes` | ❌ | — | **DB-01 §3 rejected a routes collection** — route data is derived from schedules; module holds route validation/queries used by schedules & search |
| `schedules` | ✅ | `schedules` | pattern + pause/resume; future-instance edits only |
| `seat-inventory` | ✅ | `seat_inventories` | atomic hold/release/confirm counters (ADR-004/011) |
| `bookings` | ✅ | `bookings` | 9-state machine, hold-first creation |
| `passengers` | ❌ | — | travellers are **embedded in bookings** (DB-01 §3); module = validation + operator-scoped lookup |
| `payments` | ✅ | `payments` | attempts, validation gate, IPN; gateway via `integrations/sslcommerz` only |
| `tickets` | ❌ | — | tickets are **booking projections** (DB-01 §3); assembles the ticket payload |
| `cancellations` | ❌ | — | uses the booking's **embedded** cancellation record (DB-01 §3) |
| `operators` | ❌ | — | operator = `users.role = operator` (DB-01 §3); owns OQ-02 scoping rules |

### 4.2 Additional modules required by the approved API contract (ARCH-02 / API-01)

| Module | Collection | Why it must exist |
|---|---|---|
| `search` | — (reads `schedules` + `seat_inventories`) | `GET /search/schedules`, availability (API-03 §1) |
| `refunds` | `refunds` | refund machine + `/admin/refunds/*` (API-05 §6) |
| `notifications` | `notifications` | `GET /notifications`, mark-read (API-03 §6) |
| `dashboard` | — (aggregates) | `/admin/dashboard`, `/operator/dashboard` (API-05 §7, API-04 §2) |
| `settings` | `settings` | `GET /settings`, `PATCH /admin/settings` (API-05 §8) |
| `platform` | — | `/health` (route + controller only — no logic, no service) |
| `audit` | `audit_logs` | audit **writing** is MVP (NFR-SEC-10); viewer GATED (API-OPEN-12) → model + service only |

**Exactly 12 collections are modelled** — matching DB-01: `users, sessions, stations, trains, schedules, seat_inventories, bookings, payments, refunds, notifications, settings, audit_logs`. The five prompt modules without models are the five DB-01 §3 explicitly rejected as collections; giving them models would contradict the approved database design.

---

## 5. Frontend organization

```
Route groups (URLs are unaffected by parentheses):
  (public)/     home, search, login, register      — no session needed
  (passenger)/  bookings, tickets, notifications   — session, role=passenger
  (operator)/   dashboard, occupancy, scoped views — session, role=operator
  (admin)/      all management dashboards          — session, role=admin

Layering rule (ARCH-03):
  app/* (pages+layouts)  →  features/* (domain UI)  →  services/* (typed API calls)
                                                        └→ lib/api-client (single fetch)
  components/ui = shadcn primitives · components/shared = cross-feature · components/layout = chrome
```

- **API communication never lives in components** — every endpoint has one typed function in `src/services/`.
- **Session**: server-side cookie (`sid`), read in server components via `lib/session`; client JS never touches the cookie (ADR-003).
- **Role UI hiding is convenience only** — gates are in the route-group layouts, enforcement is server-side (REQ-02 §7).
- `types/` mirrors `docs/05-api/openapi.yaml`; status unions use the 9 booking / 7 payment statuses exactly.

---

## 6. Where future features go

| To add… | Put it in… | Also update… |
|---|---|---|
| A new API endpoint | `backend/src/modules/<m>/{route,controller,service,validation}` + one mount line in `src/routes/index.ts` | `docs/05-api/openapi.yaml` + API-01 inventory **first** (contract-first) |
| A new collection | model in its owning module | DB-03 schema spec + DB-01 collection count (currently 12) |
| Cross-cutting HTTP behaviour | `backend/src/middleware/` | ARCH-02 §1.5 |
| A scheduled job | `backend/src/jobs/` + registration in `jobs/index.ts` | ADR (jobs must guard an invariant) |
| New gateway capability | `backend/src/integrations/sslcommerz/` **only** | ARCH-04 + AD-OPEN-7 verification note |
| An env var | `backend/.env.example` or `frontend/.env.example` (placeholders) | never commit real values |
| A page/screen | `frontend/src/app/(group)/…` + `frontend/src/features/<domain>/` | docs/06-ui-ux when that phase runs |
| A reusable component | `frontend/src/components/{shared,layout}` (or shadcn → `ui/`) | — |
| A shared constant/label | `frontend/src/constants/` or `backend/src/constants/` | — |
| A test | `backend/src/tests/` (layout in its README) | ARCH-02 §5 / ARCH-06 §10 suites are mandatory |

---

## 7. Verification against the architecture rules

| Rule | Status |
|---|---|
| Frontend and backend responsibilities not mixed | ✅ separate apps, no cross-imports; shared contract lives only in `docs/05-api` |
| No business logic in controllers | ✅ every controller placeholder states "thin; calls service" |
| Controllers thin, logic in services | ✅ per-module `*.service.ts` owns workflows |
| DB operations in models / data-access layer | ✅ `*.model.ts` per collection-owning module; services use their own module's model |
| Routes = endpoint definitions + middleware only | ✅ `*.route.ts` + mount lines in `routes/index.ts` |
| Payment gateway isolated | ✅ `backend/src/integrations/sslcommerz/` is the only gateway touchpoint; controllers/services reference it, never implement it |
| Frontend API communication separate from UI | ✅ `lib/api-client.ts` → `services/*`; components/features only call services |
| No unnecessary abstractions | ✅ removed `platform.service.ts` (no logic to hold); shared `validators/` only for checks used by 2+ modules |
| No empty folders | ✅ every directory has ≥1 purposeful placeholder |
| SSLCommerz isolated in payment integration dir | ✅ `integrations/sslcommerz/` (client + types) |
| Docs 01–06 preserved, not overwritten | ✅ only `docs/06-ui-ux/README.md` added; 01–05 untouched |
| Root files: README, .gitignore, package.json, env examples | ✅ plus `backend/.env.example`, `frontend/.env.example` — **no real credentials anywhere** |
| Essential placeholders only, no features | ✅ infra wiring (app/server/db/error-envelope) + comment placeholders elsewhere; dependencies declared but **not installed** |
| Centralized error handling / config / DB / server init | ✅ `middleware/error-handler.ts`, `config/`, `config/database.ts`, `server.ts` |

## 8. Known gaps carried into implementation (from the docs, not created here)

- **Open questions OQ-01…OQ-24 / API-OPEN-1…15 / AD-OPEN-7** gate parts of the build (e.g. operator scope OQ-02 changes *filters*, not structure — no folder changes will be needed).
- **Validation library** undecided → `*.validation.ts` are stubs.
- **Test framework** undecided → `src/tests/README.md` only.
- **`docs/06-ui-ux/`** is a placeholder by design until the UI/UX phase runs.
