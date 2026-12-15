# Operator User Flows — Railway Booking System

| Field | Value |
|---|---|
| Document ID | UIUX-03 |
| Version | 0.1 |
| Status | Draft — for design review |
| Date | 2026-12-15 |
| Sources | [REQ-06 use-cases](../01-requirements/use-cases.md) (UC-O01…O07) · [REQ-02 §3 OP-01…07](../01-requirements/user-roles-and-permissions.md) · [API-04](../05-api/operator-apis.md), [API-05 §3](../05-api/admin-apis.md) (shared master data) · [UIUX-01](./design-overview.md) |
| Companions | [UIUX-02 passenger flows](./passenger-user-flow.md) · [UIUX-04 admin flows](./admin-user-flow.md) · [UIUX-05 page specs](./page-specifications.md) |

> Paths relative to `/api/v1`. Every operator surface is **scoped server-side** (API-04 §1, OQ-02) — the UI never branches on scope; it renders whatever the API returns. Two flows are **GATED** and excluded from the MVP build until their open questions close.

---

## 1. Staff login and operational dashboard (UC-O01, UC-O07, OP-06)

```mermaid
flowchart TD
    A[/"P-05 /login"|] -->|email + password| B["POST /auth/login"]
    B --> C{Result}
    C -->|"200 + sid cookie"| D["GET /auth/me → role = operator"]
    C -->|"401 INVALID_CREDENTIALS"| A
    C -->|"403 ACCOUNT_DEACTIVATED"| E["Account deactivated - contact admin"]
    C -->|"429 RATE_LIMITED"| F["Retry-After message, submit disabled"]
    D --> G["Redirect /operator (or ?next=)"]
    G --> H["P-15 GET /operator/dashboard?date=today&limit=20"]
    H --> I{Result}
    I -->|"200"| J["Render: totals strip (departures, confirmed,<br/>pending, cancellations) + upcoming departures list<br/>with per-class occupancy bars"]
    I -->|"403 FORBIDDEN"| K["Not-authorised view (role gate failed)"]
    I -->|"429 RATE_LIMITED"| F
    J --> L{"User action"}
    L -->|"Change date"| M["Re-query ?date= — loading row skeletons"]
    L -->|"Departure row"| N["P-17 Occupancy for that schedule"]
    L -->|"Drill: booking in totals"| O["P-16 /operator/bookings"]
```

| Step | Rule |
|---|---|
| Provisioning | Operator accounts are created by an Admin (FR-AU-02) — **no self-registration**; the login page shows no "create account" link for staff context **[ASSUMPTION]** |
| Scope | `upcomingDepartures` and `totals` arrive pre-scoped (API-04 §2.1); no client-side filtering of scope ever happens |
| Date window | Dashboard window is one business day (`date`, default today, Asia/Dhaka — NFR-CMP-03) |
| Read-only | UC-O07 postcondition: read-only; no write affordances on P-15 |
| Empty day | "No departures on 20 Dec" + prev/next date arrows (D4) |

---

## 2. Bookings and occupancy for in-scope services (UC-O05, FR-BH-04, OP-05)

```mermaid
flowchart TD
    A["P-16 GET /operator/bookings?<br/>status, serviceDateFrom/To, q, page, limit"] --> B{Result}
    B -->|"200 rows + meta"| C["Paginated table: ref, status badge, route,<br/>service date, passengers, total"]
    B -->|"200 data: []"| D["Empty: 'No bookings match these filters'<br/>+ Clear filters action"]
    B -->|"401 SESSION_EXPIRED"| E["→ /login?next=/operator/bookings"]
    C --> F{"User action"}
    F -->|"Filter / search"| G["Re-query; page resets to 1; loading skeletons"]
    F -->|"Row click"| H["P-16 detail GET /operator/bookings/{ref}<br/>FULL contact visible here (operational need,<br/>API-04 §3.2) — list view masks PII"]
    H --> I["Detail: travellers + seat numbers, journey snapshot,<br/>payment summary, status timeline"]
    I --> J{"Action availability"}
    J -->|"MVP"| K["Read-only + 'Escalate to Admin' guidance<br/>for cancel/refund questions (OQ-11)"]
    J -->|"OQ-11 resolved"| L["Flow §6 assist-cancel variant"]
    A2["P-17 GET /operator/occupancy?date&trainId&page"] --> B2{Result}
    B2 -->|"200"| C2["Per-service rows: schedule, train, route, times,<br/>class → capacity / held / consumed / remaining"]
    B2 -->|"400 VALIDATION_ERROR"| D2["Bad date/train filter - field error"]
    C2 --> E2{"remaining = 0"}
    E2 -->|"Sold out"| F2["Badge 'Full' — row still shown, never hidden"]
```

| Step | Rule |
|---|---|
| PII masking | List views mask email/phone (NFR-SEC-14); full contact appears **only** inside an opened in-scope booking detail (API-04 §5) |
| Occupancy counters | `held` (pending_payment) vs `consumed` (confirmed) vs `remaining` — labels match DB-01 P2 vocabulary; the UI never sums its own numbers (D1) |
| Pagination | `meta`-driven; server-side only (API-01 §7) |
| Scope misses | A booking outside scope is 404 — rendered as P-04, identical to "doesn't exist" (API-01 §3) |

---

## 3. Passenger lookup (FR-PI-06, API-04 §5)

```mermaid
flowchart TD
    A["P-18 /operator/passengers"] --> B["Search: name, phone, or email (q)"]
    B --> C["GET /operator/passengers?q=&page="]
    C --> D{Result}
    D -->|"200 rows"| E["Masked contact rows: name, masked email/phone,<br/>in-scope booking count"]
    D -->|"200 data: []"| F["'No passenger found on your services'<br/>+ hint: lookup covers bookings you operate"]
    D -->|"400 VALIDATION_ERROR"| G["Query too short - field hint"]
    E --> H["Row expand / click → in-scope bookings list<br/>(mini rows → P-16 detail)"]
    H --> I{"Booking opened"}
    I --> J["P-16 detail: full contact + assistance context"]
```

| Step | Rule |
|---|---|
| Not a customer database | Passengers with **no in-scope bookings are invisible** (API-04 §5) — the empty state says so explicitly, so operators don't retry broader queries |
| Privacy note | Option B of OQ-02 widens this to all passengers — flagged **[OPEN QUESTION — API-OPEN-15]**; UI copy is scope-neutral |
| Read-only | No edit, no create — operators cannot manage users (REQ-02 §3.4) |

---

## 4. Master data: trains, schedules, stations (UC-O02, UC-O03, UC-O04)

Operators use the **same endpoints and pages as Admin** (API-04 §7, API-05 §3) — one component set, two shells, server-injected scope.

```mermaid
flowchart TD
    A["P-26 /trains — GET /trains?status&q&operatorId&page"] --> B{User action}
    B -->|"Create"| C["Dialog/panel: number, name, description,<br/>operatorId? (OQ-02A only)"]
    C --> D["POST /trains"]
    D --> E{Result}
    E -->|"201"| F["Row appended, toast 'Train created'"]
    E -->|"409 TRAIN_NUMBER_TAKEN"| G["Field error on number, input preserved"]
    E -->|"400 VALIDATION_ERROR details[]"| G
    B -->|"Edit"| H["PATCH /trains/{id} — partial form"]
    B -->|"Deactivate"| I["Confirm dialog: 'New bookings stop;<br/>existing tickets stay valid' (FR-TR-04)"]
    I --> J["PATCH status: inactive — NO delete affordance exists"]
    A2["P-28 /schedules — GET /schedules?trainId&origin&destination&status&date"] --> B2{User action}
    B2 -->|"Create"| C2["Form: train, origin, destination, operatingDays[],<br/>departure/arrival HH:mm, classes[] (code/name/capacity/fare)"]
    C2 --> D2["POST /schedules"]
    D2 --> E2{Result}
    E2 -->|"201"| F2["Schedule active → searchable for matching dates"]
    E2 -->|"400 VALIDATION_ERROR"| G2["Field errors: origin=destination, arrival<=departure,<br/>bad fare, unknown class (API-05 §3.3)"]
    E2 -->|"409 DUPLICATE_SCHEDULE"| H2["Conflict message on train+route+departure"]
    B2 -->|"Pause / Resume"| I2["POST /schedules/{id}/pause | /resume<br/>pause: confirm 'no new bookings; existing intact'"]
    B2 -->|"Edit future"| J2["PATCH — banner: 'Edits apply to future dates;<br/>sold tickets are untouched' (FR-SC-03)"]
    A3["P-27 /stations [GATED OQ-03]"] -.->|"if OQ-03 allows operators"| B3
```

| Step | Rule |
|---|---|
| No delete, anywhere | Deactivate/archive only (FR-TR-04, FR-ST-03) — UI has **no** delete button; `REFERENCED_RESOURCE` 409 → "Deactivate instead" |
| Scope | For operators (OQ-02 Option A) the list is pre-filtered server-side; `operatorId` field renders only when OQ-02A applies **[OPEN QUESTION]** |
| Stations | P-27 visible to operators **only if OQ-03 permits** — **[GATED]**; MVP nav omits it for operators **[ASSUMPTION]** |
| Stops | Intermediate stops (`stops[]`) render only if **OQ-04** permits **[OPEN QUESTION]** — MVP omits the field |
| Audit | Every privileged write is audit-logged server-side (NFR-SEC-10) — no audit UI for operators |

---

## 5. Create booking on behalf of a passenger — **[GATED: OQ-07]**

Designed, **excluded from the MVP build** (API-04 §6.1, FR-BK-11). Specified so the gate can be lifted without redesign:

```mermaid
flowchart TD
    A["P-19 /operator/bookings/new [GATED]"] --> B["Find or identify passenger<br/>(P-18 lookup, or walk-in details)"]
    B --> C["Train search (same P-02 components) → class + quantity"]
    C --> D["Traveller rows (FR-PI-01…03)"]
    D --> E["POST /operator/bookings [GATED OQ-07]"]
    E --> F{Open sub-question}
    F -->|"a: passenger pays at gateway"| G["Redirect flow identical to §passenger 4"]
    F -->|"b: counter payment recorded"| H["Operator records payment method<br/>[ASSUMPTION — no endpoint designed]"]
    E --> I["400/409 branches mirror UIUX-02 §3"]
```

**Build rule:** no P-19 route, nav entry, or API client method until OQ-07 answers both sub-questions (allowed at all? who pays?).

---

## 6. Assist with cancellation / refund — **[GATED: OQ-11]**

UC-O06 blocked until OQ-11 decides whether operators may cancel on a passenger's behalf and/or approve refunds.

```mermaid
flowchart TD
    A["P-16 booking detail [GATED actions]"] --> B{"OQ-11 outcome"}
    B -->|"Operator may cancel"| C["Confirm dialog showing policy tiers<br/>(same as UIUX-02 §8) + reason"]
    C --> D["POST /operator/bookings/{ref}/cancel {reason}<br/>[GATED OQ-11 / API-OPEN-3]"]
    D --> E["Same state transition as passenger cancel;<br/>cancellation.source = 'operator' (DB-03 §6)"]
    B -->|"Operator may not"| F["MVP: 'Contact Admin to cancel' guidance"]
    B -->|"Refund approval"| G["Admin-only in MVP (AD-07) — operator sees<br/>read-only refund status on detail"]
```

**Build rule:** operator cancel/refund buttons hidden until OQ-11 closes; the escalation path (Admin) is the MVP behaviour.

---

## 7. Supporting flows (compact)

### 7.1 Booking detail read (FR-PI-06 context)

`P-16` detail → `GET /operator/bookings/{bookingRef}` → same payload family as passenger detail (API-04 §3.2) + full contact. 404 → P-04 (scope-invisible). Status timeline and payment summary are **read-only**; no revalidate, no refund actions (admin-only).

### 7.2 Schedule pause as an incident response

Dashboard shows a service mis-selling → `P-28` → `POST /schedules/{id}/pause` (confirm dialog) → `status: paused` → public search drops it for new dates (FR-SC-04) while existing bookings remain valid → `resume` restores. Toast confirms each transition; badge updates in place.

### 7.3 Session expiry mid-session

Any 401 `SESSION_EXPIRED` → `/login?next=<current path>`; all operator reads are server-state, so nothing is lost (AC-AU-09). 403 `FORBIDDEN` (role changed by Admin mid-session) → not-authorised view with re-login CTA.

---

## 8. Flow index

| # | Flow | Primary UC/FRs | Page(s) | Gate |
|---|---|---|---|---|
| 1 | Staff login → dashboard | UC-O01, UC-O07 | P-05, P-15 | — |
| 2 | Bookings + occupancy | UC-O05, FR-BH-04 | P-16, P-17 | — |
| 3 | Passenger lookup | FR-PI-06 | P-18 | — |
| 4 | Train/schedule/station management | UC-O02/03/04 | P-26, P-27, P-28 | P-27 operator: OQ-03 |
| 5 | Create booking on behalf | FR-BK-11 | P-19 | **GATED OQ-07** |
| 6 | Assist cancel/refund | UC-O06, FR-CN-07 | P-16 | **GATED OQ-11** |

---

*End of UIUX-03. Next: `admin-user-flow.md`.*
