# Booking Architecture — Railway Booking System

| Field | Value |
|---|---|
| Document ID | ARCH-05 |
| Version | 0.1 |
| Status | Draft — for stakeholder approval |
| Date | 2026-12-13 |
| Sources | REQ-01…REQ-07 (esp. FR-BK-*, FR-AV-*, BR-A-03/05/08/11, DB-01…DB-06, REQ-05 §6) · [ARCH-04](./payment-architecture.md) |

> **Boundary:** this document defines *mechanisms and invariants* — how reservation, expiry, and confirmation work. Field-level schema design is explicitly deferred to `docs/04-database/`.

---

## 1. Design goal

**OBJ-3 / BR-A-08: confirmed seats must never exceed capacity, under any sequence of concurrent requests.**

Everything below exists to satisfy that single invariant together with DB-01…DB-06 (REQ-05 §8).

## 2. Booking state machine

Exactly the transitions approved in REQ-05 §6 — no others are legal.

```mermaid
stateDiagram-v2
    [*] --> Pending: booking created<br/>(seats HELD)
    Pending --> Pending: payment failed / user cancelled — retry within window
    Pending --> Confirmed: validated payment (hold → consumed)
    Pending --> Expired: payment window elapsed (seats released)
    Pending --> CancelledNoRefund: passenger abandons (seats released)
    Confirmed --> Cancelled: cancellation approved (seats released, refund record)
    Confirmed --> Departed: departure time passed
    Departed --> Completed: journey finished
    Cancelled --> RefundPending: refund recorded
    RefundPending --> Refunded: refund verified
    Refunded --> [*]
    Completed --> [*]
```

**Rules enforced by the service layer** (never by callers):

| Rule | Requirement |
|---|---|
| Every transition is a **conditional operation**: it succeeds only if the booking is currently in the expected source state | NFR-DC-02, DB-04 |
| Only a **validated** payment may drive `Pending → Confirmed` | BR-A-02, FR-PY-04 |
| A transition that releases seats **also** records why, atomically in the same operation | NFR-DC-05 |
| Terminal states (Cancelled, Refunded, Completed, Expired) accept no further transitions | FR-CN-09, BR-A-12 |
| Illegal transitions are rejected with a typed conflict error, not silently ignored | NFR-ERR-03 |

## 3. Seat reservation model

### 3.1 The three seat states

| State | Held by | Counts against capacity? | Released by |
|---|---|---|---|
| **Available** | — | — | — |
| **Held** | A pending booking, time-bounded | **Yes** (DB-01 counts confirmed + held) | Payment failure/cancel · expiry · user abandonment |
| **Consumed (confirmed)** | A confirmed booking | **Yes** | Cancellation |

### 3.2 Where capacity lives

**Decision: a materialised inventory record per (schedule, service date, class)** carrying capacity and the current hold/consumed counters — *not* a computed sum over bookings.

| Approach | Verdict | Why |
|---|---|---|
| **Materialised counters** (chosen) | ✅ | Availability check + seat consumption become **one atomic conditional document update** — exactly what DB-02 demands; O(1) reads for search; no aggregation over an unbounded booking collection |
| Derive availability by aggregating bookings | ❌ | Read-then-write race (the classic oversell bug); aggregation cost grows with bookings; two queries that can never be atomic together |
| MongoDB multi-document transaction for every booking | ❌ as the *primary* mechanism | Requires a replica set everywhere, adds latency and failure modes; unnecessary when a single-document conditional update expresses the invariant |

> Field names, types, and index definitions are deliberately **not** specified here — `docs/04-database/` owns that.

### 3.3 Seat consumption (the critical operation)

**Create-booking path — one atomic step:**

1. A conditional update targets the inventory record for *(schedule, date, class)* with a guard: **remaining ≥ requested**.
2. The same update increments the held counter by the requested quantity — *in the same atomic operation*.
3. Zero documents matched ⇒ **sold out** (or concurrent race lost) ⇒ booking creation fails cleanly with the availability message (FR-AV-05, AC-AV-05).
4. One document matched ⇒ seats are held; the booking document is then written referencing the hold.

Because capacity check and increment are a **single atomic document operation**, two concurrent buyers cannot both pass the check (DB-02, NFR-DC-01). This is MongoDB's per-document atomicity — no transaction required.

**Release path** (expiry, failure, cancellation): the inverse conditional update decrements the held/consumed counter, guarded so it **cannot drive counters negative** and cannot release more than the booking actually holds (AC-AV-03/04).

**Confirmation path:** held → consumed is a **counter-to-counter move inside one atomic update on the inventory record**, combined with the booking's conditional `Pending → Confirmed` transition.

### 3.4 Why no cross-document transaction for the main flow

The invariant (capacity) lives on **one document**. Booking lifecycle lives on another. Ordering makes this safe without a transaction:

- **Hold first, then booking:** if the booking write fails after a successful hold, the hold is time-bounded and the expiry sweep releases it (DB-03) — a *self-healing* outcome, not overselling.
- **Never the reverse:** we do not create a booking and then try to take seats, because that is the window in which overselling occurs.

Multi-document transactions remain an option for operations where ordering cannot save us (documented per-operation in `docs/04-database/`, ADR-004) — the deployment must provide a replica set if used (**AD-OPEN-3**).

## 4. Temporary holds and expiration

| Aspect | Design | Requirement |
|---|---|---|
| Hold duration | The booking's **payment window** — a configuration value, **OQ-09** (assumed 10–30 min) | FR-BK-05, BR-A-03 |
| Hold ownership | Holds are owned by bookings, never by sessions or in-memory state — survives restarts and multi-instance deploys | DB-03, NFR-SCA-02 |
| Expiry sweep | Periodic in-process job finds pending bookings past deadline, then per booking: conditional transition `Pending → Expired` **followed by** atomic release of exactly its held quantity | FR-AV-04, FR-BK-05 |
| Re-run safety | The conditional transition is the guard: a booking already confirmed/cancelled matches nothing, so a re-run cannot release consumed seats | **DB-05**, AC-AV-06 |
| Multi-instance safety | The job may run on several instances simultaneously; whoever wins the conditional transition performs the release, the others no-op | NFR-SCA-02 |
| User abandonment | Same mechanism as expiry (release + no-refund terminal state) | FR-BK-07, FR-CN-06 |
| Observability | Every release is logged with booking reference and reason; expired bookings are visible in history and the admin exception queue | NFR-ERR-08, FR-DB-04 |

**No permanent orphans:** any hold that is not converted to consumed is guaranteed to be released by the sweep (DB-03).

## 5. Concurrency scenarios

| # | Scenario | Outcome |
|---|---|---|
| 1 | Two buyers, one seat left, same instant | Both attempt the conditional consume; **exactly one** matches; the other gets "no longer available" (AC-AV-02) |
| 2 | Expiry sweep fires while payment IPN arrives | Booking's conditional transition decides the winner: if `Pending → Confirmed` wins first, the sweep's `Pending → Expired` matches nothing → seat stays consumed (DB-05). If expiry wins, the later confirmation is refused and the payment becomes an exception (**OQ-10** rule) |
| 3 | Duplicate IPN (5×) for one payment | First performs `Pending → Confirmed` + hold→consumed; the rest match zero documents → no-op (DB-04) |
| 4 | Passenger double-clicks "Book" | Idempotent booking creation returns the same booking; no second hold (FR-BK-09) |
| 5 | Passenger double-clicks "Pay" | One payment attempt in flight; further initiations refused for that booking (FR-BK-09) |
| 6 | Admin cancels while passenger views the ticket | Cancellation transition wins; the passenger's next read shows CANCELLED; the ticket is invalidated (FR-TK-04) |
| 7 | Two Admins approve the same refund | Conditional refund-state transition; second matches nothing (NFR-DC-02) |
| 8 | Schedule edited while a booking is in flight | The booking references the schedule snapshot it priced against; edits affect future instances only (FR-SC-03) |

## 6. Payment confirmation integration

```
validated payment  ──►  single service operation:
                        1. conditional booking transition  Pending → Confirmed   (guard: still Pending)
                        2. atomic inventory move           held → consumed       (guard: hold still present)
                        3. mark payment VALIDATED/linked   (idempotency key: internal payment ref)
                        4. emit confirmation notification (non-critical, after commit)
```

- Steps 1–3 are ordered so that **any partial failure self-heals**: an orphaned hold is reclaimed by the sweep; a confirmed booking without a notification is re-notified by the exception queue (never a confirmed booking without consumed seats).
- Only **step 1's success** produces a ticket (FR-CF-01). Ticket rendering reads confirmed state; there is no separate "issue ticket" write that could diverge (FR-TK-01).
- **Manual approval (OQ-10a)**, if required, inserts an approval state between validated payment and confirmation — the inventory move stays attached to the final confirmation step.

## 7. Seat availability reads

| Consumer | Source | Freshness rule |
|---|---|---|
| Search results | Inventory records (materialised counters) | May be served from a short-TTL cache; **≤ 2 s staleness tolerated** (NFR-DC-10) |
| Schedule/availability detail page | Inventory records, live | Live read |
| Booking action | **Always live** | Re-validates availability at action time — never trusts what search displayed (FR-AV-06, AC-AV-05) |
| Admin/Operator occupancy view | Inventory + booking aggregates | Live; read-only |

## 8. Booking limits and policy inputs

| Control | Source | Enforcement point |
|---|---|---|
| Max seats per booking | **OQ-20** (assumed 6) | Booking creation validation |
| Payment window length | **OQ-09** | Hold creation + expiry sweep |
| Cancellation deadline/fee tiers | **OQ-09a** | Cancellation service (config-driven — NFR-MNT-02, not hard-coded) |
| Whole vs. partial cancellation | **OQ-21** (MVP: whole booking) | Cancellation service |
| Seat numbering (auto vs. map) | **OQ-12** (MVP assumption: auto-assign at confirmation) | Confirmation step |
| Staff booking on behalf | **OQ-07** (CF-01) | Booking service entry point + payer attribution |

None of these are architectural changes — all are configuration behind existing seams, which is why they are safe to leave open (PLAN-01 §6).

## 9. Failure modes and recovery

| Failure | Result | Recovery |
|---|---|---|
| Booking write fails after hold taken | Orphan hold | Expiry sweep releases it (DB-03) |
| Confirmation partially applies (step 1 ok, step 2 fails) | Booking confirmed, hold not converted | Reconciliation detects held-but-confirmed and converts; counts as a defect (QG-6) |
| Expiry job crashes mid-run | Some bookings unexpired | Job restarts; conditional transitions make re-run safe |
| Payment validated but booking already expired | Charged customer, no seat | Exception queue + **OQ-10** late-payment rule (ARCH-04 §7) |
| Counter drift (external bug) | Availability wrong | Reconciliation report recomputes from confirmed bookings and flags drift |

## 10. Verification map

| Guarantee | Proven by |
|---|---|
| DB-01 no overselling | AC-AV-02 (20 concurrent buyers, last seat) |
| DB-02 atomic consume | Design review (QG-3) + concurrency suite |
| DB-03 bounded holds | AC-AV-03 + expiry job re-run test |
| DB-04 exactly-once confirmation | AC-PY-07 (duplicate IPN ×5) |
| DB-05 safe expiry re-run | AC-AV-06 |
| DB-06 proven under load | AC-NFR-02 at agreed load (OQ-22), gate QG-5 |

---

*End of ARCH-05. Next: `security-architecture.md`.*
