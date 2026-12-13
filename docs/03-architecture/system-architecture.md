# System Architecture — Railway Booking System

| Field | Value |
|---|---|
| Document ID | ARCH-01 |
| Version | 0.1 |
| Status | Draft — for stakeholder approval |
| Date | 2026-12-13 |
| Sources | `docs/01-requirements/` (REQ-01…REQ-07) · `docs/02-planning/` (PLAN-01…PLAN-07) |
| Companions | [ARCH-02 Backend](./backend-architecture.md) · [ARCH-03 Frontend](./frontend-architecture.md) · [ARCH-04 Payment](./payment-architecture.md) · [ARCH-05 Booking](./booking-architecture.md) · [ARCH-06 Security](./security-architecture.md) · [ARCH-07 Decisions](./architecture-decisions.md) |

> **Scope of this phase:** architecture only. No application code, no database schemas, no API endpoint inventory — those belong to the implementation and database-design phases (`docs/04-database/`).

---

## 1. Architecture pattern: Modular monolith

**Recommendation: a modular monolith** — one Express.js application, internally partitioned into bounded modules, deployed as a single process alongside the Next.js frontend.

### 1.1 Why this is the right fit

| Requirement evidence | Implication |
|---|---|
| One developer, 16-week MVP (PLAN-01 L-01) | Microservices multiply deployment, testing, and debugging cost with no one to own them |
| Constraint C4: "no unnecessary infrastructure" (REQ-01 §8) | A single deployable, one database, one process |
| Booking ↔ inventory ↔ payment must stay consistent (DB-01…DB-06) | One transactional boundary; distributed sagas would be pure overhead at this scale |
| NFR-MNT-01: structure by domain | Modules give domain boundaries *inside* the monolith |
| NFR-SCA-01/02: stateless, horizontally scalable | The monolith scales by adding instances — no in-process state, no locks |
| PLAN-07: single critical path, sequential delivery | One codebase keeps the solo developer on one context |

### 1.2 Why not the alternatives

| Alternative | Why rejected for MVP |
|---|---|
| **Microservices** (auth-svc, booking-svc, payment-svc…) | Distributed transactions across booking/payment destroy the simplicity of DB-01…DB-06; 3× deployment surface; violates C4; no team to operate it |
| **Next.js full-stack (API routes only)** | Requirements mandate an Express backend (REQ-01 §6); separate backend also keeps payment secrets out of the frontend runtime |
| **Serverless functions** | Long-lived booking/expiry logic and idempotent IPN handling fight the execution model; cold starts hurt p95 targets |
| **Plain layered monolith without modules** | Works, but module boundaries are what make NFR-MNT-01 testable and later extraction (PLAN-03 F-32) possible |

### 1.3 Extraction path (future, not now)

The module boundaries chosen here are deliberately the seams a future split would use (e.g. `payments` and `notifications` are the two most independent modules). **No extraction work is done in MVP** — this is a property of the design, not scheduled work.

## 2. Components and communication

| Component | Responsibility | Technology |
|---|---|---|
| **Web frontend** | SSR pages, search presentation, booking forms, role dashboards | Next.js (App Router) + Shadcn UI + Tailwind |
| **API application** | All business rules, authorization, payment orchestration, inventory control | Node.js + Express, modular monolith |
| **Data store** | System of record for users, inventory, bookings, payments, audit | MongoDB + Mongoose |
| **Payment gateway** | Hosted payment page, transaction validation, refunds | SSLCommerz (external) |
| **Notification provider** | Email/SMS delivery | External — **conditional on OQ-16** |
| **Scheduler (in-process)** | Booking expiry sweep, reminder hooks | Node timer inside the API process (see ADR-005) |

### 2.1 Communication flows

1. **Browser → Next.js:** pages are requested over HTTPS; search and public pages are server-rendered (NFR-PERF-03, SEO).
2. **Next.js → Express API:** two paths, both same-origin in production:
   - *Server-side* — Server Components fetch directly from the API for initial page data (keeps secrets out of the browser and enables caching).
   - *Client-side* — Client Components call the API for interactive actions (login, booking, payment initiation, filters).
3. **Express → MongoDB:** Mongoose; all invariant-critical writes go through service-layer atomic operations (ARCH-05).
4. **Express ↔ SSLCommerz:** server-to-server only — *init*, *validate*, *refund*, *transaction query*. The browser only ever visits the gateway's hosted page.
5. **SSLCommerz → Express:** IPN callback to a publicly reachable, unauthenticated endpoint that never trusts its own payload — it always re-validates with the gateway (FR-PY-04).
6. **Browser ⇄ SSLCommerz:** hosted payment page; success/fail/cancel returns are browser redirects that carry display-only data.

### 2.2 High-level diagram

```mermaid
flowchart LR
    subgraph Browser
        U["User<br/>(Passenger / Operator / Admin)"]
    end

    subgraph Server["Application (single domain)"]
        W["Next.js Frontend<br/>SSR · Shadcn UI · Tailwind"]
        A["Express API — Modular Monolith<br/>auth · inventory · booking · payment · …"]
        DB[("MongoDB<br/>system of record")]
        W -->|"server-side fetch (page data)"| A
        W <-->|"client-side fetch (interactive)"| A
        A -->|"Mongoose"| DB
        S["In-process scheduler<br/>booking expiry sweep"] -.-> A
    end

    subgraph External["External services"]
        G["SSLCommerz<br/>hosted page · validate · refund"]
        N["Email / SMS provider<br/>(conditional — OQ-16)"]
    end

    U -->|"HTTPS pages"| W
    U <-->|"hosted payment page"| G
    A -->|"init / validate / refund (server-to-server)"| G
    G -->|"IPN (server-to-server)"| A
    A -.->|"optional"| N
```

## 3. Deployment topology

| Environment | Topology | Purpose |
|---|---|---|
| **Development** | Next.js dev server + Express dev server + local MongoDB | Daily work |
| **Staging** | Same shape as production, sandbox SSLCommerz credentials, seeded data | CI deploys every merge (PLAN-04 §5); UAT |
| **Production** | Next.js and Express behind one origin; MongoDB with backups; live credentials | Release |

**Single-origin rule:** in production the frontend and API are served under one domain (reverse proxy or platform routing forwards `/api/*` to Express). Consequences:

- Session cookies stay **SameSite/Lax, Secure, host-only** with no CORS needed in production (ARCH-06).
- No mixed-content or third-party-cookie problems on the payment return flow.
- The frontend never learns API internals beyond its base path.

**Statelessness:** the API process holds no session state, no seat locks, and no in-process queues (NFR-SCA-01/02, DB-03). Scaling = add instances. The only in-process component is the expiry scheduler, which must therefore be safe to run concurrently across instances (ARCH-05 §5).

## 4. Cross-cutting concerns

| Concern | Approach | Requirement |
|---|---|---|
| Error contract | One JSON error shape `{ code, message, details? }` across the whole API; no stack traces to clients | NFR-ERR-01/04, NFR-SEC-13 |
| Request tracing | Correlation ID per request, propagated into logs | NFR-ERR-04 |
| Logging | Structured logs; PII and secrets redacted by default | NFR-SEC-10/14 |
| Configuration | Environment-driven; a single documented template; no secrets in the repo | NFR-MNT-03, NFR-SEC-11 |
| Validation | Schema-based validation at the HTTP boundary; server is authoritative | NFR-SEC-06 |
| Rate limiting | Stricter on auth and payment-initiation; standard on search | NFR-SEC-08/09 |
| Background work | In-process, idempotent jobs only; no external queue in MVP | ADR-005 |
| Time | All timestamps stored UTC; all business date boundaries evaluated in Asia/Dhaka | NFR-CMP-03 |

## 5. Non-functional mapping

| NFR group | How the architecture satisfies it |
|---|---|
| Security (REQ-04 §2) | Cookie sessions, server-side RBAC, gateway-only payment handling — detail in ARCH-06 |
| Performance (§3) | SSR for search, indexed queries, no N+1 in list views, stateless API |
| Scalability (§4) | Stateless process, no in-process locks, horizontal scaling path |
| Reliability (§5) | Idempotent IPN, retry-safe expiry job, graceful degradation when gateway is down (NFR-AVA-03) |
| Data consistency (§6) | Single service owns each state transition; atomic conditional updates; reconciliation (ARCH-05) |
| Availability (§7) | Health endpoint, rollback-friendly deploy, payment feature-flag |
| Maintainability (§8) | Module boundaries, layered responsibilities, CI gates (ARCH-02) |
| Error handling (§9) | Uniform error middleware and mapped payment errors (ARCH-04 §7) |

## 6. Environments and external configuration

| Setting | Notes |
|---|---|
| SSLCommerz store ID / password | Server-side env only; `is_live` flag selects sandbox vs. production (confirmed: official `sslcommerz-lts` library constructor) |
| IPN URL | Must be registered/reachable publicly; configured in the merchant panel |
| Callback URLs | `success_url`, `fail_url`, `cancel_url`, `ipn_url` sent per transaction at init |
| Database URI, session secret, CORS origin | Env-driven |
| Notification provider keys | Only if OQ-16 selects email/SMS |

## 7. Unresolved architectural decisions

Carried forward to [ARCH-07 §4](./architecture-decisions.md); none block starting M1 except **AD-OPEN-1**.

| ID | Decision | Status |
|---|---|---|
| AD-OPEN-1 | Session storage detail (DB-backed session collection vs. signed stateless cookie) — both satisfy the requirements; final pick at M1 | Proposed: DB-backed session (ADR-003) |
| AD-OPEN-2 | Validation library (Zod vs. Joi) — either meets NFR-SEC-06 | Proposed: Zod (ADR-006) |
| AD-OPEN-3 | Whether MongoDB transactions are available (requires replica set in production) | Proposed: single-document atomicity first; transactions where multi-document (ADR-004) |
| AD-OPEN-4 | PDF generation approach for tickets | Deferred — printable HTML in MVP, PDF is Phase 2 (FR-TK-05) |
| AD-OPEN-5 | Notification provider selection | Blocked on **OQ-16** |
| AD-OPEN-6 | Late-payment-after-expiry handling | Blocked on **OQ-10** — affects payment state machine (ARCH-04 §8) |

---

*End of ARCH-01. Next: `backend-architecture.md`.*
