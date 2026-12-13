# Collection Design — Railway Booking System

| Field | Value |
|---|---|
| Document ID | DB-02 |
| Version | 0.1 |
| Status | Draft — for design review |
| Date | 2026-12-13 |
| Sources | REQ-01…REQ-07 · ARCH-02 (module ownership), ARCH-05 (booking), ARCH-04 (payments) · DB-01 (conventions) |

> This document explains **why each collection exists, what lives inside it, and what is embedded vs. referenced**. Field-by-field specifications are in [schema-specifications.md](./schema-specifications.md).

---

## 1. Embed vs. reference framework

| Criterion | Embed | Reference |
|---|---|---|
| Read together with the parent? | Always → embed | Separately queried → reference |
| Independent lifecycle / status? | No → embed | Yes → reference |
| Queried without the parent? | No → embed | Yes → reference |
| Unbounded growth? | Must be bounded (travellers ≤ 6) | Unbounded → reference |
| History must survive parent edits? | Snapshot value → embed | Current state only → reference |

## 2. `users`

| Aspect | Design |
|---|---|
| Purpose | Every account in the system: passenger, operator, admin |
| Module | auth / accounts |
| Lifecycle | Created (self-register or Admin-provisioned) → active → deactivated (never deleted — bookings reference it) |
| Cardinality | 1 : M bookings, sessions, notifications, audit entries |
| Embeds | `profile` (dateOfBirth, gender — optional, small, always read with the account) |
| References out | `createdBy` → `users` (staff accounts only) |
| Deletion policy | **Deactivate only** (FR-PM-04, OQ-17). Account deletion is not an MVP operation |

**Key decisions**

- **One collection for three roles.** A single authentication path, one session model, one profile — role is an enum. Splitting into `passengers`/`operators`/`admins` would triple auth logic for zero gain (rejected in DB-01 §3).
- **Role is read live from this collection on every request** — never copied into the session — so a role change applies on the next request (AUTH-09, REQ-02 §7).
- `passwordHash` is `select: false` — it can never be returned by a query that does not explicitly ask for it.

## 3. `stations` and `trains`

Both are **master data** with identical structural rules.

| Aspect | Stations | Trains |
|---|---|---|
| Module | stations | trains |
| Own rules | Unique `code`; deactivate-not-delete when referenced (FR-ST-02/03) | Unique `number`; deactivate-not-delete when referenced (FR-TR-03/04) |
| Embeds | none | none |
| References out | none | `operatorId` → `users` *(optional, pending OQ-02 Option A)* |
| Lifecycle | active → inactive (inactive excluded from new searches) | active → inactive |
| Deletion policy | Never hard-deleted once referenced (DB-01 P4) | Same |

**Key decision:** these are referenced *from* schedules, never embedded — one station serves many schedules and must be editable in one place. Display names are **snapshotted into bookings** where history matters (P6), so editing a station name does not rewrite issued tickets.

## 4. `schedules`

| Aspect | Design |
|---|---|
| Purpose | The sellable unit: which train runs which route on which days, at what times, in which classes at what fares |
| Module | schedules |
| Lifecycle | active ⇄ paused → archived (never hard-deleted while referenced) |
| Cardinality | M : 1 trains, M : 1 origin station, M : 1 destination station; 1 : M seat_inventories, bookings |
| Embeds | `classes[]` — `{ code, name, capacity, fare }` |
| Embeds (conditional) | `stops[]` — **only if OQ-04 approves intermediate stops** (field reserved, not created) |
| References out | `trainId`, `originStationId`, `destinationStationId`, `operatorId` *(pending OQ-02)* |

**Why `classes[]` is embedded, not referenced**

Classes and fares are *properties of this schedule's run*: they are created with it, edited with it, read with it in every search result, and have no independent identity anywhere in the system. A `classes` collection would be a 1:M child with no standalone queries — pure join overhead. Capacity and fare per class live here and are **copied** into `seat_inventories` when a date is materialised (DB-06 §2), so a later fare edit does not alter inventory already in sale.

**Why route data is embedded (and no `routes` collection)**

Origin/destination are two fields; stops (if approved) are a small bounded array of `{ stationId, arrival, departure, sequence }`. All are read only through the schedule. See DB-01 §3 for the full rejection rationale.

**Scheduling model:** a schedule is a *recurring weekly pattern* (`operatingDays` + wall-clock times). Seasonal calendars and exceptions are Phase 2 (FR-SC-09) — no `validFrom/validTo` in MVP, which keeps "edit future instances" (FR-SC-03) as an operation on the pattern itself.

## 5. `seat_inventories`

| Aspect | Design |
|---|---|
| Purpose | **The capacity authority.** One document per (schedule, service date, class) holding `capacity`, `remaining`, `held`, `consumed` |
| Module | inventory (sole writer — no other module touches this collection) |
| Natural key | `(scheduleId, serviceDate, classCode)` — unique index doubles as the atomic-op target |
| Cardinality | M : 1 schedules |
| References out | `scheduleId` → `schedules` |
| Embeds | none — deliberately flat, because **the whole invariant must fit in one document** (ADR-004/011) |
| Lifecycle | Created lazily on first availability need (or by a scheduled materialiser) → counters move with bookings → never deleted while the date is in range |
| Deletion policy | Rows for past dates may be archived after retention; never mutated after departure |

**Key decisions**

- **Flat counters, not embedded bookings.** Booking documents are unbounded; embedding them would break single-document atomicity guarantees as the array grows.
- **Three counters + capacity** rather than a single `remaining`: `held` and `consumed` are needed for occupancy reporting (UC-O05) and for reconciliation (invariant `capacity = remaining + held + consumed`). Availability itself reads only `remaining`, which makes the consume guard a simple field comparison (DB-06 §4).
- **Lazily materialised:** inventory rows exist only for dates that are actually searched/booked — not pre-generated for all future dates (avoids a write storm and unbounded growth).

## 6. `bookings`

| Aspect | Design |
|---|---|
| Purpose | The transaction record: who travels, what journey, in what state, with what money |
| Module | bookings |
| Lifecycle | pending_payment → confirmed → (expired / cancelled / departed → completed) → refund states — full machine in DB-06 §3 |
| Cardinality | M : 1 users; 1 : M payments; 1 : 1 refund (MVP); 1 : 1 cancellation (embedded) |
| References out | `userId` → `users`, `journey.scheduleId` → `schedules` |
| Embeds | `journey` (snapshot), `travellers[]`, `contact`, `pricing`, `cancellation?` |

**Why `travellers[]` is embedded** — the four framework criteria all say embed:

1. *Read together:* always rendered with the booking and ticket (FR-PI-04).
2. *No independent lifecycle:* a traveller has no status of its own.
3. *Never queried alone:* no "find all travellers named X" requirement.
4. *Bounded:* ≤ `maxSeatsPerBooking` (OQ-20, assumed 6).

**Why `journey` is a snapshot (P6)** — the booking stores train number/name, station codes/names, date, times, and fare **as they were at purchase**. The `scheduleId` reference remains for operational queries (occupancy, operator scope), but history is never reconstructed by joining a schedule that may since have been edited (FR-SC-03, AC-TK-02, NFR-DC-08).

**Why `cancellation` is embedded** — 1:1, terminal, read only with the booking, and embedding makes the transition `confirmed → cancelled` *plus* its audit detail **one atomic update** (NFR-DC-05). Revisit only if OQ-21 approves partial cancellation (DB-01 §3).

## 7. `payments`

| Aspect | Design |
|---|---|
| Purpose | One document per **payment attempt** — the financial evidence and idempotency anchor |
| Module | payments (sole writer) |
| Cardinality | M : 1 bookings (a booking may have several attempts; exactly one becomes `validated`) |
| References out | `bookingId` → `bookings` |
| Embeds | `gateway` (references returned by the gateway), `validation` (verification outcome), `ipn` (delivery bookkeeping) |
| Lifecycle | initiated → session_active → validated / failed / cancelled / pending_reported → expired — see DB-07 §3 |
| Deletion policy | **Never deleted, never amount-edited** (P3) |

**Why one document per attempt, not per booking:** retries create new gateway sessions with new `tran_id`s (official guidance: *"use unique tran_id for each api call"*). One document per attempt keeps each gateway conversation self-contained and makes the reconciliation pair "one validated payment ↔ one confirmed booking" checkable. Full rationale and field policy in [payment-data-design.md](./payment-data-design.md).

## 8. `refunds`

| Aspect | Design |
|---|---|
| Purpose | Refund lifecycle independent of the booking: approval, gateway call, status polling, failure handling |
| Module | refunds |
| Cardinality | 1 : 1 bookings (MVP — whole-booking cancellation only, OQ-21); 1 : 1 payments (the payment being refunded) |
| References out | `bookingId`, `paymentId` |
| Embeds | `policy` snapshot (fee/refundable computed at cancellation time), `gateway` (refund API references) |
| Lifecycle | requested → approved → processing → completed / failed |
| Deletion policy | Never deleted; failures stay visible until manually resolved (FR-RF-07) |

**Why not embedded in the booking:** unlike cancellation, a refund has a **multi-step lifecycle spanning days**, its own approver, gateway API calls (`initiateRefund`, `refundQuery`), an exception queue (FR-DB-04), and independent failure/retry states. It is updated by a different actor at a different time than the booking — the framework says reference.

**Consistency with booking status:** booking states `refund_pending`/`refunded` (ARCH-05) mirror this record's status. `refunds` is authoritative for refund detail; the booking's state is what passengers see. Both are written in the same operation where possible and checked by reconciliation (DB-07 §7).

## 9. `sessions`

| Aspect | Design |
|---|---|
| Purpose | Server-side resolution of the auth cookie (ADR-003) |
| Module | auth |
| Cardinality | M : 1 users |
| References out | `userId` → `users` |
| Embeds | none |
| Lifecycle | Created at login → refreshed by activity → expires (TTL index cleans up) → deleted at logout |
| Key field | `tokenHash` — the raw cookie value is **never stored**, only its hash (a database leak must not yield usable sessions) |

**Design note:** `role` is deliberately **not** stored here — it is read from `users` per request so role changes apply immediately (AUTH-09).

## 10. `notifications`

| Aspect | Design |
|---|---|
| Purpose | In-app feed of material state changes with unread state (FR-NT-01) |
| Module | notifications |
| Cardinality | M : 1 users |
| References out | `userId` → `users`; optional `bookingRef` in `data` (display only, no hard reference — notifications must survive booking cleanup) |
| Embeds | `data` (small mixed payload: bookingRef, amounts) |
| Lifecycle | Created on event → read (`readAt` set) → retained; prunable after retention |
| Key decision | **Not derived on read.** Unread flags and event types (payment failed, expiry) are not recoverable from booking status alone, and a feed must be stable |

Email/SMS delivery (if OQ-16 approves) writes **delivery attempts** as additional fields/records here — the provider adapter is a Phase 2 concern (AD-OPEN-5).

## 11. `audit_logs`

| Aspect | Design |
|---|---|
| Purpose | Evidence of privileged actions (NFR-SEC-10) |
| Module | audit |
| Cardinality | M : 1 users (actor) |
| References out | `actor.userId` (soft reference — audit survives user changes) |
| Embeds | `before`/`after` snapshots (redacted), `correlationId` |
| Lifecycle | **Append-only.** No update path, no delete path (ADR-012) |
| Retention | ≥ 12 months (NFR-SEC-10); exact period pending OQ-23 — a TTL index may be added when legal guidance arrives |

**Key decision:** actor info is *denormalised* (`role`, `name` at time of action) because "who did it" must remain true even if the account is later renamed or deactivated.

## 12. `settings`

| Aspect | Design |
|---|---|
| Purpose | Business policy configuration editable by Admin (UC-A04, FR-AD-08) |
| Module | platform |
| Shape | **Singleton document** (`_id: "system"`) — one row, read on every policy evaluation |
| Contents | payment window, max seats per booking, booking horizon, cancellation tiers, currency, timezone |
| Key decision | Policies are **data, not code** (NFR-MNT-02) — changing a fee tier must not require a deployment. Values pending OQ-09/09a/20 are stored as documented assumptions |

## 13. Write-path ownership map

Only one module writes each collection — this is what keeps invariants single-sourced (NFR-DC-02).

| Collection | Sole writer | Everyone else |
|---|---|---|
| `users` | auth (self-register), accounts (Admin provisioning) | read |
| `stations` / `trains` / `schedules` | their modules | read |
| `seat_inventories` | **inventory** | read only |
| `bookings` | **bookings** (+ cancellations flow) | read |
| `payments` | **payments** | read |
| `refunds` | **refunds** | read |
| `sessions` | auth | read |
| `notifications` | notifications (event consumers) | read/mark-read |
| `audit_logs` | audit (any module calls it) | read |
| `settings` | platform (Admin) | read |

**Cross-module rule (ARCH-02 §2.1):** if `cancellations` needs seats released, it calls the **inventory service** — it never writes `seat_inventories` directly.

---

*End of DB-02. Next: `schema-specifications.md`.*
