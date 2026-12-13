# API Overview — Railway Booking System

| Field | Value |
|---|---|
| Document ID | API-01 |
| Version | 0.1 |
| Status | Draft — for design review |
| Date | 2026-12-13 |
| Sources | REQ-01…REQ-07 · ARCH-01…ARCH-07 · DB-01…DB-08 (binding) |
| Companions | [API-02 Auth](./authentication-apis.md) · [API-03 Passenger](./passenger-apis.md) · [API-04 Operator](./operator-apis.md) · [API-05 Admin](./admin-apis.md) · [API-06 Payments](./payment-apis.md) · [API-07 Errors](./error-handling.md) · [API-08 OpenAPI](./openapi.yaml) |

> **Boundary:** this phase specifies the HTTP contract only — endpoints, payloads, statuses, authorization. No route/controller/service code. Module ownership follows ARCH-02; every endpoint maps to an approved requirement (FR/UC) or is explicitly marked **gated** on an open question.

---

## 1. Conventions

| Concern | Convention | Source |
|---|---|---|
| Base path | `/api/v1` — all paths in this phase are relative to it | Assumption (API-OPEN-13: URL versioning) |
| Transport | HTTPS only, TLS 1.2+; HTTP→HTTPS redirect; HSTS in production | NFR-SEC-02 |
| Content type | `application/json; charset=utf-8` request/response — **except** gateway callbacks (form-encoded, §6) | ARCH-04 |
| Topology | Single origin (Next.js + Express behind one host) — CORS effectively off in production; dev-only CORS allowlist | ARCH-01 §3, ARCH-06 §5 |
| Methods | `GET` read · `POST` create/action · `PATCH` partial update · **no `DELETE` on any resource** (deactivate instead) | FR-TR-04, FR-ST-03, NFR-DC-08 |
| Identifiers in paths | Human-facing refs as strings: `bookingRef` (PNR), `paymentRef`, `refundRef`. Internal ids as ObjectId: `trainId`, `stationId`, `scheduleId`, `userId`, `notificationId` | DB-01 §4 |
| Dates | Service dates as `YYYY-MM-DD` (Asia/Dhaka business day); timestamps as UTC ISO-8601 | DB-01 §4 |
| Money | Number, 2 dp, always with `currency: "BDT"` | NFR-CMP-04, DB-01 §4 |
| Casing | camelCase fields; enum values lowercase snake_case | DB-01 §4 |
| Correlation | Every response carries `X-Correlation-Id` (echoes request header or is generated) | NFR-ERR-04 |
| Idempotency | Safe methods (`GET`) idempotent by definition; state-changing endpoints declare their idempotency behaviour per endpoint (§8) | FR-BK-09, FR-PY-05 |

### 1.1 HTTP methods and status codes

| Method | Used for | Success |
|---|---|---|
| `GET` | Read collections, resources, actions-that-read (availability, dashboard) | 200 |
| `POST` | Create a resource, or perform a state transition/action (`cancel`, `approve`, `pause`) | 201 (created) or 200 (action applied) or 204 (no body) |
| `PATCH` | Partial edit of editable fields | 200 |

| Status | Meaning in this API |
|---|---|
| 200 | Success with body |
| 201 | Resource created (`Location` header points at it) |
| 204 | Success, no body (logout, some reads) |
| 400 | Malformed request: bad JSON, bad path param format, failed schema validation (`details[]` lists fields) |
| 401 | No/invalid/expired session on a protected route (`AUTH_REQUIRED`, `SESSION_EXPIRED`) |
| 403 | Authenticated but **role not allowed** (`FORBIDDEN`) — never used for ownership |
| 404 | Resource not found **or** exists but not owned/scoped to caller (`NOT_FOUND`) — IDOR defence (ARCH-06 §3.2) |
| 409 | State conflict: illegal transition, duplicate submission, payment in flight, unique violation (`CONFLICT_*`) |
| 402 | Operation requires a validated payment that does not exist (`PAYMENT_REQUIRED`) — reserved, rare |
| 429 | Rate limited (`RATE_LIMITED`, `Retry-After` header) |
| 500 | Unmapped server error (`INTERNAL`, correlation id logged — never a stack trace) | 
| 502 | Gateway call failed/timeout (`GATEWAY_UNAVAILABLE`) — no state change assumed |
| 503 | Feature disabled by config, e.g. payments off (`SERVICE_DISABLED`, NFR-AVA-03) or maintenance |

Full error contract and code catalogue: [error-handling.md](./error-handling.md).

## 2. Authentication model

| Aspect | Contract |
|---|---|
| Mechanism | **Server-side session** carried in an `httpOnly; Secure; SameSite=Lax` cookie (name: `sid`) — ADR-003, FR-AU-06 |
| No bearer tokens | There is no `Authorization` header scheme in this API; no token in URLs, localStorage, or client code |
| Establishment | `POST /auth/login` sets the cookie; `POST /auth/logout` clears it and invalidates server-side (AUTH-04) |
| Resolution | Every request resolves the cookie against `sessions` (DB-03 §9) → identity + role **read live from `users`** (AUTH-09: role changes apply next request) |
| Expiry | Inactivity timeout + absolute cap (`expiresAt`, `absoluteExpiresAt`); expired → 401 `SESSION_EXPIRED` |
| Who may register | **Passengers only** (self-service). Operator/Admin accounts created exclusively by Admin (FR-AU-02, AUTH-01) |
| Passwords | Salted adaptive hash server-side; never returned by any endpoint; change: `POST /auth/password` (FR-AU-07) |

**Public endpoints** (no session): `GET /health`, `GET /stations`, `GET /search/schedules`, `GET /schedules/{id}/availability`, `GET /settings`, `POST /auth/register`, `POST /auth/login`, and the **gateway callbacks/IPN** (§6). Search pre-login is an MVP assumption pending **OQ-14** (FR-SE-07).

## 3. Authorization model

Two independent gates on every protected endpoint (ARCH-06 §3):

```
Gate 1 — Role guard:      route declares allowed roles (REQ-02 §5 matrix)  → fail: 403 FORBIDDEN
Gate 2 — Ownership/scope: service verifies the resource belongs to caller   → fail: 404 NOT_FOUND
```

| Rule | Detail |
|---|---|
| Roles | `passenger`, `operator`, `admin` — single role per account (OQ-15 assumption) |
| Ownership | Passenger endpoints accept only the caller's own bookings/payments/notifications/profile — strict, no staff bypass (FR-AU-05, AC-AU-06) |
| Staff reads | Operator/Admin use their **own scoped endpoints** (`/operator/*`, `/admin/*`), never the passenger endpoints — keeps the contract explicit and testable |
| 404 vs 403 | Role failure → **403**; ownership/scope failure → **404** (do not leak existence of another user's resource); both logged with correlation id |
| Operator scope | Query scoping applied in service layer; **shape depends on OQ-02** (Option A: own trains; Option B: shared). All `/operator/*` endpoints marked accordingly |
| Master data writes | Shared endpoints (`/stations`, `/trains`, `/schedules`): Admin always allowed; Operator allowed **within scope** (OP-02…04, gated by OQ-02/OQ-03) |
| Privileged actions | Audit-logged (NFR-SEC-10): staff account changes, schedule/fares changes, cancellations, refunds, settings changes |
| Server-authoritative | Price, availability, policy, and payment outcome are always computed server-side — request bodies never carry trusted amounts |

Per-endpoint authorization is specified in API-02…API-06 and in `openapi.yaml` (`security` + `x-roles` extensions).

## 4. Response format

**Success — single resource:**
```json
{ "data": { "bookingRef": "RB-7QK2M9XA", "status": "confirmed", "...": "..." } }
```

**Success — collection:**
```json
{
  "data": [ { "...": "..." } ],
  "meta": { "page": 1, "limit": 20, "total": 57, "totalPages": 3 }
 }
```

**Success — action returning an updated resource:** same as single resource (200).
**Success — action with nothing to return:** 204, empty body.

**Error (always this shape — NFR-ERR-01):**
```json
{ "code": "INSUFFICIENT_AVAILABILITY", "message": "Only 1 seat remains in Sleeper for 2026-12-20.", "details": [{ "field": "seatCount", "message": "requested 2, remaining 1" }] }
```
`details` is optional, present on validation errors (field-level, NFR-ERR-01) and mismatch diagnostics. Full catalogue: API-07.

## 5. Pagination, filtering, sorting, search

### 5.1 Pagination (all list endpoints)

| Param | Type | Default | Rules |
|---|---|---|---|
| `page` | integer ≥ 1 | 1 | |
| `limit` | integer | 20 | min 1, max 100 (clamped, not rejected) |

Response `meta`: `{ page, limit, total, totalPages }`. `total` = matched documents (count query on the same filter, index-backed — NFR-PERF-07).

### 5.2 Filtering

Explicit named parameters — **never** raw MongoDB operators from the client (NFR-SEC-06). Common names:

| Param | Applies to | Notes |
|---|---|---|
| `status` | bookings, payments, refunds, users, trains, stations, schedules | Single value from the endpoint's enum; comma-list = OR |
| `role` | users | `passenger\|operator\|admin` |
| `q` | admin/operational lists, passenger lookup | Case-insensitive substring on the endpoint's declared fields (name, email, phone, ref) — bounded, no regex metachars passed through |
| `from` / `to` | date-range filters | ISO date (`YYYY-MM-DD`) or timestamp; inclusive; semantics declared per endpoint (service date vs created) |
| `serviceDate` | availability, occupancy | exact `YYYY-MM-DD` |
| `scheduleId`, `trainId`, `bookingRef`, `paymentRef` | drill-downs | exact match |

**Range validation:** `from ≤ to`, both within a bounded window (e.g. ≤ 366 days) → else 400 `VALIDATION_ERROR`.

### 5.3 Sorting

| Param | Values | Default |
|---|---|---|
| `sortBy` | endpoint-declared field whitelist (never arbitrary field names) | endpoint default |
| `sortOrder` | `asc` \| `desc` | `desc` for time fields, `asc` for search results (departure) |

Search results support `sortBy=departureTime|arrivalTime|duration|fare` (FR-SE-04). History: `sortBy=createdAt` (I6 index, no in-memory sort).

### 5.4 Search (train search)

`GET /search/schedules` — structured, not free-text (FR-SE-01): required `origin`, `destination` (station **codes**), `date`. Optional: `class` filter, sorting, pagination. Date navigation (FR-SE-05) is just the same endpoint with an adjacent `date`. Unauthenticated allowed (FR-SE-07 assumption, OQ-14). Results are schedule+inventory projections — never raw collections.

## 6. Payments: browser redirects vs server-to-server

| Channel | Endpoints | Auth | Trust |
|---|---|---|---|
| **Browser (our frontend → our API)** | `POST /bookings/{ref}/payments`, `GET /payments/{ref}` | Session cookie | Trusted for *intent* only — never for payment outcome |
| **Browser (gateway redirect → our API)** | `GET\|POST /payments/callbacks/success\|fail\|cancel` | None (cookie may be present) | **Untrusted** — display-only; triggers validation (ARCH-04 §5) |
| **Server-to-server (gateway → our API)** | `POST /payments/ipn` | None; verified by re-validating with gateway | **Untrusted claim** — authoritative *trigger*, verification is authoritative *truth* (FR-PY-04) |
| **Server → gateway (outbound)** | init / validate / transactionQuery / initiateRefund / refundQuery | Merchant credentials (env only) | Gateway is external authority |

Full workflow, verification checklist, duplicate handling, idempotency: [payment-apis.md](./payment-apis.md).

## 7. Rate limiting and headers

| Header | Where | Basis |
|---|---|---|
| `X-Correlation-Id` | all responses (in → out) | NFR-ERR-04 |
| `Retry-After` | 429, 503 | HTTP standard |
| `X-RateLimit-Limit` / `X-RateLimit-Remaining` | rate-limited routes | NFR-SEC-08/09 |
| `Location` | 201 responses | REST convention |

| Route class | Limit (assumption) | Routes |
|---|---|---|
| **strict** | ≤ 10 / 15 min / account **and** per-IP | `/auth/login`, `/auth/register`, `/auth/password` (NFR-SEC-08) |
| **payment** | ≤ 10 / min / IP | `POST /bookings/{ref}/payments` (double-click + abuse protection, FR-BK-09) |
| **standard** | ≤ 60 / min / IP | search, availability, public reads (NFR-SEC-09) |
| **gateway intake** | **not rate-limited** (must not drop gateway traffic) | `/payments/callbacks/*`, `/payments/ipn` (ARCH-04 §6.1) |
| **default** | ≤ 120 / min / IP | everything else |

Exact numbers are **[ASSUMPTION]** (NFR-SEC-08/09 give examples); configurable.

## 8. Idempotency and double-submission

| Endpoint | Mechanism | Behaviour |
|---|---|---|
| `POST /bookings` | Optional **`Idempotency-Key`** header (client UUID) | Same key within 24 h → returns the **original** booking with **200** (not 201); no second hold. *Requires a `bookings.idempotencyKey` unique-partial field — see API-OPEN-11 (DB-03 amendment)* |
| `POST /bookings/{ref}/payments` | **One attempt in flight** rule (FR-BK-09) | If an active (`initiated`/`session_active`) attempt exists → **409 `PAYMENT_IN_FLIGHT`** with its `paymentRef`; otherwise create attempt N+1 (unique `paymentRef` = gateway `tran_id`, DB-07 §4) |
| `POST /bookings/{ref}/cancel` | State-guarded | Second cancel → **409 `INVALID_STATE`** (already cancelled) — no double seat release (DB-06 §3.5) |
| `POST /admin/refunds/{ref}/approve\|process` | Conditional state transition | Duplicate approve → 409; second process matches nothing (ARCH-05 §5 #7) |
| Gateway callbacks + IPN | Conditional transitions + unique `valId` | Duplicates are no-ops (DB-06 §7.4) — see API-06 |

## 9. Master endpoint inventory

Legend: **Pub** = public (no session) · **S** = session required · roles: P passenger, O operator, A admin.

| # | Method | Path | Purpose | Auth | Roles | Refs |
|---|---|---|---|---|---|---|
| | | | **Platform** | | | |
| 1 | GET | `/health` | Liveness/readiness | Pub | — | NFR-REL-07 |
| 2 | GET | `/settings` | Public policy config (payment window, limits, cancellation tiers) | Pub | — | FR-AD-08, NFR-MNT-02 |
| | | | **Authentication / profile** | | | |
| 3 | POST | `/auth/register` | Passenger self-registration | Pub | — | FR-AU-01 |
| 4 | POST | `/auth/login` | Establish session (sets cookie) | Pub | — | FR-AU-03 |
| 5 | POST | `/auth/logout` | Invalidate session | S | P,O,A | AUTH-04 |
| 6 | GET | `/auth/me` | Current identity + role | S | P,O,A | FR-PM-01 |
| 7 | PATCH | `/auth/me` | Edit own profile | S | P,O,A | FR-PM-02 |
| 8 | POST | `/auth/password` | Change own password | S | P,O,A | FR-AU-07 |
| | | | **Public catalogue & search** | | | |
| 9 | GET | `/stations` | Station list for search/management (role-filtered fields) | Pub | — | FR-ST-05 |
| 10 | GET | `/search/schedules` | Route/date search with fares + availability | Pub | — | FR-SE-01…07 |
| 11 | GET | `/schedules/{scheduleId}/availability` | Live per-class availability for one date | Pub | — | FR-AV-01 |
| | | | **Booking (ownership-scoped)** | | | |
| 12 | POST | `/bookings` | Create booking (hold seats, pending payment) | S | P,O,A | FR-BK-01…09 |
| 13 | GET | `/bookings` | Own booking history (filters, pagination) | S | P,O,A | FR-BH-01/02 |
| 14 | GET | `/bookings/{bookingRef}` | Own booking detail + ticket payload + refund summary | S | P,O,A | FR-BK-10, FR-TK-01…04, FR-RF-06 |
| 15 | POST | `/bookings/{bookingRef}/cancel` | Cancel own booking (pending abandon or confirmed cancel) | S | P,O,A | FR-CN-01…06, FR-BK-07 |
| 16 | POST | `/bookings/{bookingRef}/payments` | Initiate SSLCommerz payment → redirect URL | S | P,O,A | FR-PY-01/02 |
| 17 | GET | `/payments/{paymentRef}` | Poll one attempt's status (+ booking mirror) | S | P,O,A | FR-PY-06 |
| | | | **Notifications** | | | |
| 18 | GET | `/notifications` | In-app feed (`unreadOnly`, unread count) | S | P,O,A | FR-NT-01 |
| 19 | POST | `/notifications/{notificationId}/read` | Mark one read | S | P,O,A (owner) | FR-NT-01 |
| | | | **Gateway intake (untrusted)** | | | |
| 20 | GET,POST | `/payments/callbacks/success` | Browser success redirect → validate → confirm | Pub | — | FR-PY-04 |
| 21 | GET,POST | `/payments/callbacks/fail` | Browser failure redirect → record, stay pending | Pub | — | FR-PY-08 |
| 22 | GET,POST | `/payments/callbacks/cancel` | Browser cancel redirect → record, stay pending | Pub | — | FR-PY-09 |
| 23 | POST | `/payments/ipn` | Server-to-server notification → validate (authoritative trigger) | Pub | — | FR-PY-03/05 |
| | | | **Operator (scoped per OQ-02)** | | | |
| 24 | GET | `/operator/dashboard` | Operational metrics: upcoming departures, occupancy | S | O | UC-O07, FR-DB-05* |
| 25 | GET | `/operator/bookings` | Bookings within scope (filters, pagination) | S | O | FR-BH-04 |
| 26 | GET | `/operator/bookings/{bookingRef}` | Scoped booking detail | S | O | FR-BH-04 |
| 27 | GET | `/operator/occupancy` | Counters for schedule+date+class (UC-O05) | S | O | UC-O05 |
| 28 | GET | `/operator/passengers` | Passenger lookup (scoped to own services) | S | O | FR-PI-06 |
| 29 | POST | `/operator/bookings` | **GATED OQ-07** — book on behalf of a passenger | S | O | FR-BK-11 |
| 30 | POST | `/operator/bookings/{bookingRef}/cancel` | **GATED OQ-11** — cancel arbitrary booking | S | O | FR-CN-07 |
| | | | **Master data (Admin full; Operator scoped)** | | | |
| 31 | GET | `/trains` | List trains (management) | S | O,A | FR-TR-01, FR-SC-06 |
| 32 | POST | `/trains` | Create train | S | O,A | FR-TR-01 |
| 33 | GET | `/trains/{trainId}` | Train detail | S | O,A | FR-TR-01 |
| 34 | PATCH | `/trains/{trainId}` | Edit / deactivate train | S | O,A | FR-TR-02/03 |
| 35 | POST | `/stations` | Create station | S | O†,A | FR-ST-01 (†OQ-03) |
| 36 | GET | `/stations/{stationId}` | Station detail | S | O,A | FR-ST-01 |
| 37 | PATCH | `/stations/{stationId}` | Edit / deactivate station | S | O†,A | FR-ST-02 |
| 38 | GET | `/schedules` | Management list (train/route/date/status filters) | S | O,A | FR-SC-06 |
| 39 | POST | `/schedules` | Create schedule | S | O,A | FR-SC-01/02/05/07 |
| 40 | GET | `/schedules/{scheduleId}` | Schedule detail | S | O,A | FR-SC-06 |
| 41 | PATCH | `/schedules/{scheduleId}` | Edit future instances (times/days/classes) | S | O,A | FR-SC-03 |
| 42 | POST | `/schedules/{scheduleId}/pause` | Pause (no new bookings) | S | O,A | FR-SC-04 |
| 43 | POST | `/schedules/{scheduleId}/resume` | Resume | S | O,A | FR-SC-04 |
| | | | **Admin** | | | |
| 44 | GET | `/admin/users` | List/search users (role, status, q) | S | A | FR-PM-03, FR-OM-05 |
| 45 | POST | `/admin/users` | Create staff account (operator/admin) | S | A | FR-OM-01, FR-AU-02 |
| 46 | GET | `/admin/users/{userId}` | User detail | S | A | FR-PM-03 |
| 47 | PATCH | `/admin/users/{userId}` | Edit / deactivate / reactivate / change role | S | A | FR-OM-02, FR-PM-03/04 |
| 48 | POST | `/admin/users/{userId}/password` | Reset a user's password | S | A | FR-AU-07 |
| 49 | GET | `/admin/bookings` | All bookings (filters) | S | A | FR-BH-04, UC-A05 |
| 50 | GET | `/admin/bookings/{bookingRef}` | Any booking detail | S | A | AD-03 |
| 51 | POST | `/admin/bookings/{bookingRef}/cancel` | Cancel any booking (support) | S | A | FR-CN-07, UC-A06 |
| 52 | GET | `/admin/payments` | All payments + exception filters | S | A | FR-DB-04, UC-A08 |
| 53 | GET | `/admin/payments/{paymentRef}` | Payment detail | S | A | FR-PY-06 |
| 54 | POST | `/admin/payments/{paymentRef}/revalidate` | Re-run gateway validation/query (exception resolution) | S | A | UC-A08, FR-PY-04 |
| 55 | GET | `/admin/refunds` | Refund queue | S | A | FR-DB-04, UC-A07 |
| 56 | GET | `/admin/refunds/{refundRef}` | Refund detail | S | A | FR-RF-06 |
| 57 | POST | `/admin/refunds/{refundRef}/approve` | Approve refund (requested→approved) | S | A‡ | FR-RF-04 (‡OQ-11) |
| 58 | POST | `/admin/refunds/{refundRef}/process` | Execute (approved→processing→…) | S | A‡ | FR-RF-03 |
| 59 | POST | `/admin/refunds/{refundRef}/retry` | Retry a failed refund | S | A | FR-RF-07 |
| 60 | GET | `/admin/dashboard` | KPIs, status distribution, recent bookings | S | A | FR-DB-01…03/05, UC-A01 |
| 61 | GET | `/admin/dashboard/exceptions` | Actionable exception queues | S | A | FR-DB-04, UC-A08 |
| 62 | PATCH | `/admin/settings` | Update business policies | S | A | FR-AD-08, UC-A04 |
| 63 | GET | `/admin/audit-logs` | **GATED (AD-10)** — audit trail viewer | S | A | NFR-SEC-10 |
| 64 | GET | `/admin/reports/reconciliation` | **GATED (OQ-24)** — payments vs gateway report | S | A | NFR-DC-06 |

*† OQ-03 (station ownership) · ‡ OQ-11 (refund authority) · \* operator dashboard reuses FR-DB-05 filter semantics in scoped form.*

**Explicitly not designed (deferred):** password self-reset link (Phase 2, FR-AU-08), account lockout endpoints (Phase 2, FR-AU-09), MFA (Future, FR-AU-10), PDF/QR ticket endpoints (Phase 2, FR-TK-05/06), seat-map availability (Phase 2, FR-AV-08), partial cancellation (Phase 2, FR-CN-10), saved travellers (Phase 2, FR-PM-05), CSV export (Phase 2, FR-BH-06/DB-06), station autocomplete (Phase 2, FR-ST-06).

## 10. Traceability summary

| API area | Serves | Primary FRs | UCs |
|---|---|---|---|
| Auth/profile | API-02 | FR-AU-01…07, FR-PM-01/02, AUTH-01…09 | UC-P01, UC-P02, UC-P12, UC-O01 |
| Search/availability | API-03 | FR-SE-01…07, FR-AV-01/05/06 | UC-P03, UC-P04 |
| Booking/cancel/history/ticket | API-03 | FR-BK-01…10, FR-PI-01…06, FR-CN-01…09, FR-BH-01…05, FR-TK-01…04 | UC-P05, UC-P07…P10, UC-P13 |
| Payment | API-06 (+ API-03 §5) | FR-PY-01…12, FR-CF-01…06 | UC-P06, UC-S01 |
| Refunds (passenger view) | API-03 §6 | FR-RF-06 | UC-P11 |
| Operator | API-04 | FR-BH-04, OP-01…07, FR-PI-06 | UC-O05, UC-O07, UC-O06* |
| Master data | API-05 | FR-TR-01…05, FR-ST-01…05, FR-SC-01…07 | UC-O02, UC-O03, UC-O04 |
| Admin users/staff | API-05 | FR-PM-03/04, FR-OM-01…05, FR-AU-02/07 | UC-A02, UC-A03 |
| Admin bookings/refunds/exceptions | API-05 | FR-CN-07, FR-RF-01…07, FR-DB-01…05 | UC-A05…A08 |
| Settings | API-05/01 | FR-AD-08 | UC-A04 |
| Notifications | API-03 §7 | FR-NT-01 | UC-S02 |

\* gated by OQ-11.

## 11. Unresolved API decisions

Everything below is **explicitly not decided**; each endpoint affected is marked GATED and excluded from MVP implementation until resolved (except where noted as "implement as assumption").

| ID | Decision | Affects | Interim treatment |
|---|---|---|---|
| API-OPEN-1 | **Callback transport details** — exact method (GET/POST) and parameter names for `success/fail/cancel` redirects and IPN payload | API-06 §3/§4 | Design accepts both methods on callbacks; param names follow library README — **confirm at M5 (AD-OPEN-7)** |
| API-OPEN-2 | **OQ-07** — booking on behalf: allowed? who pays? | #29 `POST /operator/bookings` | Endpoint designed but **GATED**; not in OpenAPI MVP set |
| API-OPEN-3 | **OQ-11** — may Operators cancel arbitrary bookings / approve refunds? | #30, #57/58 authority | Default: **Admin-only**; operator variants GATED |
| API-OPEN-4 | **OQ-02** — operator scope (per-operator fleet vs shared) | Every `/operator/*` filter + master-data write scoping | Endpoints stable; query scope injected by service — shape decided at M2 |
| API-OPEN-5 | **OQ-14** — search before login | #10 public vs session | Assumed **public** (FR-SE-07 MVP assumption) |
| API-OPEN-6 | **OQ-09 / OQ-09a** — payment window value, cancellation tiers | `GET /settings`, cancel behaviour | Values from `settings` — no contract change |
| API-OPEN-7 | **OQ-10a** — manual approval before confirmation | Confirmation flow, possibly an extra booking state + endpoint | Assumed **no approval**; would add `POST /admin/bookings/{ref}/confirm` if required |
| API-OPEN-8 | **OQ-16** — email/SMS channels | Notification delivery fields | MVP: **in-app endpoints only** (FR-NT-01); no delivery-status API |
| API-OPEN-9 | **OQ-18** — login identifier (email vs phone) | `POST /auth/login` body field | Assumed **email** + password; phone as alternate would be a body change only |
| API-OPEN-10 | **OQ-24** — reconciliation report in MVP? | #64 | **GATED**, excluded from MVP OpenAPI set |
| API-OPEN-11 | **Idempotency-Key storage** — `POST /bookings` dedupe needs `bookings.idempotencyKey` (unique partial) | #12, **DB-03 amendment** | Optional header specified; if DB amendment rejected → fall back to client single-flight + payment-layer dedupe (DB-06 §7.2) |
| API-OPEN-12 | **Audit-log viewing** in MVP or Phase 2 (AD-10 says "Phase 2 if not MVP") | #63 | **GATED**; audit *writing* is MVP regardless |
| API-OPEN-13 | Versioning scheme (URL `/v1` chosen) + base path prefix | all paths | Assumption; changing later = add prefix, no contract break |
| API-OPEN-14 | History date-filter semantics (`from/to` = service date vs created date) — FR-BH-02 is ambiguous | #13, #25, #49 | Assumption: **both** filter pairs offered (`serviceDateFrom/To`, `createdFrom/To`) — no info lost |
| API-OPEN-15 | Passenger-lookup privacy scope for operators (which passengers/fields — FR-PI-06 vs OQ-02) | #28 | Assumption: only passengers **with bookings in operator scope**; returns name + booking count only |

---

*End of API-01. Next: `authentication-apis.md`.*
