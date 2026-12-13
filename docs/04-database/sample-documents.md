# Sample Documents — Railway Booking System

| Field | Value |
|---|---|
| Document ID | DB-08 |
| Version | 0.1 |
| Status | Draft — for design review |
| Date | 2026-12-13 |
| Sources | DB-01 (conventions) · DB-03 (field names — **binding**) · DB-06/DB-07 (states) |

> Illustrative documents for **all 12 collections**, consistent with [schema-specifications.md](./schema-specifications.md). Values marked *(assumption)* are pending open questions (REQ-05). ObjectIds are shown in Mongo hex form for realism; formats (`RB-…`, `PY-…`) follow DB-03. Currency is BDT throughout; service dates are Asia/Dhaka business days.

---

## 1. `users`

```json
{
  "_id": { "$oid": "665f1c2e8b3f9a1d2c4e5f60" },
  "role": "passenger",
  "name": "Rahim Uddin",
  "email": "rahim.uddin@example.com",
  "phone": "+8801712345678",
  "passwordHash": "$2b$12$N.q3f0kPz1s9Yb0mR8vJUe6XwKkQnH3dJ5mC7aB9cD1eF2gH3iJ4k",
  "status": "active",
  "profile": {
    "dateOfBirth": { "$date": "1994-05-14T00:00:00Z" },
    "gender": "male"
  },
  "lastLoginAt": { "$date": "2026-12-13T08:41:00Z" },
  "createdAt": { "$date": "2026-11-02T06:15:00Z" },
  "updatedAt": { "$date": "2026-12-13T08:41:00Z" }
}
```

```json
{
  "_id": { "$oid": "665f1c2e8b3f9a1d2c4e5f61" },
  "role": "operator",
  "name": "Karim Rahman",
  "email": "karim.rahman@example.com",
  "phone": "+8801812345678",
  "passwordHash": "$2b$12$R.7tY2mQx4nB6kL8pJ0oU1vW3xA5zC7dE9fG0hI1jK2lM3nO4pQ5r",
  "status": "active",
  "createdBy": { "$oid": "665f1c2e8b3f9a1d2c4e5f62" },
  "lastLoginAt": { "$date": "2026-12-12T14:02:00Z" },
  "createdAt": { "$date": "2026-10-20T09:00:00Z" },
  "updatedAt": { "$date": "2026-12-12T14:02:00Z" }
}
```

*(`passwordHash` is `select: false` — shown here only to document its shape; queries never return it.)*

## 2. `stations`

```json
{
  "_id": { "$oid": "665f1c2e8b3f9a1d2c4e5f70" },
  "code": "DAC",
  "name": "Kamalapur Railway Station",
  "city": "Dhaka",
  "address": "Komlapur, Dhaka 1211",
  "status": "active",
  "createdAt": { "$date": "2026-10-01T08:00:00Z" },
  "updatedAt": { "$date": "2026-10-01T08:00:00Z" }
}
```

```json
{
  "_id": { "$oid": "665f1c2e8b3f9a1d2c4e5f71" },
  "code": "CTG",
  "name": "Chattogram Railway Station",
  "city": "Chattogram",
  "address": "Chattogram Cantonment, Chattogram 4000",
  "status": "active",
  "createdAt": { "$date": "2026-10-01T08:00:00Z" },
  "updatedAt": { "$date": "2026-10-01T08:00:00Z" }
}
```

```json
{
  "_id": { "$oid": "665f1c2e8b3f9a1d2c4e5f72" },
  "code": "ZYL",
  "name": "Sylhet Railway Station",
  "city": "Sylhet",
  "status": "active",
  "createdAt": { "$date": "2026-10-01T08:00:00Z" },
  "updatedAt": { "$date": "2026-10-01T08:00:00Z" }
}
```

## 3. `trains`

```json
{
  "_id": { "$oid": "665f1c2e8b3f9a1d2c4e5f80" },
  "number": "701",
  "name": "Sonar Bangla Express",
  "description": "Intercity express, Dhaka – Chattogram",
  "status": "active",
  "createdBy": { "$oid": "665f1c2e8b3f9a1d2c4e5f62" },
  "createdAt": { "$date": "2026-10-05T10:00:00Z" },
  "updatedAt": { "$date": "2026-10-05T10:00:00Z" }
}
```

```json
{
  "_id": { "$oid": "665f1c2e8b3f9a1d2c4e5f81" },
  "number": "787",
  "name": "Subarna Express",
  "description": "Intercity express, Dhaka – Chattogram",
  "status": "active",
  "createdAt": { "$date": "2026-10-05T10:00:00Z" },
  "updatedAt": { "$date": "2026-10-05T10:00:00Z" }
}
```

*(OQ-02 pending: if per-operator scoping is chosen, `operatorId` references the operator's `users` document.)*

## 4. `schedules`

```json
{
  "_id": { "$oid": "665f1c2e8b3f9a1d2c4e5f90" },
  "trainId": { "$oid": "665f1c2e8b3f9a1d2c4e5f80" },
  "originStationId": { "$oid": "665f1c2e8b3f9a1d2c4e5f70" },
  "destinationStationId": { "$oid": "665f1c2e8b3f9a1d2c4e5f71" },
  "operatingDays": [1, 2, 3, 4, 5, 6, 0],
  "departureTime": "16:30",
  "arrivalTime": "23:00",
  "classes": [
    { "code": "ac_sleeper", "name": "AC Sleeper", "capacity": 100, "fare": 1455.00 },
    { "code": "sleeper",    "name": "Sleeper",    "capacity": 200, "fare": 745.00 },
    { "code": "general",    "name": "General",    "capacity": 300, "fare": 445.00 }
  ],
  "status": "active",
  "createdAt": { "$date": "2026-10-10T07:30:00Z" },
  "updatedAt": { "$date": "2026-12-01T11:20:00Z" }
}
```

*(`operatingDays`: 0=Sunday … 6=Saturday — every day this pattern runs. Class codes/capacities/fare model are OQ-05/OQ-06 assumptions. `stops[]` would appear here only if OQ-04 approves intermediate stops.)*

## 5. `seat_inventories`

Materialised for schedule `665f…5f90` on service date `2026-12-20`:

```json
{
  "_id": { "$oid": "665f1c2e8b3f9a1d2c4e5fa0" },
  "scheduleId": { "$oid": "665f1c2e8b3f9a1d2c4e5f90" },
  "serviceDate": "2026-12-20",
  "classCode": "sleeper",
  "capacity": 200,
  "remaining": 168,
  "held": 6,
  "consumed": 26,
  "createdAt": { "$date": "2026-12-10T06:00:00Z" },
  "updatedAt": { "$date": "2026-12-13T09:12:00Z" }
}
```

*Invariant check: `200 = 168 + 6 + 26` ✓. Natural key: `(scheduleId, serviceDate, classCode)` — unique index U5.*

## 6. `bookings`

**Pending payment** (hold taken, expiry ticking):

```json
{
  "_id": { "$oid": "665f1c2e8b3f9a1d2c4e5fb0" },
  "bookingRef": "RB-7QK2M9XA",
  "userId": { "$oid": "665f1c2e8b3f9a1d2c4e5f60" },
  "status": "pending_payment",
  "seatCount": 2,
  "classCode": "sleeper",
  "journey": {
    "scheduleId": { "$oid": "665f1c2e8b3f9a1d2c4e5f90" },
    "serviceDate": "2026-12-20",
    "trainId": { "$oid": "665f1c2e8b3f9a1d2c4e5f80" },
    "trainNumber": "701",
    "trainName": "Sonar Bangla Express",
    "origin":      { "stationId": { "$oid": "665f1c2e8b3f9a1d2c4e5f70" }, "code": "DAC", "name": "Kamalapur Railway Station" },
    "destination": { "stationId": { "$oid": "665f1c2e8b3f9a1d2c4e5f71" }, "code": "CTG", "name": "Chattogram Railway Station" },
    "departureTime": "16:30",
    "arrivalTime": "23:00",
    "farePerSeat": 745.00
  },
  "travellers": [
    { "name": "Rahim Uddin",   "age": 32, "gender": "male" },
    { "name": "Fatema Akter",  "age": 29, "gender": "female" }
  ],
  "contact": { "phone": "+8801712345678", "email": "rahim.uddin@example.com" },
  "pricing": { "subtotal": 1490.00, "total": 1490.00, "currency": "BDT" },
  "expiresAt": { "$date": "2026-12-13T09:30:00Z" },
  "createdAt": { "$date": "2026-12-13T09:15:00Z" },
  "updatedAt": { "$date": "2026-12-13T09:15:00Z" }
}
```

**Confirmed** (same booking after payment validated):

```json
{
  "_id": { "$oid": "665f1c2e8b3f9a1d2c4e5fb0" },
  "bookingRef": "RB-7QK2M9XA",
  "userId": { "$oid": "665f1c2e8b3f9a1d2c4e5f60" },
  "status": "confirmed",
  "seatCount": 2,
  "classCode": "sleeper",
  "journey": { "…": "same snapshot as above — never rewritten" },
  "travellers": [
    { "name": "Rahim Uddin",   "age": 32, "gender": "male",   "seatNumber": "S-14" },
    { "name": "Fatema Akter",  "age": 29, "gender": "female", "seatNumber": "S-15" }
  ],
  "contact": { "phone": "+8801712345678", "email": "rahim.uddin@example.com" },
  "pricing": { "subtotal": 1490.00, "total": 1490.00, "currency": "BDT" },
  "confirmedAt": { "$date": "2026-12-13T09:17:42Z" },
  "paymentId": { "$oid": "665f1c2e8b3f9a1d2c4e5fc0" },
  "createdAt": { "$date": "2026-12-13T09:15:00Z" },
  "updatedAt": { "$date": "2026-12-13T09:17:42Z" }
}
```

*(`seatNumber` present only if OQ-12 = auto-assign.)*

**Cancelled** (embedded cancellation record — one atomic transition):

```json
{
  "_id": { "$oid": "665f1c2e8b3f9a1d2c4e5fb1" },
  "bookingRef": "RB-3HNP8LTV",
  "userId": { "$oid": "665f1c2e8b3f9a1d2c4e5f60" },
  "status": "cancelled",
  "seatCount": 1,
  "classCode": "ac_sleeper",
  "journey": { "…": "snapshot" },
  "travellers": [ { "name": "Rahim Uddin", "age": 32, "gender": "male" } ],
  "contact": { "phone": "+8801712345678", "email": "rahim.uddin@example.com" },
  "pricing": { "subtotal": 1455.00, "total": 1455.00, "currency": "BDT" },
  "confirmedAt": { "$date": "2026-12-05T10:02:00Z" },
  "cancellation": {
    "cancelledAt": { "$date": "2026-12-12T12:45:00Z" },
    "cancelledBy": { "userId": { "$oid": "665f1c2e8b3f9a1d2c4e5f60" }, "role": "passenger", "name": "Rahim Uddin" },
    "reason": "Change of travel plans",
    "source": "passenger",
    "policy": { "tierLabel": "24-72h before departure", "feePercent": 10, "feeAmount": 145.50, "refundableAmount": 1309.50 }
  },
  "createdAt": { "$date": "2026-12-05T10:00:00Z" },
  "updatedAt": { "$date": "2026-12-12T12:45:00Z" }
}
```

## 7. `payments`

```json
{
  "_id": { "$oid": "665f1c2e8b3f9a1d2c4e5fc0" },
  "paymentRef": "PY-20261213-091500-7QK2",
  "bookingId": { "$oid": "665f1c2e8b3f9a1d2c4e5fb0" },
  "bookingRef": "RB-7QK2M9XA",
  "attempt": 1,
  "amount": 1490.00,
  "currency": "BDT",
  "status": "validated",
  "gateway": {
    "sessionKey": "SSC179712345678901234",
    "valId": "26121311471203456789",
    "bankTranId": "261213114712001234567",
    "cardType": "VISA",
    "cardIssuer": "BRAC Bank PLC"
  },
  "validation": {
    "validatedAt": { "$date": "2026-12-13T09:17:40Z" },
    "result": "VALID"
  },
  "ipn": { "receivedAt": { "$date": "2026-12-13T09:17:55Z" }, "count": 1 },
  "createdAt": { "$date": "2026-12-13T09:15:00Z" },
  "updatedAt": { "$date": "2026-12-13T09:17:55Z" }
}
```

*(`validation.result: "VALID"` is an **assumption** pending AD-OPEN-7 — exact gateway result enums confirmed at M5.)*

**A failed second attempt on another booking** (retry creates a new document, never mutates a terminal one):

```json
{
  "_id": { "$oid": "665f1c2e8b3f9a1d2c4e5fc1" },
  "paymentRef": "PY-20261213-140233-3HNP",
  "bookingId": { "$oid": "665f1c2e8b3f9a1d2c4e5fb1" },
  "bookingRef": "RB-3HNP8LTV",
  "attempt": 2,
  "amount": 1455.00,
  "currency": "BDT",
  "status": "failed",
  "gateway": {
    "sessionKey": "SSC179712345678909876",
    "valId": "26121314025509876543",
    "bankTranId": "261213140255009876543"
  },
  "validation": {
    "validatedAt": { "$date": "2026-12-13T14:02:55Z" },
    "result": "FAILED"
  },
  "ipn": { "count": 1 },
  "createdAt": { "$date": "2026-12-13T14:02:33Z" },
  "updatedAt": { "$date": "2026-12-13T14:02:55Z" }
}
```

## 8. `refunds`

```json
{
  "_id": { "$oid": "665f1c2e8b3f9a1d2c4e5fd0" },
  "refundRef": "RF-20261212-124500-3HNP",
  "bookingId": { "$oid": "665f1c2e8b3f9a1d2c4e5fb1" },
  "paymentId": { "$oid": "665f1c2e8b3f9a1d2c4e5fc1" },
  "amount": 1309.50,
  "currency": "BDT",
  "status": "processing",
  "reason": "Passenger cancelled 31 hours before departure",
  "policy": {
    "tierLabel": "24-72h before departure",
    "feePercent": 10,
    "feeAmount": 145.50,
    "refundableAmount": 1309.50,
    "computedAt": { "$date": "2026-12-12T12:45:00Z" }
  },
  "approvedBy": { "$oid": "665f1c2e8b3f9a1d2c4e5f62" },
  "approvedAt": { "$date": "2026-12-12T15:10:00Z" },
  "gateway": {
    "refeId": "RF-3HNP-01",
    "bankTranId": "261213140255009876543",
    "refundRefId": "261212151145001234567",
    "lastQueriedAt": { "$date": "2026-12-13T06:00:00Z" }
  },
  "createdAt": { "$date": "2026-12-12T12:45:00Z" },
  "updatedAt": { "$date": "2026-12-13T06:00:00Z" }
}
```

## 9. `sessions`

```json
{
  "_id": { "$oid": "665f1c2e8b3f9a1d2c4e5fe0" },
  "tokenHash": "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08",
  "userId": { "$oid": "665f1c2e8b3f9a1d2c4e5f60" },
  "expiresAt": { "$date": "2026-12-13T17:41:00Z" },
  "absoluteExpiresAt": { "$date": "2026-12-20T08:41:00Z" },
  "lastSeenAt": { "$date": "2026-12-13T09:14:00Z" },
  "userAgent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0",
  "ip": "103.108.45.12",
  "createdAt": { "$date": "2026-12-13T08:41:00Z" }
}
```

*(`tokenHash` is the SHA-256-class hash of the cookie value — the raw token is never stored. TTL index on `expiresAt` cleans up expired rows.)*

## 10. `notifications`

```json
{
  "_id": { "$oid": "665f1c2e8b3f9a1d2c4e5ff0" },
  "userId": { "$oid": "665f1c2e8b3f9a1d2c4e5f60" },
  "type": "booking_confirmed",
  "title": "Booking confirmed",
  "body": "Your booking RB-7QK2M9XA for 20 Dec 2026 (Sonar Bangla Express) is confirmed.",
  "data": { "bookingRef": "RB-7QK2M9XA", "amount": 1490.00, "currency": "BDT" },
  "readAt": null,
  "createdAt": { "$date": "2026-12-13T09:17:43Z" }
}
```

```json
{
  "_id": { "$oid": "665f1c2e8b3f9a1d2c4e5ff1" },
  "userId": { "$oid": "665f1c2e8b3f9a1d2c4e5f60" },
  "type": "booking_expired",
  "title": "Booking expired",
  "body": "Payment was not completed for RB-XXXX. Your seats have been released.",
  "data": { "bookingRef": "RB-XXXX" },
  "readAt": { "$date": "2026-12-11T18:30:00Z" },
  "createdAt": { "$date": "2026-12-11T18:15:00Z" }
}
```

## 11. `audit_logs`

```json
{
  "_id": { "$oid": "665f1c2e8b3f9a1d2c4e6000" },
  "actor": {
    "userId": { "$oid": "665f1c2e8b3f9a1d2c4e5f62" },
    "role": "operator",
    "name": "Karim Rahman"
  },
  "action": "schedule.paused",
  "entityType": "schedule",
  "entityId": { "$oid": "665f1c2e8b3f9a1d2c4e5f90" },
  "before": { "status": "active" },
  "after": { "status": "paused" },
  "correlationId": "req-0f9a3c7e-2b1d-4e8f-9a6c-1d2e3f4a5b6c",
  "ip": "103.108.45.99",
  "createdAt": { "$date": "2026-12-10T11:20:00Z" }
}
```

*(`audit_logs` has **no `updatedAt`** — append-only. `before`/`after` are redacted snapshots: no passwords, no secrets, no full PII.)*

## 12. `settings` (singleton)

```json
{
  "_id": "system",
  "paymentWindowMinutes": 15,
  "maxSeatsPerBooking": 6,
  "bookingHorizonDays": 30,
  "cancellationPolicy": [
    { "label": "72h+ before departure", "fromHoursBeforeDeparture": 72, "feePercent": 5 },
    { "label": "24-72h before departure", "fromHoursBeforeDeparture": 24, "feePercent": 10 },
    { "label": "Under 24h before departure", "fromHoursBeforeDeparture": 0,  "feePercent": 30 },
    { "label": "After departure",         "fromHoursBeforeDeparture": -1, "feePercent": 100 }
  ],
  "currency": "BDT",
  "timezone": "Asia/Dhaka",
  "updatedBy": { "$oid": "665f1c2e8b3f9a1d2c4e5f62" },
  "updatedAt": { "$date": "2026-12-01T10:00:00Z" }
}
```

*All values here are **(assumption)** placeholders pending OQ-09/09a/20 — stored as data (NFR-MNT-02) so policy changes need no deployment. Tiers are illustrative, not agreed business rules.*

---

## 13. Consistency checklist (samples ↔ schema)

| Sample | Verified against |
|---|---|
| Field names, types, enums in all 12 samples | DB-03 (binding) |
| `serviceDate` as `YYYY-MM-DD` string; times `HH:mm` | DB-01 §4 |
| Booking status values from the 9-value enum | DB-03 §6, DB-06 §1.2 |
| Payment statuses from the 7-value enum; gateway refs only | DB-07 §1/§2 |
| `paymentRef` format sent as `tran_id`; `valId`/`bankTranId` present on validated attempt | DB-07 §3 |
| Inventory invariant holds in the sample | DB-06 §1.1 (200 = 168+6+26 ✓) |
| Embedded: `profile`, `classes[]`, `travellers[]`, `journey`, `cancellation`, `policy` snapshots | DB-02 §1.1 |
| No card data, no credentials, no raw gateway payloads | DB-07 §2.2 |
| Money in BDT, 2 dp; timestamps UTC | DB-01 §4 |

---

*End of DB-08 — final document of the database design phase (DB-01…DB-08).*
