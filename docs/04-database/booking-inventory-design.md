# Booking & Seat Inventory Design — Railway Booking System

| Field | Value |
|---|---|
| Document ID | DB-06 |
| Version | 0.1 |
| Status | Draft — for design review |
| Date | 2026-12-13 |
| Sources | ARCH-05 (booking flow, ADR-004/005/011) · REQ-05 §6 (DB-01…DB-06 guarantees) · REQ-03 (FR-BK-*, FR-AV-*) · DB-01…DB-05 |

> This document specifies the **data-level mechanics** of booking: how seats are held, confirmed, released and expired; how each booking state transition is expressed as a single atomic document update; and how concurrency is handled **without** multi-document transactions. Operation ordering is fixed by ARCH-05 — this document specifies the document-level operations that implement it.

**Form:** operations are given as *guard + mutation* specifications (filter → update), which is the documentation form of a conditional atomic update. No application code.

---

## 1. The two documents that carry correctness

| Document | Role | Authority over |
|---|---|---|
| `seat_inventories` (one per schedule × serviceDate × class) | **Capacity authority** | How many seats exist, are held, are sold |
| `bookings` (one per order) | **State authority** | What state the order is in, and whose seats it holds |

Everything else (payments, notifications, audit) is downstream. The design goal: **an invariant violation requires violating one of the atomic operations in §4 or §7.**

### 1.1 Inventory invariant (DB-01, DB-03 §5)

```
capacity = remaining + held + consumed        (at all times)
remaining ≥ 0, held ≥ 0, consumed ≥ 0         (per-update guard makes negatives impossible)
capacity  = schedule.classes[].capacity at materialisation (immutable thereafter)
```

| Counter | Meaning | Moved by |
|---|---|---|
| `remaining` | Seats anyone can take right now | hold (+/−), release (+), confirm (−) |
| `held` | Seats reserved by `pending_payment` bookings not yet paid | hold (+), confirm (−), release/expiry (−) |
| `consumed` | Seats of `confirmed`/`departed`/`completed` bookings | confirm (+), cancellation release (−) |

**Why three counters instead of one `remaining`:** the sweep and reconciliation must distinguish *held* from *sold* (UC-O05 occupancy, NFR-DC-06), and a released hold must return capacity to exactly one bucket. With one counter, "release a hold" and "cancel a confirmed booking" become indistinguishable — a silent bug class.

### 1.2 Booking state machine (data view)

Full semantics: REQ-05 §6, ARCH-05 §2. The `bookings.status` enum is the storage representation.

```
                    ┌──────────────────────────────────────────────┐
                    │                                              │
 [create] ──► pending_payment ──(pay validated)──► confirmed ──(departure)──► departed ──► completed
                    │                                │  ▲
                    │                                │  │ (no such transition in MVP:
                    ├──(sweep / timeout)──► expired   │   payment can't resurrect —
                    │                                │   see §7.5)
                    │                                │
                    ├──(cancel before pay)──► cancelled_no_refund
                    │                                │
                    └──(sweep races payment)──      │
                                                    ├──(cancel)──► cancelled ──(refund required)──► refund_pending ──► refunded
                                                                        │                                      │
                                                                        └──(refund not required)──► (terminal) └──(gateway failed)──► refund_pending (stays)
```

**Terminal states:** `expired`, `cancelled_no_refund`, `completed`, `refunded`. **No transition out of a terminal state** — enforced as a service guard, verified by reconciliation (§8).

**Full transition table (the legal-move matrix used by the service guard):**

| From \ To | confirmed | expired | cancelled_no_refund | cancelled | refund_pending | refunded | departed | completed |
|---|---|---|---|---|---|---|---|---|
| `pending_payment` | ✅ payment validated | ✅ sweep/timeout | ✅ user cancels hold | ❌ | ❌ | ❌ | ❌ | ❌ |
| `confirmed` | — | ❌ | ❌ | ✅ cancellation | ❌ | ❌ | ✅ departure | ❌ |
| `cancelled` | ❌ | ❌ | — | — | ✅ refund required | ✅ zero-refund edge | ❌ | ❌ |
| `refund_pending` | ❌ | ❌ | ❌ | ❌ | — | ✅ gateway completed | ❌ | ❌ |
| `refunded` | ❌ | ❌ | ❌ | ❌ | ❌ | — | ❌ | ❌ |
| `departed` | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | — | ✅ journey end |
| `expired` / `cancelled_no_refund` / `completed` | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | — |

---

## 2. Materialising inventory (lazy creation)

Inventory rows are created **on first need** — when a schedule × date × class is first searched or booked — not pre-generated for all future dates.

| Aspect | Design |
|---|---|
| Trigger | Search returning the schedule for that date, or a booking attempt for it |
| Operation | **Idempotent upsert**: filter on the natural key `(scheduleId, serviceDate, classCode)`; if no match, insert `{ capacity, remaining: capacity, held: 0, consumed: 0 }` |
| Concurrent creators | Two concurrent upserts on the unique key (U5) → **exactly one document**; the loser's insert fails on the unique index and it re-reads the winner's document |
| `capacity` source | `schedules.classes[].capacity` **copied at creation**; immutable afterwards (DB-03 §5) |
| Past dates | Never materialised; the guard `serviceDate ≥ today (Asia/Dhaka)` rejects them |
| Beyond horizon | `serviceDate > today + bookingHorizonDays` (settings) rejected — no row created |
| Deletion | None. Rows for departed dates become historical (read-only for reports); archived after retention per OQ-23 |

**Capacity edits after materialisation:** a later change to `schedules.classes[].capacity` affects **future materialisations only**. Changing capacity of a date already on sale would require a deliberate operational adjustment (add/release `remaining` with an audit entry) — **not an MVP operation**; flagged in §9.

---

## 3. The five atomic operations

All five are **single-document** conditional updates (ADR-004). Each specifies *guard* (filter) and *mutation* (update) — the database applies them atomically; a concurrent operation whose guard no longer holds simply matches zero documents and fails cleanly.

### 3.1 HOLD — reserve seats for a pending booking

Performed by the bookings module **before** the payment record is created (hold-first ordering, ARCH-05 §4).

| | |
|---|---|
| **Target** | `seat_inventories` (one document — the natural key) |
| **Guard (filter)** | `{ scheduleId, serviceDate, classCode, remaining: { $gte: q } }` where q = seatCount |
| **Mutation** | `{ $inc: { remaining: −q, held: +q }, $set: { updatedAt: now } }` |
| **Success** | Matched count = 1 → proceed to create `bookings` (status `pending_payment`, `expiresAt = now + paymentWindowMinutes`) and `payments` (status `initiated`) |
| **Failure** | Matched count = 0 → **no seats held**; return "insufficient availability" (FR-AV-06); no booking document is written |
| **Race lost** | Another hold consumed the last seats between read and update — the guard sees `remaining < q` and refuses. **No oversell is possible** because the check and the decrement are the same operation (DB-02) |

**Booking-document failure after a successful hold (crash window):** the hold exists but no `bookings` document references it. This is the one intentional orphan, handled by §5 (hold-without-booking reaper) — it is *safe* (never oversells; only under-sells until reaped) and *bounded* (reaper runs on the same schedule as the expiry sweep).

### 3.2 CONFIRM — payment validated, seats become sold

| | |
|---|---|
| **Target** | `seat_inventories` **and then** `bookings` — two operations, strictly ordered (ARCH-05 §5) |
| **Step 1 — booking state** | Guard: `{ _id: bookingId, status: "pending_payment" }` · Mutation: `{ $set: { status: "confirmed", confirmedAt: now, "paymentId": paymentObjectId, updatedAt: now } }` |
| **Step 1 outcome** | Matched = 1 → proceed to Step 2. Matched = 0 → **someone else already transitioned this booking** (expiry sweep, or a duplicate callback — §7.4) → abort; compensation per §7.4 |
| **Step 2 — counters** | Guard: `{ scheduleId, serviceDate, classCode, held: { $gte: q } }` · Mutation: `{ $inc: { held: −q, consumed: +q } }` |
| **Step 2 outcome** | Matched = 1 → done. Matched = 0 → **invariant breach** (held < q for a confirmed booking) → log critical, run reconciliation (§8); booking remains confirmed and seats are reported correctly once repaired |

**Why booking-first, counters-second:** the booking's transition is the *decision*; the counters are the *consequence*. If the process dies between the two, reconciliation detects `confirmed` bookings whose seats are still in `held` and repairs counters (§8.3). The reverse order could confirm seats for a booking that then fails to transition — a *user-visible wrong answer* (booking not confirmed but seats gone). Booking-first makes the failure mode *internally inconsistent but user-correct*: worst case the passenger is asked to retry and the sweep/reaper resolves the hold.

**Exactly-once (DB-04):** the guard `status: "pending_payment"` means the transition can succeed **exactly once** no matter how many callbacks/duplicates arrive.

### 3.3 RELEASE — give held seats back (pre-payment cancellation)

| | |
|---|---|
| **Target** | `seat_inventories` |
| **Guard** | `{ scheduleId, serviceDate, classCode, held: { $gte: q } }` |
| **Mutation** | `{ $inc: { remaining: +q, held: −q } }` |
| **Triggered by** | Passenger cancels a `pending_payment` booking (→ `cancelled_no_refund`), or payment failed terminal (→ booking `expired`) |
| **Ordering** | Booking status transitions **first**, then counters (same reasoning as §3.2: the decision is authoritative) |

### 3.4 EXPIRE — the sweep releases abandoned holds

Runs on the in-process scheduler every 60 s (ADR-005).

| | |
|---|---|
| **Query** | `bookings` where `{ status: "pending_payment", expiresAt: { $lte: now } }` (index I7) — **batched, bounded** (e.g. 100/run) |
| **Per booking — step 1** | Guard: `{ _id, status: "pending_payment", expiresAt: { $lte: now } }` · Mutation: `{ $set: { status: "expired", updatedAt: now }, $unset: { expiresAt: "" } }` |
| **Step 1 outcome** | Matched = 1 → we own this expiry → do step 2. Matched = 0 → **another actor already moved it** (payment callback confirmed it, or a prior sweep iteration) → **skip; do not touch inventory** |
| **Per booking — step 2** | Release the held seats: guard `{ scheduleId, serviceDate, classCode, held: { $gte: q } }`, `$inc: { remaining: +q, held: −q }` |

**Re-run safety (DB-05):** the expiry is *idempotent by guard* — re-running the sweep never double-releases, because the second run finds `status ≠ pending_payment` and stops at step 1. Even if step 2 was interrupted after step 1, the next run **cannot** complete step 1 (status already `expired`) — so a repair path is needed: the **reconciliation job** (§8.3) detects `expired` bookings whose inventory was never released and releases them then. This is the documented self-healing path for the interrupted-expiry window.

**Sweep does not touch payments** — payment records are reconciled separately (DB-07 §7); the gateway may still deliver a late success for an expired booking (§7.5).

### 3.5 CONSUME-RELEASE — cancellation of a confirmed booking

| | |
|---|---|
| **Target** | `bookings` first (embed cancellation + status in one update), then `seat_inventories` |
| **Booking step** | Guard: `{ _id, status: "confirmed" }` · Mutation: `$set: { status: "cancelled", cancellation: { cancelledAt, cancelledBy, reason, source, policy: {...snapshot} }, updatedAt }` — **status and cancellation record written in one atomic update** (NFR-DC-05, DB-01 §3) |
| **Counter step** | Guard: `{ scheduleId, serviceDate, classCode, consumed: { $gte: q } }` · Mutation: `{ $inc: { consumed: −q, remaining: +q } }` |
| **If cancelled booking later refunds** | `refund_pending → refunded` does **not** move counters again — seats were returned at cancellation; refund is money only |

---

## 4. Operation matrix (summary)

| Op | Target | Guard essence | Mutation essence | Failure means |
|---|---|---|---|---|
| Materialise | inventory | natural key absent | insert full counters | duplicate → unique key wins, re-read |
| **Hold** | inventory | `remaining ≥ q` | `remaining −q, held +q` | sold out — no booking written |
| Create booking | bookings | none (insert) | new doc `pending_payment` | duplicate ref → regenerate |
| **Confirm** (booking) | bookings | `status = pending_payment` | → `confirmed` | already transitioned — abort compensation |
| **Confirm** (counters) | inventory | `held ≥ q` | `held −q, consumed +q` | invariant breach → reconcile |
| **Release** | inventory | `held ≥ q` | `held −q, remaining +q` | invariant breach → reconcile |
| **Expire** (booking) | bookings | `pending_payment` ∧ due | → `expired` | already moved — skip |
| **Expire** (counters) | inventory | `held ≥ q` | `held −q, remaining +q` | interrupted → reconcile releases |
| **Cancel** (booking) | bookings | `status = confirmed` | → `cancelled` + embedded record | already moved — abort |
| **Cancel** (counters) | inventory | `consumed ≥ q` | `consumed −q, remaining +q` | invariant breach → reconcile |

**Every failure is one of exactly three things:** (a) *safe refusal* (guard correctly rejected a race), (b) *skip* (another actor already did it — idempotence), or (c) *invariant breach → reconciliation*. There is no fourth outcome that silently corrupts data.

---

## 5. Crash windows and self-healing

| # | Crash window | State left behind | Healing |
|---|---|---|---|
| W1 | After inventory HOLD, before booking insert | Held seats with **no booking** | **Hold-without-booking reaper** (§5.1) |
| W2 | After booking `confirmed`, before counter move | Booking confirmed; seats still `held` | Reconciliation §8.3 moves `held → consumed` |
| W3 | After expiry step 1, before step 2 | Booking `expired`; seats still `held` | Reconciliation §8.3 releases them |
| W4 | After cancel booking-step, before counter-step | Booking `cancelled`; seats still `consumed` | Reconciliation §8.3 returns them to `remaining` |
| W5 | Payment validated at gateway, app down | Gateway holds money; booking still `pending_payment` until sweep or IPN replay | IPN/transaction-query replay on startup (ARCH-04 §5) + sweep will expire if truly unpaid; mismatch queue for manual resolution (DB-07 §7) |

### 5.1 Hold-without-booking reaper

A hold with no booking document can arise only from W1. Detection: the reaper is **not** a query for orphaned inventory (inventory has no booking pointer by design). Instead:

| Aspect | Design |
|---|---|
| Prevention first | The booking insert happens immediately after the hold in the same request path; W1 is a process crash in a sub-second window |
| Detection | Reconciliation compares `held` totals per inventory row against the sum of `seatCount` of `pending_payment` bookings for that (schedule, date, class) — a **mismatch** flags suspected orphan holds (§8.2) |
| Resolution | Manual in MVP (the number is tiny and visible in the exception report); automated reaping is a Phase 2 hardening item if the mismatch ever recurs at volume |
| Why not automatic | Automatically releasing "unmatched" holds risks releasing a hold whose booking insert is merely *in flight* on another process — a false positive would oversell. **Conservative by design** (ARCH-05 §4: never release what might be live) |

---

## 6. Reservation expiry (end-to-end data view)

| Step | Data action | Actor |
|---|---|---|
| 1 | Booking created with `expiresAt = now + settings.paymentWindowMinutes` (assumed 15 — OQ-09) | bookings module |
| 2 | Seats moved `remaining → held` (hold, §3.1) | inventory module |
| 3 | Payment attempt created; user redirected to hosted checkout | payments module |
| 4 | Sweep finds `expiresAt ≤ now` ∧ `pending_payment` → transition + release (§3.4) | scheduler (ADR-005) |
| 5 | Notification `booking_expired` written (FR-NT-01) | notifications consumer |
| 6 | Late gateway success for an expired booking → **compensation path** §7.5 | payments module |

**Window length** lives in `settings.paymentWindowMinutes` — policy is data (NFR-MNT-02), changeable without deployment (OQ-09).

**Clock policy:** all expiry comparisons use UTC BSON dates (DB-01 §4); the sweep compares `expiresAt` to server UTC now. `serviceDate` (Asia/Dhaka string) is never used for expiry arithmetic — expiry is an *instant*, not a business day.

---

## 7. Concurrency scenarios (worked through)

### 7.1 Two passengers, one last seat

```
T1: Passenger A hold q=1 → guard remaining(1) ≥ 1 ✓ → remaining=0, held=1
T2: Passenger B hold q=1 → guard remaining(0) ≥ 1 ✗ → refused
```
**Outcome:** B gets "no availability". No booking document for B. *Oversell impossible: the guard and the decrement are one operation.*

### 7.2 Same passenger, two tabs, double submit

```
T1: hold q=1 ✓ → booking RB-AAAA created (pending) → payment attempt PY-1 initiated
T2: hold q=1 ✓ → booking RB-BBBB created (pending) → payment attempt PY-2 initiated
```
**Outcome:** two holds, two bookings — the *user* now holds 2 seats with 2 payment sessions. This is **correct inventory behaviour** (each hold is real) and is handled at the payment layer: only the attempt the user actually pays for confirms; the other expires via sweep and releases (FR-BK-09: one active payment attempt per booking — a per-booking guard, not a global one). Idempotency key (DB-07 §4) prevents *double-charging one booking*, not two bookings.

### 7.3 Payment callback races the expiry sweep

```
T1 (sweep):  booking guard {status: pending_payment, expiresAt ≤ now} → matched → status=expired
T2 (callback): booking guard {status: pending_payment} → matched 0 → abort confirm
```
or the reverse order:
```
T2 first: status → confirmed (guard matched)
T1: guard {status: pending_payment} → matched 0 → sweep skips; counters untouched
```
**Outcome:** exactly one actor wins; the loser aborts without touching inventory. **No double-release, no lost confirmation** (DB-04, DB-05).

### 7.4 Duplicate validation callbacks (same valId twice)

```
T1: payments guard {paymentRef, status ∈ {initiated, session_active}} → matched → validated; booking → confirmed
T2: same payment guard → matched 0 (status already validated) → abort
```
Additionally: unique partial index on `gateway.valId` (U8) makes a second *insert* of the same validation impossible. **Confirmation is exactly-once.**

### 7.5 Late success after expiry (money taken, booking expired)

```
State: booking expired, seats released; gateway later reports SUCCESS for that tran_id.
```
**Resolution path (data actions):**
1. Payment record: `failed/expired → pending_reported` (or directly to a mismatch state) with `mismatchReason: "gateway_success_after_expiry"` — **never auto-confirm** (the seats may be sold to someone else).
2. Exception queue entry (FR-DB-04) for Admin: choose *refund the money* (normal refund flow) or *manually reinstate* (Phase 2 feature — not in MVP; MVP resolves by refund).
3. Audit log entry with correlation id (NFR-ERR-04).
**Never:** silently confirm an expired booking — that *would* oversell (seats already re-released).

### 7.6 Two inventory rows created concurrently (materialisation race)

Unique index U5 on `(scheduleId, serviceDate, classCode)` → one insert wins; loser matches 0 on its upsert's insert branch and re-reads. **Counters can never split across duplicate rows** (which would make the invariant unenforceable).

### 7.7 Admin pauses a schedule while seats are being booked

`status: paused` blocks *new* booking creation at the service guard (FR-SC-04). In-flight holds/confirmations for already-created bookings complete normally — **existing bookings are untouched** (FR-SC-04 explicitly: paused = no new bookings, existing intact).

### 7.8 Concurrent cancellation and payment confirmation of the same booking

```
T1 (cancel):  guard {status: confirmed} ... (booking not yet confirmed — status pending) → matched 0 → refused (cannot cancel a pending booking via this path; use pending-cancel path)
T2 (payment): guard {status: pending_payment} → confirmed
```
If both target a `confirmed` booking (cancel vs. departure marking): both guards read the same status; the first wins, the second's guard fails (`confirmed` is the only source state for both). **Departure marking** (`confirmed → departed`) uses the same guard pattern.

---

## 8. Reconciliation (the safety net)

Runs daily (and on demand from the Admin exception dashboard). Every check is a **read-only comparison**; repairs are the atomic operations of §3 re-applied under guards — repairs can never make things worse.

### 8.1 Invariant check (per inventory row)

| Check | Expected | If violated |
|---|---|---|
| `capacity = remaining + held + consumed` | exact | Log critical; derive the missing bucket from booking sums (§8.2) and repair via guarded `$inc` |
| counters ≥ 0 | always (guards prevent) | Critical log — indicates a bug in an operation not using guards |

### 8.2 Counter ↔ booking cross-check (per schedule × date × class)

| Bucket | Should equal | Source |
|---|---|---|
| `held` | Σ `seatCount` of bookings with `status: pending_payment` for that key | `bookings` query (index I9) |
| `consumed` | Σ `seatCount` of bookings with `status ∈ {confirmed, departed, completed}` | same |
| `remaining` | `capacity − held − consumed` | derived |

**Mismatches** are classified: (a) in-flight window (booking created < 60 s ago — ignore), (b) crash window W2–W4 (repair with the operation of §4), (c) orphan hold W1 (§5.1 — manual), (d) unknown (critical, investigate).

### 8.3 Booking ↔ payment ↔ refund cross-check

| Check | Source of truth | Mirror checked |
|---|---|---|
| Each `confirmed` booking has exactly one `validated` payment with `amount = pricing.total` | `payments` | `bookings` (mismatch → exception queue, AC-PY-08) |
| Each `validated` payment belongs to a booking not in `pending_payment`/`expired` (except the W5 window, time-bounded) | `bookings` | `payments` |
| Each `refunded` booking has a `completed` refund ≤ payment amount | `refunds` | `bookings` |
| Each `completed` refund has `processedAt` and gateway reference | `refunds` | gateway `refundQuery` (periodic, DB-07 §7) |

---

## 9. Transactions: why not, and what would change

| Question | Answer |
|---|---|
| Are multi-document transactions used? | **No** in the MVP design (ADR-004, AD-OPEN-3) |
| Why not? | The two writes that must "agree" (booking state + counters) are **ordered with guards** such that every crash window is detectable and repairable (§5). Transactions would add replica-set operational requirements, latency, and a false sense of safety while the *real* races (payment vs. sweep, duplicate callbacks) are **cross-service timing** problems transactions don't solve — the guards do |
| Where would a transaction help? | Making §3.2 Steps 1+2 (or §3.5's two steps) a single all-or-nothing unit, eliminating windows W2–W4 *without* reconciliation |
| What adopting them requires | Replica set (even single-node), transaction-aware retries with the same guards (guards stay — they also handle gateway-level races), and session pinning in Mongoose — **revisit at M8** if reconciliation shows W2–W4 repair frequency above expectation (decision gate in PLAN-04) |
| Interim guarantee | Ordering + guards + sweep + reconciliation = **no oversell, no lost payment, no double refund**; at worst a transient internal mismatch that is detected and repaired within a day (NFR-DC-07 met by design, not by hope) |

---

## 10. Concurrency guarantees checklist (traceability)

| Guarantee | Source | Where |
|---|---|---|
| No overselling | DB-01/DB-02, ADR-004/011 | §3.1 guard; U5; §7.1 |
| Atomic check-and-consume | DB-02 | §3.1 (one update) |
| Time-bounded holds, no orphaned holds | DB-03 | §3.4, §5.1, §6 |
| Exactly-once confirmation | DB-04 | §3.2 guard; §7.3/7.4 |
| Safe expiry re-run | DB-05 | §3.4 step-1 guard; §8.3 |
| Explicit state machine | NFR-DC-02 | §1.2 matrix |
| No duplicate payment charge | FR-BK-09, AC-PY-07 | DB-07 §4 (per-booking attempt guard + U7/U8) |
| Reconciliation detects drift | NFR-DC-06 | §8 |
| Immutable history | NFR-DC-08 | counters never rewritten; bookings never deleted |

---

*End of DB-06. Next: `payment-data-design.md`.*
