# Admin APIs — Railway Booking System

| Field | Value |
|---|---|
| Document ID | API-05 |
| Version | 0.1 |
| Status | Draft — for design review |
| Date | 2026-12-13 |
| Sources | API-01 (standards) · REQ-02 §4 (AD-01…10) · FR-PM-*, FR-OM-*, FR-TR-*, FR-ST-*, FR-SC-*, FR-BH-04, FR-CN-07, FR-RF-*, FR-DB-*, FR-AD-08, UC-A01…A08 |

> Conventions: [api-overview.md](./api-overview.md). Paths relative to `/api/v1`. Every endpoint below requires a session with `role: admin` unless noted. All privileged writes are audit-logged (NFR-SEC-10).

---

## 1. Access rules

| Rule | Detail |
|---|---|
| Sole authorities | Staff account creation/role change (AD-04), policy/settings changes (AD-08), refund approval (AD-07, OQ-11 default), any-booking cancellation (AD-06) |
| Financial immutability | **No endpoint edits or deletes** payments/refunds/booking money fields — only state transitions along approved machines (NFR-DC-08) |
| Deactivation over deletion | No `DELETE` anywhere; users/trains/stations/schedules are deactivated/archived (FR-TR-04, FR-ST-03, FR-PM-04) |
| Last-admin guard | Cannot deactivate/demote the last active Admin (ARCH-02 §3.3) → 409 `LAST_ADMIN` |
| Scope | Admin sees everything; Operator equivalents (scoped) live in API-04 |

---

## 2. User and staff management

### 2.1 GET `/admin/users`

| Field | Value |
|---|---|
| Purpose | List/search all accounts (FR-PM-03 passenger list, FR-OM-05 staff list) |
| FR/UC | FR-PM-03, FR-OM-05 · UC-A02, UC-A03 |

**Query:** `role` (`passenger|operator|admin`), `status` (`active|deactivated`), `q` (name/email/phone substring), `sortBy=createdAt|name|lastLoginAt`, `sortOrder`, `page`, `limit`.
**Success:** `200` → `data: [{ userId, role, name, email, phone, status, lastLoginAt?, createdAt }]` + `meta`. **Never** `passwordHash`.
**Errors:** `VALIDATION_ERROR` 400 · `FORBIDDEN` 403 · `AUTH_REQUIRED` 401.

### 2.2 POST `/admin/users`

| Field | Value |
|---|---|
| Purpose | Create a **staff** account — operator or admin (FR-OM-01, FR-AU-02: the only way staff accounts come to exist) |
| FR/UC | FR-OM-01, FR-AU-02 · UC-A03 |

**Body:** `role` (required, `operator|admin` — **`passenger` rejected** → use self-registration), `name`, `email`, `phone?`, `password` (or admin-set temporary password), `scope?` (train ids — only if OQ-02 = Option A).
**Success:** `201` → user shape + `Location`.
**Errors:** `EMAIL_TAKEN`/`PHONE_TAKEN` 409 · `VALIDATION_ERROR` 400 · `ROLE_NOT_ALLOWED` 400 (attempted `passenger`).
**Audit:** `staff.created` with actor + target (NFR-SEC-10).

### 2.3 GET `/admin/users/{userId}`

Full account detail (same shape as list item + `profile`, `createdBy`, `lastLoginAt`). 404 unknown id; 400 malformed ObjectId.

### 2.4 PATCH `/admin/users/{userId}`

| Field | Value |
|---|---|
| Purpose | Edit profile, deactivate/reactivate, change role (FR-OM-02, FR-PM-03/04, REQ-02 §7) |

**Body (partial):** `name?`, `phone?`, `status?` (`active|deactivated`), `role?` (`passenger|operator|admin`), `scope?` (OQ-02 Option A).
**Success:** `200` → updated user.
**Errors:** `LAST_ADMIN` 409 (demoting/deactivating the final admin) · `EMAIL_TAKEN`/`PHONE_TAKEN` 409 · `VALIDATION_ERROR` 400 · `SELF_ROLE_CHANGE` 409 *(assumption: an admin may not change their own role — separation-of-duties guard)*.
**Behaviour:** deactivation blocks login immediately; role change applies on the target's next request (AUTH-09); booking/payment history untouched (FR-PM-04).

### 2.5 POST `/admin/users/{userId}/password`

Reset another user's password (FR-AU-07).
**Body:** `newPassword` (min 8) — optional `mustChangeOnLogin` *(assumption, Phase 2-friendly flag)*.
**Success:** `204`. **Errors:** `NOT_FOUND` 404 · `VALIDATION_ERROR` 400. Audit: `user.password_reset`.

---

## 3. Master data (Admin full; Operator scoped — see API-04 §7)

### 3.1 Stations

| Endpoint | Purpose | Notes |
|---|---|---|
| `GET /stations` | List (shared with public §API-03 1.1) | Staff: `status` filter includes `inactive`, no `q` restriction |
| `POST /stations` | Create (FR-ST-01) | Body: `code` (2–10, `A-Z0-9-`, unique), `name`, `city`, `address?` → 201; `STATION_CODE_TAKEN` 409 |
| `GET /stations/{stationId}` | Detail | 404 unknown |
| `PATCH /stations/{stationId}` | Edit / `status: active\|inactive` (FR-ST-02) | Deactivate instead of delete (FR-ST-03) — **no DELETE endpoint exists**; `REFERENCED_RESOURCE` 409 if service-level guard trips |

**No `DELETE`:** referenced stations can never be hard-deleted (FR-ST-03) — contract expresses this by absence; attempting `DELETE` → 405 at the framework level (documented so tests assert it).

### 3.2 Trains

| Endpoint | Purpose | Notes |
|---|---|---|
| `GET /trains` | List (`status`, `q` on number/name, `operatorId` if OQ-02A, pagination) | FR-TR-01, FR-SC-06 |
| `POST /trains` | Create | Body: `number` (unique, FR-TR-05), `name`, `description?`, `operatorId?` (OQ-02A) → 201; `TRAIN_NUMBER_TAKEN` 409 |
| `GET /trains/{trainId}` | Detail | 404 |
| `PATCH /trains/{trainId}` | Edit / `status` deactivate (FR-TR-02/03) | `REFERENCED_RESOURCE` 409 if referenced and hard-delete attempted (no DELETE exists — FR-TR-04) |

### 3.3 Schedules

| Endpoint | Purpose | Notes |
|---|---|---|
| `GET /schedules` | Management list (FR-SC-06) | Query: `trainId`, `origin`, `destination` (codes), `status` (`active|paused|archived`), `date` (does it operate), pagination |
| `POST /schedules` | Create (FR-SC-01/02/05/07) | Body: `trainId`, `originStationId`, `destinationStationId`, `operatingDays[]` (0–6, ≥1, unique), `departureTime`, `arrivalTime` (`HH:mm`), `classes[]` (≥1: `code`, `name`, `capacity` 1–1000, `fare` ≥0, 2dp), `stops[]?` **only if OQ-04**, `operatorId?` (OQ-02A) → 201 |
| `GET /schedules/{scheduleId}` | Detail | 404 |
| `PATCH /schedules/{scheduleId}` | Edit future instances (FR-SC-03) | Partial: times, days, classes, status fields — **sold history untouched** (snapshot design, DB-02 §4); edits apply to the pattern going forward |
| `POST /schedules/{scheduleId}/pause` | Pause: no new bookings (FR-SC-04) | 200 → `{ status: "paused" }`; existing bookings intact |
| `POST /schedules/{scheduleId}/resume` | Resume | 200 → `{ status: "active" }` |

**Validation errors** (400 `VALIDATION_ERROR` with `details[]`): origin = destination (FR-SC-05), arrival ≤ departure, non-existent/inactive train or stations, duplicate active schedule for same train+route+departure (service guard, DB-03 §4 → 409 `DUPLICATE_SCHEDULE`), unknown class codes, malformed times.
**Archiving:** referenced-by-bookings schedules are set `status: archived` (never deleted — FR-SC-03); no DELETE endpoint.

---

## 4. Booking management

### 4.1 GET `/admin/bookings`

All bookings (FR-BH-04, UC-A05).
**Query:** `status` (comma-list), `serviceDateFrom/To`, `createdFrom/To`, `scheduleId`, `trainId`, `q` (bookingRef / passenger name / phone), `sortBy=createdAt` (default desc), `page`, `limit`.
**Success:** `200` → list rows (as API-03 §2.2 plus `userId`, `passengerName`, `classCode`) + `meta`. Index I8/I9-backed (DB-05).

### 4.2 GET `/admin/bookings/{bookingRef}`

Full detail — same payload as API-03 §2.3 **plus** `userId`, full `payments[]`, `cancellation`, `refund` (AD-03). 404 unknown.

### 4.3 POST `/admin/bookings/{bookingRef}/cancel`

| Field | Value |
|---|---|
| Purpose | Support/exception cancellation of any booking (AD-06, FR-CN-07, UC-A06) |
| Body | `reason` (required, 1–500 — support actions must be justified) |
| Success | `200` → updated booking (same rules as passenger cancel: policy computed at execution, seats released, refund record created when paid) |
| Errors | `INVALID_STATE` 409 (not cancellable state) · `CANCEL_WINDOW_CLOSED` 409 — *admin override pending OQ-11* *(assumption: Admin may cancel after deadline with reason recorded; fee/refund still policy-computed)* · `NOT_FOUND` 404 |
| Audit | `booking.cancelled` with actor, reason, before/after |

*Operator variant is GATED (API-04 §6.2, OQ-11).*

---

## 5. Payment management

### 5.1 GET `/admin/payments`

**Query:** `status` (comma-list incl. `failed`, `pending_reported`), `createdFrom/To`, `bookingRef`, `q` (paymentRef), `sortBy=createdAt`, `page`, `limit` — serves the exception queue (FR-DB-04) and support lookup (FR-PY-06).
**Success:** `200` → rows `{ paymentRef, bookingRef, attempt, amount, currency, status, validation: { validatedAt, result? }, mismatchReason?, createdAt }` + `meta`. **Gateway internals** (`valId`, `bankTranId`) appear only in detail (§5.2); never to passengers.

### 5.2 GET `/admin/payments/{paymentRef}`

Detail incl. `gateway: { sessionKey?, valId?, bankTranId?, cardType?, cardIssuer? }`, `validation`, `ipn` counters (DB-03 §7). 404 unknown.

### 5.3 POST `/admin/payments/{paymentRef}/revalidate`

| Field | Value |
|---|---|
| Purpose | Resolve an ambiguous payment: re-run server-side validation / `transactionQuery` against the gateway and apply the outcome (UC-A08, FR-PY-04, ARCH-04 §10) |
| Auth | Session · Roles: admin |
| Body | `{}` (gateway query is server-to-server; no client input) |
| Success | `200` → `{ data: { paymentRef, previousStatus, status, bookingStatus, resolvedAt } }` |
| Errors | `GATEWAY_UNAVAILABLE` 502 (timeout — no state change, retry later) · `NOT_FOUND` 404 · `INVALID_STATE` 409 (already terminal `validated` and reconciled — nothing to do) |
| Safety | Same idempotent confirmation path as IPN (DB-06 §7.4): revalidating a confirmed payment is a no-op; a mismatch sets `mismatchReason` and leaves booking untouched (AC-PY-08) |

---

## 6. Refund management

Refund machine: `requested → approved → processing → completed | failed` (FR-RF-02, DB-03 §8). Authority: Admin; Operator participation pending **OQ-11** (API-OPEN-3).

### 6.1 GET `/admin/refunds`

**Query:** `status` (comma-list), `createdFrom/To`, `bookingRef`, `sortBy=createdAt|amount`, `page`, `limit` — the approval queue ordered oldest-first (I14).
**Success:** `200` → rows `{ refundRef, bookingRef, paymentRef, amount, currency, status, reason, policy: { tierLabel, feeAmount, refundableAmount }, approvedBy?, failureReason?, createdAt }` + `meta`.

### 6.2 GET `/admin/refunds/{refundRef}`

Detail incl. `gateway: { refeId?, refundRefId?, bankTranId?, lastQueriedAt? }`, `processedAt` (DB-03 §8).

### 6.3 POST `/admin/refunds/{refundRef}/approve`

Transition `requested → approved` (FR-RF-04, UC-A07).
**Body:** `{}`. **Success:** `200` → refund with `approvedBy`, `approvedAt`.
**Errors:** `INVALID_STATE` 409 (not `requested` — second approver matches nothing, ARCH-05 §5 #7) · `NOT_FOUND` 404 · `FORBIDDEN` 403 (role).
**Side effect:** booking status moves to `refund_pending` (mirror, DB-06 §8.3). Audit: `refund.approved`.

### 6.4 POST `/admin/refunds/{refundRef}/process`

Execute the refund (FR-RF-03): calls gateway `initiateRefund` when `mode: "gateway"` (default), or records a manual bank transfer when `mode: "manual"` (**OQ-10 mechanism** — both supported behind one interface, ARCH-04 §9).
**Body:** `mode?` (`gateway|manual`), `note?` (required for manual).
**Success:** `200` → refund `status: "processing"` (gateway) or advanced state, with `gateway.refeId/refundRefId` populated when applicable.
**Errors:** `INVALID_STATE` 409 (not `approved`) · `PAYMENT_REQUIRED` 402 (no validated payment anchor) · `GATEWAY_UNAVAILABLE` 502 (stays `approved`, retryable) · `REFUND_NOT_SUPPORTED` 409 (gateway refuses this transaction — falls to manual mode) · `NOT_FOUND` 404.
**Invariants:** amount ≤ amount paid (FR-RF-05, enforced at creation) — no body amount field accepted.

### 6.5 POST `/admin/refunds/{refundRef}/retry`

Re-attempt a `failed` refund (FR-RF-07 — failure stays visible until resolved).
**Body:** `mode?` as §6.4. **Success:** `200` → back to `processing`. **Errors:** `INVALID_STATE` 409 (only `failed` is retryable) · `GATEWAY_UNAVAILABLE` 502.
**Completion:** gateway `refundQuery` polling (server-side job or the next `retry`/detail fetch) moves `processing → completed|failed`; when completed, booking mirror → `refunded` (DB-06 §8.3 R6).

---

## 7. Dashboard and exceptions

### 7.1 GET `/admin/dashboard`

| Field | Value |
|---|---|
| Purpose | System-wide KPIs, status distribution, recent bookings (FR-DB-01/02/03/05, UC-A01) |
| Query | `from`, `to` (date range, ≤ 366 days, default last 30 days) — metrics filterable (FR-DB-05) |

**Success:** `200`
```json
{ "data": {
  "range": { "from": "2026-11-14", "to": "2026-12-13" },
  "totals": { "bookings": 1284, "confirmed": 902, "revenue": 1043850.00, "currency": "BDT",
              "cancellations": 74, "refundsPending": 5 },
  "statusDistribution": { "pending_payment": 31, "confirmed": 902, "expired": 214,
                          "cancelled": 61, "cancelled_no_refund": 13, "refund_pending": 3,
                          "refunded": 5, "departed": 0, "completed": 55 },
  "recent": [ { "bookingRef": "RB-…", "status": "confirmed", "total": 1490.00, "createdAt": "…" } ] } }
```
`recent` = latest 10 (FR-DB-03); full list via §4.1. Revenue = Σ validated payments in range (payments-indexed, I13 — never a full scan, NFR-PERF-07).
**Errors:** `VALIDATION_ERROR` 400 (`from > to`, range too wide).

### 7.2 GET `/admin/dashboard/exceptions`

Actionable queues (FR-DB-04, UC-A08).
**Success:** `200`
```json
{ "data": {
  "paymentMismatches": { "count": 2, "items": [ { "paymentRef": "PY-…", "bookingRef": "RB-…", "mismatchReason": "amount_mismatch", "createdAt": "…" } ] },
  "pendingReported":   { "count": 1, "items": [ … ] },
  "failedRefunds":     { "count": 1, "items": [ { "refundRef": "RF-…", "failureReason": "…", "amount": 1309.50 } ] },
  "pendingRefunds":    { "count": 5, "items": [ … ] },
  "stalePendingBookings": { "count": 3, "items": [ { "bookingRef": "RB-…", "expiresAt": "…" } ] } } }
```
Each `items` capped (default 10) — counts are exact, lists paginate via the dedicated endpoints (§4.1/5.1/6.1).

---

## 8. Settings

### 8.1 PATCH `/admin/settings`

| Field | Value |
|---|---|
| Purpose | Update business policies — data, not code (FR-AD-08, UC-A04, NFR-MNT-02) |
| Body (partial) | `paymentWindowMinutes?` (1–120), `maxSeatsPerBooking?` (1–20), `bookingHorizonDays?` (1–365), `cancellationPolicy?` (array of `{ label, fromHoursBeforeDeparture, feePercent }`, sorted desc by hours, fees 0–100) |
| Success | `200` → full settings shape (public subset as `GET /settings`, minus `updatedBy`) |
| Errors | `VALIDATION_ERROR` 400 (ranges, overlapping tiers — tier validation rules are an **assumption**, see below) |
| Audit | `settings.updated` with before/after (NFR-SEC-10) |

**Never editable via API:** `currency` (`BDT` fixed, NFR-CMP-04), `timezone`, and **any gateway credential** (`store_id`/`store_passwd` are env-only — FR-PY-12; there is no API surface for secrets).
**Validation-rule gap:** exact tier rules (contiguous? overlapping allowed? `fromHoursBeforeDeparture` of `-1` for after-departure) are **[ASSUMPTION]** — confirm with stakeholder alongside OQ-09a.

---

## 9. GATED endpoints (excluded from MVP contract)

| Endpoint | Gate | Notes |
|---|---|---|
| `GET /admin/audit-logs` | **API-OPEN-12 (AD-10)** | Audit *writing* is MVP; *viewing* is "Phase 2 if not MVP". Planned query: `actorId`, `action`, `entityType`, `entityId`, `from/To`, pagination (I22–I24 exist in DB-05 regardless) |
| `GET /admin/reports/reconciliation` | **OQ-24 / API-OPEN-10** | Payments vs gateway `transactionQuery` over a date range; mismatch list only — never auto-resolved (ARCH-04 §10, DB-07 §7 R1–R8) |

---

## 10. Endpoint summary (this document)

| Method | Path | Roles | Gated | Key FRs |
|---|---|---|---|---|
| GET | `/admin/users` | admin | — | FR-PM-03, FR-OM-05 |
| POST | `/admin/users` | admin | — | FR-OM-01, FR-AU-02 |
| GET | `/admin/users/{userId}` | admin | — | FR-PM-03 |
| PATCH | `/admin/users/{userId}` | admin | — | FR-OM-02, FR-PM-03/04 |
| POST | `/admin/users/{userId}/password` | admin | — | FR-AU-07 |
| POST | `/stations` · PATCH `/stations/{id}` | admin, operator† | †OQ-03 | FR-ST-01/02 |
| GET/POST `/trains` · GET/PATCH `/trains/{id}` | admin, operator† | †OQ-02 | FR-TR-01…03 |
| GET/POST `/schedules` · GET/PATCH `/schedules/{id}` | admin, operator† | †OQ-02 | FR-SC-01…06 |
| POST | `/schedules/{id}/pause` · `/resume` | admin, operator† | †OQ-02 | FR-SC-04 |
| GET | `/admin/bookings` | admin | — | FR-BH-04, UC-A05 |
| GET | `/admin/bookings/{bookingRef}` | admin | — | AD-03 |
| POST | `/admin/bookings/{bookingRef}/cancel` | admin | — | FR-CN-07, UC-A06 |
| GET | `/admin/payments` · `/admin/payments/{paymentRef}` | admin | — | FR-PY-06, FR-DB-04 |
| POST | `/admin/payments/{paymentRef}/revalidate` | admin | — | UC-A08, FR-PY-04 |
| GET | `/admin/refunds` · `/admin/refunds/{refundRef}` | admin | — | FR-DB-04, UC-A07 |
| POST | `/admin/refunds/{refundRef}/approve` | admin | OQ-11 for operator | FR-RF-04 |
| POST | `/admin/refunds/{refundRef}/process` | admin | — | FR-RF-03 (OQ-10 mode) |
| POST | `/admin/refunds/{refundRef}/retry` | admin | — | FR-RF-07 |
| GET | `/admin/dashboard` | admin | — | FR-DB-01…03/05 |
| GET | `/admin/dashboard/exceptions` | admin | — | FR-DB-04, UC-A08 |
| PATCH | `/admin/settings` | admin | — | FR-AD-08, UC-A04 |
| GET | `/admin/audit-logs` | admin | **API-OPEN-12** | NFR-SEC-10 |
| GET | `/admin/reports/reconciliation` | admin | **OQ-24** | NFR-DC-06 |

---

*End of API-05. Next: `payment-apis.md`.*
