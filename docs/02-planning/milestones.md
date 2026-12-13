# Milestones — Railway Booking System

| Field | Value |
|---|---|
| Document ID | PLAN-05 |
| Version | 0.1 |
| Status | Draft — for stakeholder approval |
| Date | 2026-12-13 |
| Source of truth | REQ-01…REQ-07 · sequencing per [development-roadmap.md](./development-roadmap.md) |
| Companion | [feature-dependencies.md](./feature-dependencies.md) · [risk-analysis.md](./risk-analysis.md) |

---

## 1. How to read this document

Each milestone states **objectives**, **tasks**, **dependencies**, **expected results** (deliverables you can see), and **completion criteria** (objective tests that must pass). A milestone is closed only when every completion criterion is met and the review is held.

- Tasks are sized for **one developer**; the effort column sums to ≈ 80 working days across M0–M8.
- **[CF-xx]** marks a conditional task package that runs only if its decision gate clears (PLAN-02 §5).
- Traceability: every task references requirement IDs so nothing is built that is not specified.

---

## M0 — Requirements confirmation & environment
**Week 1 · Effort: 5 days · Type: Decision + setup**

**Objectives**
- Clear every decision gate that blocks design (PLAN-01 §6).
- Establish the technical baseline so M1 starts without setup friction.

**Tasks**
| # | Task | Refs | Days |
|---|---|---|---|
| 0.1 | Walk the stakeholder through the 24-item confirmation checklist; capture answers | REQ-05 §9 | 1 |
| 0.2 | Prioritise critical-path answers: OQ-01, 02, 04, 05, 06, 07, 09/09a, 10/10a, 11, 12 | REQ-03 §20 | 1 |
| 0.3 | Update the requirements set with confirmed answers; retire resolved `[OPEN QUESTION]` markers; re-check blocked acceptance criteria | REQ-07 §16 | 1 |
| 0.4 | Stand up repository, environments (local/staging), CI pipeline, lint/format/test harness | MH-01, NFR-MNT-03/04 | 1 |
| 0.5 | Seed script for stations/trains/schedules; confirm SSLCommerz sandbox credentials and IPN URL | MH-01, NFR-MNT-08, L-05 | 1 |

**Dependencies**
- Entry: stakeholder availability (PA-06); SSLCommerz merchant sandbox account (L-05).
- Exit gates: **G0–G4** cleared.

**Expected results**
- Signed requirement set (REQ-01…REQ-07 re-baselined).
- Empty application running on staging with CI green.
- Seed data loadable in one command.

**Completion criteria**
- [ ] All 24 checklist items answered and recorded.
- [ ] No `[OPEN QUESTION]` markers remain on any requirement blocking M1–M4.
- [ ] CI runs lint + tests on every push and passes on an empty test suite.
- [ ] Staging URL reachable by the stakeholder.

---

## M1 — Foundation, authentication, RBAC, staff accounts
**Weeks 2–3 · Effort: 10 days · Type: Build**

**Objectives**
- Establish the security spine: identity, sessions, role enforcement, ownership checks.
- Provide Admin capability to create Operator/Admin accounts.

**Tasks**
| # | Task | Refs | Days |
|---|---|---|---|
| 1.1 | Application shell: routing, layouts, error boundary, unified error contract | NFR-ERR-01, NFR-MNT-06 | 1 |
| 1.2 | Passenger registration + login + logout + session expiry | FR-AU-01, 03, 06 | 2 |
| 1.3 | Password hashing and credential handling | NFR-SEC-01, FR-AU-02 | 0.5 |
| 1.4 | Role middleware: server-side role checks on every protected route | FR-AU-04, NFR-SEC-03 | 1.5 |
| 1.5 | Ownership checks (resource-level) + IDOR test suite | FR-AU-05, AC-AU-06 | 1 |
| 1.6 | Admin CRUD for Operator/Admin accounts; prevent self-registration and last-admin removal | FR-AU-02, FR-OM-01/02/04 | 1.5 |
| 1.7 | Landing pages per role; permission matrix from REQ-02 implemented | REQ-02 §5 | 1 |
| 1.8 | **[G2]** Apply operator scoping model decided in OQ-02/OQ-03 | OQ-02, 03 | 0.5 |
| 1.9 | Audit logging of privileged actions | SH-09, NFR-SEC-10 | 0.5 |
| 1.10 | Security hardening baseline: headers, CORS, rate limiting, no secrets in client | NFR-SEC-02, 05, 07, 08, 09 | 0.5 |

**Dependencies**
- Entry: M0 complete (G0, G2 cleared).
- Exit gates: **QG-2** security review.

**Expected results**
- Three role types authenticate and land on role-correct pages.
- A Passenger calling an Admin endpoint is refused by the server.
- Audit entries appear for staff-account changes.

**Completion criteria**
- [ ] AC-AU-01, 02, 03, 05, 06, 07, 08, 09 pass.
- [ ] AC-OM-03 passes (non-admin cannot manage staff).
- [ ] No high/critical findings in the security checklist for auth paths.
- [ ] Automated tests cover every protected endpoint's role matrix.

---

## M2 — Master data: stations, trains, schedules
**Weeks 4–5 · Effort: 10 days · Type: Build**

**Objectives**
- Make a train sellable: stations, trains, schedules with times, classes, and fares.
- Enforce the "deactivate, never delete" data-integrity rules.

**Tasks**
| # | Task | Refs | Days |
|---|---|---|---|
| 2.1 | Station CRUD: unique code, validation, deactivate-not-delete | FR-ST-01…05 | 1.5 |
| 2.2 | Train CRUD: unique code, validation, deactivate-not-delete | FR-TR-01…05 | 1.5 |
| 2.3 | Schedule creation/edit/pause: train, route, operating days, times, classes, fares | FR-SC-01…04, 07 | 3 |
| 2.4 | Schedule validation: origin ≠ destination, arrival > departure, referenced-entity checks | FR-SC-05, NFR-DC-07 | 1 |
| 2.5 | Schedule listing/filtering for management | FR-SC-06 | 1 |
| 2.6 | **[CF-04]** Intermediate-stop model and per-stop times *(only if OQ-04 approved)* | FR-SC-08, OQ-04 | 4 |
| 2.7 | Staff scoping of trains/schedules per OQ-02 decision | OQ-02, FR-TR-01 | 1 |
| 2.8 | Seed-data expansion covering a realistic route network for testing | NFR-MNT-08 | 0.5 |

**Dependencies**
- Entry: M1 complete; **G1 cleared** (OQ-01, 04, 05, 06 answered).
- Exit gate: data-integrity review (referenced records cannot be deleted).

**Expected results**
- Admin/Operator can build a route network and a week of schedules.
- Editing future schedules never disturbs already-sold tickets.

**Completion criteria**
- [ ] AC-TS-01…07 pass.
- [ ] AC-SC-01…06 pass (AC-SC-07 written and passing if CF-04 included).
- [ ] Attempting to delete a referenced train/station is refused (AC-TS-03/06).
- [ ] A paused schedule is not bookable but existing bookings survive (AC-SC-05).

---

## M3 — Search and seat availability
**Week 6 · Effort: 5 days · Type: Build + design review**

**Objectives**
- Deliver the entry point of the funnel with correct, honest availability.
- Lock in the availability model before booking logic depends on it.

**Tasks**
| # | Task | Refs | Days |
|---|---|---|---|
| 3.1 | **Design review of the availability model** (atomic consume, hold representation, capacity source) — reviewed before coding | MH-09, DB-01/02, risk R-02 | 0.5 |
| 3.2 | Search by origin/destination/date with validation and empty states | FR-SE-01, 03, 06 | 1.5 |
| 3.3 | Result presentation: times, duration, classes, fares, remaining seats | FR-SE-02 | 1 |
| 3.4 | Availability computation per schedule/date/class | FR-AV-01, 05 | 1 |
| 3.5 | Sorting + adjacent-date navigation *(if schedule allows)* | FR-SE-04, 05 (SH-01) | 1 |

**Dependencies**
- Entry: M2 complete (schedules and classes exist); availability design reviewed.
- Exit gate: design review sign-off.

**Expected results**
- A user can search a seeded route and see correct availability and fares.

**Completion criteria**
- [ ] AC-SE-01…06 pass.
- [ ] AC-AV-01 and AC-AV-05 pass.
- [ ] Availability equals (capacity − confirmed − held) for every seeded case.
- [ ] Query plans show indexed lookups on hot search paths (NFR-PERF-07).

---

## M4 — Booking engine: creation, holds, expiry
**Weeks 7–8 · Effort: 10 days · Type: Build — highest risk**

**Objectives**
- Create pending bookings with traveller data and a unique reference.
- Guarantee inventory correctness under concurrency (OBJ-3).

**Tasks**
| # | Task | Refs | Days |
|---|---|---|---|
| 4.1 | **Design review of hold/expiry state machine** (states, legal transitions, release points) | REQ-05 §6, DB-03 | 0.5 |
| 4.2 | Booking creation: schedule/date/class/quantity, validation, PNR, pending state | FR-BK-01…04, 06 | 2 |
| 4.3 | Traveller-information capture and validation per seat | FR-PI-01…06 | 1.5 |
| 4.4 | **Atomic seat consumption** (capacity check + decrement as one action) | DB-01/02, NFR-DC-01 | 2 |
| 4.5 | Time-bounded holds and the expiry job (restart-safe, idempotent) | FR-BK-05, FR-AV-04, DB-05 | 1.5 |
| 4.6 | Duplicate-submission protection (idempotent booking creation) | FR-BK-09, DB-04 | 0.5 |
| 4.7 | **Concurrency test suite**: N buyers, last seat, repeated runs (AC-AV-02) | DB-06, AC-AV-02 | 1.5 |
| 4.8 | Booking detail view; seats-per-booking limit per OQ-20 | FR-BK-10, FR-BK-08 | 0.5 |
| 4.9 | **[CF-01]** Operator/Admin booking on behalf *(only if OQ-07 approved)* | FR-BK-11, OQ-07 | 3 |

**Dependencies**
- Entry: M3 complete; **G3 cleared** (OQ-07, 09, 09a, 12, 20, 21).
- Exit gate: **QG-3** inventory design review.

**Expected results**
- A passenger can reserve seats; unpaid reservations release themselves automatically.
- Concurrency cannot oversell.

**Completion criteria**
- [ ] AC-BK-01…08 pass.
- [ ] AC-AV-02 passes: 20 concurrent attempts on the last seat → exactly one success, availability never negative.
- [ ] AC-AV-03/06 pass: expiry releases exactly the held seats and never touches confirmed ones.
- [ ] Expiry job can be re-run safely with no double release (DB-05).
- [ ] Reconciliation spot-check: Σ held + confirmed ≤ capacity for every seeded schedule.

---

## M5 — SSLCommerz integration and confirmation
**Weeks 9–10 · Effort: 10 days · Type: Build + external integration**

**Objectives**
- Take money correctly and convert verified payments into confirmed bookings, exactly once.
- Handle every gateway outcome without corrupting state.

**Tasks**
| # | Task | Refs | Days |
|---|---|---|---|
| 5.1 | Payment-session init with correct order data, amounts, URLs, credentials server-side | FR-PY-01, 02, 12 | 1.5 |
| 5.2 | Redirect to hosted page + return handling (success/fail/cancel) | FR-PY-01, 09 | 1 |
| 5.3 | IPN endpoint with **server-side verification** of every transaction | FR-PY-03, 04, NFR-DC-03 | 2 |
| 5.4 | Idempotency and out-of-order handling for repeated notifications | FR-PY-05, DB-04 | 1.5 |
| 5.5 | Amount/currency mismatch rejection + transaction audit record | FR-PY-06, 11 | 1 |
| 5.6 | Outcome mapping: success → confirm; fail/cancel → stay pending; pending → never confirm | FR-PY-08…10, BR-A-04/05 | 1.5 |
| 5.7 | Confirmation page, idempotent confirmation, ticket-ready state | FR-CF-01…03 | 1 |
| 5.8 | **[CF-05]** Approval step *(only if OQ-10a requires it)* | FR-CF-04 | 1.5 |
| 5.9 | Sandbox test matrix: success, failure, cancel, pending, duplicate IPN, delayed IPN, wrong amount | AC-PY-01…10 | 1 |

**Dependencies**
- Entry: M4 complete (bookings exist to pay for); **G4 cleared** (OQ-10, 10a, 11); sandbox credentials in hand (PA-04).
- Exit gate: **QG-4** payment sandbox certification.

**Expected results**
- A complete sandbox purchase journey: search → book → pay → confirmed.
- Duplicate and delayed notifications proven harmless.

**Completion criteria**
- [ ] AC-PY-01…10 pass in the SSLCommerz sandbox.
- [ ] AC-TK… prerequisites met (booking reaches a ticketable state).
- [ ] AC-NFR-10 holds for the payment test set: one booking ↔ one successful payment.
- [ ] No card data or secrets present in client code or logs (AC-PY-10).
- [ ] Late-success-after-expiry behaviour matches the OQ-10 decision (AC-PY-11 written).

---

## M6 — Ticket, history, cancellation, refunds, notifications
**Weeks 11–12 · Effort: 10 days · Type: Build**

**Objectives**
- Complete the passenger's post-purchase lifecycle and the support path.
- Make cancellations release inventory exactly once and track money out.

**Tasks**
| # | Task | Refs | Days |
|---|---|---|---|
| 6.1 | Ticket generation with all required fields + printable layout | FR-TK-01…04 | 2 |
| 6.2 | Booking history for passengers (own) and staff (scoped/global) with filters | FR-BH-01…05 | 1.5 |
| 6.3 | Cancellation flow: eligibility, policy display, state transition, seat release, ticket marking | FR-CN-01…06, 09 | 2.5 |
| 6.4 | Admin cancel-any-booking support action with reason capture | FR-CN-07 (SH-04) | 1 |
| 6.5 | Refund records: creation, amount cap, status lifecycle, Admin processing queue | FR-RF-01…07 | 2 |
| 6.6 | **[CF-03]** Automatic refund execution via gateway *(only if OQ-10 approved)* | FR-RF-03/08 | 3 |
| 6.7 | In-app notifications for confirm/fail/expiry/cancel/refund | FR-NT-01 | 1 |
| 6.8 | **[CF-02]** Email/SMS notifications *(only if OQ-16 approved)* | FR-NT-02, OQ-16 | 3 |
| 6.9 | Cancellation/refund test matrix incl. double-cancel and post-deadline attempts | AC-CN-01…09 | 1.5 |

**Dependencies**
- Entry: M5 complete; **G5 cleared** (OQ-16, and policy values from OQ-09a in effect).
- Note: **CF-06** (OQ-08 ID capture) folds into 4.3 if approved.

**Expected results**
- A confirmed ticket can be printed; a passenger can cancel and watch their refund progress.

**Completion criteria**
- [ ] AC-TK-01…05 pass.
- [ ] AC-BH-01…04 pass.
- [ ] AC-CN-01…09 pass; AC-CN-10 written and passing (authorisation on staff cancellation).
- [ ] Cancellation releases seats exactly once (AC-CN-03) and never creates a second refund (AC-CN-07).
- [ ] Refund amount never exceeds amount paid (AC-CN-02).

---

## M7 — Admin and operator management, dashboard
**Week 13 · Effort: 5 days · Type: Build**

**Objectives**
- Complete the staff experience: passenger administration, KPIs, exception queues.

**Tasks**
| # | Task | Refs | Days |
|---|---|---|---|
| 7.1 | Admin passenger list, search, view, deactivate | FR-PM-03/04 | 1 |
| 7.2 | Dashboard KPIs (bookings, confirmed, revenue, cancellations, pending refunds) | FR-DB-01 | 1.5 |
| 7.3 | Status distribution + recent bookings drill-through | FR-DB-02/03 | 0.5 |
| 7.4 | Exception queues: pending refunds, failed payments, expired bookings — each linking to its record | FR-DB-04 | 1 |
| 7.5 | Date-range filtering | FR-DB-05 (SH-05) | 0.5 |
| 7.6 | Operator operational view (upcoming services, occupancy) within OQ-02 scope | UC-O07, SH-07 | 0.5 |

**Dependencies**
- Entry: M6 complete (bookings, payments, refunds exist to report on).
- Exit gate: dashboard figures reconciled against underlying records.

**Expected results**
- An Admin can run daily operations from the dashboard alone.

**Completion criteria**
- [ ] AC-DB-01…04 pass; dashboard numbers match record counts for the test period.
- [ ] AC-PM-01/02 pass.
- [ ] AC-OM-01…04 pass (staff accounts behave per role).
- [ ] Every exception-queue item resolves to a usable detail view.

---

## M8 — Hardening, NFR verification, UAT, release
**Weeks 14–16 · Effort: 15 days · Type: Test, fix, release**

**Objectives**
- Prove the NFRs, clear the acceptance criteria, and ship.

**Tasks**
| # | Task | Refs | Days |
|---|---|---|---|
| 8.1 | Security pass: headers, injection/XSS/IDOR tests, dependency audit, secret scan | REQ-04 §2, AC-NFR-03/04 | 2 |
| 8.2 | Concurrency proof at agreed load (OQ-22); fix anything found | AC-AV-02, AC-NFR-02, DB-06 | 2 |
| 8.3 | Performance baseline: search p95, API p95, callback processing time | NFR-PERF-01/02/05, AC-NFR-01 | 1.5 |
| 8.4 | Reconciliation run over a full test cycle | NFR-DC-06, AC-NFR-10 | 1 |
| 8.5 | Error-path and gateway-outage testing; backup restore drill | AC-NFR-05/06/08 | 1.5 |
| 8.6 | Full regression against REQ-07; write any still-blocked criteria now unblocked | REQ-07 | 2 |
| 8.7 | Stakeholder UAT; fix defects (critical/high first) | PA-06, QG-7 | 3 |
| 8.8 | Production setup: credentials, IPN URL, backups, monitoring, rollback rehearsal | PLAN-04 §5 | 1 |
| 8.9 | Go-live + hypercare (1 week, overlaps next cycle) | — | 1 |

**Dependencies**
- Entry: M7 complete; **G6 cleared** (OQ-22 and REQ-04 targets confirmed).
- Exit gate: **QG-5, QG-6, QG-7, QG-8**.

**Expected results**
- A release candidate that satisfies the MVP exit checklist; production system live.

**Completion criteria (MVP exit — mirrors REQ-07 §16)**
- [ ] All non-blocked acceptance criteria pass.
- [ ] All previously blocked criteria written and passing.
- [ ] AC-AV-02 passes at agreed load.
- [ ] Payment flow passes in sandbox incl. duplicate and delayed callbacks.
- [ ] AC-NFR-10 reconciliation holds for a full test cycle.
- [ ] No open critical/high defects in payment, booking, or cancellation.
- [ ] Stakeholder sign-off recorded.

---

## 2. Milestone summary

| Milestone | Weeks | Days | Primary risk addressed |
|---|---|---|---|
| M0 | 1 | 5 | R-01 unresolved requirements |
| M1 | 2–3 | 10 | R-04 unauthorized access |
| M2 | 4–5 | 10 | R-06 schedule changes / data integrity |
| M3 | 6 | 5 | R-03 incorrect availability |
| M4 | 7–8 | 10 | **R-02 double booking / R-05 consistency** |
| M5 | 9–10 | 10 | **R-03/R-07 payment & third-party failure** |
| M6 | 11–12 | 10 | R-06 cancellation & refund errors |
| M7 | 13 | 5 | Operational blindness |
| M8 | 14–16 | 15 | All residual NFR risks |
| **Total** | **16** | **80** | |

---

*End of PLAN-05. Next: `risk-analysis.md`.*
