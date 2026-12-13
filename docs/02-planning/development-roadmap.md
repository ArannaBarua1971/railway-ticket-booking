# Development Roadmap — Railway Booking System

| Field | Value |
|---|---|
| Document ID | PLAN-04 |
| Version | 0.1 |
| Status | Draft — for stakeholder approval |
| Date | 2026-12-13 |
| Source of truth | REQ-01…REQ-07 (requirements) · PLAN-01/02 (scope & priority) |
| Companion | [milestones.md](./milestones.md) — detailed task lists and completion criteria |

---

## 1. Delivery approach

| Aspect | Approach | Why |
|---|---|---|
| Team | **One full-time developer** | PLAN-01 L-01 — the plan is sized for this and cannot be compressed by adding people |
| Method | Milestone-based iterative delivery | Each milestone ends with **working, demoable software**; no long silent phases |
| Duration | **16 calendar weeks** to v1.0 (1 week confirmation + 15 weeks build/test) | PLAN-01 PA-02 |
| Cadence | 1–3 week milestones; end-of-milestone review with stakeholder | Short feedback loops catch scope drift early |
| Testing | Automated tests written **with** each feature, not after | NFR-MNT-05; concurrency-critical paths need tests from day one |
| Environments | Local → staging → production | Staging exists from M1 (PA-05) and mirrors production configuration |
| Branching | Short-lived feature branches, merge after milestone review | Keeps history readable; suits a solo developer |
| Requirement changes | Change control per PLAN-01 §7 | Requirements remain the contract |

## 2. Roadmap overview

| Milestone | Weeks | Focus | Demo at end of milestone |
|---|---|---|---|
| **M0** | W1 | Requirements confirmation & environment | Signed-off requirement set; running empty app in staging |
| **M1** | W2–W3 | Foundation, authentication, RBAC, staff accounts | Three roles log in and see role-correct landing pages |
| **M2** | W4–W5 | Master data: stations, trains, schedules | Admin/Operator create a bookable schedule; it appears in data |
| **M3** | W6 | Search + seat availability | Passenger searches and sees real availability with fares |
| **M4** | W7–W8 | Booking engine: creation, traveller data, holds, expiry | Booking created, seats held, unpaid booking auto-expires |
| **M5** | W9–W10 | SSLCommerz integration & confirmation | Full sandbox payment → confirmed booking → ticket issued |
| **M6** | W11–W12 | Ticket, history, cancellation, refunds | Passenger cancels; seats released; refund tracked |
| **M7** | W13 | Admin/Operator management & dashboard | Complete role experience incl. KPIs and exception queues |
| **M8** | W14–W16 | Hardening, NFR testing, UAT, release | Production release with sign-off |

**Total: 16 weeks (≈ 80 working days).**

## 3. Phase detail

### Phase A — Confirmation (M0, W1)

Everything blocked until the decision gates in PLAN-01 §6 clear.

- Collect the stakeholder's answers to the 24-item checklist (REQ-05 §9).
- Resolve the critical-path subset first: **OQ-01, OQ-02, OQ-04, OQ-05, OQ-06, OQ-07, OQ-09, OQ-10, OQ-12**.
- Update the requirements set with the confirmed answers; retire the `[OPEN QUESTION]` markers.
- Stand up repository, environments, CI pipeline, and seed data (part of MH-01).
- Confirm SSLCommerz sandbox credentials are in hand.

**Exit:** G0–G4 gates cleared (PLAN-01 §6); requirements re-baselined; empty application deployed to staging.

### Phase B — Foundation & access (M1, W2–W3)

Authentication, authorization, and staff provisioning — the security spine everything else hangs on.

- Auth flows, sessions, password handling (MH-02).
- Server-side RBAC + ownership checks with automated tests (MH-03).
- Admin creates Operator/Admin accounts (MH-04).
- Permission matrix from REQ-02 implemented and tested.
- Error contract and security headers established early (part of MH-21).

**Exit:** Every protected route rejects wrong-role and cross-user access (AC-AU-05/06); audit logging in place.

### Phase C — Sellable inventory (M2, W4–W5)

Stations, trains, schedules — the data the business actually sells.

- Station CRUD with uniqueness and deactivate-not-delete rules (MH-05).
- Train CRUD with the same rules (MH-06).
- Schedule creation: route, operating days, times, classes, fares, pause (MH-07).
- Validation rules (origin ≠ destination, arrival > departure) and scoping per **OQ-02**.
- **If OQ-04 = intermediate stops:** multi-stop schedule model built here (+4–6 days, see PLAN-02 CF-04).

**Exit:** An Admin can make a train bookable for a date range; AC-TS-01…07 and AC-SC-01…06 pass.

### Phase D — Discovery (M3, W6)

Search and availability — the front door of the product.

- Search by origin/destination/date with correct result set (MH-08).
- Availability computation with the capacity invariant (MH-09) — **design reviewed before coding** (risk R-02).
- Result presentation: times, duration, classes, fares, remaining seats.
- Sorting and adjacent-date navigation (SH-01) if schedule allows.

**Exit:** AC-SE-01…06 and AC-AV-01/05 pass; availability is correct under manual concurrency probing.

### Phase E — The transaction (M4, W7–W8)

Booking creation and inventory protection — the highest-risk build.

- Booking creation with traveller details, PNR, pending state (MH-10).
- Time-bounded seat holds and the expiry job (MH-11) — restart-safe, idempotent.
- Concurrency correctness proven by automated test (MH-22 / AC-AV-02).
- Optional **CF-01** operator-assisted booking if OQ-07 approved (PLAN-02 §5).

**Exit:** 20 concurrent attempts at the last seat produce exactly one winner; AC-BK-01…08 and AC-AV-02/03/06 pass.

### Phase F — Money (M5, W9–W10)

SSLCommerz integration and confirmation — revenue correctness.

- Payment init, hosted-page redirect, return handling (MH-12).
- IPN endpoint with server-side verification, idempotency, amount/currency checks (MH-12/13).
- All four gateway outcomes handled: success, failure, cancel, pending (MH-13).
- Confirmation exactly-once, confirmation page (MH-14).
- Optional **CF-05** approval step if OQ-10a requires it.

**Exit:** Full sandbox journey works; AC-PY-01…10 pass including duplicate and delayed callbacks; AC-TK… prerequisites met.

### Phase G — Post-purchase (M6, W11–W12)

The passenger and support lifecycle.

- Ticket generation and printable layout (MH-15).
- Booking history for all roles (MH-16).
- Cancellation with policy calculation and seat release (MH-17).
- Refund records, status tracking, Admin processing (MH-18); optional **CF-03** auto-refund if OQ-10 approved.
- In-app notifications (MH-20); optional **CF-02** email/SMS if OQ-16 approved.

**Exit:** AC-TK-01…05, AC-BH-01…04, AC-CN-01…09, AC-DB… prerequisites pass; cancellation releases seats exactly once.

### Phase H — Operations (M7, W13)

Complete the staff experience.

- Admin passenger list/deactivate (SH-03), support cancellation (SH-04).
- Admin dashboard KPIs, status distribution, exception queues (MH-19) + date filter (SH-05).
- Operational view for Operators (SH-07) within OQ-02 scope.
- Audit-log capture review (SH-09).

**Exit:** AC-DB-01…04 and AC-OM-01…04 pass; every exception queue links to a resolvable record.

### Phase I — Hardening & release (M8, W14–W16)

Prove it works before anyone relies on it.

- **W14:** NFR verification — security checklist (REQ-04 §2), error contract, performance baseline, backup/restore drill.
- **W15:** Concurrency and reliability test suite at agreed load (OQ-22); reconciliation check (AC-NFR-10); full regression against REQ-07.
- **W16:** Stakeholder UAT, defect fixes, production credentials swap, go-live, hypercare.

**Exit:** MVP exit checklist (REQ-07 §16) fully satisfied and signed.

## 4. Quality gates

| Gate | When | Owner | Blocks release if failed |
|---|---|---|---|
| QG-1 Requirements baseline | End M0 | Stakeholder | Yes — all work |
| QG-2 Security review of auth/RBAC | End M1 | Developer | Yes |
| QG-3 Inventory design review (holds, atomicity, expiry) | Start M4 | Developer + stakeholder awareness | Yes |
| QG-4 Payment sandbox certification | End M5 | Developer + gateway | Yes |
| QG-5 Concurrency proof (AC-AV-02 at agreed load) | During M8 | Developer | Yes |
| QG-6 Reconciliation proof (AC-NFR-10) | During M8 | Developer | Yes |
| QG-7 UAT sign-off | End M8 | Stakeholder | Yes |
| QG-8 Full regression + no critical/high defects | End M8 | Developer | Yes |

## 5. Release strategy

| Stage | Content |
|---|---|
| **Continuous** | Every merged change deploys to staging automatically; smoke tests run |
| **M5 exit** | First complete revenue journey demonstrated on staging with **sandbox** credentials |
| **M8 mid** | Release candidate frozen; only defect fixes accepted |
| **Go-live (W16)** | Swap sandbox → production SSLCommerz credentials, set production IPN URL, enable backups and monitoring, deploy |
| **Hypercare (post-release, 1 week)** | Monitor payment success rate, expiry job, reconciliation daily; fix-forward only |

**Rollback plan:** previous deployment redeployable within 30 minutes; database changes must be reversible (NFR-MNT-10). Payment integration is feature-flagged so it can be disabled without a redeploy, leaving the app read-only on search/history/tickets (NFR-AVA-03).

## 6. Timeline summary and float

| Phase | Planned | Cumulative | Float |
|---|---|---|---|
| M0 Confirmation | 1 wk | W1 | **0 — critical** (everything waits on it) |
| M1 Foundation/auth | 2 wk | W3 | 0 |
| M2 Master data | 2 wk | W5 | 0–3 days (absorbs OQ-04 rework) |
| M3 Search/availability | 1 wk | W6 | 0 |
| M4 Booking engine | 2 wk | W8 | 2–3 days (highest-risk phase) |
| M5 Payments | 2 wk | W10 | 0 — gated on sandbox credentials |
| M6 Ticket/cancel/refund | 2 wk | W12 | 2 days |
| M7 Admin/dashboard | 1 wk | W13 | 2 days |
| M8 Hardening/UAT | 3 wk | W16 | **Buffer lives here** |

**Total float ≈ 1 week**, concentrated at the end. If M0 slips, the whole plan slips day-for-day — this is the single most important schedule risk (R-01).

## 7. What would change the plan

| Change | Effect |
|---|---|
| M0 not completed in week 1 | +1 day of delay for every day of slip |
| OQ-04 = intermediate stops approved | M2 +4–6 days; absorbed by M8 buffer |
| OQ-07 = staff booking approved | M4 +2–4 days; absorbed by M4/M6 float |
| OQ-10 = automatic refunds approved | M6 +2–4 days |
| OQ-16 = email/SMS provider chosen | M6 +2–4 days |
| Second developer joins | Not planned for; re-baseline rather than assume parallelisation |
| Scope addition (PLAN-01 §7) | Impact assessed, buffer consumed first, then release date moves |

---

*End of PLAN-04. Next: `milestones.md`.*
