# Database Overview — Railway Booking System

| Field | Value |
|---|---|
| Document ID | DB-01 |
| Version | 0.1 |
| Status | Draft — for design review (gate QG-3) |
| Date | 2026-12-13 |
| Sources | REQ-01…REQ-07 · PLAN-01…PLAN-07 · ARCH-01…ARCH-07 (binding) |
| Companions | [DB-02 Collections](./collection-design.md) · [DB-03 Schemas](./schema-specifications.md) · [DB-04 Relationships](./database-relationships.md) · [DB-05 Indexing](./indexing-strategy.md) · [DB-06 Booking & Inventory](./booking-inventory-design.md) · [DB-07 Payments](./payment-data-design.md) · [DB-08 Samples](./sample-documents.md) |

---

## 1. Design principles (inherited from approved architecture)

These are not optional preferences — they are the architectural commitments this design implements.

| # | Principle | Source | Database consequence |
|---|---|---|---|
| P1 | **Single-document atomic conditional updates** are the primary correctness mechanism | ADR-004, DB-02 | Every invariant is expressed as *guard + mutation in one update*; no read-then-write |
| P2 | **Materialised inventory counters**, never availability derived by aggregating bookings | ADR-011, ARCH-05 §3.2 | `seat_inventories` is the capacity authority |
| P3 | **Append-only financial history** — no update-in-place of payments, no deletes of bookings | NFR-DC-08 | Corrections are new states/records, not edits |
| P4 | **Deactivate, never delete** for referenced master data | FR-TR-04, FR-ST-03 | `status` fields; hard delete only where nothing references the document |
| P5 | **Embed what is read together and owned; reference what has an independent lifecycle** | ARCH-01, §2 below | Travellers and journey snapshot embedded; trains/stations referenced |
| P6 | **Snapshots over joins for historical facts** | FR-SC-03, AC-TK-02 | Bookings carry their own journey snapshot — later schedule edits cannot rewrite history |
| P7 | **No secrets, no card data, minimal PII in storage** | FR-PY-07, NFR-SEC-04/14 | Payment records hold gateway *references* only |
| P8 | **State lives in exactly one place** | NFR-DC-02/04 | Booking status is authoritative on `bookings`; payment status on `payments`; mirrors are reconciliation-checked |

## 2. Collection inventory

**12 collections.** Each has a justification; candidates that were rejected are listed in §3.

| # | Collection | Purpose | Owning module (ARCH-02) | Justification (why it must exist) |
|---|---|---|---|---|
| 1 | `users` | All accounts: passengers, operators, admins | auth / accounts | Single authentication and session model; role is an attribute, not a separate entity (FR-AU-01…04) |
| 2 | `stations` | Station master data | stations | Referenced by every schedule; independent lifecycle and uniqueness rules (FR-ST-01…05) |
| 3 | `trains` | Train master data | trains | Referenced by schedules; own uniqueness and deactivation rules (FR-TR-01…05) |
| 4 | `schedules` | The sellable product: train + route + days + times + classes + fares | schedules | Owns the definition of what can be booked on a date (FR-SC-01…08) |
| 5 | `seat_inventories` | Materialised capacity per (schedule, service date, class) | inventory | **The overselling guarantee lives here** — atomic hold/consume/release (DB-01…DB-03, ADR-011) |
| 6 | `bookings` | Booking lifecycle, journey snapshot, traveller details, cancellation record | bookings | Core transaction record; status state machine (FR-BK-*, REQ-05 §6) |
| 7 | `payments` | One record per payment attempt with gateway references | payments | Financial evidence, idempotency key, exception handling (FR-PY-06, NFR-DC-06) |
| 8 | `refunds` | Refund lifecycle: requested → … → completed/failed | refunds | Independent lifecycle, gateway refund API interaction, Admin queue (FR-RF-01…07) |
| 9 | `sessions` | Server-side session records for cookie auth | auth | Server-side logout invalidation and immediate deactivation (AUTH-04, ADR-003) |
| 10 | `notifications` | In-app notification feed with read state | notifications | FR-NT-01 requires in-app notification of state changes; unread state must be stored |
| 11 | `audit_logs` | Append-only record of privileged actions | audit | NFR-SEC-10 (retention ≥ 12 months) |
| 12 | `settings` | Business policy configuration (payment window, limits, cancellation tiers) | platform | NFR-MNT-02 / UC-A04: policies must be configuration, not code |

### 2.1 Cardinality snapshot

```
users          1 ──── M  bookings (passenger)
users          1 ──── M  sessions
users          1 ──── M  notifications
users          1 ──── M  audit_logs (actor)
trains         1 ──── M  schedules
stations       1 ──── M  schedules (origin / destination / stops)
schedules      1 ──── M  seat_inventories   (one per service date × class)
schedules      1 ──── M  bookings           (via journey snapshot reference)
bookings       1 ──── M  payments           (attempts; exactly 1 validated on success)
bookings       1 ──── 1  refunds            (MVP: whole-booking only, OQ-21)
bookings       1 ──── 1  cancellation       (EMBEDDED in booking — see DB-02 §7)
bookings       1 ──── M  travellers         (EMBEDDED in booking — see DB-02 §6)
```

## 3. Candidates rejected (and why)

The brief asked us to *consider* several collections. Six were deliberately **not** created.

| Candidate | Decision | Justification |
|---|---|---|
| **`routes`** | ❌ Not created | A route has no independent lifecycle or attributes in the requirements: origin, destination, and (pending OQ-04) stops are properties of a *schedule*. A separate collection would be a pure join table with nothing of its own to manage. **Revisit if OQ-04 introduces shared route entities** (route codes, distances) — then it earns its place. |
| **`passengers`** (as accounts) | ❌ Not created | Accounts are `users` with `role: passenger`. A second account store would split authentication for no benefit (FR-AU-01). |
| **`passengers`** (as travellers) | ❌ Not created — **embedded** in `bookings` | Traveller records are *owned* by a booking: created with it, read only with it (ticket printing, FR-PI-04), never queried or updated independently, ≤ 6 per booking (OQ-20). Textbook embedding case (DB-02 §6). Saved travellers (FR-PM-05) are Phase 2 and would be a separate collection *then*. |
| **`tickets`** | ❌ Not created | A ticket has **no independent state**: it is a projection of a confirmed booking (ARCH-05 §6 — "there is no separate issue-ticket write that could diverge"). Its status (`CONFIRMED`/`CANCELLED`) *is* booking status; keeping a copy guarantees divergence (AC-TK-04 would eventually fail). Phase 2 PDF artifacts (FR-TK-05) may add a document store for *generated files* — not for ticket truth. |
| **`cancellations`** | ❌ Not created — **embedded** in `bookings` | Exactly 1:1, terminal (FR-CN-09: a booking can be cancelled once), and always read with the booking. Embedding makes `status → cancelled` **and** the cancellation record a single atomic update — directly serving NFR-DC-05. **Revisit if OQ-21 approves per-passenger cancellation** (then a per-passenger record set is needed). |
| **`operators`** | ❌ Not created | Operators are `users` with `role: operator` (REQ-02). Scope assignment (OQ-02) is a field on `users`/`trains`, not a collection. |
| *(future)* waiting lists, quotas, coach layouts | ❌ Not created | Phase 2 / Future requirements only (FR-AV-09, FR-TR-06) — not speculative. |

**Rule applied:** a collection must have (a) an independent lifecycle, (b) its own uniqueness/integrity rules, or (c) queries that read it without its parent. If none hold, embed.

## 4. Conventions

| Concern | Convention | Rationale |
|---|---|---|
| Collection names | Lowercase, plural, snake_case (`seat_inventories`, `audit_logs`) | Mongoose default pluralisation; consistent with JS naming |
| Field names | `camelCase` | Mongoose/JavaScript native |
| Identifiers | MongoDB `ObjectId` `_id`; application-facing references use readable unique strings (`bookingRef`, `paymentRef`, `code`) | Humans need to quote a PNR over the phone; machines need indexes |
| Timestamps | `createdAt` / `updatedAt` on **every** collection (Mongoose `timestamps`) | Auditability; sorting |
| Timestamp storage | UTC BSON `Date` | Universal ordering (NFR-CMP-03) |
| **Service dates** | `serviceDate` stored as an **ISO calendar-date string** (`"2026-12-20"`) = the business day **in Asia/Dhaka** | A "travel day" is a business concept, not an instant. A date string avoids the classic UTC-conversion bug where 00:30 Dhaka becomes the previous UTC day. Lexicographic ordering equals chronological ordering. |
| Times of day | `HH:mm` strings (Asia/Dhaka) for departure/arrival | Same reasoning; schedule times are wall-clock, not instants |
| Money | Integer/decimal `Number` in **BDT**, 2-dp discipline; `currency: "BDT"` stored alongside amounts | NFR-CMP-04; required by gateway amount verification (FR-PY-11) |
| Enums | Lowercase snake_case strings | Readable in logs and samples |
| Enums pending OQ | Values marked **(assumption)** in DB-03 | REQ-05 items must not be silently baked in |
| Reference style | `ObjectId` + `ref` for references; **plus** denormalised display fields where history matters (P6) | Joins are application-level (ARCH-02: no cross-module model access) |
| Schema validation | Mongoose schema-level rules (required, enum, min/max, match) as first line; services add business guards | NFR-SEC-06 |

## 5. How this design satisfies the critical guarantees

| Guarantee | Where implemented | Detail |
|---|---|---|
| DB-01 Σ(held+consumed) ≤ capacity | `seat_inventories` counters + conditional updates | DB-06 |
| DB-02 atomic check-and-consume | Single conditional `$inc` guarded by `remaining ≥ q` | DB-06 §4 |
| DB-03 time-bounded holds, no orphans | `bookings.expiresAt` + sweep with conditional transition | DB-06 §6 |
| DB-04 exactly-once confirmation | Conditional `pending_payment → confirmed` transition | DB-06 §7 |
| DB-05 safe expiry re-run | Conditional transition is the guard; releases only what the booking held | DB-06 §6 |
| NFR-DC-02 explicit state machine | `bookings.status` enum + legal-transition guard in service | DB-06 §3 |
| NFR-DC-06 reconciliation | Payments ↔ bookings ↔ inventory counters cross-checks | DB-07 §7 |
| NFR-DC-08 immutable history | Append-only payments/refunds/audit; snapshot in bookings | §1 P3/P6 |
| NFR-SEC-04/05 no card data/secrets | Payments store gateway references only | DB-07 §5 |

## 6. Environment and operations

| Topic | Design |
|---|---|
| Databases | One database per environment (dev / staging / prod) — no shared data across environments |
| Migrations | Versioned, forward/backward where feasible (NFR-MNT-10); no destructive migration in a release without a backup |
| Backups | Daily backup + point-in-time change capture; RPO ≤ 24 h, RTO ≤ 4 h (NFR-REL-04) |
| Seed data | Scripted stations/trains/schedules for dev/demo (NFR-MNT-08) |
| Index creation | All indexes declared in schemas and created at boot via `syncIndexes`-equivalent; index list reviewed against DB-05 before release |
| Replica set | **Required if** multi-document transactions are used (AD-OPEN-3); this design works without transactions — see DB-06 §9 |

## 7. Open items affecting this design

| ID | Item | Impact if the answer changes |
|---|---|---|
| OQ-02 | Operator scoping | Adds scope fields to `trains`/`schedules`/query filters — no structural change |
| **OQ-04** | Intermediate stops | Adds `stops[]` to `schedules` (already reserved) — may add per-leg fares |
| OQ-05 | Class list + capacities | Values in `schedules.classes[]`; capacity may move to train/coach config in Phase 2 |
| OQ-06 | Fare model | If dynamic (F-27), fares need versioning — currently static per schedule |
| OQ-09/09a | Payment window, cancellation policy | Values in `settings` — no structural change |
| OQ-12 | Seat numbering | `travellers[].seatNumber` becomes required + seat-map data in Phase 2 |
| **OQ-21** | Partial cancellation | Would un-embed cancellation records (§3) |
| OQ-23 | Legal retention | May add TTL/retention rules to `audit_logs` and history |

---

*End of DB-01. Next: `collection-design.md`.*
