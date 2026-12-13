# Project Scope — Railway Booking System

| Field | Value |
|---|---|
| Document ID | PLAN-01 |
| Version | 0.1 |
| Status | Draft — for stakeholder approval |
| Date | 2026-12-13 |
| Source of truth | `docs/01-requirements/` (REQ-01 … REQ-07) |
| Related | [PLAN-02 MVP Features](./mvp-features.md) · [PLAN-03 Future Features](./future-features.md) · [PLAN-04 Roadmap](./development-roadmap.md) · [PLAN-05 Milestones](./milestones.md) · [PLAN-06 Risks](./risk-analysis.md) · [PLAN-07 Dependencies](./feature-dependencies.md) |

> **Rule for this document set:** where this plan and the requirements disagree, **the requirements win**. This plan sequences and sizes work; it does not add, remove, or redefine requirements.

---

## 1. Project objectives

Objectives trace to the business goals in REQ-01 §3.2. Each has a measurable completion signal.

| ID | Objective | Success signal | Source |
|---|---|---|---|
| OBJ-1 | Deliver a working online ticket-booking application in v1.0 | A passenger can search → book → pay → receive a ticket → cancel, end to end | REQ-01 G1 |
| OBJ-2 | Sell tickets 24/7 through a self-service web flow | All booking steps available without staff intervention | REQ-01 G1, G2 |
| OBJ-3 | Guarantee zero overselling of seats | Concurrency test AC-AV-02 passes; no invariant violation in any test | REQ-01 G3, BR-A-08 |
| OBJ-4 | Make payments reliable and fully auditable | 100% reconciliation between confirmed bookings and successful payments (AC-NFR-10) | REQ-01 G4 |
| OBJ-5 | Give operations staff control over trains, stations, and schedules | Operator/Admin can manage master data within their authority | REQ-01 G5 |
| OBJ-6 | Give management visibility into activity | Admin dashboard shows bookings, revenue, cancellations, pending refunds | REQ-01 G6 |
| OBJ-7 | Produce an implementation-ready, testable specification set | All 24 open questions answered; blocked acceptance criteria written | REQ-05 §9 |

## 2. Scope statement

**In scope:** the design, build, test, and release of a web-based railway ticket booking platform covering the three approved roles (Passenger, Operator, Admin), built on the fixed technology stack, with SSLCommerz as the payment channel, delivered as **v1.0 (MVP)** followed by a prioritised backlog of later releases.

**Out of scope:** everything listed in §5, plus any work not traceable to REQ-01…REQ-07.

## 3. In-scope features (v1.0 / MVP)

Every item below is an **MVP**-tagged functional requirement in REQ-03. Detail, ordering, and sizing are in [mvp-features.md](./mvp-features.md).

| # | Feature area | Key requirements | Notes |
|---|---|---|---|
| 1 | Authentication & session management | FR-AU-01…07 | Passenger self-registration; staff accounts admin-created |
| 2 | Role-based authorization | FR-AU-04/05 | Server-side enforcement + ownership checks |
| 3 | Passenger profile management | FR-PM-01…04 | View/edit own profile; Admin list/deactivate |
| 4 | Train management | FR-TR-01…05 | CRUD + deactivate; no hard delete of referenced data |
| 5 | Station management | FR-ST-01…05 | CRUD + deactivate; unique codes |
| 6 | Schedule management | FR-SC-01…07 | Train + route + days + times + classes + fares; pause |
| 7 | Train search | FR-SE-01…07 | Origin/destination/date, results with times, fares, availability |
| 8 | Seat availability & enforcement | FR-AV-01…06 | Capacity invariant; holds; release on failure/expiry |
| 9 | Ticket booking | FR-BK-01…10 | Pending-payment state, PNR, traveller details, expiry |
| 10 | Traveller information capture | FR-PI-01…06 | Validated, printed on ticket, access-restricted |
| 11 | SSLCommerz payment integration | FR-PY-01…12 | Init → hosted page → IPN → server-side verification |
| 12 | Booking confirmation | FR-CF-01…03 | Verified payment only; idempotent; confirmation page |
| 13 | Ticket generation | FR-TK-01…04 | Printable ticket with PNR, journey, travellers, fare |
| 14 | Booking history | FR-BH-01…05 | Own bookings for passengers; scoped/global for staff |
| 15 | Ticket cancellation | FR-CN-01…07, 09 | Policy-driven; releases seats; ticket marked cancelled |
| 16 | Refund management | FR-RF-01…07 | Refund record + status + Admin processing |
| 17 | Operator account management | FR-OM-01…05 | Admin-provisioned staff accounts |
| 18 | Admin dashboard | FR-DB-01…05 | KPIs, status distribution, recent bookings, exception queues |
| 19 | In-app notifications | FR-NT-01 | State-change messages in the UI |
| 20 | Booking expiry (system) | FR-BK-05, FR-AV-04 | Scheduled release of unpaid holds |

**Cross-cutting, also in scope:** all NFRs in REQ-04 (security, performance, consistency, error handling) and all business rules in REQ-05.

**Conditional in scope (decision-gated):**

| Feature | Gate | Treatment in this plan |
|---|---|---|
| Operator/Admin booking on behalf of a passenger | **OQ-07** | Planned as an optional work package inside M4 — see §6 |
| Email/SMS notifications | **OQ-16** | Planned as an optional work package inside M6 — see §6 |
| Automatic refunds via SSLCommerz API | **OQ-10** | Planned as an optional work package inside M6 — see §6 |
| Intermediate stops in schedules | **OQ-04** | Materially changes M2 design — decision required **before** M2 starts |

## 4. Out-of-scope features

### 4.1 Scheduled for later releases (not lost — tracked in PLAN-03)

Phase 2 items from REQ-03 (password reset/lockout, saved travellers, station autocomplete, seat map, PDF/QR tickets, CSV export, charts, partial cancellation, name correction, automatic refunds, notifications, seasonal calendars) and Future items (waiting list/quotas, multi-language, mobile app, KYC, loyalty, multi-operator tenancy, live tracking, dynamic pricing).

### 4.2 Explicitly excluded from the project

| Excluded | Reason |
|---|---|
| Native mobile apps (iOS/Android) | Web-only constraint C1 (REQ-01 §8) |
| Offline/counter ticketing terminals | Not in requirements |
| Any card data handling | SSLCommerz hosted page only (FR-PY-07, C2) |
| Multi-currency / multi-language at v1.0 | **OQ-19** pending; MVP assumes BDT/English |
| Loyalty, insurance, corporate accounts | Not in requirements |
| Live train tracking / platform info | Not in requirements |
| Custom payment methods other than SSLCommerz | Stack constraint C2 |
| Enterprise infrastructure (multi-region, K8s, event sourcing) | Constraint C4 — match the stack, no unnecessary infrastructure |

## 5. Project limitations and constraints

| ID | Limitation | Impact on the plan |
|---|---|---|
| L-01 | **Single developer.** The plan assumes one full-time developer (≈ 80 working days to v1.0) | Sequential milestones; no parallel workstreams; total duration cannot be compressed by adding people |
| L-02 | **Greenfield codebase.** No existing code or docs (REQ-01 §2) | Foundation milestone includes project scaffolding, CI, and test harness from zero |
| L-03 | **Fixed technology stack** (REQ-01 §6) | No evaluation of alternatives; MongoDB chosen shape constrains how consistency is achieved |
| L-04 | **24 open questions unresolved** (REQ-05 §4) | Design of M2, M4, M5 cannot start until the blocking subset is answered (§6) |
| L-05 | **External dependency: SSLCommerz** | M5 blocked without sandbox credentials; live release blocked without production credentials and IPN configuration |
| L-06 | **No notification provider chosen** (OQ-16) | Email/SMS work is optional until a provider is selected |
| L-07 | **No staging/production environment identified** | Assumed available by M1; otherwise schedule slips day-for-day |
| L-08 | **No legal/tax guidance received** (OQ-23) | VAT/tax handling on tickets is unresolved; may require a change request |
| L-09 | **Requirements are the contract** | Anything not in REQ-01…REQ-07 requires a documented scope change |

## 6. Decision gates (must clear before dependent work starts)

These are not development tasks — they are stakeholder decisions. Each gates a milestone.

| Gate | Question(s) | Blocks | Latest useful time |
|---|---|---|---|
| **G0 — Requirements sign-off** | All 24 items in REQ-05 §9 checklist | All design work | Before M1 |
| **G1 — Domain & model** | OQ-01 (train vs bus), OQ-04 (intermediate stops), OQ-05 (classes), OQ-06 (fares) | M2 schedule design | Before M2 |
| **G2 — Operator scope** | OQ-02, OQ-03 | M1 permissions, M2/M7 scoping | Before M1 |
| **G3 — Booking rules** | OQ-07 (on-behalf booking), OQ-09 (payment window), OQ-09a (cancellation policy), OQ-12 (seat numbering), OQ-20/21 (limits) | M4 booking engine, M6 cancellation | Before M4 |
| **G4 — Payment truth** | OQ-10 (verification + refunds + late-payment rule), OQ-10a (manual approval), OQ-11 (refund authority) | M5 payment, M6 refunds | Before M5 |
| **G5 — Channels** | OQ-16 (notifications), OQ-14 (search visibility), OQ-18 (registration fields) | M6 optional packages, M1 forms | Before M6 |
| **G6 — Non-functional targets** | OQ-22 (scale), all REQ-04 numeric targets | M8 acceptance testing | Before M8 |

**Default assumption if a gate slips:** development proceeds using the assumptions recorded in REQ-05 §3, and the affected work is flagged for rework review. No gate may slip past its milestone without explicit stakeholder acknowledgement.

## 7. Scope change control

1. Any request not traceable to REQ-01…REQ-07 is logged as a **change request** with rationale and impact.
2. Impact is assessed against the milestone plan (PLAN-05) and the risk register (PLAN-06).
3. The stakeholder approves, defers to a later release (PLAN-03), or rejects.
4. Approved changes update the requirements set first, then the plan — **never the reverse**.
5. Deferring an MVP-tagged requirement requires the same approval as adding one.

## 8. Release 1.0 — definition of done

v1.0 is complete when **all** of the following hold:

- [ ] Every non-blocked acceptance criterion in REQ-07 §2–§15 passes.
- [ ] Every `[BLOCKED]` acceptance criterion has been unblocked (gate answered) and written and passing.
- [ ] Concurrency/oversell test AC-AV-02 passes at the agreed load (OQ-22).
- [ ] Payment flow tested against the SSLCommerz **sandbox**, including duplicate and delayed callbacks (AC-PY-01…10).
- [ ] Reconciliation invariant holds for a full test cycle (AC-NFR-10).
- [ ] Security checks from REQ-04 §2 pass (no critical/high findings).
- [ ] Stakeholder sign-off recorded against REQ-01…REQ-07 and PLAN-01…PLAN-07.

## 9. Key planning assumptions

| ID | Assumption | If false |
|---|---|---|
| PA-01 | One full-time developer for the whole duration | Timeline scales with capacity |
| PA-02 | MVP duration ≈ **16 calendar weeks** including a 1-week confirmation phase | Re-baseline at G0 |
| PA-03 | Blocking open questions are answered within the first week | M2+ slip day-for-day |
| PA-04 | SSLCommerz sandbox credentials available before M5 | M5 and everything after slips |
| PA-05 | A staging environment exists from M1 | Testing compressed into M8 (risky) |
| PA-06 | The stakeholder is available for UAT in M8 | Release slips |
| PA-07 | Scope stays within §3; no mid-schedule feature additions | Change control per §7 |

---

*End of PLAN-01. Next: `mvp-features.md`.*
