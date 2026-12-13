# Passenger APIs — Railway Booking System

| Field | Value |
|---|---|
| Document ID | API-03 |
| Version | 0.1 |
| Status | Draft — for design review |
| Date | 2026-12-13 |
| Sources | API-01 (standards) · FR-SE-*, FR-AV-*, FR-BK-*, FR-PI-*, FR-CN-*, FR-BH-*, FR-TK-*, FR-NT-*, FR-RF-06 · ARCH-05 (flow), DB-03/06 (fields, states) |

> Conventions, envelope, error contract: [api-overview.md](./api-overview.md) · [error-handling.md](./error-handling.md). Paths relative to `/api/v1`. **Ownership rule:** every `/bookings`, `/payments`, `/notifications` item below returns **404** for resources not owned by the caller (FR-AU-05, AC-AU-06).

---

## 1. Public catalogue and search (no session)

### 1.1 GET `/stations`

| Field | Value |
|---|---|
| Purpose | Station picker data for search (FR-ST-05); management list uses the same endpoint with staff privileges |
| Auth | Public |
| Roles | — (public sees `status: active` only; Operator/Admin additionally see `inactive` and pass `status` filter) |
| FR/UC | FR-ST-05 · UC-P03 |

**Query:** `q` (substring on code/name/city), `status` (staff only), `page`, `limit` (default 50, max 100), `sortBy=name|code|city`.
**Success:** `200` → `data: [{ stationId, code, name, city, address?, status }]` + `meta`.
**Errors:** `VALIDATION_ERROR` 400 (bad `status` for public caller is silently ignored → active only; *decision: filter injection is neutralised, not rejected*).

### 1.2 GET `/search/schedules`

| Field | Value |
|---|---|
| Purpose | Route/date search with fares and remaining seats (FR-SE-01…07) |
| Auth | **Public** (assumption, OQ-14 — booking still requires login) |
| Roles | — |
| FR/UC | FR-SE-01…07 · UC-P03 |
| Performance | p95 ≤ 1.5 s (NFR-PERF-01); two indexed reads: schedules (I1) + inventories (I4), DB-05 §4 |

**Query parameters**

| Param | Type | Required | Validation / notes |
|---|---|---|---|
| `origin` | string | yes | station **code**, must exist & be active |
| `destination` | string | yes | station code ≠ origin (FR-SC-05) |
| `date` | string | yes | `YYYY-MM-DD`, within `[today, today + bookingHorizonDays]` → else 400 `DATE_OUT_OF_RANGE` |
| `class` | string | no | filter to one class code (FR-SE-08 filter is Phase 2 — basic class filter is free with the shape) |
| `sortBy` | enum | no | `departureTime` (default) \| `arrivalTime` \| `duration` \| `fare` (FR-SE-04) |
| `sortOrder` | enum | no | `asc` (default) \| `desc` |
| `page`, `limit` | int | no | defaults 1 / 20 |

**Success:** `200`
```json
{ "data": [
  { "scheduleId": "665f1c2e8b3f9a1d2c4e5f90",
    "trainNumber": "701", "trainName": "Sonar Bangla Express",
    "origin": { "code": "DAC", "name": "Kamalapur Railway Station" },
    "destination": { "code": "CTG", "name": "Chattogram Railway Station" },
    "serviceDate": "2026-12-20",
    "departureTime": "16:30", "arrivalTime": "23:00", "durationMinutes": 390,
    "classes": [
      { "code": "ac_sleeper", "name": "AC Sleeper", "fare": 1455.00, "remaining": 42 },
      { "code": "sleeper",    "name": "Sleeper",    "fare": 745.00,  "remaining": 168 },
      { "code": "general",    "name": "General",    "fare": 445.00,  "remaining": 210 }
    ] } ],
  "meta": { "page": 1, "limit": 20, "total": 3, "totalPages": 1 } }
```
**Errors:** `VALIDATION_ERROR` 400 (missing/invalid params, origin = destination) · `DATE_OUT_OF_RANGE` 400 · `STATION_NOT_FOUND` 404 (unknown code) · `RATE_LIMITED` 429 (standard class).

**Rules:** results include only schedules operating on `date` (FR-SE-03); availability may be ≤ 2 s stale (NFR-DC-10) — the booking action re-validates live (FR-AV-06); `remaining: 0` rows still listed (user sees "sold out" rather than vanishing trains); explicit empty `data: []` for no results (FR-SE-06).

### 1.3 GET `/schedules/{scheduleId}/availability`

| Field | Value |
|---|---|
| Purpose | Live availability for one schedule + date (detail page, date navigation FR-SE-05) |
| Auth | Public |
| FR/UC | FR-AV-01, FR-SE-05 · UC-P04 |

**Path:** `scheduleId` (ObjectId, 400 `INVALID_PATH_PARAM` if malformed).
**Query:** `date` (required, `YYYY-MM-DD`, within horizon).
**Success:** `200`
```json
{ "data": {
  "scheduleId": "…", "serviceDate": "2026-12-20", "status": "active",
  "trainNumber": "701", "trainName": "Sonar Bangla Express",
  "departureTime": "16:30", "arrivalTime": "23:00",
  "classes": [ { "code": "sleeper", "name": "Sleeper", "fare": 745.00, "capacity": 200, "remaining": 168 } ] } }
```
**Errors:** `NOT_FOUND` 404 (unknown/paused schedule) · `DATE_OUT_OF_RANGE` 400 · `VALIDATION_ERROR` 400.
**Rules:** paused/archived schedules → 404 for new searches (FR-SC-04); counters read from `seat_inventories`, never aggregated from bookings (ADR-011).

---

## 2. Booking creation

### 2.1 POST `/bookings`

| Field | Value |
|---|---|
| Purpose | Create a booking: validate, **hold seats atomically**, return pending booking (FR-BK-01…09) |
| Auth | Session required |
| Roles | P, O, A — **for themselves only** (on-behalf is GATED: API-OPEN-2/OQ-07, admin/operator use their own endpoints) |
| FR/UC | FR-BK-01…09, FR-PI-01…03, FR-AV-03/05/06 · UC-P05 |
| Mechanism | Hold-first ordering + conditional `$inc` guard (ARCH-05 §3.3, DB-06 §3.1) |

**Headers:** `Idempotency-Key` — optional client UUID (see API-OPEN-11).

**Request body**

| Field | Type | Required | Validation |
|---|---|---|---|
| `scheduleId` | ObjectId | yes | exists, `status: active`, not paused (FR-SC-04) |
| `serviceDate` | string | yes | `YYYY-MM-DD`, ≥ today, ≤ horizon, must be an operating day of the schedule (FR-SC-07) |
| `classCode` | string | yes | ∈ schedule's `classes[]` |
| `seatCount` | int | yes | 1 … `settings.maxSeatsPerBooking` (OQ-20, assumed 6) — else 400 `SEAT_LIMIT_EXCEEDED` |
| `travellers[]` | array | yes | length **must equal** `seatCount`; each: `name` (1–100), `age` (0–120 int), `gender` (`male\|female\|other`) *(assumption, FR-PI-01)*; `seatNumber` ignored (auto-assign at confirmation, OQ-12) |
| `contact.phone` | string | yes | phone format (FR-PI-02) |
| `contact.email` | string | yes | email format |

**Not accepted:** `pricing`/`amount` (server-computed, FR-BK-06), `status`, `bookingRef`, `userId` (session-derived), `expiresAt` (server).

**Success:** `201` + `Location: /api/v1/bookings/{bookingRef}`
```json
{ "data": {
  "bookingRef": "RB-7QK2M9XA",
  "status": "pending_payment",
  "seatCount": 2, "classCode": "sleeper",
  "journey": { "…": "snapshot: train, stations, date, times, farePerSeat" },
  "pricing": { "subtotal": 1490.00, "total": 1490.00, "currency": "BDT" },
  "expiresAt": "2026-12-13T09:30:00.000Z",
  "travellers": [ { "name": "Rahim Uddin", "age": 32, "gender": "male" } ],
  "contact": { "phone": "+8801712345678", "email": "rahim.uddin@example.com" },
  "createdAt": "2026-12-13T09:15:00.000Z" } }
```
**Idempotent replay:** same `Idempotency-Key` within 24 h → `200` with the **original** booking (no second hold).

**Errors**

| Code | Status | When |
|---|---|---|
| `VALIDATION_ERROR` | 400 | Schema, traveller/seatCount mismatch, past/out-of-horizon date, non-operating day |
| `NOT_FOUND` | 404 | Unknown schedule or classCode-not-in-schedule |
| `INSUFFICIENT_AVAILABILITY` | 409 | Guard failed — seats sold concurrently (FR-AV-05); message states remaining count (NFR-ERR-02) |
| `SEAT_LIMIT_EXCEEDED` | 400 | seatCount > max |
| `SCHEDULE_UNAVAILABLE` | 409 | Schedule paused/archived between search and booking (FR-SC-04) |
| `BOOKING_WINDOW` | 409 | Booking horizon violated (settings) |
| `RATE_LIMITED` | 429 | default class |

**Ordering guarantee:** inventory hold succeeds **before** the booking document exists; a crash in between leaves a time-bounded hold released by the sweep (DB-06 §5 W1) — never an oversell.

### 2.2 GET `/bookings` (own history)

| Field | Value |
|---|---|
| Purpose | Chronological list of caller's bookings (FR-BH-01/02) |
| Auth | Session required |
| Roles | P, O, A — always scoped to **caller's own** bookings (staff wanting all/ scoped data use their dedicated endpoints) |

**Query:** `status` (comma-list from the 9-value enum), `serviceDateFrom`, `serviceDateTo`, `createdFrom`, `createdTo` (date semantics: see API-OPEN-14 — both offered), `sortBy=createdAt` (default, desc), `page`, `limit`.
**Success:** `200` → `data: [{ bookingRef, status, seatCount, classCode, journey: { trainNumber, trainName, origin, destination, serviceDate, departureTime }, pricing: { total, currency }, expiresAt?, createdAt }]` + `meta`.
**Errors:** `AUTH_REQUIRED` 401 · `VALIDATION_ERROR` 400.

### 2.3 GET `/bookings/{bookingRef}` (detail + ticket)

| Field | Value |
|---|---|
| Purpose | Full booking detail; for confirmed bookings this payload **is the ticket** (FR-TK-01…04, FR-BK-10, FR-RF-06) |
| Auth | Session required |
| Roles | P, O, A — owner only (404 otherwise) |
| FR/UC | FR-BK-10, FR-TK-01…04, FR-BH-03, FR-RF-06 · UC-P07, UC-P08, UC-P11 |

**Path:** `bookingRef` (`RB-…`, 400 if malformed format).
**Success:** `200`
```json
{ "data": {
  "bookingRef": "RB-7QK2M9XA", "status": "confirmed",
  "seatCount": 2, "classCode": "sleeper",
  "journey": { "scheduleId": "…", "serviceDate": "2026-12-20",
               "trainNumber": "701", "trainName": "Sonar Bangla Express",
               "origin": { "code": "DAC", "name": "Kamalapur Railway Station" },
               "destination": { "code": "CTG", "name": "Chattogram Railway Station" },
               "departureTime": "16:30", "arrivalTime": "23:00", "farePerSeat": 745.00 },
  "travellers": [ { "name": "Rahim Uddin", "age": 32, "gender": "male", "seatNumber": "S-14" } ],
  "contact": { "phone": "+8801712345678", "email": "rahim.uddin@example.com" },
  "pricing": { "subtotal": 1490.00, "total": 1490.00, "currency": "BDT" },
  "expiresAt": null, "confirmedAt": "2026-12-13T09:17:42.000Z",
  "payments": [ { "paymentRef": "PY-…", "attempt": 1, "status": "validated", "amount": 1490.00, "createdAt": "…" } ],
  "cancellation": null, "refund": null,
  "ticket": { "printable": true, "status": "CONFIRMED" },
  "createdAt": "…" } }
```
**Ticket payload (`ticket`):** present for every booking; `status` mirrors booking (`CONFIRMED` / `CANCELLED` / `PENDING` / `EXPIRED`) so a cancelled ticket displays CANCELLED and is unusable (FR-TK-04). Fields: bookingRef, traveller names, train, date, origin/destination, times, class, seat numbers, fare paid, status (FR-TK-01).
**`refund` block** (when exists): `{ refundRef, status, amount, currency, policy: {…}, processedAt? }` — passenger-visible refund status (FR-RF-06).
**Errors:** `NOT_FOUND` 404 (unknown **or** not yours — identical response, IDOR defence) · `AUTH_REQUIRED` 401.
**Rules:** payload assembled from embedded snapshot + read-only joins (payments/refunds by reference) — history never rewritten by later schedule edits (FR-SC-03, AC-TK-02). PDF/QR download: Phase 2 (FR-TK-05/06).

### 2.4 POST `/bookings/{bookingRef}/cancel`

| Field | Value |
|---|---|
| Purpose | Cancel own booking — abandon pending (no penalty, FR-BK-07/FR-CN-06) or cancel confirmed per policy (FR-CN-01…05) |
| Auth | Session required |
| Roles | P, O, A — **owner only** (staff use `/admin/...` or gated `/operator/...`) |
| FR/UC | FR-CN-01…06, FR-BK-07, FR-RF-01 · UC-P10 |
| Mechanism | Booking transition first (atomic with embedded `cancellation`), then inventory release (DB-06 §3.5) |

**Request body**

| Field | Type | Required | Validation |
|---|---|---|---|
| `reason` | string | no | 1–500 chars; recorded as `cancellation.reason` (FR-CN-04) |

**Behaviour by state**

| Booking state | Result |
|---|---|
| `pending_payment` | → `cancelled_no_refund`, hold released immediately, **no refund** (FR-BK-07) → 200 |
| `confirmed`, before deadline, before departure | → `cancelled`, embedded policy snapshot (fee/refundable computed at cancel time, FR-CN-02), seats released (FR-CN-03), refund record `requested` (FR-RF-01) → 200 |
| `confirmed`, after deadline / after departure | → 409 `CANCEL_WINDOW_CLOSED` with clear message (FR-CN-05, NFR-ERR-02) — **no state change** |
| `expired`, `cancelled*`, `refund_*`, `departed`, `completed` | → 409 `INVALID_STATE` (FR-CN-09: cancelled is final) |

**Success:** `200` → full booking shape (as §2.3) with updated `status`, `cancellation`, and `refund` block.
**Errors:** `NOT_FOUND` 404 · `INVALID_STATE` 409 · `CANCEL_WINDOW_CLOSED` 409 · `VALIDATION_ERROR` 400 · `CONFLICT` 409 (concurrent transition — retry shows current state).
**Rules:** policy tiers read from `settings.cancellationPolicy` at execution time (NFR-MNT-02, OQ-09a); whole-booking only (OQ-21); passenger cannot execute refunds — refund lifecycle is Admin-gated (§6).

---

## 3. Payment endpoints (passenger side)

Full payment design, callbacks, IPN: [payment-apis.md](./payment-apis.md). Passenger-facing pair:

### 3.1 POST `/bookings/{bookingRef}/payments`

| Field | Value |
|---|---|
| Purpose | Create payment attempt + gateway session; returns hosted-checkout redirect URL (FR-PY-01/02) |
| Auth | Session required — **owner only** |
| Roles | P, O, A (own pending booking) |
| FR/UC | FR-PY-01/02, FR-BK-09 · UC-P06 |

**Body:** empty `{}` — amount/currency/tran_id computed server-side (never client-supplied).
**Success:** `201`
```json
{ "data": { "paymentRef": "PY-20261213-091500-7QK2", "bookingRef": "RB-7QK2M9XA",
            "amount": 1490.00, "currency": "BDT",
            "redirectUrl": "https://sandbox.sslcommerz.com/gwprocess/v4/process.php?…",
            "expiresAt": "2026-12-13T09:30:00.000Z" } }
```
Frontend performs a **full-page redirect** to `redirectUrl` (hosted checkout — no embedding, ADR-006).

**Errors**

| Code | Status | When |
|---|---|---|
| `NOT_FOUND` | 404 | unknown/not-owned booking |
| `INVALID_STATE` | 409 | booking not `pending_payment` (already confirmed/cancelled/expired) |
| `PAYMENT_IN_FLIGHT` | 409 | an `initiated`/`session_active` attempt exists — response includes its `paymentRef` + `redirectUrl` if still valid (FR-BK-09, double-click) |
| `PAYMENT_WINDOW_EXPIRED` | 409 | `expiresAt` passed (sweep may not have fired yet — fail closed) |
| `GATEWAY_UNAVAILABLE` | 502 | init call failed/timeout — **no state change**; booking stays pending, retry allowed (NFR-REL-05) |
| `SERVICE_DISABLED` | 503 | payments feature flag off (NFR-AVA-03) |
| `RATE_LIMITED` | 429 | payment class |

### 3.2 GET `/payments/{paymentRef}`

| Field | Value |
|---|---|
| Purpose | Poll attempt status while the success page shows "confirming…" (FR-PY-06) |
| Auth | Session required — owner via booking (404 otherwise) |
| Roles | P, O, A |

**Success:** `200`
```json
{ "data": { "paymentRef": "PY-…", "bookingRef": "RB-…", "attempt": 1,
            "status": "validated", "amount": 1490.00, "currency": "BDT",
            "bookingStatus": "confirmed",
            "validatedAt": "2026-12-13T09:17:40.000Z", "updatedAt": "…" } }
```
`status` ∈ `initiated|session_active|validated|failed|cancelled|pending_reported|expired` (DB-03 §7); `bookingStatus` is the mirror the UI should trust for navigation (FR-CF-03).
**Errors:** `NOT_FOUND` 404 · `AUTH_REQUIRED` 401.
**Rules:** never exposes gateway internals beyond status (no `valId`/`bankTranId` to passengers — support data, NFR-SEC-14).

---

## 4. History and ticket notes

| Topic | Contract |
|---|---|
| History retention | Cancelled/expired bookings stay in history forever (FR-BH-05) — no delete endpoint exists |
| Status filter | The 9-value enum (DB-03 §6); unknown value → 400 `VALIDATION_ERROR` |
| Detail access pattern | One document read for the ticket (embedded snapshot) — why there is no tickets collection (DB-01 §3) |
| Traveller immutability | No endpoint edits travellers on a confirmed booking (FR-PI-05, OQ-13) — Phase 2 adds controlled correction (FR-PI-07) |

---

## 5. Refund visibility (passenger)

No write endpoint for passengers — refunds are viewed **inside booking detail** (`refund` block, §2.3; FR-RF-06, UC-P11). Passengers can: cancel (which creates the refund request) and watch status. Approval/execution endpoints are Admin-only (API-05 §6).

---

## 6. Notifications

### 6.1 GET `/notifications`

| Field | Value |
|---|---|
| Purpose | In-app feed of material state changes (FR-NT-01) |
| Auth | Session required — caller's own only |

**Query:** `unreadOnly=true` (default `false`), `type` (enum filter), `page`, `limit` (default 20), `sortBy=createdAt` (desc).
**Success:** `200`
```json
{ "data": [ { "notificationId": "665f…ff0", "type": "booking_confirmed",
              "title": "Booking confirmed",
              "body": "Your booking RB-7QK2M9XA for 20 Dec 2026 (Sonar Bangla Express) is confirmed.",
              "data": { "bookingRef": "RB-7QK2M9XA", "amount": 1490.00 },
              "readAt": null, "createdAt": "2026-12-13T09:17:43.000Z" } ],
  "meta": { "page": 1, "limit": 20, "total": 4, "totalPages": 1, "unreadCount": 2 } }
```
`type` enum: `booking_confirmed|payment_failed|payment_pending|booking_expired|booking_cancelled|refund_updated` (DB-03 §10).
**Errors:** `AUTH_REQUIRED` 401 · `VALIDATION_ERROR` 400.

### 6.2 POST `/notifications/{notificationId}/read`

Mark one as read (FR-NT-01).
**Success:** `200` → updated notification (`readAt` set). **Errors:** `NOT_FOUND` 404 (unknown **or** not yours) · `INVALID_STATE` 409 not used — marking an already-read notification is an idempotent 200.

**Phase 2 (not in contract):** mark-all-read (`POST /notifications/read-all`), email/SMS delivery status (OQ-16, FR-NT-02), expiry reminders (FR-NT-03).

---

## 7. Endpoint summary (this document)

| Method | Path | Auth | Roles | Key FRs |
|---|---|---|---|---|
| GET | `/stations` | Public | — (staff extras) | FR-ST-05 |
| GET | `/search/schedules` | Public | — | FR-SE-01…07 |
| GET | `/schedules/{scheduleId}/availability` | Public | — | FR-AV-01 |
| POST | `/bookings` | S | P,O,A (self) | FR-BK-01…09 |
| GET | `/bookings` | S | P,O,A (own) | FR-BH-01/02 |
| GET | `/bookings/{bookingRef}` | S | P,O,A (own) | FR-BK-10, FR-TK-01…04, FR-RF-06 |
| POST | `/bookings/{bookingRef}/cancel` | S | P,O,A (own) | FR-CN-01…06 |
| POST | `/bookings/{bookingRef}/payments` | S | P,O,A (own) | FR-PY-01/02 |
| GET | `/payments/{paymentRef}` | S | P,O,A (own) | FR-PY-06 |
| GET | `/notifications` | S | P,O,A (own) | FR-NT-01 |
| POST | `/notifications/{notificationId}/read` | S | P,O,A (own) | FR-NT-01 |

**Open decisions touching this document:** OQ-14 (search publicness, assumed yes) · OQ-09 (window value) · OQ-09a (cancel tiers) · OQ-12 (seat numbers, assumed auto) · OQ-20 (max seats, assumed 6) · OQ-21 (whole-booking only) · OQ-07 (on-behalf — not here) · API-OPEN-11 (idempotency key storage) · API-OPEN-14 (history date filters).

---

*End of API-03. Next: `operator-apis.md`.*
