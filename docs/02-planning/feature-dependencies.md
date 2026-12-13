# Feature Dependencies — Railway Booking System

| Field | Value |
|---|---|
| Document ID | PLAN-07 |
| Version | 0.1 |
| Status | Draft — reference for sequencing and change impact |
| Date | 2026-12-13 |
| Source of truth | REQ-01…REQ-07 · sequencing per [development-roadmap.md](./development-roadmap.md) and [milestones.md](./milestones.md) |

---

## 1. Purpose

This document records **what must exist before something else can be built**, so that:

- work is never started on a feature whose inputs do not exist yet,
- the critical path is visible and protected,
- the impact of a late decision or a scope change can be traced quickly.

Three dependency types are used:

| Type | Meaning |
|---|---|
| **Build dependency** | Feature B cannot be implemented correctly until feature A exists |
| **Decision dependency** | Feature B cannot be designed until an open question is answered (gate) |
| **External dependency** | An outside party/environment must provide something |

## 2. Dependency layers

Features are grouped into five layers. **A layer can only start when every layer it depends on is complete** (not merely started).

| Layer | Contains | Depends on | Milestone |
|---|---|---|---|
| **L0 — Foundation** | Repository, CI, environments, seed data, error contract, security headers | Nothing (except G0 sign-off) | M0 (part), M1 (part) |
| **L1 — Access** | Authentication, sessions, RBAC, ownership checks, staff account provisioning, audit logging | L0 | M1 |
| **L2 — Inventory** | Stations, trains, schedules, classes, fares | L1 (who may manage them) | M2 |
| **L3 — Discovery** | Search, availability computation, sorting/filters | L2 (schedules and fares must exist) | M3 |
| **L4 — Transaction** | Booking creation, traveller data, seat holds, expiry | L3 (availability must be trustworthy) | M4 |
| **L5 — Money** | Payment init/IPN/verification, outcome mapping, confirmation | L4 (a booking must exist to pay for) | M5 |
| **L6 — Post-purchase** | Ticket, history, cancellation, refund records, notifications | L5 (only confirmed bookings can be cancelled/ticketed) | M6 |
| **L7 — Operations** | Passenger admin, dashboard, exception queues, operational views | L6 (there must be activity to report on) | M7 |
| **L8 — Assurance** | Security pass, concurrency proof, performance, reconciliation, UAT | All layers | M8 |

## 3. Dependency graph

```mermaid
flowchart TD
    G0{{"G0 Requirements sign-off (M0)"}} --> L0
    subgraph L0 [L0 Foundation]
        F0["Repo / CI / environments / seed data / error contract"]
    end
    L0 --> L1

    subgraph L1 [L1 Access]
        F1["Auth + sessions"]
        F2["RBAC + ownership checks"]
        F3["Staff accounts (Admin-provisioned)"]
    end
    L1 --> G2{{"G2 Operator scope (OQ-02/03)"}}
    G2 --> L2

    subgraph L2 [L2 Inventory]
        F4["Stations"]
        F5["Trains"]
        F6["Schedules + classes + fares"]
    end
    L2 --> G1{{"G1 Domain model (OQ-01/04/05/06)"}}
    G1 --> L3

    subgraph L3 [L3 Discovery]
        F7["Search"]
        F8["Availability + capacity invariant"]
    end
    L3 --> G3{{"G3 Booking rules (OQ-07/09/12/20/21)"}}
    G3 --> L4

    subgraph L4 [L4 Transaction]
        F9["Booking creation + traveller data"]
        F10["Seat holds + expiry job"]
        F11["Concurrency proof"]
    end
    L4 --> G4{{"G4 Payment truth (OQ-10/10a/11)"}}
    G4 --> L5

    subgraph L5 [L5 Money]
        F12["SSLCommerz init / IPN / verify"]
        F13["Confirmation (idempotent)"]
    end
    L5 --> L6

    subgraph L6 [L6 Post-purchase]
        F14["Ticket generation"]
        F15["Booking history"]
        F16["Cancellation + seat release"]
        F17["Refund records + processing"]
        F18["Notifications"]
    end
    L6 --> G5{{"G5 Channels (OQ-16)"}}
    G5 --> L7

    subgraph L7 [L7 Operations]
        F19["Passenger admin"]
        F20["Admin dashboard + exception queues"]
        F21["Operator operational view"]
    end
    L7 --> L8

    subgraph L8 [L8 Assurance]
        F22["Security pass / concurrency / performance / reconciliation / UAT"]
    end
```

## 4. Critical path

The longest chain of mandatory work — any slip here moves the release date.

```
G0 → Foundation → Auth/RBAC → Stations/Trains → Schedules
   → Search → Availability (atomic model) → Booking + Holds + Expiry
   → Payment (IPN + verify) → Confirmation → Ticket
   → Cancellation → Refund records → Dashboard
   → Concurrency proof → Reconciliation → UAT → Release
```

**16 weeks total (≈ 80 dev-days).** The two segments with the least tolerance:

1. **Availability → Booking → Payment (M3–M5, 5 weeks)** — highest technical risk (R-02, R-03) and every later feature depends on it.
2. **M0 confirmation (1 week)** — zero float; a day lost here is a day lost at release (R-01).

## 5. Intra-feature dependencies (build order within a feature)

| Feature | Must be built first | Why |
|---|---|---|
| RBAC (MH-03) | Authentication (MH-02) | Roles attach to authenticated identities |
| Staff accounts (MH-04) | RBAC (MH-03) + Admin account | Only an Admin can create them, and they must carry roles |
| Schedules (MH-07) | Stations (MH-05) + Trains (MH-06) | A schedule references both; validation needs them |
| Search (MH-08) | Schedules (MH-07) | Nothing to search without schedules |
| Availability (MH-09) | Schedules + capacity model (OQ-05) | Capacity is defined per class on a schedule |
| Booking creation (MH-10) | Availability (MH-09) + Auth | Booking must validate against live inventory of an identified user |
| Seat holds (MH-11) | Booking creation (MH-10) | Holds belong to a booking |
| Expiry job (MH-11) | Holds + booking state machine | It releases what holds created |
| Payment init (MH-12) | Pending booking + total amount (MH-10) | The gateway order references the booking |
| IPN/verification (MH-12/13) | Payment init + booking state machine | Verification must map to an existing booking |
| Confirmation (MH-14) | Verified payment (MH-13) | BR-A-02: verified payment is the only trigger |
| Ticket (MH-15) | Confirmation (MH-14) | Only confirmed bookings have tickets |
| History (MH-16) | Bookings in existence | Read view over created records |
| Cancellation (MH-17) | Confirmation (MH-14) + policy (OQ-09a) | Only confirmed bookings are cancellable |
| Refunds (MH-18) | Cancellation (MH-17) + payment record (MH-12) | Refund references the original transaction |
| Dashboard (MH-19) | Bookings, payments, cancellations, refunds | Metrics aggregate existing data |
| Exception queues (MH-19) | Refunds + payment failures + expiry (M5/M6) | Nothing to queue beforehand |
| Concurrency proof (MH-22) | Holds + atomic consume (M4) | Test must exercise the real mechanism |

## 6. Decision-gate dependencies (blocked until an open question is answered)

| Gate | Open question(s) | Blocks | Latest useful answer |
|---|---|---|---|
| **G0** | All 24 items (REQ-05 §9) | Everything | End of W1 |
| **G1** | OQ-01 domain, **OQ-04 intermediate stops**, OQ-05 classes, OQ-06 fares | M2 schedule design; search and fare display in M3 | Before M2 (W4) |
| **G2** | **OQ-02 operator scope**, OQ-03 station ownership | Permission model in M1; scoping queries in M2/M7 | Before M1 (W2) |
| **G3** | **OQ-07 staff booking**, **OQ-09 payment window**, OQ-09a cancellation policy, **OQ-12 seat numbering**, OQ-20/21 limits | M4 booking engine and holds; M6 cancellation amounts | Before M4 (W7) |
| **G4** | **OQ-10 verification/refunds/late-payment rule**, OQ-10a approval, OQ-11 refund authority | M5 payment design; M6 refund execution | Before M5 (W9) |
| **G5** | OQ-16 notification channels, OQ-14 search visibility, OQ-18 registration fields | M1 forms; optional M6 notification package | Before M6 (W11) |
| **G6** | OQ-22 scale + all REQ-04 numeric targets | M8 acceptance thresholds | Before M8 (W14) |

**Rule:** a decision dependency never blocks *building* an unaffected feature — it blocks only the specific design it feeds. Where safe, the plan builds around it using the documented assumption (PLAN-01 §6).

## 7. External dependencies

| Dependency | Needed by | Owner | Consequence if late |
|---|---|---|---|
| SSLCommerz **sandbox** credentials + IPN URL | M5 (W9) | Stakeholder / merchant account | M5 cannot start → release slips day-for-day (R-11) |
| SSLCommerz **production** credentials + refund capability | M8 go-live (W16) | Stakeholder | Release cannot go live; refund path falls back to manual (OQ-10) |
| Staging environment | M1 (W2) | Stakeholder / hosting | Testing compressed into M8 (PA-05) |
| Notification provider account (if OQ-16 = email/SMS) | M6 optional package | Stakeholder | CF-02 slips to Phase 2 (F-24) — no critical-path impact |
| MongoDB instance | M1 | Developer | Blocks all work |
| Stakeholder availability for demos + UAT | Each milestone end; M8 | Stakeholder | Milestones cannot close; R-16 |
| Domain + hosting for production | M8 | Stakeholder | Release delay |
| Legal/tax guidance (OQ-23) | M6 ticket pricing display | Stakeholder | Possible change request for VAT handling (L-08) |

## 8. Sequencing rules

1. **Layer order is mandatory.** Never start L(n+1) while L(n) has incomplete completion criteria.
2. **Design reviews precede high-risk builds.** Availability model (before M3 coding) and hold/expiry state machine (before M4 coding) — gates QG-3.
3. **Tests travel with their feature.** No milestone closes with untested critical behaviour; concurrency and idempotency tests are built with M4/M5, not retrofitted in M8.
4. **Decision gates are checked at milestone start.** If a gate for the upcoming milestone is not cleared, work shifts to an unaffected milestone rather than proceeding on an unconfirmed design.
5. **Conditional packages (CF-01…CF-05) are absorbed only at their planned slot.** Approving a conditional feature late moves it to the next release rather than disrupting the current milestone.
6. **Cross-layer shortcuts are forbidden.** E.g. building the dashboard before cancellations exist produces rework, not progress.

### Parallelisation note (solo developer)

With one developer, parallel work is limited to *foreground/background* pairs only:

- Seed data and UI styling can be written while a backend feature is in test.
- Documentation and acceptance-criteria updates fill gaps when a gate is pending.
- Nothing on the critical path can be parallelised — this is why R-09 (capacity) is scored High.

## 9. Change-impact quick reference

Use this when a decision changes or a feature is added (PLAN-01 §7).

| If this changes… | Rework touches… | Est. impact |
|---|---|---|
| OQ-01 (domain: buses instead of trains) | Schedules, classes, availability, search, ticket — effectively most of M2–M6 | **Near full re-plan** |
| OQ-04 (intermediate stops added) | M2 schedule model, M3 search/fare logic, M4 booking validation | +4–6 days in M2 |
| OQ-02 (operator scoping added late) | M1 permission model, every M2/M6/M7 list query | +2–3 days if decided at G2; +5 if late |
| OQ-07 (staff booking approved) | M4 booking entry, payer attribution, REQ-02 matrix | +2–4 days in M4 |
| OQ-09 (payment window length) | M4 hold/expiry config only (value, not mechanism) | ≤ 0.5 days |
| OQ-10 (automatic refunds) | M6 refund execution + M5 gateway module | +2–4 days in M6 |
| OQ-12 (seat map instead of auto-assign) | M4 booking UX, M6 ticket display, plus F-09/F-10 | +1–2 weeks → likely Phase 2 |
| OQ-16 (email/SMS added) | M6 optional package (CF-02) | +2–4 days in M6 |
| Cancellation policy (OQ-09a) values | M6 calculation only (rule is config — MNT-02) | ≤ 0.5 days |
| New feature not in REQ-01…07 | Change control first, then requirements, then this plan | Assessed case-by-case |

---

*End of PLAN-07 — end of the planning specification set.*
