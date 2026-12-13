# Schema Specifications — Railway Booking System

| Field | Value |
|---|---|
| Document ID | DB-03 |
| Version | 0.1 |
| Status | Draft — for design review |
| Date | 2026-12-13 |
| Sources | DB-01 (conventions) · DB-02 (design rationale) · REQ-01…REQ-07 · ARCH-04/05 |

> **Form:** Mongoose-style schema specifications expressed as documentation tables — field, Mongoose type, constraints, defaults, validation, and index references. **No implementation code.** Index details: [indexing-strategy.md](./indexing-strategy.md). Live examples: [sample-documents.md](./sample-documents.md).

**Type legend:** `String` · `Number` · `Boolean` · `Date` · `ObjectId` · `[Type]` (array) · `Mixed` (subdocument). *"ref→X"* = Mongoose reference to collection X.

**Marker legend:** **(assumption)** = value pending an open question (REQ-05); changeable without structural impact.

---

## 1. `users`

| Field | Type | Required | Default | Validation / rules | Notes |
|---|---|---|---|---|---|
| `_id` | ObjectId | auto | — | — | Primary key |
| `role` | String | yes | `"passenger"` | enum: `passenger`, `operator`, `admin` | Set only by Admin for staff (FR-AU-02) |
| `name` | String | yes | — | trim, 1–100 chars | |
| `email` | String | yes | — | lowercase, trim, email format, ≤ 254 chars, **unique** | Login identifier (OQ-18) |
| `phone` | String | yes **(assumption)** | — | `^\+?[0-9]{8,15}$`, **unique sparse** | Required per FR-AU-01; sparse tolerates OQ-18 making it optional |
| `passwordHash` | String | yes | — | bcrypt/argon2 class hash; `select: false` | Never returned by queries (NFR-SEC-01) |
| `status` | String | yes | `"active"` | enum: `active`, `deactivated` | Deactivation blocks login only (FR-PM-04, OQ-17) |
| `profile.dateOfBirth` | Date | no | — | not in the future | FR-PM-01 |
| `profile.gender` | String | no | — | enum: `male`, `female`, `other` *(assumption)* | FR-PI-01 traveller data lives on bookings, not here |
| `createdBy` | ObjectId ref→users | no | — | required when `role ≠ passenger` | Admin-provisioned staff (FR-AU-02) |
| `lastLoginAt` | Date | no | — | — | Updated on successful login |
| `createdAt` / `updatedAt` | Date | auto | now | — | `timestamps: true` |

**Schema-level rules:** one document per email; staff creation only via Admin path (service-level); no hard delete.

## 2. `stations`

| Field | Type | Required | Default | Validation / rules | Notes |
|---|---|---|---|---|---|
| `_id` | ObjectId | auto | — | — | |
| `code` | String | yes | — | uppercase, `A-Z0-9-`, 2–10 chars, **unique** | FR-ST-04 |
| `name` | String | yes | — | trim, 1–120 chars | |
| `city` | String | yes | — | trim, 1–80 chars | |
| `address` | String | no | — | ≤ 255 chars | FR-ST-01 |
| `status` | String | yes | `"active"` | enum: `active`, `inactive` | Inactive excluded from new searches (FR-ST-02) |
| `createdAt` / `updatedAt` | Date | auto | now | — | |

**Deletion:** hard delete only when unreferenced; otherwise `status → inactive` (FR-ST-03).

## 3. `trains`

| Field | Type | Required | Default | Validation / rules | Notes |
|---|---|---|---|---|---|
| `_id` | ObjectId | auto | — | — | |
| `number` | String | yes | — | trim, `A-Z0-9-`, 2–15 chars, **unique** | FR-TR-05 (e.g. `"701"`) |
| `name` | String | yes | — | trim, 1–120 chars | |
| `description` | String | no | — | ≤ 500 chars | FR-TR-01 |
| `operatorId` | ObjectId ref→users | no | — | only when OQ-02 = Option A | Per-operator fleet scoping (FR-TR-07) |
| `status` | String | yes | `"active"` | enum: `active`, `inactive` | FR-TR-03 |
| `createdBy` | ObjectId ref→users | no | — | — | Audit aid |
| `createdAt` / `updatedAt` | Date | auto | now | — | |

**Deletion:** refused while referenced by any schedule or booking (FR-TR-04) — service-level guard, not schema.

## 4. `schedules`

| Field | Type | Required | Default | Validation / rules | Notes |
|---|---|---|---|---|---|
| `_id` | ObjectId | auto | — | — | |
| `trainId` | ObjectId ref→trains | yes | — | must exist & be active at creation | FR-SC-01 |
| `originStationId` | ObjectId ref→stations | yes | — | ≠ `destinationStationId` (service-level) | FR-SC-05 |
| `destinationStationId` | ObjectId ref→stations | yes | — | ≠ origin | FR-SC-05 |
| `operatingDays` | [Number] | yes | — | values 0–6 (Sun–Sat), min length 1, no duplicates | FR-SC-07 — which days the pattern runs |
| `departureTime` | String | yes | — | `^([01][0-9]|2[0-3]):[0-5][0-9]$` (Asia/Dhaka wall clock) | FR-SC-01 |
| `arrivalTime` | String | yes | — | same format; arrival > departure (service-level) | FR-SC-05 |
| `classes[]` | Array of subdocs | yes | — | min length 1 | The sellable classes |
| `classes[].code` | String | yes | — | enum per OQ-05 *(assumption)*, e.g. `ac_sleeper`, `sleeper`, `general` | |
| `classes[].name` | String | yes | — | 1–60 chars | Display name |
| `classes[].capacity` | Number | yes | — | integer, 1–1000 | Seats per run per class (copied to inventory — DB-06 §2) |
| `classes[].fare` | Number | yes | — | ≥ 0, ≤ 2 dp | BDT (NFR-CMP-04); fare model pending OQ-06 |
| `stops[]` | Array of subdocs | no | — | **Created only if OQ-04 approves** | `{ stationId ref, arrivalTime?, departureTime?, sequence }` |
| `operatorId` | ObjectId ref→users | no | — | set when OQ-02 = Option A | Scope filtering |
| `status` | String | yes | `"active"` | enum: `active`, `paused`, `archived` | Paused = no new bookings, existing intact (FR-SC-04) |
| `createdAt` / `updatedAt` | Date | auto | now | — | |

**Service-level validation:** no two active schedules for the same train+route+departure time (duplicate check — see DB-05 note); referenced-by-bookings ⇒ `archived`, never deleted (FR-SC-03).

## 5. `seat_inventories`

| Field | Type | Required | Default | Validation / rules | Notes |
|---|---|---|---|---|---|
| `_id` | ObjectId | auto | — | — | |
| `scheduleId` | ObjectId ref→schedules | yes | — | part of **natural key** | |
| `serviceDate` | String | yes | — | `^\d{4}-\d{2}-\d{2}$`, ≥ today (at creation) | Business day in Asia/Dhaka (DB-01 §4) |
| `classCode` | String | yes | — | must exist in the schedule's `classes[]` | Part of natural key |
| `capacity` | Number | yes | — | integer ≥ 0; immutable after creation | Snapshot of schedule class capacity |
| `remaining` | Number | yes | — | integer ≥ 0 | **The guard field for consuming** |
| `held` | Number | yes | `0` | integer ≥ 0 | Seats reserved by pending bookings |
| `consumed` | Number | yes | `0` | integer ≥ 0 | Seats of confirmed bookings |
| `createdAt` / `updatedAt` | Date | auto | now | — | |

**Invariants (service-enforced, reconciliation-verified):**

1. `capacity = remaining + held + consumed`
2. `remaining ≥ 0`, `held ≥ 0`, `consumed ≥ 0`
3. Unique on `(scheduleId, serviceDate, classCode)`

**Writes:** only the inventory service (DB-02 §13), always as conditional atomic updates (DB-06 §4).

## 6. `bookings`

| Field | Type | Required | Default | Validation / rules | Notes |
|---|---|---|---|---|---|
| `_id` | ObjectId | auto | — | — | |
| `bookingRef` | String | yes | generated | unique, `^RB-[A-Z0-9]{8}$` *(format assumption)* | **PNR** shown to passengers (FR-BK-03) |
| `userId` | ObjectId ref→users | yes | — | must be `role: passenger` *or* an authorised staff user when OQ-07 allows | Owner for access control (FR-AU-05) |
| `status` | String | yes | `"pending_payment"` | enum: `pending_payment`, `confirmed`, `expired`, `cancelled_no_refund`, `cancelled`, `refund_pending`, `refunded`, `departed`, `completed` | Full machine: DB-06 §3 (REQ-05 §6) |
| `seatCount` | Number | yes | — | integer, 1 – `settings.maxSeatsPerBooking` (OQ-20, assumed 6) | FR-BK-08 |
| `classCode` | String | yes | — | must match `journey` schedule class | |
| `journey.scheduleId` | ObjectId ref→schedules | yes | — | operational queries (occupancy, scope) | Reference kept **beside** the snapshot |
| `journey.serviceDate` | String | yes | — | `YYYY-MM-DD` | Mirrors inventory key |
| `journey.trainId` | ObjectId ref→trains | yes | — | snapshot | |
| `journey.trainNumber` | String | yes | — | snapshot | Survives train renames (P6) |
| `journey.trainName` | String | yes | — | snapshot | |
| `journey.origin` | subdoc | yes | — | `{ stationId, code, name }` snapshots | AC-TK-02 |
| `journey.destination` | subdoc | yes | — | `{ stationId, code, name }` snapshots | |
| `journey.departureTime` | String | yes | — | `HH:mm` snapshot | |
| `journey.arrivalTime` | String | yes | — | `HH:mm` snapshot | |
| `journey.farePerSeat` | Number | yes | — | ≥ 0, 2 dp | Price at purchase time |
| `travellers[]` | Array of subdocs | yes | — | length = `seatCount`; max `maxSeatsPerBooking` | FR-BK-04 |
| `travellers[].name` | String | yes | — | 1–100 chars | FR-PI-01 |
| `travellers[].age` | Number | yes | — | integer 0–120 | FR-PI-01 |
| `travellers[].gender` | String | yes | — | enum `male/female/other` *(assumption)* | FR-PI-01 |
| `travellers[].seatNumber` | String | no | — | assigned at confirmation if OQ-12 = auto | OQ-12 |
| `contact.phone` | String | yes | — | phone format | FR-PI-02 |
| `contact.email` | String | yes | — | email format | FR-PI-02 |
| `pricing.subtotal` | Number | yes | — | = `farePerSeat × seatCount` (service-computed) | FR-BK-06 |
| `pricing.total` | Number | yes | — | ≥ 0, 2 dp, BDT | Must equal gateway amount |
| `pricing.currency` | String | yes | `"BDT"` | enum: `BDT` | NFR-CMP-04 |
| `expiresAt` | Date | yes when pending | — | required for `pending_payment`; cleared after transition | Hold deadline (FR-BK-05, OQ-09) |
| `confirmedAt` | Date | no | — | set on `pending_payment → confirmed` | |
| `cancellation` | subdoc | no | — | present iff status ∈ cancelled/refund states | **Embedded record** (DB-01 §3) |
| `cancellation.cancelledAt` | Date | cond. | — | — | FR-CN-04 |
| `cancellation.cancelledBy` | subdoc | cond. | — | `{ userId, role, name }` snapshot | FR-CN-04 |
| `cancellation.reason` | String | cond. | — | 1–500 chars | |
| `cancellation.source` | String | cond. | — | enum: `passenger`, `admin`, `operator`, `system` | |
| `cancellation.policy` | subdoc | cond. | — | `{ tierLabel, feeAmount, refundableAmount }` snapshot at cancel time | FR-CN-02, AC-CN-02 |
| `createdAt` / `updatedAt` | Date | auto | now | — | |

**Service-level rules:** state transitions only along DB-06 §3; `travellers` immutable after confirmation (FR-PI-05, OQ-13); never deleted (P3).

## 7. `payments`

Full detail: [payment-data-design.md](./payment-data-design.md).

| Field | Type | Required | Default | Validation / rules | Notes |
|---|---|---|---|---|---|
| `_id` | ObjectId | auto | — | — | |
| `paymentRef` | String | yes | generated | **unique**, format `PY-…` | **This value is sent to the gateway as `tran_id`** (unique per attempt — official guidance) |
| `bookingId` | ObjectId ref→bookings | yes | — | | FR-PY-06 |
| `bookingRef` | String | yes | — | denormalised for lookup/support | |
| `attempt` | Number | yes | 1 | integer ≥ 1 | Sequence per booking |
| `amount` | Number | yes | — | > 0, 2 dp | Must equal booking total at validation (FR-PY-11) |
| `currency` | String | yes | `"BDT"` | enum: `BDT` | |
| `status` | String | yes | `"initiated"` | enum: `initiated`, `session_active`, `validated`, `failed`, `cancelled`, `pending_reported`, `expired` | ARCH-04 §8 |
| `gateway.sessionKey` | String | no | — | from init response | "by session ID" queries |
| `gateway.valId` | String | no | — | **unique sparse** | Validation reference from gateway |
| `gateway.bankTranId` | String | no | — | from validation | Required for refunds |
| `gateway.cardType` | String | no | — | informational only | No PAN/issuer account data |
| `gateway.cardIssuer` | String | no | — | informational | |
| `validation.validatedAt` | Date | no | — | set once | |
| `validation.result` | String | no | — | gateway-reported result (enums confirmed at M5 — AD-OPEN-7) | |
| `validation.mismatchReason` | String | no | — | set when checks fail | Exception queue (AC-PY-08) |
| `ipn.receivedAt` | Date | no | — | first IPN | |
| `ipn.count` | Number | no | `0` | incremented per IPN | Observability |
| `createdAt` / `updatedAt` | Date | auto | now | — | |

**Never stored:** card number, CVV, cardholder secret, store password, raw unredacted payloads (FR-PY-07, NFR-SEC-04/05).

## 8. `refunds`

| Field | Type | Required | Default | Validation / rules | Notes |
|---|---|---|---|---|---|
| `_id` | ObjectId | auto | — | — | |
| `refundRef` | String | yes | generated | **unique** | Internal reference |
| `bookingId` | ObjectId ref→bookings | yes | — | **unique** (MVP: one refund per booking, OQ-21) | |
| `paymentId` | ObjectId ref→payments | yes | — | the validated payment being refunded | FR-RF-05 anchor |
| `amount` | Number | yes | — | > 0, ≤ payment amount, 2 dp | AC-CN-02 |
| `currency` | String | yes | `"BDT"` | enum: `BDT` | |
| `status` | String | yes | `"requested"` | enum: `requested`, `approved`, `processing`, `completed`, `failed` | FR-RF-02 |
| `reason` | String | yes | — | 1–500 chars | |
| `policy` | subdoc | yes | — | `{ tierLabel, feeAmount, refundableAmount, computedAt }` snapshot | FR-CN-02 |
| `approvedBy` | ObjectId ref→users | no | — | set on approval; Admin (Operator if OQ-11) | FR-RF-04 |
| `approvedAt` | Date | no | — | | |
| `gateway.refeId` | String | no | — | merchant reference sent to `initiateRefund` | Official API |
| `gateway.refundRefId` | String | no | — | returned refund reference for `refundQuery` | Official API |
| `gateway.bankTranId` | String | no | — | copied from payment | Official API |
| `gateway.lastQueriedAt` | Date | no | — | polling bookkeeping | |
| `failureReason` | String | no | — | set when gateway/manual refund fails | FR-RF-07 |
| `processedAt` | Date | no | — | set on `completed` | |
| `createdAt` / `updatedAt` | Date | auto | now | — | |

**Never deleted** (P3); failed refunds remain visible in the exception queue.

## 9. `sessions`

| Field | Type | Required | Default | Validation / rules | Notes |
|---|---|---|---|---|---|
| `_id` | ObjectId | auto | — | — | |
| `tokenHash` | String | yes | — | **unique** | SHA-256-class hash of the cookie value — raw token never stored |
| `userId` | ObjectId ref→users | yes | — | cascade-delete on logout/ expiry cleanup | |
| `expiresAt` | Date | yes | login + inactivity window | **TTL index** (`expireAfterSeconds: 0`) | FR-AU-06 |
| `absoluteExpiresAt` | Date | yes | login + absolute cap | | Session fixation defence |
| `lastSeenAt` | Date | yes | now | updated on activity | |
| `userAgent` | String | no | — | truncated | Support/debug |
| `ip` | String | no | — | | Support/debug (OQ-23 review) |
| `createdAt` | Date | auto | now | | |

**Deliberately absent:** `role` (read live from `users` — AUTH-09).

## 10. `notifications`

| Field | Type | Required | Default | Validation / rules | Notes |
|---|---|---|---|---|---|
| `_id` | ObjectId | auto | — | — | |
| `userId` | ObjectId ref→users | yes | — | | |
| `type` | String | yes | — | enum: `booking_confirmed`, `payment_failed`, `payment_pending`, `booking_expired`, `booking_cancelled`, `refund_updated` | FR-NT-01 |
| `title` | String | yes | — | 1–120 chars | |
| `body` | String | yes | — | 1–500 chars | |
| `data` | Mixed | no | — | small display payload (`bookingRef`, `amount`) | No hard reference (DB-02 §10) |
| `readAt` | Date | no | `null` | `null` = unread | Unread feed |
| `createdAt` | Date | auto | now | | |

## 11. `audit_logs`

| Field | Type | Required | Default | Validation / rules | Notes |
|---|---|---|---|---|---|
| `_id` | ObjectId | auto | — | — | |
| `actor.userId` | ObjectId | yes | — | soft ref (survives account changes) | NFR-SEC-10 |
| `actor.role` | String | yes | — | snapshot at action time | |
| `actor.name` | String | yes | — | snapshot | |
| `action` | String | yes | — | e.g. `schedule.paused`, `refund.approved`, `staff.created` | |
| `entityType` | String | yes | — | `user`, `train`, `station`, `schedule`, `booking`, `refund`, `settings` | |
| `entityId` | ObjectId | yes | — | | |
| `before` / `after` | Mixed | no | — | **redacted** — never passwords/secrets/full PII | NFR-SEC-14 |
| `correlationId` | String | no | — | ties to request log | NFR-ERR-04 |
| `ip` | String | no | — | | |
| `createdAt` | Date | auto | now | **only** timestamp (no `updatedAt`) | Append-only (ADR-012) |

## 12. `settings` (singleton)

| Field | Type | Required | Default | Validation / rules | Notes |
|---|---|---|---|---|---|
| `_id` | String | yes | `"system"` | singleton guard | |
| `paymentWindowMinutes` | Number | yes | `15` **(assumption)** | 1–120 | **OQ-09** — hold length (FR-BK-05) |
| `maxSeatsPerBooking` | Number | yes | `6` **(assumption)** | 1–20 | **OQ-20** (FR-BK-08) |
| `bookingHorizonDays` | Number | yes | `30` **(assumption)** | 1–365 | How far ahead booking is allowed |
| `cancellationPolicy[]` | Array | yes | see DB-08 | sorted tiers: `{ label, fromHoursBeforeDeparture, feePercent }` | **OQ-09a** (FR-CN-02) — placeholders, not agreed values |
| `currency` | String | yes | `"BDT"` | enum: `BDT` | NFR-CMP-04 |
| `timezone` | String | yes | `"Asia/Dhaka"` | IANA name | NFR-CMP-03 |
| `updatedAt` / `updatedBy` | Date / ObjectId | auto / yes | — | who changed policy | UC-A04 audit |

---

## 13. Cross-collection validation summary

| Rule | Enforced by |
|---|---|
| Booking references an existing schedule with the booked class | Service at creation; snapshot then makes history independent |
| Inventory row exists for every booking's (schedule, date, class) | Booking creation path (hold-first ordering, DB-06 §5) |
| `seatCount` = `travellers.length` | Schema (`length = seatCount` cannot be expressed in schema → service guard + test) |
| Payment amount = booking total at validation | Service verification (FR-PY-11) |
| Refund ≤ payment amount | Schema max + service guard (FR-RF-05) |
| Staff accounts have `createdBy` | Service guard (FR-AU-02) |
| Referenced master data never hard-deleted | Service guards (FR-TR-04, FR-ST-03) |

---

*End of DB-03. Next: `database-relationships.md`.*
