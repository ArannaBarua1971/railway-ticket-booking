# Indexing Strategy — Railway Booking System

| Field | Value |
|---|---|
| Document ID | DB-05 |
| Version | 0.1 |
| Status | Draft — for design review |
| Date | 2026-12-13 |
| Sources | DB-01…DB-04 · REQ-04 (NFR-PERF-01/07, NFR-SEC-08) · PLAN-05 (M3/M8 tasks) |

---

## 1. Principles

1. **Every index must name the query it serves.** An index without a query is write overhead.
2. **Correctness indexes are non-negotiable** — the unique natural key on `seat_inventories` is part of the overselling defence (DB-06 §4), not an optimisation.
3. **Hot paths first:** search, availability, booking creation, history, expiry sweep, payment lookup.
4. **Bounded aggregation:** dashboard queries always filter a date window so they can use indexes (NFR-PERF-07).
5. **Write cost awareness:** bookings/payments/inventory are write-hot; avoid indexes they must update without serving a read (limit on `bookings`).
6. **Verified in M8:** query plans reviewed for full-collection scans (PLAN-05 task 8.3); index list diffed against this document before release.

**Not used in MVP:** MongoDB full-text search (search is exact origin/destination matching, not free text — FR-SE-01), geospatial indexes (no location queries in requirements), and `$lookup`-driven joins (application-level traversal, DB-04 §3).

---

## 2. Unique indexes (integrity constraints)

| # | Collection | Key | Purpose |
|---|---|---|---|
| U1 | `users` | `email` (1) | One account per email — registration guard (AC-AU-02) |
| U2 | `users` | `phone` (1), **sparse** | Uniqueness when present; sparse tolerates OQ-18 making phone optional |
| U3 | `stations` | `code` (1) | FR-ST-04 duplicate prevention |
| U4 | `trains` | `number` (1) | FR-TR-05 duplicate prevention |
| U5 | **`seat_inventories`** | `scheduleId` + `serviceDate` + `classCode` | **Natural key — correctness-critical.** Guarantees one counter document per (schedule, date, class); the atomic conditional update targets exactly this document. Two concurrent materialisers cannot create duplicates (DB-06 §2) |
| U6 | `bookings` | `bookingRef` (1) | PNR uniqueness — the identifier quoted by passengers (FR-BK-03) |
| U7 | `payments` | `paymentRef` (1) | Idempotency anchor: the value sent as gateway `tran_id` must be unique (official guidance: unique `tran_id` per API call) |
| U8 | `payments` | `gateway.valId` (1), **partial** (`valId` exists) | One validation record per gateway validation reference — blocks replayed validation data (NFR-DC-04) |
| U9 | `refunds` | `refundRef` (1) | Internal reference uniqueness |
| U10 | `refunds` | `bookingId` (1), **partial** | MVP: exactly one refund per booking (OQ-21 would relax this) — blocks double-refund creation (AC-CN-07) |
| U11 | `sessions` | `tokenHash` (1) | One session per cookie value; lookup by hash |
| U12 | `settings` | `_id` (1) | Singleton enforcement (inherent) |

> **U5, U7, U8, U10 are correctness constraints**, not performance features — they are the database-level backstops behind DB-04 and AC-PY-07/AC-CN-07.

## 3. Query-optimisation indexes (by query)

### 3.1 `schedules` — search and management

| # | Key | Serves | Why |
|---|---|---|---|
| I1 | `originStationId` (1) + `destinationStationId` (1) + `status` (1) | **Search** — "all active schedules for this route" | Core search predicate (FR-SE-01); compound so the result is index-covered before the day filter is applied |
| I2 | `trainId` (1) + `status` (1) | Admin/Operator schedule list per train; duplicate-time check | Management views (FR-SC-06) and the service-level duplicate guard (DB-03 §4) |
| I3 | `status` (1) + `updatedAt` (-1) | Admin "recently changed schedules" and materialisation scans | Operational listing |

**Note on date filtering:** a schedule pattern's operating days are an array (`operatingDays`), so *"runs on Tuesday"* is filtered in memory over the (small, indexed) route result set rather than indexed directly. This is correct at MVP volume; if route result sets grow large, the alternative is a denormalised per-date projection — **not** needed now (measured in M8, ADR-013).

### 3.2 `seat_inventories` — availability (hot path)

| # | Key | Serves | Why |
|---|---|---|---|
| I4 | `scheduleId` (1) + `serviceDate` (1) | **Availability read** — all classes for a schedule on a date; bulk-read in search | One index range scan returns every class row for the result set (FR-AV-01) |
| I5 | `serviceDate` (1) | Occupancy reports by date; past-date archival sweeps | Reporting without walking by schedule |

*(U5 also serves point lookups by full natural key — the atomic update path.)*

### 3.3 `bookings` — history, access control, expiry, operations

| # | Key | Serves | Why |
|---|---|---|---|
| I6 | `userId` (1) + `createdAt` (-1) | **Passenger booking history** (FR-BH-01), newest first | The most frequent authenticated read; compound avoids in-memory sort |
| I7 | `status` (1) + `expiresAt` (1) | **Expiry sweep** — `pending_payment` ∧ `expiresAt ≤ now` | Runs every minute (DB-06 §6); must not scan the collection (DB-03/FR-BK-05) |
| I8 | `status` (1) + `createdAt` (-1) | Admin list filtered by status; dashboard status counts (FR-DB-02) | Supports AC-DB-02 |
| I9 | `journey.scheduleId` (1) + `journey.serviceDate` (1) | Operator/Admin occupancy and per-service booking lists (UC-O05, FR-BH-04) | Operational drill-down; OQ-02 scope filters build on it |
| I10 | `bookingRef` (1) — *(U6 also covers this)* | Support lookup by PNR | Covered by U6; listed for clarity |

**Deliberately not indexed:** `travellers` fields (no query reads them without the booking), `contact.email` (support finds by PNR or account, not contact email), `pricing` (reporting goes through `payments`). Each avoided index is a booking-write saving on a hot path.

### 3.4 `payments` — callbacks, support, exceptions

| # | Key | Serves | Why |
|---|---|---|---|
| I11 | `bookingId` (1) + `attempt` (1) | Payment page shows attempts for a booking; idempotency check "is one in flight?" | FR-PY-06, FR-BK-09 |
| I12 | `status` (1) + `createdAt` (-1) | **Exception queue** — `failed` / `pending_reported` / mismatch lists (FR-DB-04) | Admin resolves exceptions (UC-A08) |
| I13 | `createdAt` (1) | Reconciliation date windows (NFR-DC-06, OQ-24) | Bounded range scans |
| — | `paymentRef` | — | **U7** covers it |
| — | `gateway.valId` | — | **U8** covers it |

### 3.5 `refunds` — approval queue

| # | Key | Serves | Why |
|---|---|---|---|
| I14 | `status` (1) + `createdAt` (1) | Refund queue: `requested` first, oldest first (FR-DB-04, UC-A07) | Admin workflow ordering |
| I15 | `paymentId` (1) | Find the refund tied to a payment during reconciliation | NFR-DC-06 |

### 3.6 `users`, `sessions`, `notifications`, `audit_logs`

| # | Collection | Key | Serves | Why |
|---|---|---|---|---|
| I16 | `users` | `role` (1) + `status` (1) | Admin passenger list, staff list (FR-PM-03, FR-OM-05) | Filtered management views |
| I17 | `users` | `createdAt` (-1) | Admin list default ordering | Avoids in-memory sort |
| I18 | `sessions` | `userId` (1) | "Log out all devices", session listing per user | AUTH-04 support operation |
| I19 | `sessions` | `expiresAt` (1) — **TTL** (`expireAfterSeconds: 0`) | Automatic expiry cleanup | FR-AU-06; storage hygiene without a job |
| I20 | `notifications` | `userId` (1) + `createdAt` (-1) | Feed rendering newest-first (FR-NT-01) | Core read pattern |
| I21 | `notifications` | `userId` (1) + `readAt` (1), **partial** (`readAt: null`) | Unread badge count | Cheap because partial — only unread docs indexed |
| I22 | `audit_logs` | `actor.userId` (1) + `createdAt` (-1) | "What did this admin do?" (NFR-SEC-10) | Investigation pattern |
| I23 | `audit_logs` | `entityType` (1) + `entityId` (1) + `createdAt` (-1) | "History of this schedule/booking" | Investigation pattern |
| I24 | `audit_logs` | `createdAt` (1) | Retention sweeps (≥ 12 months, OQ-23) | Bounded cleanup |

### 3.7 `stations`, `trains`

| # | Collection | Key | Serves | Why |
|---|---|---|---|---|
| I25 | `stations` | `name` (1) + `city` (1) | Management list ordering/filtering; seed lookups | Small collection — index kept minimal (U3 covers code) |
| I26 | `trains` | `status` (1) + `name` (1) | Train management lists (FR-TR-01) | Same reasoning |

**Explicitly deferred:** station **autocomplete** (FR-ST-06, Phase 2) will need a text/prefix index on `stations.name` — added when that feature is scheduled, not before (PLAN-02 rule: no index without a query).

## 4. Search-path summary

The hot search executes exactly two indexed operations:

```
1. schedules:  { originStationId, destinationStationId, status }   → I1   (route candidates)
2. seat_inventories: { scheduleId ∈ candidates, serviceDate }      → I4   (availability + fares)
```

No collection scans, no in-memory sort over unbounded data, no `$lookup`. Measured against NFR-PERF-01 (p95 ≤ 1.5 s) in M8.

## 5. Write-cost review

| Hot write path | Indexes updated | Assessment |
|---|---|---|
| Booking create | U6, I6, I7, I8, I9 (+ inventory: U5, I4, I5) | Necessary: history, expiry, and operations all read these |
| Inventory hold/confirm/release | U5 (already present), I4, I5, `updatedAt` | Minimal — single-document update |
| Payment record | U7, U8 (partial), I11, I12, I13 | Justified: callback path is read-mostly after write |
| Audit append | I22, I23, I24 | Append-only; cost accepted for security requirement |

**Rule of thumb applied:** a collection may carry at most the indexes its queries justify; anything speculative is removed at the M8 index review.

## 6. Verification plan (M8)

| Check | Method |
|---|---|
| No full-collection scans on hot paths | `explain()` review for the two search operations, expiry sweep, history, callback lookup |
| Index list matches this document | `getIndexes()` diff in CI or release checklist |
| TTL behaving | Sessions older than expiry absent; no premature deletions |
| Partial indexes effective | Unread-count and valId queries show partial-index usage |
| Under load | p95 targets met with the concurrency suite (AC-NFR-01/02) |
| Index build safety | All indexes created via schema sync at boot; no ad-hoc production index builds without review |

---

*End of DB-05. Next: `booking-inventory-design.md`.*
