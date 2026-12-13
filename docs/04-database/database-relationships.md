# Database Relationships — Railway Booking System

| Field | Value |
|---|---|
| Document ID | DB-04 |
| Version | 0.1 |
| Status | Draft — for design review |
| Date | 2026-12-13 |
| Sources | DB-01…DB-03 · ARCH-02 (no cross-module model access), ARCH-05 |

---

## 1. Relationship inventory

| # | Relationship | Type | Storage mechanism | Why this mechanism |
|---|---|---|---|---|
| R1 | users → bookings | 1 : M | Reference (`bookings.userId`) | Unbounded; bookings queried by owner (history) and by user (support) |
| R2 | users → sessions | 1 : M | Reference (`sessions.userId`) | Lifecycle tied to auth; cleaned by TTL |
| R3 | users → notifications | 1 : M | Reference | Unbounded; queried as a feed |
| R4 | users → audit_logs (actor) | 1 : M | **Soft reference** + snapshot fields | Audit must survive account renames/deactivation |
| R5 | users → trains (operator) | 1 : M | Reference (`trains.operatorId`), *conditional OQ-02* | Optional scope; not needed if OQ-02 = shared inventory |
| R6 | trains → schedules | 1 : M | Reference (`schedules.trainId`) | One train, many schedules; schedule edits must not fork train data |
| R7 | stations → schedules (origin/destination/stops) | 1 : M | Reference (`originStationId`, `destinationStationId`) | Stations are shared master data edited centrally (FR-ST-02) |
| R8 | schedules → seat_inventories | 1 : M | Reference (`scheduleId`) + natural key `(scheduleId, serviceDate, classCode)` | Unbounded by date; **the join is also the atomic-op key** |
| R9 | schedules → bookings | 1 : M | Reference (`journey.scheduleId`) **+ embedded snapshot** | Reference for operations; snapshot for history (P6) |
| R10 | bookings → travellers | 1 : M | **Embedded** (`travellers[]`) | Bounded (≤6), owned, read only with booking (DB-02 §6) |
| R11 | bookings → cancellation | 1 : 1 | **Embedded** (`cancellation`) | Terminal, read with booking, atomic transition (DB-01 §3) |
| R12 | bookings → payments | 1 : M | Reference (`payments.bookingId`) | Attempts are independent records with own lifecycle |
| R13 | bookings → refunds | 1 : 1 (MVP) | Reference (`refunds.bookingId`, unique) | Independent multi-day lifecycle (DB-02 §8) |
| R14 | payments → refunds | 1 : 0..1 | Reference (`refunds.paymentId`) | Refund executes against the validated payment (bank_tran_id) |
| R15 | bookings → notifications | 1 : M | **Denormalised** `data.bookingRef` (display only) | Notifications must not constrain booking retention |

### 1.1 Embedding summary (the five embeds)

| Embedded document | Parent | Cardinality bound | Rationale |
|---|---|---|---|
| `users.profile` | users | 1 : 1 small | Read with account; no independent queries |
| `schedules.classes[]` | schedules | ≤ ~10 | Property of the run; read with schedule in every search |
| `schedules.stops[]` *(conditional OQ-04)* | schedules | ≤ ~20 | Same; bounded by geography |
| `bookings.travellers[]` | bookings | ≤ `maxSeatsPerBooking` (6) | Owned, immutable after confirmation |
| `bookings.journey` (+ `cancellation`) | bookings | 1 : 1 | Snapshot for history; cancellation atomic with transition |

**Everything else is referenced** — because it has an independent lifecycle, is queried without its parent, or is unbounded.

## 2. Consistency rules for references

MongoDB has no foreign keys, so referential consistency is by design (NFR-DC-07):

| Rule | Mechanism |
|---|---|
| References only point to existing, active documents | Service validates at write time (e.g. schedule creation checks train + stations exist and are active) |
| **Referenced documents are never hard-deleted** | Deactivate instead: trains/stations → `status: inactive`; schedules → `archived`; users → `deactivated` (FR-TR-04, FR-ST-03, FR-PM-04) |
| Orphan tolerance | Only `notifications.data.bookingRef` (display) and `audit_logs` soft references may outlive their target — by design |
| Cross-document consistency without transactions | Ordering (hold-then-book) + self-healing (expiry sweep) + reconciliation (DB-06 §9, DB-07 §7) |
| No cross-module model access | Each module reads others' collections only through its public service interface (ARCH-02 §2.1) — the ER diagram describes *data*, not permission to query freely |

## 3. Query traversal patterns

How the application actually walks these relationships (joins are application-level, never `$lookup` in MVP):

| Use case | Traversal | Notes |
|---|---|---|
| Search results | `schedules` (origin+destination+days) → bulk-read `seat_inventories` by `scheduleId[]` → display snapshot fields | Two round trips, both indexed; **no** station/train joins needed if schedule carries display fields for search (station codes/names read from a cached station list) |
| Booking creation | `bookings` (snapshot from schedule read) → conditional update `seat_inventories` | Hold-first ordering (DB-06 §5) |
| Passenger history | `bookings` by `userId` sorted `createdAt` desc | Single collection read — no joins |
| Ticket view | `bookings` by `bookingRef` → render embedded snapshot + travellers | **One document read** produces the entire ticket (why there is no tickets collection) |
| Payment callback | `payments` by `paymentRef` (= gateway `tran_id`) → `bookings` by `bookingId` | Two indexed lookups |
| Occupancy report | `seat_inventories` by `scheduleId` + date range | Counters only — never aggregates bookings |
| Admin dashboard KPIs | Count `bookings` by status/date; sum `payments` by status/date; count `refunds` by status | Indexed aggregations over bounded date windows |
| Refund queue | `refunds` by `status` | Partial index (DB-05) |
| Expiry sweep | `bookings` by `status: pending_payment` + `expiresAt ≤ now` | Compound index (DB-05) |
| Support: find payment by PNR | `bookings` by `bookingRef` → `payments` by `bookingId` | |

## 4. ER diagram

```mermaid
erDiagram
    USERS ||--o{ BOOKINGS : "owns (passenger)"
    USERS ||--o{ SESSIONS : "has"
    USERS ||--o{ NOTIFICATIONS : "receives"
    USERS ||--o{ AUDIT_LOGS : "acts (actor)"
    USERS ||--o{ TRAINS : "operates (OQ-02)"
    USERS ||--o{ SCHEDULES : "scopes (OQ-02)"

    TRAINS ||--o{ SCHEDULES : "runs"
    STATIONS ||--o{ SCHEDULES : "origin / destination / stops"
    SCHEDULES ||--o{ SEAT_INVENTORIES : "materialises per date+class"
    SCHEDULES ||--o{ BOOKINGS : "sells (snapshot + ref)"

    BOOKINGS ||--o{ PAYMENTS : "attempts (1 validated)"
    BOOKINGS ||--|| REFUNDS : "refunded once (MVP)"
    PAYMENTS ||--o| REFUNDS : "executes against"

    BOOKINGS {
        string bookingRef PK
        objectId userId FK
        string status
        number seatCount
        object journey "embedded snapshot"
        array travellers "embedded"
        object cancellation "embedded"
        date expiresAt
    }
    PAYMENTS {
        string paymentRef PK "sent as gateway tran_id"
        objectId bookingId FK
        number amount
        string status
        object gateway "refs only"
    }
    SEAT_INVENTORIES {
        objectId scheduleId PK "natural key part"
        string serviceDate PK "natural key part"
        string classCode PK "natural key part"
        number capacity
        number remaining
        number held
        number consumed
    }
    SCHEDULES {
        objectId trainId FK
        objectId originStationId FK
        objectId destinationStationId FK
        array operatingDays
        array classes "capacity+fare embedded"
        string status
    }
    REFUNDS {
        string refundRef PK
        objectId bookingId FK "unique"
        objectId paymentId FK
        number amount
        string status
    }
    USERS {
        string role "passenger|operator|admin"
        string email "unique"
        string passwordHash "select:false"
        string status
    }
    TRAINS {
        string number "unique"
        string name
        objectId operatorId "OQ-02"
        string status
    }
    STATIONS {
        string code "unique"
        string name
        string city
        string status
    }
    SESSIONS {
        string tokenHash "unique"
        objectId userId FK
        date expiresAt "TTL"
    }
    NOTIFICATIONS {
        objectId userId FK
        string type
        date readAt "null=unread"
    }
    AUDIT_LOGS {
        objectId actorId "soft ref"
        string action
        string entityType
        date createdAt "append-only"
    }
```

*(Relationship labels containing open questions — OQ-02 — reflect conditional scope: if OQ-02 = shared inventory, those two relationships do not exist.)*

## 5. Denormalisation register

Every copied field is deliberate; each has a owner and a consistency story.

| Denormalised data | Source of truth | Why copied | Consistency handling |
|---|---|---|---|
| `bookings.journey.*` (train/station names, times, fare) | `schedules` / `trains` / `stations` at purchase time | History must not change when master data changes (FR-SC-03, AC-TK-02) | **Never synced** — it is a snapshot by definition |
| `payments.bookingRef` | `bookings.bookingRef` | Support lookup without a join; survives booking cleanup | Written once at creation |
| `bookings.classCode` + inventory key | `schedules.classes[]` | Needed for the atomic key without joins | Written once |
| `seat_inventories.capacity` | `schedules.classes[].capacity` at materialisation | Later fare/capacity edits must not change in-flight dates | Immutable after creation |
| `refunds.policy` snapshot | `settings.cancellationPolicy` at cancellation time | The terms shown to the user at cancellation must not drift (AC-CN-02) | Written once |
| `audit_logs.actor.{role,name}` | `users` | "Who did it" must stay true after renames/role changes | Never synced |
| `notifications.data.bookingRef` | `bookings` | Feed rendering without joins | Display only; no hard constraint |
| `schedules` display fields for search (station names via code) | `stations` | Avoid N+1 joins on search | Station list is small — loaded once per request or cached ≤ 2 s (NFR-DC-10) |

**Rule:** denormalisation is allowed only when the copy is *written once* or *never synced*. Anything requiring ongoing sync must be a reference instead — otherwise NFR-DC-06 reconciliation becomes impossible.

## 6. What would change the model

| Trigger | Change |
|---|---|
| OQ-04 = intermediate stops | `schedules.stops[]` (already reserved); possibly per-leg fares inside `classes[]` |
| OQ-02 = per-operator fleet | `operatorId` on trains/schedules + scope filters on every list query (no structural change) |
| OQ-21 = partial cancellation | Un-embed cancellation → `cancellation_records[]` in booking or a collection; refund per segment |
| OQ-12 = seat map | Phase 2: coach layout collection (FR-TR-06) + `travellers[].seatNumber` required |
| OQ-06 = dynamic pricing | Fare versioning on schedules or a `fare_rules` collection (F-27) |
| OQ-16 = email/SMS | `notifications` gains delivery-attempt subdocs; no new collection required for MVP scope |

---

*End of DB-04. Next: `indexing-strategy.md`.*
