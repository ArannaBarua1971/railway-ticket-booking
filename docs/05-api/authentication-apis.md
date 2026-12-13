# Authentication APIs — Railway Booking System

| Field | Value |
|---|---|
| Document ID | API-02 |
| Version | 0.1 |
| Status | Draft — for design review |
| Date | 2026-12-13 |
| Sources | API-01 (standards) · REQ-02 §6 (AUTH-01…09) · FR-AU-01…10, FR-PM-01/02 · ARCH-06 §2 (session design, ADR-003) |

> Conventions, envelope, error contract: [api-overview.md](./api-overview.md). Paths are relative to `/api/v1`.

---

## 1. Session model (contract-level)

| Aspect | Behaviour |
|---|---|
| Cookie | `sid` — `httpOnly`, `Secure`, `SameSite=Lax`, `Path=/`; **no** session data in the client (opaque reference only) |
| Server side | Cookie value is resolved against `sessions.tokenHash` (SHA-256-class) → `userId` → live `users` role (AUTH-09) |
| Inactivity expiry | Sliding window refreshed by activity (`lastSeenAt`); exceeded → cookie invalid → 401 `SESSION_EXPIRED` |
| Absolute expiry | Cap from login (`absoluteExpiresAt`) — cannot be extended by activity |
| Logout | Server-side invalidation (record deleted) + cookie cleared → 204. Replaying the cookie afterwards → 401 `SESSION_EXPIRED` (AUTH-04, AC-AU-08) |
| Deactivation / role change | Deactivated user → next request 401 `ACCOUNT_DEACTIVATED` (blocks login AND active sessions — OQ-17 assumption: login blocked; session invalidation follows the same "immediate effect" rule of REQ-02 §7) |
| Password change | **Does not** invalidate other sessions in MVP *(assumption)* — Phase 2 option: "log out all devices" |

---

## 2. Endpoint specifications

### 2.1 POST `/auth/register`

| Field | Value |
|---|---|
| Purpose | Passenger self-registration (FR-AU-01) |
| Auth | Public |
| Roles | none (creates `passenger` only — staff creation is Admin-only, FR-AU-02) |
| FR/UC | FR-AU-01 · UC-P01 · AUTH-01 |

**Request body**

| Field | Type | Required | Validation |
|---|---|---|---|
| `name` | string | yes | trim, 1–100 |
| `email` | string | yes | valid email, ≤ 254, lowercased, **unique** (U1) |
| `phone` | string | yes *(assumption — OQ-18)* | `^\+?[0-9]{8,15}$`, unique sparse (U2) |
| `password` | string | yes | min 8, max 72; must not equal email *(strength rules assumption — see §4)* |
| `profile.dateOfBirth` | date | no | not in the future |
| `profile.gender` | string | no | `male\|female\|other` |

**Success:** `201` → `{ "data": { "user": { …public user shape… } } }` — **no session cookie is set**; user logs in explicitly (predictable, avoids surprise sessions).

**Errors**

| Code | Status | When |
|---|---|---|
| `VALIDATION_ERROR` | 400 | Schema failure (`details[]` per field) |
| `EMAIL_TAKEN` | 409 | Unique email violated |
| `PHONE_TAKEN` | 409 | Unique phone violated |
| `RATE_LIMITED` | 429 | strict class (NFR-SEC-08) |

**Rules:** role is **never** accepted from the body (mass-assignment defence, NFR-SEC-06); password never logged; duplicate submit handled by unique indexes (retry returns 409, not a second account).

### 2.2 POST `/auth/login`

| Field | Value |
|---|---|
| Purpose | Establish session (FR-AU-03) |
| Auth | Public |
| Roles | all (any active account) |
| FR/UC | FR-AU-03 · UC-P02, UC-O01 |

**Request body**

| Field | Type | Required | Validation |
|---|---|---|---|
| `email` | string | yes* | login identifier — *assumed email (API-OPEN-9, OQ-18)* |
| `password` | string | yes | |

**Success:** `200` → `{ "data": { "user": { … } } }` + `Set-Cookie: sid=…; HttpOnly; Secure; SameSite=Lax`.

**Errors**

| Code | Status | When |
|---|---|---|
| `INVALID_CREDENTIALS` | 401 | Wrong email/password — **identical message for both** (no user enumeration) |
| `ACCOUNT_DEACTIVATED` | 403 | `status: deactivated` (FR-PM-04) — *distinct only after credentials pass* |
| `VALIDATION_ERROR` | 400 | Missing fields |
| `RATE_LIMITED` | 429 | ≤ 10 / 15 min / account + per-IP (NFR-SEC-08) |

**Rules:** failed attempts counted per account **and** per IP; lockout endpoint is Phase 2 (FR-AU-09) — MVP relies on throttling; successful login sets `lastLoginAt`.

### 2.3 POST `/auth/logout`

| Field | Value |
|---|---|
| Purpose | Server-side session invalidation (AUTH-04) |
| Auth | Session required (a missing session is still "logged out") |
| Roles | P, O, A |

**Success:** `204` — cookie cleared (`Set-Cookie` expired), session record deleted.
**Errors:** none beyond 500. Idempotent: second call also 204.

### 2.4 GET `/auth/me`

| Field | Value |
|---|---|
| Purpose | Current identity for the UI (role-driven nav, FR-PM-01) |
| Auth | Session required |
| Roles | P, O, A |

**Success:** `200`
```json
{ "data": {
  "userId": "665f1c2e8b3f9a1d2c4e5f60",
  "role": "passenger",
  "name": "Rahim Uddin",
  "email": "rahim.uddin@example.com",
  "phone": "+8801712345678",
  "status": "active",
  "profile": { "dateOfBirth": "1994-05-14", "gender": "male" },
  "createdAt": "2026-11-02T06:15:00.000Z"
} }
```
**Errors:** `AUTH_REQUIRED` 401 · `SESSION_EXPIRED` 401 · `ACCOUNT_DEACTIVATED` 401.

**Never returned:** `passwordHash`, `createdBy`, other users' data (NFR-SEC-01/14).

### 2.5 PATCH `/auth/me`

| Field | Value |
|---|---|
| Purpose | Edit own profile (FR-PM-02, P-10) |
| Auth | Session required |
| Roles | P, O, A (own record only) |

**Request body (all optional, partial update)**

| Field | Type | Validation | Notes |
|---|---|---|---|
| `name` | string | 1–100 | |
| `phone` | string | phone format, unique sparse | |
| `profile.dateOfBirth` | date | not future | |
| `profile.gender` | enum | `male\|female\|other` | |

**Not editable here:** `email` *(assumption: email change deferred — requires verification flow; flag if stakeholder wants it)*, `password` (separate endpoint), `role`, `status`.

**Success:** `200` → updated user shape.
**Errors:** `VALIDATION_ERROR` 400 · `PHONE_TAKEN` 409 · `AUTH_REQUIRED` 401.

### 2.6 POST `/auth/password`

| Field | Value |
|---|---|
| Purpose | Change own password (FR-AU-07) |
| Auth | Session required |
| Roles | P, O, A |

**Request body**

| Field | Type | Required | Validation |
|---|---|---|---|
| `currentPassword` | string | yes | verified against hash |
| `newPassword` | string | yes | min 8, max 72, ≠ current, ≠ email |

**Success:** `204`.
**Errors:** `INVALID_CREDENTIALS` 401 (wrong current) · `VALIDATION_ERROR` 400 · `RATE_LIMITED` 429 (strict class).

**Rules:** change writes `passwordHash` only; audit entry for staff accounts (NFR-SEC-10); other sessions unaffected in MVP (§1).

---

## 3. Admin-initiated account operations (pointer)

Password **reset** for another user and staff provisioning live in [admin-apis.md](./admin-apis.md) §2 (`POST /admin/users`, `POST /admin/users/{userId}/password`) — Admin-only (FR-AU-07, FR-OM-01, AUTH-01). There is **no** self-service password recovery in MVP (FR-AU-08 is Phase 2).

## 4. Reserved — Phase 2 / Future (not in MVP contract)

| Endpoint (reserved) | Requirement | Phase |
|---|---|---|
| `POST /auth/password/forgot` + `POST /auth/password/reset` | FR-AU-08 emailed time-limited link | Phase 2 |
| `POST /auth/lockout`-aware login responses (lock state fields) | FR-AU-09 temporary lockout | Phase 2 |
| `POST /auth/mfa/*` | FR-AU-10 MFA for staff | Future |

These are named so the MVP contract doesn't paint us into a corner; they are **not** in `openapi.yaml`'s MVP path set.

## 5. Open decisions touching this API

| ID | Decision | Interim |
|---|---|---|
| API-OPEN-9 / OQ-18 | Login identifier: email (assumed) vs phone vs both | Body field is `email`; switching = additive |
| OQ-15 | Multiple roles per account | Contract assumes single `role` string; multi-role would widen `role` to an array — `GET /auth/me` shape designed to tolerate it |
| OQ-17 | Effect of deactivation on existing sessions | Assumed: sessions invalidated immediately alongside login block |
| — | Password strength policy (min 8, complexity) | **[ASSUMPTION]** — not stated in requirements; confirm with stakeholder (feeds FR-AU-01) |
| — | Email change after registration | **[ASSUMPTION]** not in MVP (no FR); listed as possible addition |

---

*End of API-02. Next: `passenger-apis.md`.*
