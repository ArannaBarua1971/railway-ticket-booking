# MVP Features — Railway Booking System

| Field | Value |
|---|---|
| Document ID | PLAN-02 |
| Version | 0.1 |
| Status | Draft — for stakeholder approval |
| Date | 2026-12-13 |
| Source of truth | `docs/01-requirements/functional-requirements.md` (REQ-03), `business-rules.md` (REQ-05) |

---

## 1. How prioritization works here

### 1.1 MoSCoW definitions (as applied to this project)

| Level | Meaning | Release rule |
|---|---|---|
| **Must Have** | The booking application cannot function, or the business cannot operate, without it | **Must ship in v1.0.** Not descopable without breaking OBJ-1 |
| **Should Have** | Important for a credible, operable v1.0 but the core loop still works without it | **Ship in v1.0**; may slip to v1.1 only with written stakeholder approval (REQ-03 already tags these MVP) |
| **Could Have** | Valuable polish within MVP scope with genuine schedule slack | Ship in v1.0 if the schedule allows; first candidates to defer |
| **Future** | Not v1.0 — Phase 2 / later backlog | Tracked in [future-features.md](./future-features.md) |

> **Conflict rule:** REQ-03 assigns every requirement MVP / Phase 2 / Future. This document does **not** downgrade any MVP requirement. Must/Should/Could expresses **build order and slip tolerance inside the MVP**, not a change to approved scope.

### 1.2 Scoring model (used in §6)

Each feature is scored 1–5 on four factors, then ranked:

| Factor | 1 = | 5 = |
|---|---|---|
| **Business importance (BI)** | Cosmetic | Blocks revenue or the core booking loop |
| **Technical complexity (TC)** | Simple CRUD | Concurrency, integrations, or state-machine subtlety |
| **Dependency depth (DD)** | No prerequisites | Needs many features complete first |
| **Development priority (DP)** | Nice to have early | Must be built early to unblock others |

**Priority score** = `BI + DP − (TC × 0.5) − (DD × 0.5)` — higher means build sooner. Scores are indicative and used only to justify the sequence in PLAN-04/PLAN-05.

---

## 2. Must Have — the booking spine

Without these there is no product. This is the critical path (see [feature-dependencies.md](./feature-dependencies.md)).

| ID | Feature | Requirement refs | Why Must | Complexity |
|---|---|---|---|---|
| MH-01 | Project foundation: repo, environments, CI, test harness, seed data | REQ-01 §6, NFR-MNT-01/03/04/08 | Nothing else is testable without it | Low |
| MH-02 | Authentication: register, login, logout, sessions | FR-AU-01…07 | Gate to every protected action | Low |
| MH-03 | Role-based authorization, server-side, with ownership checks | FR-AU-04/05, NFR-SEC-03 | Security baseline; NFR-SEC-03 | Medium |
| MH-04 | Staff account provisioning (Admin creates Operator/Admin) | FR-AU-02, FR-OM-01/02/04 | No operators/admins exist otherwise | Low |
| MH-05 | Station management (CRUD, unique codes, deactivate) | FR-ST-01…05 | Search needs stations | Low |
| MH-06 | Train management (CRUD, unique code, deactivate) | FR-TR-01…05 | Schedules need trains | Low |
| MH-07 | Schedule management (route, days, times, classes, fares, pause) | FR-SC-01…07 | The sellable product unit | Medium |
| MH-08 | Train search (origin, destination, date, results with fares/availability) | FR-SE-01…03, 06 | Entry point of the whole funnel | Medium |
| MH-09 | Seat availability computation and capacity invariant | FR-AV-01/02/05, DB-01/02 | **Core business guarantee** (OBJ-3) | **High** |
| MH-10 | Booking creation with traveller details and pending-payment state | FR-BK-01…04, 06, 10; FR-PI-01…06 | The transaction being sold | Medium |
| MH-11 | Time-bounded seat holds + expiry job with release | FR-BK-05, FR-AV-04, DB-03/05 | Prevents inventory deadlock | **High** |
| MH-12 | SSLCommerz: init, hosted page, IPN, server-side verification | FR-PY-01…07, 11, 12 | Revenue collection | **High** |
| MH-13 | Payment outcome handling: success / failure / cancel / pending | FR-PY-08…10, BR-A-04/05 | Correct state in every gateway outcome | **High** |
| MH-14 | Booking confirmation (verified only, idempotent) | FR-CF-01…03, DB-04 | Ticket issuance precondition | Medium |
| MH-15 | Ticket generation (printable, PNR, travellers, fare) | FR-TK-01…04 | Deliverable the passenger actually holds | Medium |
| MH-16 | Booking history (passenger own; staff scoped/global) | FR-BH-01, 03, 04, 05 | Support and self-service baseline | Low |
| MH-17 | Cancellation with policy calculation and seat release | FR-CN-01…07, 09 | Operational necessity; refund trigger | Medium |
| MH-18 | Refund record creation, status tracking, Admin processing | FR-RF-01…07 | Financial completeness | Medium |
| MH-19 | Admin dashboard core KPIs + recent bookings + exception queues | FR-DB-01…04 | Management visibility (OBJ-6) | Medium |
| MH-20 | In-app notifications of state changes | FR-NT-01 | Users must know what happened | Low |
| MH-21 | Error handling contract + security hardening | NFR-ERR-01…08, NFR-SEC-01…14 | Non-negotiable NFRs | Medium |
| MH-22 | Concurrency correctness proven by test | AC-AV-02, DB-06, NFR-DC-01 | OBJ-3 acceptance | **High** |

## 3. Should Have — credible, operable v1.0

Required by REQ-03 (MVP) and expected in v1.0; may slip to v1.1 only with explicit approval.

| ID | Feature | Requirement refs | Why not Must |
|---|---|---|---|
| SH-01 | Search sorting and adjacent-date navigation | FR-SE-04/05 | Search works without it; affects conversion |
| SH-02 | Passenger profile view/edit | FR-PM-01/02 | Booking works with registration data |
| SH-03 | Admin passenger list, search, deactivate | FR-PM-03/04 | Support can operate manually at low volume |
| SH-04 | Admin "cancel any booking" support action | FR-CN-07 | Passenger self-cancellation covers normal cases |
| SH-05 | Dashboard date-range filtering | FR-DB-05 | KPIs visible for today without it |
| SH-06 | Booking-history filters (status, date range) | FR-BH-02 | Full list is usable unfiltered |
| SH-07 | Staff operational dashboard (upcoming services, occupancy) | UC-O07, FR-DB-06 *(Phase 2 charting excluded)* | Admin dashboard covers basics |
| SH-08 | Password change by user / reset by Admin | FR-AU-07 | Admin can reset manually at MVP volume |
| SH-09 | Audit logging of privileged actions | FR-AD-10, NFR-SEC-10 | Recommended; low effort if built with MH-03 |

## 4. Could Have — schedule slack

Nice-to-have polish inside MVP scope. First candidates to move to v1.1 if the schedule tightens.

| ID | Feature | Requirement refs | Notes |
|---|---|---|---|
| CH-01 | Station name autocomplete in search | FR-ST-06 *(Phase 2)* | UX only |
| CH-02 | Search filters (train type, class, departure window) | FR-SE-08 *(Phase 2)* | Sorting (SH-01) covers MVP needs |
| CH-03 | CSV export of booking lists | FR-BH-06 *(Phase 2)* | Admin can read data without export |
| CH-04 | Charts and trend visualisation on dashboard | FR-DB-06 *(Phase 2)* | Numeric KPIs suffice |
| CH-05 | Downloadable PDF ticket | FR-TK-05 *(Phase 2)* | Printable HTML covers MVP (FR-TK-02) |
| CH-06 | QR/barcode on tickets | FR-TK-06 *(Phase 2)* | No boarding validation system in MVP |

> CH-01…CH-06 are Phase 2 requirements in REQ-03; listed here only to record that they are *cheap and optional*, not to pull them into v1.0. They stay in the Phase 2 backlog unless the stakeholder promotes them.

## 5. Conditional features — decision-gated

These are **not** committed scope until the referenced gate clears. Each has a planned slot so it can be absorbed quickly if approved.

| ID | Feature | Gate | Planned slot | If approved | If rejected |
|---|---|---|---|---|---|
| **CF-01** | **Operator/Admin booking on behalf of a passenger** | **OQ-07** | M4 (booking engine) — optional package | +2–4 days: staff booking entry, payer attribution rules, permissions in the matrix | Capability refused for staff; REQ-02 matrix updated to ✗ |
| CF-02 | Email/SMS notifications | **OQ-16** | M6 — optional package | +2–4 days: provider integration for confirmation/cancel/refund | In-app only (FR-NT-01 remains) |
| CF-03 | Automatic refunds via SSLCommerz API | **OQ-10** | M6 — optional package | +2–4 days: refund call + status polling | Manual Admin processing (FR-RF-04 path) |
| CF-04 | Intermediate stops in schedules | **OQ-04** | **Must be decided before M2** | +4–6 days: multi-stop model, per-leg logic, search changes | Point-to-point only; FR-SC-08 formally excluded |
| CF-05 | Automated booking approval step | **OQ-10a** | M5 | +1–2 days: approval queue state | Default: verification confirms (BR-A-02) |
| CF-06 | Mandatory identity/NID capture | **OQ-08** | M4 | +1 day: field + validation | No ID field |

**Note on the brief's priority list:** this plan's brief explicitly prioritises *Operator booking*. Because REQ-03 marks it `[OPEN QUESTION — OQ-07]`, it is recorded as **CF-01** rather than silently built. Resolving OQ-07 at gate **G3** promotes it into M4 with minimal delay.

## 6. Prioritization matrix

Scores 1–5; **Priority score** per §1.2. Rows are grouped by MoSCoW level and ordered by planned build order; the score is one input to that order, not the sole determinant (MoSCoW level and dependency depth override it).

| Build order | ID | Feature | BI | TC | DD | DP | Score |
|---|---|---|---|---|---|---|---|
| 1 | MH-01 | Foundation & CI | 5 | 1 | 1 | 5 | **9.0** |
| 2 | MH-02 | Authentication | 5 | 1 | 1 | 5 | **9.0** |
| 3 | MH-03 | RBAC & ownership | 5 | 3 | 2 | 5 | **7.5** |
| 4 | MH-04 | Staff provisioning | 4 | 1 | 3 | 4 | **6.0** |
| 5 | MH-05 | Stations | 4 | 1 | 2 | 5 | **7.5** |
| 6 | MH-06 | Trains | 4 | 1 | 2 | 5 | **7.5** |
| 7 | MH-07 | Schedules | 5 | 3 | 3 | 5 | **7.0** |
| 8 | MH-21 | Errors & security hardening | 5 | 3 | 3 | 5 | **7.0** |
| 9 | MH-08 | Search | 5 | 3 | 4 | 5 | **6.5** |
| 10 | MH-09 | Availability & capacity | 5 | 5 | 4 | 5 | **5.5** |
| 11 | MH-10 | Booking creation | 5 | 4 | 5 | 5 | **5.5** |
| 12 | MH-11 | Holds & expiry | 5 | 5 | 5 | 5 | **5.0** |
| 13 | MH-12 | SSLCommerz init/verify | 5 | 5 | 5 | 5 | **5.0** |
| 14 | MH-13 | Payment outcomes | 5 | 5 | 5 | 5 | **5.0** |
| 15 | MH-14 | Confirmation (idempotent) | 5 | 4 | 5 | 5 | **5.5** |
| 16 | MH-15 | Ticket generation | 5 | 2 | 5 | 4 | **5.5** |
| 17 | MH-16 | Booking history | 4 | 1 | 5 | 3 | **4.0** |
| 18 | MH-17 | Cancellation | 5 | 4 | 5 | 4 | **4.5** |
| 19 | MH-18 | Refund records | 5 | 3 | 5 | 4 | **5.0** |
| 20 | MH-19 | Admin dashboard | 4 | 3 | 5 | 3 | **3.0** |
| 21 | MH-20 | In-app notifications | 3 | 1 | 5 | 2 | **2.0** |
| 22 | MH-22 | Concurrency proof | 5 | 5 | 5 | 5 | **5.0** |
| 23 | SH-01 | Search sorting/dates | 4 | 1 | 5 | 3 | **4.0** |
| 24 | SH-09 | Audit logging | 4 | 2 | 3 | 3 | **4.5** |
| 25 | SH-02/03 | Profiles & passenger admin | 3 | 1 | 3 | 2 | **3.0** |
| 26 | SH-04 | Admin cancel any booking | 4 | 2 | 5 | 3 | **3.5** |
| 27 | SH-05/06 | Dashboard & history filters | 3 | 1 | 5 | 2 | **2.0** |
| 28 | SH-07 | Operational dashboard | 3 | 2 | 5 | 2 | **1.5** |
| 29 | SH-08 | Password change/reset | 3 | 1 | 2 | 2 | **3.5** |
| 30 | CF-01 | Operator booking *(if OQ-07 approved)* | 4 | 4 | 5 | 4 | **3.5** |
| 31 | CF-02/03 | Notifications / auto-refund *(if OQ-16/OQ-10 approved)* | 3 | 3 | 5 | 3 | **2.0** |

**Reading the matrix:**

- The **Must Have block forms an unbreakable chain** — each entry's build order is forced by the one before it, regardless of score.
- **High-complexity items (MH-09, MH-11, MH-12, MH-13, MH-22) score lower than simple ones** because complexity is deliberately penalised, yet they still occupy early build slots because they sit on the critical path and gate everything downstream. They are protected with extra schedule slack in PLAN-05 rather than deferred.
- **Simple, high-scoring items can legitimately wait** (e.g. MH-16 history scores 4.0 but is built at position 17 because it needs bookings to exist).
- **Conditional items (CF-*)** appear last not because they are unimportant, but because their scope is unknown until their gate clears.

## 7. What is deliberately not in the MVP

Full detail in [future-features.md](./future-features.md). Summary: interactive seat maps, waiting list/RAC/quotas, PDF/QR tickets, CSV export and charts, partial cancellation and name correction, automatic refund execution, station autocomplete and advanced filters, saved travellers, password self-reset/lockout/MFA, multi-language, mobile apps, KYC, multi-operator tenancy, live tracking.

## 8. MVP exit criteria

The MVP is done when the checklist in **REQ-07 §16** is satisfied, restated here for convenience:

1. All non-blocked acceptance criteria pass.
2. All `[BLOCKED]` criteria unblocked, written, and passing.
3. AC-AV-02 (oversell) passes at agreed load.
4. Payment flow passes in SSLCommerz sandbox incl. duplicate/late callbacks.
5. Reconciliation (AC-NFR-10) holds for a full test cycle.
6. No critical/high defects in payment, booking, or cancellation.
7. Stakeholder sign-off recorded.

---

*End of PLAN-02. Next: `future-features.md`.*
