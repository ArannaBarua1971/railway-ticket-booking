# Backend Architecture — Railway Booking System

| Field | Value |
|---|---|
| Document ID | ARCH-02 |
| Version | 0.1 |
| Status | Draft — for stakeholder approval |
| Date | 2026-12-13 |
| Sources | REQ-01…REQ-07 · PLAN-01…PLAN-07 · [ARCH-01](./system-architecture.md) |

> **Boundary:** this document defines layers, modules, and responsibilities. It deliberately contains **no code, no schemas, and no endpoint inventory** — the endpoint list belongs to the API design phase.

---

## 1. Layered responsibility model

```
HTTP → Routes → Controllers → Services → Models → MongoDB
              ↘ middleware (cross-cutting, wraps the whole chain)
```

### 1.1 Models (data layer)

| Does | Does not |
|---|---|
| Defines document structure, types, defaults, validation rules, indexes (field-level design in `docs/04-database/`) | Contain business workflows |
| Provides data access primitives for its own collection | Call controllers or know about HTTP |
| Enforces structural constraints (required, unique, enum) | Decide state transitions (that is the service's job) |

**Rule:** only the owning module's services touch its models. There is no shared "db" module.

### 1.2 Routes (HTTP layer)

| Does | Does not |
|---|---|
| Declares a module's HTTP surface: which paths and verbs exist | Contain business logic |
| Attaches middleware to each route: role guard, validation schema, rate limits | Parse domain rules |
| Forwards to the matching controller | Touch models directly |

**Note:** the concrete endpoint inventory is intentionally deferred to the API design phase; this document only fixes *where* endpoints live (inside their module's router).

### 1.3 Controllers (request/response layer)

| Does | Does not |
|---|---|
| Extracts and normalises input from params, query, body | Hold business rules |
| Invokes exactly one service operation (or a thin orchestration of two) | Open database connections or issue queries directly |
| Maps the service result to HTTP status + response body | Know Mongoose documents |
| Maps known service errors to correct status codes (409 conflict, 402/409 payment, 403 authz…) | Swallow unexpected errors — those go to the error middleware |

### 1.4 Services (business layer)

| Does | Does not |
|---|---|
| Implements all business rules and **the booking/payment state machines** | Read `req`/`res` (framework-agnostic — this is what makes them testable) |
| Performs atomic inventory operations and transaction boundaries (ARCH-05) | Format HTTP responses |
| Orchestrates across models and calls other modules through their **public service interfaces** | Reach into another module's models |
| Enforces invariants (capacity, policy windows, idempotency) | Log HTTP details |

> **Why services own the state machine:** requirements make transitions conditional (BR-A-02…05, REQ-05 §6). Keeping them out of controllers prevents a second code path (e.g. an admin action) from bypassing a rule.

### 1.5 Middleware (cross-cutting)

Applied globally, in order:

1. Correlation ID + structured request logging
2. Security headers, CORS (dev only — production is same-origin), body size limits
3. Rate limiting (per route class)
4. Session resolution (loads the authenticated identity from the session store)
5. Role guard (for protected routes)
6. Payload validation (schema → normalised input)
7. Controller → service
8. Central error handler (single place that produces the `{ code, message, details? }` contract, NFR-ERR-01)
9. 404 handler

**Failure rule:** any error not explicitly mapped is logged with its correlation ID and returned as a generic 500 — never a stack trace (NFR-SEC-13, NFR-ERR-04).

## 2. Backend module map

Modules are grouped by domain. Each module owns its models, routes, controllers, and services.

| Module | Responsibility | Key requirements |
|---|---|---|
| **auth** | Registration, login, logout, session lifecycle, password change | FR-AU-01…07 |
| **authorization** | Role guard, ownership checks, permission matrix centralisation | FR-AU-04/05, REQ-02 §5 |
| **accounts** | Passenger profiles; Admin passenger list/deactivate; staff (Operator/Admin) provisioning | FR-PM-01…04, FR-OM-01…05 |
| **stations** | Station catalogue: create/edit/deactivate, uniqueness, referenced-data protection | FR-ST-01…05 |
| **trains** | Train catalogue with the same integrity rules | FR-TR-01…05 |
| **schedules** | Schedule lifecycle: create, edit future instances, pause, validation | FR-SC-01…08 |
| **search** | Route/date query, result assembly, sorting, date navigation | FR-SE-01…07 |
| **inventory** | Capacity source of truth, availability reads, atomic seat consumption/release | FR-AV-01…06, DB-01/02 |
| **bookings** | Booking creation, state machine, traveller data, holds, expiry, history views | FR-BK-01…10, FR-PI-01…06, FR-BH-01…05 |
| **payments** | Gateway init, callback/IPN intake, validation, outcome mapping, transaction records | FR-PY-01…12 |
| **tickets** | Ticket assembly for confirmed bookings, printable representation | FR-TK-01…04 |
| **cancellations** | Eligibility, policy application, state transition, seat release | FR-CN-01…09 |
| **refunds** | Refund records, status lifecycle, gateway refund calls, Admin processing | FR-RF-01…07 |
| **notifications** | In-app notifications; email/SMS adapter **if OQ-16 approves** | FR-NT-01/02 |
| **dashboard** | KPI aggregation, status distribution, exception queues | FR-DB-01…05 |
| **audit** | Append-only records of privileged actions | NFR-SEC-10 |
| **platform** | Health/readiness, configuration exposure, seed utilities | NFR-REL-07, NFR-MNT-08 |

### 2.1 Module interaction rules

1. **A module exposes a public service interface** — the only way other modules may call it.
2. **No cross-module model access.** If `cancellations` needs inventory released, it calls `inventory`'s service operation, not its collection.
3. **Reads may cross modules freely** (dashboard reads through each module's query interface); **writes never cross implicitly** — a write belongs to exactly one module.
4. **Dependency direction follows the domain:** `payments → bookings → inventory`; never the reverse. Search depends on schedules/stations only.
5. **Circular dependencies are a design defect** — resolve by moving the shared concept into the lower module.

## 3. Folder structure (shape only)

```
server/
├── app.js                    # express app assembly, middleware order
├── config/                   # env loading, gateway config, constants
├── modules/
│   ├── auth/
│   │   ├── routes/           # http surface of the module
│   │   ├── controllers/      # request/response handling
│   │   ├── services/         # business rules, state machines
│   │   ├── models/           # mongoose schemas + indexes
│   │   └── validation/       # request schemas for this module
│   ├── bookings/             # …same shape…
│   ├── payments/
│   ├── inventory/
│   └── …every module above…
├── middleware/               # auth, rbac, rate-limit, error, request-id
├── shared/                   # error types, result helpers, clock, ids
├── jobs/                     # expiry sweep (invoked by scheduler)
└── scripts/                  # seed data, reconciliation report
```

`shared/` contains **framework utilities only** — never business rules (NFR-MNT-01: structure by domain).

## 4. Request lifecycle (example: a protected write)

```mermaid
sequenceDiagram
    participant C as Client (Next.js)
    participant R as Route (module)
    participant M as Middleware chain
    participant CT as Controller
    participant SV as Service
    participant DB as MongoDB

    C->>R: authenticated request
    R->>M: request-id → security → rate-limit → session → role-guard → validation
    M->>CT: normalised input + identity
    CT->>SV: invoke operation
    SV->>DB: atomic operation (conditional update / transaction)
    DB-->>SV: result
    SV-->>CT: typed result or typed error
    CT-->>C: status + body (error contract on failure)
```

## 5. Testing strategy (architecture-enforced)

| Layer | Test style | Requirement |
|---|---|---|
| Services | Unit tests with an in-memory or test MongoDB; state-machine transition tables | NFR-MNT-05 |
| Inventory | **Concurrency tests**: parallel operations against one capacity | AC-AV-02, DB-06 |
| Controllers/Routes | Integration tests incl. role matrix and ownership (IDOR) cases | FR-AU-05, NFR-SEC-03 |
| Payments | Contract tests against the SSLCommerz **sandbox**, incl. duplicate IPN | AC-PY-01…10 |
| Cross-cutting | Error-contract snapshot tests; rate-limit tests | NFR-ERR-01, NFR-SEC-08 |

**CI gate:** lint + type checks + tests on every push (NFR-MNT-04, PLAN-04).

## 6. Background processing

| Concern | Design |
|---|---|
| Booking expiry (FR-BK-05) | Periodic in-process job; scans pending bookings past deadline; releases each via the inventory service's atomic release; **safe to re-run and safe on multiple instances** (DB-05) |
| Reminders/notifications (Phase 2) | Same job framework, never on the critical path |
| Reconciliation report (NFR-DC-6, OQ-24) | On-demand script in `scripts/`, not a service |

No message broker, no worker fleet in MVP (constraint C4). ADR-005 documents the upgrade path.

## 7. Configuration and dependency injection

- Environment variables are read **once at startup** into a validated config object; a missing required variable fails fast at boot rather than at first use.
- Services receive their dependencies (models, other services, clock, gateway client) explicitly — no module-level singletons — which is what makes the concurrency and state-machine tests possible.
- The SSLCommerz client is wrapped behind a single internal interface so the gateway can be mocked in tests and swapped without touching booking logic (NFR-MNT-09).

---

*End of ARCH-02. Next: `frontend-architecture.md`.*
