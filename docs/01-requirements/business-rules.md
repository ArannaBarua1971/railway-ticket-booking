# Business Rules — Railway Booking System

| Field | Value |
|---|---|
| Document ID | REQ-05 |
| Version | 0.1 |
| Status | Draft — **several rules require confirmation before design** |
| Date | 2026-12-13 |
| Prerequisite | [REQ-01](./project-overview.md), [REQ-02](./user-roles-and-permissions.md), [REQ-03](./functional-requirements.md) |

---

## 1. How to read this document

| Marker | Meaning |
|---|---|
| **BR-C-xx — Confirmed** | Derived directly from the project brief; treat as agreed. |
| **BR-A-xx — Assumption** | A decision made to keep the specification usable. **Confirm or reject before design.** |
| **OQ-xx — Open question** | Genuinely unknown. Options are given. The affected feature is **blocked** until answered. |

> The brief explicitly instructs: *do not assume unknown business rules.* Sections 2 and 3 are therefore kept short, and section 4 carries the full list of undecided matters.

---

## 2. Confirmed business rules (from the brief)

| ID | Rule |
|---|---|
| BR-C-01 | The system serves three roles: Passenger, Operator, Admin. |
| BR-C-02 | Passengers search for trains, book tickets, and pay through SSLCommerz. |
| BR-C-03 | Trains, stations, and schedules exist as managed data (the brief lists them as management areas). |
| BR-C-04 | The platform is the source of the booking record: history, cancellation, and refund management are in scope. |
| BR-C-05 | Payment is made by the passenger through the SSLCommerz gateway. |
| BR-C-06 | The technology stack is fixed: Next.js, Shadcn UI, Node/Express, MongoDB/Mongoose, SSLCommerz. |

## 3. Working assumptions (require confirmation)

| ID | Assumption | Why it is needed | Reject if… |
|---|---|---|---|
| BR-A-01 | Only an authenticated passenger may create a booking | No booking channel is described without login | Bookings must be possible without an account |
| BR-A-02 | A booking becomes **confirmed only** on verified payment success — no manual approval step | Nothing in the brief suggests approval | Operations want to vet each paid booking |
| BR-A-03 | Unpaid bookings expire after a payment window and release their seats | Needed to prevent inventory being locked forever | Business wants bookings to hold indefinitely |
| BR-A-04 | Payments that fail or are cancelled leave the booking pending (retry possible) until expiry | Needed to define FR-PY-08/09 | Failure must immediately cancel the booking |
| BR-A-05 | Payments reported as *pending* must never confirm a booking until verified | Needed for FR-PY-10 | Business accepts unverified confirmation (not recommended) |
| BR-A-06 | A passenger may cancel their own confirmed booking before departure; policy determines the fee | Cancellation is in scope; policy is not stated | Cancellation is not self-service |
| BR-A-07 | Cancelling releases seats and creates a refund record for the amount paid minus any fee | Needed to define cancellation/refunds | Refunds are entirely offline |
| BR-A-08 | The system must never oversell: total confirmed seats ≤ capacity for every schedule/date | Core purpose of a booking system | — (this one is effectively non-negotiable) |
| BR-A-09 | Operators manage trains/schedules; Admins have final authority over everything including users, refunds, and settings | Role names imply this, brief does not define it | Operator scope differs (see OQ-02) |
| BR-A-10 | The booking passenger is responsible for payment (even when travelling with others) | Natural reading of the flow | Third-party/corporate payment must be supported |
| BR-A-11 | Seats are held from booking creation until payment completes/expires | Needed for FR-AV-03 | No holds — first-come-first-served at confirmation only |
| BR-A-12 | Cancellation and payment state changes are final and not reversible by the user | Needed for a deterministic state machine | Admin must be able to reinstate a cancelled ticket |

---

## 4. Open questions requiring confirmation

> Each question lists options and the requirements it blocks. **Please answer OQ-01, OQ-02, OQ-04, OQ-07, OQ-09, OQ-10 first** — they block MVP design.

### 4.1 Domain and scope

| ID | Question | Options | Blocks |
|---|---|---|---|
| **OQ-01** | Is this a **railway** system or a **bus** system? (Repo is named `bus-ticket`.) | A) Trains only · B) Buses only · C) Both, shared platform | Whole specification; seat/class/stop models |
| **OQ-02** | What does an **Operator** operate? | A) Own fleet of trains (per-operator scoping) · B) Shared inventory, station/counter staff · C) Something else | OP-02..07, FR-TR/SC/BH-04, FR-OM-03 |
| **OQ-03** | Who owns **station** master data? | A) Admin only · B) Admin + Operators · C) Admin creates, Operators amend | FR-ST-01 |
| **OQ-04** | Do trains have **intermediate stops**, and can passengers board/alight mid-route? | A) Point-to-point only (origin→destination) · B) Full stop list with per-leg fares · C) Full stop list, flat fare | FR-SC-01/08, search, fare rules |

### 4.2 Booking and inventory

| ID | Question | Options | Blocks |
|---|---|---|---|
| **OQ-05** | What **classes** exist? (AC berth, sleeper, general, seat-only…) | Provide the definitive list with capacities | FR-SC-02, availability |
| **OQ-06** | Are **fares** fixed per train, per schedule, per date, or dynamic? | A) Per schedule (static) · B) Per train+date · C) Dynamic | FR-SC-02, pricing display |
| **OQ-07** | Can an Operator/Admin **book on behalf of a passenger**, and if so who pays and whose traveller details are used? | A) No — passengers only · B) Yes, operator pays (counter sale) · B2) Yes, operator initiates, passenger pays online · C) Yes, with cash/external settlement | FR-BK-11, permission matrix, payment responsibility |
| **OQ-08** | Is **identity information** (NID/passport) required to book? | A) Not required · B) Optional · C) Mandatory | FR-PI-01, FR-PM-06 |
| **OQ-09** | What is the **payment window** before a pending booking expires? | e.g. 10 / 15 / 30 minutes | FR-BK-05, FR-AV-04, expiry job |
| **OQ-09a** | What is the **cancellation policy**: deadline, fee tiers, and no-show rule? | e.g. free until 24 h before departure; 50% until 2 h; 0% after; no refund after departure | FR-CN-02/05, refund amounts |
| **OQ-12** | Are **seat numbers** assigned automatically, chosen from a seat map, or assigned at the station? | A) Auto-assigned at confirmation · B) Seat map selection (Phase 2) · C) Assigned at check-in | FR-AV-07, ticket layout |
| **OQ-20** | Maximum **seats per booking** and maximum **bookings per passenger per day**? | e.g. 6 seats; no daily cap | FR-BK-08 |
| **OQ-21** | Can a booking be cancelled **partially** (per passenger)? | A) Whole booking only (MVP) · B) Per-passenger from day one | FR-CN-08 |

### 4.3 Payment, confirmation, and refunds

| ID | Question | Options | Blocks |
|---|---|---|---|
| **OQ-10** | What exactly makes a booking **confirmed**: IPN, server-side verification, or both? And are **refunds** executed via SSLCommerz's refund API or manually by Admin? | Confirmation: A) verify-API only · B) IPN + verify · C) IPN only. Refunds: A) Gateway API · B) Manual with tracking · C) Hybrid | FR-PY-03/04, FR-CF-01, FR-RF-03 |
| **OQ-10a** | Is any **manual approval** required after payment? | A) No · B) Operator approves · C) Admin approves | FR-CF-04 |
| **OQ-11** | Who may **cancel someone else's booking** and **approve refunds**? | A) Admin only · B) Admin + Operator · C) Admin + Operator (refund = Admin only) | AD-06/07, OP-07, FR-CN-07 |
| **OQ-16** | Which **notifications** are required at MVP: email, SMS, both, or in-app only? Which provider? | A) Email · B) Email + SMS · C) In-app only | FR-CF-05, FR-NT-02 |
| **OQ-24** | Is a **payment reconciliation** report (SSLCommerz statement vs. bookings) needed at MVP? | A) Yes · B) Phase 2 | Dashboard scope |

### 4.4 Accounts and operations

| ID | Question | Options | Blocks |
|---|---|---|---|
| **OQ-13** | May a **confirmed ticket's traveller details** be corrected? | A) Never · B) Before departure, with audit · C) With fee | FR-PI-05, FR-BK-12 |
| **OQ-14** | Must a user **log in to search**, or is search public? | A) Public search · B) Login required | FR-SE-07 |
| **OQ-15** | May one person hold **multiple roles** in one account? | A) One role per account · B) Multiple roles allowed | Authentication model |
| **OQ-17** | What happens to **existing bookings when an account is deactivated**? | A) Bookings remain valid, login blocked · B) Deactivation blocked while bookings exist · C) Bookings cancelled | FR-PM-04 |
| **OQ-18** | Which **fields are mandatory at registration**, and is phone required? Is phone the login identifier or email? | Provide field list | FR-AU-01 |
| **OQ-19** | **Currency, timezone, and language**: BDT? Asia/Dhaka? English only, or Bangla at MVP? | Provide confirmation | NFR-CMP-03/04, UI scope |
| **OQ-22** | Expected **scale**: users/day, bookings/day, peak events (Eid, holidays)? Single-server MVP acceptable? | Provide figures | All NFR targets |
| **OQ-23** | **Legal**: data retention period, VAT/tax on tickets, refund timelines, data-deletion rights? | Provide guidance | NFR-CMP-05..07 |

---

## 5. Answers to the brief's required questions

Each question from the brief is answered with its status.

| # | Brief question | Answer | Status |
|---|---|---|---|
| 1 | **Who can book tickets?** | An authenticated **Passenger**, for themselves. Whether staff may book on behalf of a passenger is undecided. | **Partly confirmed** — see BR-A-01, **OQ-07** |
| 2 | **Who can manage trains and schedules?** | Admin definitely; Operator **if** within their assigned scope — scope undefined. Stations: Admin definitely, Operator undecided. | **Partly confirmed** — **OQ-02, OQ-03** |
| 3 | **Can operators book tickets on behalf of passengers?** | Not defined by the brief. Cannot be assumed. | **OPEN — OQ-07** |
| 4 | **Who is responsible for payment?** | The passenger, via SSLCommerz (BR-C-05, BR-A-10). Staff-initiated sales, if allowed, would change this. | **Confirmed for the standard flow**; depends on OQ-07 |
| 5 | **When is a booking considered confirmed?** | Only when payment is **verified** as successful by the system (BR-A-02). Whether verification means IPN, verify-API, or both — and whether approval is needed — is undecided. | **Partly confirmed** — **OQ-10, OQ-10a** |
| 6 | **What happens when payment fails?** | Booking stays **pending**; passenger may retry until the payment window expires, then it expires and seats are released (BR-A-03/04). | **Assumption — confirm OQ-09** |
| 7 | **What happens when payment is pending?** | Booking stays **pending**; it is **never** confirmed until verification succeeds (BR-A-05). Late success after expiry must be handled as a defined exception — see OQ-10 follow-up below. | **Assumption — confirm OQ-10** |
| 8 | **What happens when a passenger cancels a ticket?** | Booking → cancelled; seats released immediately; a refund record for (paid − fee) is created; ticket marked CANCELLED; refund executed per policy and tracked to completion (BR-A-06/07). | **Assumption — confirm OQ-09a, OQ-10, OQ-11** |
| 9 | **How do we prevent double booking?** | By rule BR-A-08 plus an enforced mechanism: the seat count check and consumption must occur as **one atomic operation** at booking time, holds must be time-bounded and released on failure/expiry, and the system must never compute availability by reading a count and writing it back separately (NFR-DC-01). Concurrency must be tested explicitly. | **Confirmed as a requirement; mechanism to be validated in design** |

### 5.1 Follow-up question raised by #7

If a payment is reported *pending* and later succeeds **after** the booking has already expired and its seats released, what happens?

- **Option A:** payment rejected/refunded automatically, booking stays expired.
- **Option B:** booking re-confirmed and seats re-acquired (may be impossible if sold out).
- **Option C:** booking confirmed as an exception with manual resolution.

**→ Add to OQ-10 (must be answered; this is a real gateway edge case.)**

---

## 6. Booking state machine (business level)

States are business concepts, not implementation. Only the transitions below are legal.

```
                    ┌──────────────────────────────────────────────┐
                    │                                              │
 [Created] ──► [Pending Payment] ──payment verified──► [Confirmed] ──cancellation approved──► [Cancelled]
                    │                                       │                                │
                    │ payment failed / cancelled by user    │ deadline passed                └──► [Refund in progress] ──► [Refunded]
                    │ (retry allowed within window)         │ (after departure: no cancellation)
                    │                                       ▼
                    ├──window expires──► [Expired]        [Departed] ──► [Completed]
                    │
                    └──user abandons──► [Cancelled (no refund due)]
```

| From | To | Trigger | Rule |
|---|---|---|---|
| Created | Pending Payment | Booking submitted with valid traveller data | Seats held |
| Pending Payment | Confirmed | **Verified** payment success | Ticket issued; hold converted |
| Pending Payment | Pending Payment | Payment failed / user cancelled at gateway | Retry permitted within window |
| Pending Payment | Expired | Payment window elapsed | Seats released (BR-A-03) |
| Pending Payment | Cancelled (no refund) | Passenger abandons | Seats released; nothing charged |
| Confirmed | Cancelled | Cancellation before deadline, by passenger or authorised staff | Seats released; refund record created |
| Confirmed | Departed → Completed | Departure time passes | No further cancellation |
| Cancelled | Refund in progress → Refunded | Refund executed and verified | Amount = paid − policy fee |

**[ASSUMPTION]** states above; **[OPEN QUESTION]** any state you need that is absent (e.g. *Refund Rejected*, *Manually Approved*, *No-show*).

---

## 7. Cancellation and refund policy — placeholder

> **Values are placeholders pending OQ-09a.** Nothing here is agreed.

| Condition | Fee | Refund | Status |
|---|---|---|---|
| ≥ 24 h before departure | 0% | 100% | **TBC** |
| 2 h – 24 h before departure | 25% | 75% | **TBC** |
| < 2 h before departure | 50% | 50% | **TBC** |
| After departure / no-show | 100% | 0% | **TBC** |
| System/operator-initiated cancellation | 0% | 100% | **TBC** |
| Payment failure / expiry | — | Nothing charged | Aligned with BR-A-03/04 |

Additional undecided refund details: refund timeline (immediate vs. T+3 banking days), whether the gateway refund API is used (OQ-10), and who approves (OQ-11).

---

## 8. Double-booking prevention — required guarantees

Stated as rules the design must satisfy (no implementation prescribed here):

| ID | Guarantee |
|---|---|
| DB-01 | For any schedule/date/class, **Σ(confirmed + held seats) ≤ capacity**, at all times, under concurrent requests. |
| DB-02 | Availability checks and seat consumption occur as a **single atomic action**; no read-then-write sequence across separate operations. |
| DB-03 | Every hold is **time-bounded** and is released deterministically on failure, cancellation, or expiry — no permanent orphans. |
| DB-04 | Confirmation of a booking happens **exactly once** per successful payment, regardless of repeated notifications (idempotency). |
| DB-05 | The expiry job is safe to re-run and cannot release a seat that has since been confirmed. |
| DB-06 | Concurrency at the expected load (NFR-PERF-04) must be **proven by test**, not assumed. |

---

## 9. Confirmation checklist for the stakeholder

Copy, complete, and return before design begins:

- [ ] OQ-01 Domain (railway vs bus)
- [ ] OQ-02 Operator scope
- [ ] OQ-03 Station ownership
- [ ] OQ-04 Intermediate stops
- [ ] OQ-05 Class list + capacities
- [ ] OQ-06 Fare model
- [ ] OQ-07 Booking on behalf
- [ ] OQ-08 Identity information
- [ ] OQ-09 / OQ-09a Payment window + cancellation policy
- [ ] OQ-10 / OQ-10a Confirmation mechanism, refund mechanism, late-payment edge case, manual approval
- [ ] OQ-11 Refund authority
- [ ] OQ-12 Seat numbering
- [ ] OQ-13 Ticket modification
- [ ] OQ-14 Search visibility
- [ ] OQ-15 Multi-role accounts
- [ ] OQ-16 Notification channels
- [ ] OQ-17 Deactivation effect
- [ ] OQ-18 Registration fields
- [ ] OQ-19 Currency / timezone / language
- [ ] OQ-20/21 Booking limits and partial cancellation
- [ ] OQ-22 Scale expectations
- [ ] OQ-23 Legal / tax / retention
- [ ] OQ-24 Reconciliation report
- [ ] All assumed NFR numeric targets (REQ-04)

---

*End of REQ-05. Next: `use-cases.md`.*
