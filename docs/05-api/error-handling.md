# Error Handling — Railway Booking System

| Field | Value |
|---|---|
| Document ID | API-07 |
| Version | 0.1 |
| Status | Draft — for design review |
| Date | 2026-12-13 |
| Sources | API-01 (standards) · NFR-ERR-01…07, NFR-SEC-13/14 · ARCH-02 §1.3/§1.5 (error mapping), ARCH-06 §5 · REQ-05 (business rules) |

---

## 1. The error contract

**Every** non-2xx response body has exactly this shape (NFR-ERR-01) — no exceptions, no bare strings, no framework defaults:

```json
{
  "code": "INSUFFICIENT_AVAILABILITY",
  "message": "Only 1 seat remains in Sleeper for 2026-12-20. Choose another train or class.",
  "details": [ { "field": "seatCount", "message": "requested 2, remaining 1" } ]
}
```

| Field | Type | Rules |
|---|---|---|
| `code` | string | **Stable, machine-readable**, UPPER_SNAKE_CASE, namespaced by domain (`AUTH_*`, `BOOKING_*`, `PAYMENT_*`, …). Clients may branch on it; it never changes meaning within a version |
| `message` | string | **Human-actionable** (NFR-ERR-02): says what happened *and* what to do — never "Error 500", never stack traces, connection strings, SQL/queries (NFR-SEC-13) |
| `details` | array (optional) | Per-field validation problems (`{ field, message }`) or structured diagnostics (e.g. mismatch fields). Omitted when not applicable |

**Response headers on errors:** `X-Correlation-Id` (always) · `Retry-After` (429/503) · `WWW-Authenticate` not used (cookie auth).

**Logging side (server):** every error is logged with correlation id + route + code; unexpected errors log full context internally but return only `INTERNAL` to the client (NFR-ERR-04). PII/secret redaction applies (NFR-SEC-14).

---

## 2. Status code taxonomy

| Status | Class | When | Retry? |
|---|---|---|---|
| **400** | Request malformed / validation | Bad JSON, failed schema, bad ObjectId/path format, invalid query values, date range violations | After fixing input |
| **401** | Unauthenticated | No session, expired session, deactivated account on active session | Re-login |
| **403** | Authenticated but wrong **role** | Passenger hits `/admin/*`, operator hits `/admin/*`, staff hits another staff's exclusive action | No (permission problem) |
| **404** | Not found **or not yours** | Unknown id/ref; resource exists but fails ownership/scope check (IDOR defence — identical body for both, ARCH-06 §3.2) | No |
| **409** | State conflict | Illegal state transition, duplicate submission, payment in flight, unique violation, closed cancellation window, last-admin guard | Sometimes (re-read state, then decide) |
| **402** | Payment required | Operation needs a validated payment that doesn't exist (refund process on unpaid booking) — reserved, rare | After payment |
| **422** | *(not used)* | Validation uses 400 in this API — listed so nobody introduces it ad hoc | — |
| **429** | Rate limited | Route-class limit hit | After `Retry-After` |
| **500** | Server defect | Unmapped exception — correlation id logged, generic body | Report / retry once |
| **502** | Upstream (gateway) failure | SSLCommerz call failed/timeout — **no state change assumed** (NFR-REL-05) | Yes, with backoff |
| **503** | Service unavailable / disabled | Payments feature flag off, maintenance | After `Retry-After` |

**Ownership vs role (the 403/404 rule):** role gate fails → **403 `FORBIDDEN`**; ownership/scope gate fails → **404 `NOT_FOUND`** — deliberately indistinguishable from "doesn't exist" so references can't be probed (AC-AU-06). Both are logged.

---

## 3. Error code catalogue

Codes are grouped by domain. **Clients switch on `code`, not on `message`.**

### 3.1 Authentication / session (`AUTH_*`)

| Code | Status | Meaning |
|---|---|---|
| `AUTH_REQUIRED` | 401 | No session on a protected route |
| `SESSION_EXPIRED` | 401 | Inactivity/absolute expiry, or session invalidated (logout, password change policy) |
| `INVALID_CREDENTIALS` | 401 | Wrong email/password (login) or wrong current password (change) — same code, no user enumeration |
| `ACCOUNT_DEACTIVATED` | 403 (login) / 401 (active session) | `status: deactivated` (FR-PM-04) |
| `FORBIDDEN` | 403 | Role not allowed for this endpoint |
| `NOT_FOUND` | 404 | Unknown **or** not owned/scoped |

### 3.2 Validation / request (`VAL_*` or domain-specific)

| Code | Status | Meaning |
|---|---|---|
| `VALIDATION_ERROR` | 400 | Schema failure — `details[]` lists each field (NFR-ERR-01) |
| `INVALID_PATH_PARAM` | 400 | Malformed ObjectId / ref format in path |
| `DATE_OUT_OF_RANGE` | 400 | Date before today or beyond booking horizon |
| `SEAT_LIMIT_EXCEEDED` | 400 | `seatCount` > `maxSeatsPerBooking` (OQ-20) |

### 3.3 Booking / inventory (`BOOKING_*`, availability)

| Code | Status | Meaning |
|---|---|---|
| `INSUFFICIENT_AVAILABILITY` | 409 | Atomic hold guard failed — seats taken concurrently (FR-AV-05); message states remaining |
| `SCHEDULE_UNAVAILABLE` | 409 | Schedule paused/archived between search and booking (FR-SC-04) |
| `DUPLICATE_SCHEDULE` | 409 | Same train+route+departure already active (DB-03 §4) |
| `INVALID_STATE` | 409 | Illegal transition for the resource (NFR-DC-02) — e.g. cancel an expired booking, double approve |
| `CANCEL_WINDOW_CLOSED` | 409 | Past cancellation deadline / after departure (FR-CN-05) |
| `CONFLICT` | 409 | Unique-constraint or generic concurrency conflict (retry-safe) |
| `LAST_ADMIN` | 409 | Deactivating/demoting the final Admin |
| `SELF_ROLE_CHANGE` | 409 | Admin changing own role |
| `SEAT_HOLD_LOST` | 409 | Concurrent transition during a multi-step action — client re-reads and retries |

### 3.4 Payment (`PAYMENT_*`)

| Code | Status | Meaning |
|---|---|---|
| `PAYMENT_IN_FLIGHT` | 409 | Active attempt exists (FR-BK-09) — body carries existing `paymentRef` |
| `PAYMENT_WINDOW_EXPIRED` | 409 | Payment deadline passed (fail closed even if sweep hasn't fired) |
| `PAYMENT_REQUIRED` | 402 | Operation needs a validated payment (e.g. refund on unpaid booking) |
| `GATEWAY_UNAVAILABLE` | 502 | Init/validate/refund call failed or timed out — no state change (NFR-REL-05) |
| `SERVICE_DISABLED` | 503 | Payments feature flag off (NFR-AVA-03) |
| *(async, no HTTP)* | — | Amount/currency/store mismatch, late-success-after-expiry → recorded as `mismatchReason` + exception queue (AC-PY-08), surfaced via `/admin/dashboard/exceptions` — **not** an HTTP error to the browser |

### 3.5 Refund (`REFUND_*`)

| Code | Status | Meaning |
|---|---|---|
| `REFUND_NOT_SUPPORTED` | 409 | Gateway refuses refund for this transaction — record `failureReason`, manual mode available (OQ-10) |
| `INVALID_STATE` | 409 | Refund transition not legal from current state (shared with §3.3) |

### 3.6 Rate limiting / platform

| Code | Status | Meaning |
|---|---|---|
| `RATE_LIMITED` | 429 | Route-class limit (NFR-SEC-08/09) — `Retry-After` set |
| `NOT_FOUND` (route) | 404 | Unknown API path — same envelope (404 handler, ARCH-02 §1.5 #9) |
| `METHOD_NOT_ALLOWED` | 405 | e.g. `DELETE /stations/{id}` — the contract has no deletes (documented in tests) |
| `PAYLOAD_TOO_LARGE` | 413 | Body-size limit exceeded (NFR-ERR-07) |
| `INTERNAL` | 500 | Unmapped defect — correlation id in response + logs |
| `MAINTENANCE` | 503 | Maintenance window (reserved) |

---

## 4. Domain error behaviour (what the client should do)

| Situation | Server returns | Client behaviour |
|---|---|---|
| Search yields nothing | **200** with `data: []` (FR-SE-06) — *not* an error | Render "no results" |
| Seats sold out at booking time | 409 `INSUFFICIENT_AVAILABILITY` | Show message + refresh availability (NFR-ERR-02: "seats just sold out — choose another train") |
| Validation failure on form | 400 `VALIDATION_ERROR` + `details[]` | Map fields back onto the form, preserve input (NFR-ERR-06) |
| Double-click Book / Pay | 201/200 original or 409 `PAYMENT_IN_FLIGHT` with existing resource | Navigate to existing booking/attempt — never blind-retry |
| Session expired mid-flow | 401 `SESSION_EXPIRED` | Redirect to login, return to the same page after (state is server-side — bookings survive) |
| Gateway down at initiate | 502 `GATEWAY_UNAVAILABLE` | "Try again in a moment" — booking stays pending, no data lost (NFR-REL-05) |
| Payment pending at gateway | 200 poll result `pending_reported` / booking still pending | Keep polling §API-03 3.2; show "being confirmed" — **never** optimistically render success (BR-A-08) |
| Concurrent admin action lost | 409 `INVALID_STATE` | Re-read and inform ("already cancelled by another admin") |
| Rate limited | 429 + `Retry-After` | Wait, then retry — don't loop |

**Rule:** 4xx caused by the caller is never retried blindly; 5xx/502 may be retried with backoff; **all state-changing requests are safe to re-read** (GET the resource) after any 409/502.

---

## 5. Validation error details format

```json
{ "code": "VALIDATION_ERROR",
  "message": "Please fix the highlighted fields.",
  "details": [
    { "field": "travellers[1].age", "message": "must be an integer between 0 and 120" },
    { "field": "serviceDate", "message": "must be YYYY-MM-DD and today or later" } ] }
```

- `field` uses **dot/bracket paths matching the request body** (or `query.<param>` for query errors) — directly mappable to form fields (NFR-ERR-06).
- Business-rule failures that are *not* field-level use their own `code` (409s) instead of `VALIDATION_ERROR`.
- Unknown fields in the body are **rejected** (strict schema) — prevents mass assignment (NFR-SEC-06); the offending field appears in `details`.

---

## 6. Third-party and async error policy

| Principle | Detail |
|---|---|
| Fail closed | Missing/ambiguous payment state never confirms (ARCH-06 §1) |
| Timeout ≠ failure | Gateway timeouts leave records non-terminal; resolution via IPN/query/revalidate (ARCH-04 §11) |
| Never surface upstream internals | Gateway error bodies are logged (redacted) and mapped to `GATEWAY_UNAVAILABLE` — the raw upstream message is not forwarded (NFR-SEC-13) |
| Async errors become data | Mismatches/failed refunds are **records + exception queue entries**, not HTTP errors to end users (FR-DB-04) |
| Replay-safe | All gateway intake endpoints tolerate unlimited replay (§API-06 §6) |

---

## 7. Verification (feeds M8 and QG gates)

| Check | Method |
|---|---|
| Contract shape on every error path | Snapshot tests over the error catalogue (ARCH-02 §5) |
| No stack traces/internals in production | 500-path test + log inspection (NFR-SEC-13) |
| 403 vs 404 rule | Role-matrix suite + IDOR suite (ARCH-06 §10) |
| Actionable messages | Review against NFR-ERR-02 examples |
| Rate-limit responses | Load test asserts 429 + `Retry-After` (NFR-SEC-08/09) |
| Every code used in `openapi.yaml` exists here | Doc-consistency check in review |

---

*End of API-07. Next: `openapi.yaml`.*
