# Architecture Decisions — Railway Booking System

| Field | Value |
|---|---|
| Document ID | ARCH-07 |
| Version | 0.1 |
| Status | Draft — decisions proposed for approval |
| Date | 2026-12-13 |
| Sources | REQ-01…REQ-07 · PLAN-01…PLAN-07 · ARCH-01…ARCH-06 |

---

## 1. How to read this document

Each decision follows: **Context** (the problem and constraints) → **Decision** → **Alternatives considered** → **Consequences** (what it costs and what it enables) → **Status**.

| Status | Meaning |
|---|---|
| **Accepted** | Derived directly from approved requirements or constraints — not negotiable without a requirements change |
| **Proposed** | Architecture-level choice made here; confirm at design review |
| **Open** | Blocked on a requirements answer (OQ) — no decision yet |

Decisions are numbered ADR-001…ADR-014 (Architecture Decision Record).

---

## 2. Accepted decisions (driven by requirements/constraints)

### ADR-001 — Modular monolith for the backend

- **Context:** MVP, one developer, fixed stack (REQ-01 §6), constraint C4 (no unnecessary infrastructure), booking/payment consistency requirements (DB-01…DB-06), 16-week plan (PLAN-01).
- **Decision:** One Express.js application partitioned into domain modules with enforced layer boundaries (ARCH-02).
- **Alternatives:** microservices (rejected — distributed transactions, ops burden, no team); Next.js API routes only (rejected — Express mandated; payment secrets belong server-side); serverless (rejected — long-lived jobs and idempotent IPN handling fight the model).
- **Consequences:** single deployable and single transactional boundary; module seams preserve a future extraction path (PLAN-03 F-32) at zero cost today; scaling is by instance count, which requires statelessness.
- **Status:** **Accepted** (prompt directs modular monolith unless justified otherwise; requirements justify it too).

### ADR-002 — Separate Next.js frontend and Express API under one origin

- **Context:** stack mandates both; frontend needs data, cookies must not be third-party, CORS should not exist in production.
- **Decision:** Two processes in development; in production both are served under **one domain**, with `/api/*` routed to Express (reverse proxy or platform routing).
- **Alternatives:** separate subdomains (rejected — cross-site cookies complicate sessions and CSRF); Next.js proxying everything through rewrites (acceptable variant of the same idea); BFF layer (rejected — that would be a third process for one developer).
- **Consequences:** host-only Secure cookies, no production CORS, simple local dev; the frontend's API base path is configuration, not structure.
- **Status:** **Accepted** (implements NFR-SEC-02/07 with minimal moving parts).

### ADR-003 — Server-resolved session cookie (not JWT in localStorage)

- **Context:** requirements demand server-side logout invalidation (AUTH-04), immediate effect of deactivation and role changes (REQ-02 §7), and XSS-resistant credential handling.
- **Decision:** `httpOnly, Secure, SameSite=Lax` cookie carrying an opaque reference resolved against a server-side session store on every request.
- **Alternatives:** JWT in localStorage (rejected — cannot be revoked server-side without a blocklist, which is a session store anyway; XSS can exfiltrate it); JWT in httpOnly cookie (viable, but adds signing/refresh complexity while offering no advantage over an opaque reference at this scale); NextAuth-style abstraction (rejected — unnecessary dependency for three roles).
- **Consequences:** one indexed lookup per request (acceptable at the target load, NFR-PERF-02); instant revocation; logout and deactivation are trivially correct.
- **Status:** **Proposed** (implementation detail of the mechanism — DB-backed store vs. signed stateless cookie — is **AD-OPEN-1**; either satisfies the requirements).

### ADR-004 — Invariant-critical writes use single-document atomic conditional updates first; transactions where ordering cannot save us

- **Context:** MongoDB gives atomicity per document; the capacity invariant must hold under concurrency (DB-01/02); production may not run a replica set (**AD-OPEN-3**).
- **Decision:** Express every invariant as a **conditional single-document update** (guard + mutation in one operation). Order operations so partial failure self-heals (hold-then-book). Reserve multi-document transactions for cases where ordering cannot guarantee correctness — each such use documented per-operation in `docs/04-database/`.
- **Alternatives:** transactions everywhere (rejected — replica-set requirement, latency, and unnecessary for a one-document invariant); application-level read-then-write (rejected — this is precisely the oversell bug); optimistic version fields alone (rejected as insufficient without a conditional guard).
- **Consequences:** correctness without operational dependencies; requires discipline ("never read a counter and write it back"); reconciliation remains the safety net for drift.
- **Status:** **Proposed** — mandatory design review at **QG-3** before M4 coding.

### ADR-005 — In-process scheduler for background jobs

- **Context:** booking expiry must run periodically (FR-BK-05); constraint C4 forbids extra infrastructure; one developer.
- **Decision:** A timer inside the Express process running the expiry sweep, written to be **idempotent and multi-instance safe** (conditional transitions — DB-05). Same framework later hosts Phase 2 reminders.
- **Alternatives:** external cron on the host (rejected — another moving part, no gain); message queue + workers (rejected — infrastructure cost; PLAN-03 upgrade path if job volume grows); database-triggered TTL (rejected — TTL deletion cannot perform the conditional release bookkeeping).
- **Consequences:** jobs are restartable and safe when several instances run them; a single-instance outage pauses sweeps (bookings stay held a little longer — safe, not incorrect).
- **Status:** **Accepted** for MVP; upgrade path recorded in PLAN-03.

### ADR-006 — One validation library at the HTTP boundary

- **Context:** NFR-SEC-06 requires server-side validation; NFR-MNT-06 wants a consistent error contract; frontend needs the same field rules (ARCH-03 §8).
- **Decision:** A single schema-based validation library used identically across modules, producing the `details` part of the error contract. **Proposed: Zod** (schema inference lets the frontend share the same definitions); Joi is an equally valid alternative.
- **Alternatives:** ad-hoc per-controller checks (rejected — inconsistent and untestable); class-validator decorators (rejected — couples validation to class design).
- **Consequences:** one place to learn; schemas live beside their module.
- **Status:** **Proposed** (**AD-OPEN-2** — library choice).

### ADR-007 — Uniform error contract

- **Context:** NFR-ERR-01 mandates one error shape; NFR-SEC-13 forbids leaking internals.
- **Decision:** Every error response is `{ code, message, details? }` with machine-readable codes, produced only by the central error middleware; unexpected errors become generic 500s with a correlation ID in logs.
- **Alternatives:** ad-hoc error objects (rejected — frontend cannot parse reliably); HTML error pages from Express (rejected — API is consumed by the SPA).
- **Consequences:** frontend renders field errors uniformly; tests snapshot the contract.
- **Status:** **Accepted** (requirement).

### ADR-008 — Stateless API with no in-process coordination

- **Context:** NFR-SCA-01/02, DB-03, multi-instance expiry safety.
- **Decision:** No in-memory sessions, no seat locks, no local queues. Any instance can serve any request; correctness comes from the database, not process locality.
- **Alternatives:** sticky sessions with in-memory state (rejected — breaks horizontal scaling and restarts); distributed lock service (rejected — infrastructure for a problem atomic updates already solve).
- **Consequences:** scale-out is a config change; the design forces every critical path to be crash-safe.
- **Status:** **Accepted** (requirement).

### ADR-009 — Hosted checkout only; no embedded payment widgets

- **Context:** FR-PY-07, constraint C2, NFR-SEC-04.
- **Decision:** The browser is redirected to the SSLCommerz hosted page for every payment; the EasyCheckout/embedded option is not used in MVP.
- **Alternatives:** embedded popup (official library supports it — rejected for MVP: larger client surface, more integration variants to certify, no requirement for it).
- **Consequences:** smallest possible card-data scope; a full-page redirect is the only UX cost.
- **Status:** **Accepted** (requirement).

### ADR-010 — Authoritative payment outcome comes from server-side validation, with IPN as the trigger

- **Context:** FR-PY-03/04, BR-A-02/05, DB-04; official SSLCommerz guidance is to validate inside **both** the success and IPN handlers.
- **Decision:** Both the success redirect and the IPN converge on one idempotent "apply validated result" service operation; the booking confirms only after gateway validation succeeds.
- **Alternatives:** trust redirect parameters (rejected — forgeable, AC-PY-03); IPN-only with no validation call (rejected — payload unverified; also contradicts official guidance); polling until status changes (rejected as primary — keep as fallback for stuck sessions).
- **Consequences:** duplicate and out-of-order deliveries are harmless by construction; a delayed IPN simply delays confirmation with a truthful "processing" UI.
- **Status:** **Accepted** (requirement + official documentation).

### ADR-011 — Materialised inventory counters rather than derived availability

- **Context:** DB-01/02, NFR-DC-01, search performance (NFR-PERF-01/06).
- **Decision:** Capacity and hold/consumed counters live on one inventory record per (schedule, date, class); availability reads are O(1) and the consume operation is a single conditional update.
- **Alternatives:** aggregate bookings on read (rejected — race-prone and slow); Redis counters (rejected — a second store to keep consistent; no infra budget); transactions over a bookings collection (rejected — see ADR-004).
- **Consequences:** search stays fast; correctness depends on counters never being written outside the inventory service; reconciliation recomputes from bookings as the safety net.
- **Status:** **Proposed** — final field/index design in `docs/04-database/`, reviewed at **QG-3**.

### ADR-012 — Audit log as an append-only, separate concern

- **Context:** NFR-SEC-10, financial immutability NFR-DC-08.
- **Decision:** Privileged actions write append-only audit records through the audit module; no update or delete path exists.
- **Alternatives:** logging only (rejected — logs are operational, not queryable business evidence); event sourcing (rejected — enterprise feature outside scope, REQ-01 constraint).
- **Consequences:** supports support/compliance questions; storage growth bounded by the retention rule (12 months).
- **Status:** **Accepted** (requirement).

### ADR-013 — Read caching only where staleness is permitted

- **Context:** NFR-DC-10 permits ≤ 2 s staleness for availability display but never at booking time; NFR-PERF-08 allows caching hot reads.
- **Decision:** MVP ships **without** a cache layer; if performance testing (M8) misses targets, add short-TTL caching strictly on search reads — never on booking validation.
- **Alternatives:** cache-first from day one (rejected — invalidation complexity before it is proven necessary); no caching ever (rejected as a hard rule — leaves a known lever unused).
- **Consequences:** simpler MVP; the lever is pre-approved so adding it is not a scope change.
- **Status:** **Proposed** (conditional on M8 performance results).

### ADR-014 — Configuration validated at startup

- **Context:** NFR-MNT-03, NFR-SEC-05, PA-04 (credential readiness).
- **Decision:** All environment configuration is read and validated once at boot; a missing required variable fails fast with a clear message rather than at first use. Payment credentials are configuration, never code.
- **Alternatives:** lazy reads (rejected — failures surface at the worst time); config files in repo (rejected — NFR-SEC-11).
- **Consequences:** environment mistakes are caught at deploy; `.env.example` documents the contract.
- **Status:** **Accepted** (requirement).

---

## 3. Summary table

| ADR | Decision | Status |
|---|---|---|
| 001 | Modular monolith | Accepted |
| 002 | Two processes, one origin | Accepted |
| 003 | Server-resolved session cookie | Proposed |
| 004 | Atomic conditional updates first; transactions selectively | Proposed (QG-3) |
| 005 | In-process idempotent scheduler | Accepted |
| 006 | Single validation library (Zod proposed) | Proposed (AD-OPEN-2) |
| 007 | Uniform error contract | Accepted |
| 008 | Stateless API, no in-process coordination | Accepted |
| 009 | Hosted checkout only | Accepted |
| 010 | Validation-gated confirmation, IPN as trigger | Accepted |
| 011 | Materialised inventory counters | Proposed (QG-3) |
| 012 | Append-only audit log | Accepted |
| 013 | Caching only where staleness is allowed | Proposed (M8 conditional) |
| 014 | Fail-fast configuration | Accepted |

## 4. Open architectural decisions

These are **not** architecture failures — they are requirements answers the architecture must absorb. Each has a designed seam so the answer does not force redesign (PLAN-01 §6, PLAN-07 §6).

| ID | Open question | What the architecture does until answered | Blocked milestone |
|---|---|---|---|
| **AD-OPEN-1** | Session storage mechanism (DB-backed vs. signed stateless cookie) | Either satisfies requirements; pick at M1 start | M1 (minor) |
| **AD-OPEN-2** | Validation library (Zod vs. Joi) | Either satisfies NFR-SEC-06 | M1 (minor) |
| **AD-OPEN-3** | MongoDB replica set availability (decides transaction usage) | Design proceeds on single-document atomicity (ADR-004); transactions only where proven necessary | M4 design review |
| **AD-OPEN-4** | PDF generation approach for tickets | Printable HTML in MVP (FR-TK-02); renderer added in Phase 2 (FR-TK-05) behind the same ticket component | None (Phase 2) |
| **AD-OPEN-5** | Notification provider (email/SMS) — **OQ-16** | In-app notifications only (FR-NT-01); provider adapter interface reserved | M6 optional package |
| **AD-OPEN-6** | Late-payment-after-expiry rule — **OQ-10** | Transition guard refuses to confirm non-pending bookings; payment lands in the exception queue for manual resolution | M5 (must answer before M5) |
| **AD-OPEN-7** | Confirm SSLCommerz validation/IPN payload fields, status enums, hostnames, refund permissions against the official docs (`developer.sslcommerz.com/doc/v4`) | Official library signatures used as the reference (ARCH-04 §1); unknown fields are treated as unknown | M5 start |
| **AD-OPEN-8** | Operator data scoping model — **OQ-02** | Service-layer scoping seam exists; both options implementable without schema change | M1 (must answer before M1) |
| **AD-OPEN-9** | Intermediate stops — **OQ-04** | Schedule/search modules designed point-to-point; stop-list support is additive | M2 (must answer before M2) |
| **AD-OPEN-10** | Seat numbering (auto vs. seat map) — **OQ-12** | Auto-assign at confirmation assumed; seat-map is a Phase 2 inventory presentation change | M4 |
| **AD-OPEN-11** | Payment window length, cancellation policy — **OQ-09/09a** | Configuration values, not architecture (NFR-MNT-02) | M4/M6 values only |
| **AD-OPEN-12** | Refund mechanism (gateway API vs. manual) and authority — **OQ-10/11** | One refund service interface with both paths behind it (ARCH-04 §9) | M6 |
| **AD-OPEN-13** | Expected scale figures — **OQ-22** | All NFR numeric targets remain assumptions until confirmed | M8 acceptance |

## 5. Decisions deliberately NOT made here

| Deferred to | What |
|---|---|
| `docs/04-database/` | Collection design, field types, indexes, exact atomic operations, sample documents |
| API design phase | Endpoint inventory, request/response payloads, versioning |
| Implementation (M1–M8) | Library picks where alternatives are equal, folder-level details, test harness choice |
| Stakeholder (OQ list) | All business-rule answers in REQ-05 §4 |

---

*End of ARCH-07 — end of the architecture specification set.*
