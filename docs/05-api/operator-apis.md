# Operator APIs — Railway Booking System

| Field | Value |
|---|---|
| Document ID | API-04 |
| Version | 0.1 |
| Status | Draft — for design review |
| Date | 2026-12-13 |
| Sources | API-01 (standards) · REQ-02 §3 (OP-01…07) · FR-BH-04, FR-PI-06, UC-O05/O06/O07 · ARCH-06 §3 (scope enforcement) |

> Conventions: [api-overview.md](./api-overview.md). Paths relative to `/api/v1`. All operator endpoints require a session with `role: operator`.

---

## 1. Scope model (the one thing that shapes this API)

**OQ-02 is unresolved** (per-operator fleet vs shared inventory). The contract is written so both options plug in **without changing a single path or payload**:

| | Option A (per-operator fleet) | Option B (shared/station staff) |
|---|---|---|
| `/operator/bookings` filter | only bookings whose `journey.trainId` ∈ operator's `operatorId`-scoped trains | all bookings (operational view) |
| `/operator/occupancy` | only own schedules | all schedules |
| `/operator/passengers` | passengers with bookings on own services | passengers with bookings on any service *(privacy note: API-OPEN-15)* |
| Master-data writes (API-05 §3) | only own trains/schedules; stations shared or scoped per **OQ-03** | all trains/schedules; stations per OQ-03 |

**Enforcement:** scope is applied **inside the service layer** as a mandatory query filter (ARCH-06 §3.1) — a missing scope filter is a defect caught by the IDOR test suite (AC-AU-06). Out-of-scope access → **404** (never 403 — existence must not leak).

**Everything below is read-only** except the two GATED write endpoints (§6) — operators never mutate financial records (REQ-02 §3.4).

---

## 2. Operational dashboard

### 2.1 GET `/operator/dashboard`

| Field | Value |
|---|---|
| Purpose | Operational dashboard: upcoming departures, occupancy snapshot (UC-O07, OP-06) |
| Auth | Session · Roles: operator |
| FR/UC | UC-O07, OP-05/06 · scope per §1 |

**Query:** `date` (default today, `YYYY-MM-DD`) — window is the day; `limit` for departures (default 20).

**Success:** `200`
```json
{ "data": {
  "date": "2026-12-20",
  "upcomingDepartures": [
    { "scheduleId": "…", "trainNumber": "701", "trainName": "Sonar Bangla Express",
      "origin": { "code": "DAC" }, "destination": { "code": "CTG" },
      "departureTime": "16:30",
      "occupancy": [ { "classCode": "sleeper", "capacity": 200, "held": 6, "consumed": 26, "remaining": 168 } ] } ],
  "totals": { "departures": 5, "confirmedBookings": 118, "pendingBookings": 9, "cancellations": 4 } } }
```
Occupancy counters come from `seat_inventories` (live, read-only — DB-01 P2); `totals` scoped to the operator's services.
**Errors:** `AUTH_REQUIRED` 401 · `FORBIDDEN` 403 (non-operator) · `VALIDATION_ERROR` 400.

---

## 3. Scoped booking views

### 3.1 GET `/operator/bookings`

| Field | Value |
|---|---|
| Purpose | Bookings within operator scope (FR-BH-04, OP-05) |
| Auth | Session · Roles: operator |

**Query:** `status` (comma-list, 9-value enum), `serviceDateFrom/To`, `createdFrom/To`, `scheduleId`, `q` (bookingRef / traveller name / contact phone substring), `sortBy=createdAt` (default desc), `page`, `limit`.
**Success:** `200` → `data: [{ bookingRef, status, serviceDate, trainNumber, origin, destination, seatCount, classCode, total, passengerName, createdAt }]` + `meta`.
*`passengerName` = first traveller — traveller data visible to Operator per FR-PI-06; PII minimised to what the operational task needs (NFR-SEC-14).*
**Errors:** `AUTH_REQUIRED` 401 · `FORBIDDEN` 403 · `VALIDATION_ERROR` 400.

### 3.2 GET `/operator/bookings/{bookingRef}`

| Field | Value |
|---|---|
| Purpose | Scoped booking detail (same payload as passenger detail, API-03 §2.3, plus support fields) |
| Auth | Session · Roles: operator |
| Ownership | In-scope booking → 200; out-of-scope or unknown → **404** (identical — IDOR defence) |

**Extra fields vs passenger view:** `userId`, full `payments[]` (including `gateway.valId` masked), `cancellation` detail — operational support needs them (FR-PI-06); still **no** card data (never exists) and no other passengers' bookings.
**Errors:** `NOT_FOUND` 404 · `AUTH_REQUIRED` 401.

---

## 4. Occupancy

### 4.1 GET `/operator/occupancy`

| Field | Value |
|---|---|
| Purpose | Precise capacity counters for one service (UC-O05) — the numbers operators manage sales against |
| Auth | Session · Roles: operator (scoped) |

**Query (all required):** `scheduleId` (ObjectId), `date` (`YYYY-MM-DD`), optional `classCode` (omit = all classes).
**Success:** `200`
```json
{ "data": { "scheduleId": "…", "serviceDate": "2026-12-20",
            "classes": [ { "classCode": "sleeper", "capacity": 200, "remaining": 168, "held": 6, "consumed": 26,
                           "pendingBookings": 3, "confirmedBookings": 14 } ] } }
```
Counters are authoritative (`capacity = remaining + held + consumed`, DB-06 §1.1); the booking counts are a bounded read for context (I9 index), **never** the source of availability.
**Errors:** `NOT_FOUND` 404 (unknown schedule or out of scope) · `DATE_OUT_OF_RANGE` 400 · `VALIDATION_ERROR` 400.

---

## 5. Passenger lookup

### 5.1 GET `/operator/passengers`

| Field | Value |
|---|---|
| Purpose | Find a passenger (by contact details) to assist with their booking on operator's services (FR-PI-06) |
| Auth | Session · Roles: operator |
| Privacy | **API-OPEN-15** — assumption: only passengers **with bookings in scope**; returns minimal fields |

**Query:** `q` (required, 3+ chars — matches name, email, or phone), `page`, `limit` (default 20).
**Success:** `200`
```json
{ "data": [ { "userId": "665f…60", "name": "Rahim Uddin",
              "email": "r***@example.com", "phone": "+88017***5678",
              "bookingsInScope": 3, "lastBookingRef": "RB-7QK2M9XA" } ],
  "meta": { "page": 1, "limit": 20, "total": 1, "totalPages": 1 } }
```
**PII masking:** email/phone partially masked in list view (NFR-SEC-14); full contact appears only inside a specific in-scope booking detail (§3.2), which the operator has an operational reason to open.
**Errors:** `VALIDATION_ERROR` 400 (`q` shorter than 3) · `FORBIDDEN` 403 · `RATE_LIMITED` 429 (standard class — lookup is enumeration-adjacent).
**Not a general user search:** passengers with **no** in-scope bookings are invisible — this is a booking-assistance tool, not a customer database (REQ-02 §3.4: operators cannot manage users).

---

## 6. GATED write endpoints (not implementable until decided)

### 6.1 POST `/operator/bookings` — **GATED: OQ-07 / API-OPEN-2**

| Field | Value |
|---|---|
| Purpose | Book on behalf of a passenger at a counter (FR-BK-11, REQ-02 matrix) |
| Status | **Designed, excluded from MVP OpenAPI set** until OQ-07 answers: (a) allowed at all? (b) who pays — passenger pays at gateway, or operator records a counter payment? |

**Planned shape:** same body as `POST /bookings` (API-03 §2.1) **plus** `passenger.userId` (existing account, looked up via §5) or `passenger.contact` (walk-up, no account — *pending decision*). Session user recorded as `createdBy` for audit.
**Payment responsibility is the blocker:** the approved workflow confirms bookings **only** via validated gateway payment (BR-A-05/FR-CF-01) — a counter/cash booking would need an OQ-10-class exception path that does not exist in the approved architecture. **Until answered: no on-behalf creation, no workaround.**

### 6.2 POST `/operator/bookings/{bookingRef}/cancel` — **GATED: OQ-11 / API-OPEN-3**

| Field | Value |
|---|---|
| Purpose | Operator cancels an arbitrary (in-scope) booking for support (OP-07, FR-CN-07) |
| Status | **Excluded from MVP set** — default interim rule: **Admin-only** cancellation of others' bookings (API-05 §4.3) |
| Planned shape | Identical to passenger cancel (API-03 §2.4) with `source: operator` recorded in `cancellation.source` (DB-03 §6) |

---

## 7. Master-data management (shared endpoints, pointer)

Operators manage trains/stations/schedules through the **same endpoints as Admin** (documented in [admin-apis.md](./admin-apis.md) §3) — with role `operator` allowed and scope injected per §1. Summary:

| Endpoint | Operator permission | Gate |
|---|---|---|
| `GET/POST /trains`, `GET/PATCH /trains/{trainId}` | create/edit/deactivate within scope | OP-02, scope = OQ-02 |
| `POST /stations`, `GET/PATCH /stations/{stationId}` | create/edit **only if** OQ-03 delegates stations | OP-03, **OQ-03** |
| `GET/POST /schedules`, `GET/PATCH /schedules/{id}`, `pause`, `resume` | create/edit/pause within scope | OP-04, scope = OQ-02 |

**Refund/cancellation assistance (UC-O06)** is OQ-11-gated (§6.2); until then operators can *view* in-scope exceptions via §2/§3 but act only through Admin escalation.

---

## 8. Endpoint summary (this document)

| Method | Path | Auth | Roles | Gated | Key refs |
|---|---|---|---|---|---|
| GET | `/operator/dashboard` | S | operator | — | UC-O07, OP-06 |
| GET | `/operator/bookings` | S | operator | — | FR-BH-04, OP-05 |
| GET | `/operator/bookings/{bookingRef}` | S | operator | — | FR-BH-04, FR-PI-06 |
| GET | `/operator/occupancy` | S | operator | — | UC-O05 |
| GET | `/operator/passengers` | S | operator | — | FR-PI-06, API-OPEN-15 |
| POST | `/operator/bookings` | S | operator | **OQ-07** | FR-BK-11 |
| POST | `/operator/bookings/{bookingRef}/cancel` | S | operator | **OQ-11** | FR-CN-07, UC-O06 |
| *(pointer)* | master-data endpoints in API-05 §3 | S | operator (scoped) | OQ-02/03 | OP-02…04 |

**Open decisions:** OQ-02 (scope shape — §1) · OQ-03 (station ownership) · OQ-07 (on-behalf) · OQ-11 (cancel/refund authority) · API-OPEN-15 (lookup privacy).

---

*End of API-04. Next: `admin-apis.md`.*
