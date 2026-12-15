# Design Overview — Railway Booking System

| Field | Value |
|---|---|
| Document ID | UIUX-01 |
| Version | 0.1 |
| Status | Draft — for design review |
| Date | 2026-12-15 |
| Sources | [REQ-01…REQ-07](../01-requirements/) · [PLAN-02 MVP features](../02-planning/mvp-features.md) · [ARCH-01](../03-architecture/system-architecture.md), [ARCH-03 — Frontend Architecture](../03-architecture/frontend-architecture.md), [ARCH-06](../03-architecture/security-architecture.md) · [API-01…API-08](../05-api/) |
| Companions | [UIUX-02 Passenger flows](./passenger-user-flow.md) · [UIUX-03 Operator flows](./operator-user-flow.md) · [UIUX-04 Admin flows](./admin-user-flow.md) · [UIUX-05 Page specifications](./page-specifications.md) · [UIUX-06 Component inventory](./component-inventory.md) · [UIUX-07 Design system](./design-system.md) · [UIUX-08 Frontend routing](./frontend-routing.md) · [UIUX-09 Responsive design](./responsive-design.md) |

> **Boundary:** UX specification and frontend blueprint only — no component code, no business rules. Every screen maps to an approved use case (REQ-06) or is flagged **[NEW SCOPE]**. UI role gating is convenience only; enforcement stays server-side (REQ-02 §7, ARCH-06 §3). Markers: **[CONFIRMED]** / **[ASSUMPTION]** / **[OPEN QUESTION]** as defined in REQ-01 §2.

---

## 1. Product framing

The Railway Booking System **[CONFIRMED — BR-C-01/02]** serves three roles through one web application: a **Passenger** who searches, books and pays (BR-C-02); an **Operator** who runs services and assists passengers (REQ-02 §3); an **Admin** who owns data, accounts, money and policy (REQ-02 §4). Payment happens on the SSLCommerz hosted page — card data never touches this application **[CONFIRMED — BR-C-05, FR-PY-07]**.

### 1.1 Design principles

| # | Principle | Source |
|---|---|---|
| D1 | **Trust through honesty** — show server truth only; never optimistically render a paid/confirmed state (BR-A-05, AC-PY-03) | REQ-05 §3 |
| D2 | **One funnel, three shells** — the public booking funnel is shared; role shells (passenger/operator/admin) differ only in navigation and management surfaces | ARCH-03 §1 |
| D3 | **Money and time are exact** — BDT with 2 dp, all times Asia/Dhaka, service dates as business days | NFR-CMP-03/04 |
| D4 | **Every state has a face** — loading skeleton, explicit empty state, actionable error, for every list and form (FR-SE-06, NFR-ERR-02/06) | REQ-04 |
| D5 | **Destructive means deliberate** — cancel/deactivate/role-change require a confirm dialog stating the consequence | ARCH-03 §8.4 |
| D6 | **Accessible by default** — WCAG 2.1 AA on the booking flow, keyboard-complete, visible focus | NFR-CMP-02 |
| D7 | **Mobile-first funnel, desktop-capable desks** — 360 px is the constraint for booking; dashboards degrade gracefully | NFR-CMP-01, ARCH-03 §10 |

### 1.2 Non-goals for the MVP UI

No charts/trends (FR-DB-06, Phase 2) · no PDF/QR ticket (FR-TK-05/06, Phase 2) · no visual seat map — seat selection is **class + quantity**, auto-assigned numbers (FR-AV-07 MVP assumption, OQ-12) · no station autocomplete (FR-ST-06, Phase 2) · no CSV export (FR-BH-06) · no forgot-password flow (FR-AU-08, Phase 2) · no mark-all-read (Phase 2) · no Bangla locale (OQ-19 open; English assumed) · no email/SMS surfaces (OQ-16 open; in-app only per FR-NT-01).

---

## 2. Information architecture

### 2.1 Application shells

```
Public shell (P-01…03)          Passenger shell (P-07…14)       Operator shell (P-15…19)        Admin shell (P-20…31)
┌──────────────────────┐        ┌──────────────────────┐       ┌────────────┬───────────┐   ┌────────────┬──────────┐
│ Header: logo · Search│        │ Header + role nav    │       │ Sidebar    │ Content   │   │ Sidebar    │ Content  │
│ My bookings · Bell · │        │ My bookings · Bell · │       │ Dashboard  │ (scoped   │   │ Dashboard  │ KPIs ·   │
│ Login/Register or    │        │ Profile · user menu  │       │ Bookings   │  lists,   │   │ Bookings   │ lists ·  │
│ user menu            │        ├──────────────────────┤       │ Occupancy  │  detail)  │   │ Payments   │ forms ·  │
│                      │        │ Content: funnel +    │       │ Passengers │           │   │ Refunds    │ dialogs  │
│ Footer: policy links │        │ own records only     │       │ Trains/Sch.│           │   │ Users/Staff│          │
└──────────────────────┘        └──────────────────────┘       └────────────┴───────────┘   │ Trains/…   │          │
                                                                                           └────────────┴──────────┘
```

Navigation is **role-aware from `GET /auth/me`** — the session context call made by Server Components on layout render (ARCH-03 §7). The frontend never trusts a role stored in localStorage or a URL **[CONFIRMED — ARCH-03 §5]**.

### 2.2 Navigation model

| Element | Where | Behaviour | Refs |
|---|---|---|---|
| Public header | P-01…03, (auth) | Logo → `/` · Search link · **My bookings** (session only) · **Notification bell** with unread badge (session only) · Login/Register **or** user menu (name, role chip, Profile, Dashboard-by-role, Log out) | FR-NT-01, FR-PM-01 |
| Passenger nav | P-07…14 | Header nav: My bookings · Notifications · Profile. Booking funnel is wizard-stepped (see §2.4) | FR-BH-01, FR-PM-02 |
| Operator sidebar | P-15…19 | Dashboard · Bookings · Occupancy · Passengers · Trains · Schedules · Stations¹ | OP-02…06 |
| Admin sidebar | P-20…31 | Dashboard · Bookings · Payments · Refunds · Users · Staff · Trains · Schedules · Stations · Settings · **Reports²** · **Audit²** | AD-01…10 |
| Notifications | all shells | Bell → popover preview (5 latest) → `/notifications` full feed; mark-one-read on click | FR-NT-01, API-03 §6 |
| Footer | public + passenger | Policy links from `GET /settings` (payment window, cancellation tiers) — values are data, not copy | FR-AD-08, NFR-MNT-02 |

¹ Stations nav visible only when OQ-03 allows Operator participation **[OPEN QUESTION — OQ-03]**; rendered regardless of OQ-02 because scope is injected server-side (API-04 §1). ² Gated: Reports **[GATED — OQ-24/API-OPEN-10]**, Audit **[GATED — AD-10/API-OPEN-12]** — hidden from nav in MVP.

### 2.3 Page inventory

IDs are referenced by every document in this phase. Full specifications: [page-specifications.md](./page-specifications.md).

| ID | Page | Route | Roles | Use case / FRs |
|---|---|---|---|---|
| | | | | **Public & auth** |
| P-01 | Home | `/` | all | UC-P03 entry, FR-SE-07 |
| P-02 | Search results | `/search` | all | UC-P03/04, FR-SE-01…06 |
| P-03 | Train details (availability) | `/trains/[scheduleId]` | all | UC-P04, FR-AV-01, FR-SE-05 |
| P-04 | Not found | `*` | all | ARCH-02 §1.5 |
| P-05 | Login | `/login` | all | UC-P02, UC-O01, FR-AU-03 |
| P-06 | Register | `/register` | guest | UC-P01, FR-AU-01 |
| | | | | **Passenger funnel & records** |
| P-07 | Traveller information | `/book/travellers` | session | UC-P05, FR-PI-01…03 |
| P-08 | Checkout | `/checkout/[bookingRef]` | owner | UC-P05/06, FR-BK-05/06, FR-PY-01 |
| P-09 | Payment result | `/payments/result` | session | UC-P06, FR-PY-08…10 |
| P-10 | Booking confirmation | view of P-09 → P-12 | owner | UC-P07, FR-CF-01…03 |
| P-11 | My bookings | `/bookings` | session | UC-P09, FR-BH-01/02 |
| P-12 | Booking detail & ticket | `/bookings/[bookingRef]` | owner | UC-P07/08/11, FR-TK-01…04, FR-RF-06 |
| P-13 | Notifications | `/notifications` | session | FR-NT-01 |
| P-14 | Profile & password | `/profile` | session | UC-P12, FR-PM-02, FR-AU-07 |
| | | | | **Operator** |
| P-15 | Operator dashboard | `/operator` | operator | UC-O07, OP-06 |
| P-16 | Operator bookings (+detail) | `/operator/bookings[/{ref}]` | operator | UC-O05, FR-BH-04 |
| P-17 | Occupancy | `/operator/occupancy` | operator | UC-O05, FR-AV-01 |
| P-18 | Passenger lookup | `/operator/passengers` | operator | FR-PI-06, API-04 §5 |
| P-19 | Create booking on behalf | `/operator/bookings/new` | operator | FR-BK-11 — **[GATED OQ-07]** |
| | | | | **Admin** |
| P-20 | Admin dashboard (+exceptions) | `/admin` | admin | UC-A01/A08, FR-DB-01…05 |
| P-21 | Booking management (+detail) | `/admin/bookings[/{ref}]` | admin | UC-A05/A06, FR-BH-04, FR-CN-07 |
| P-22 | Payment management | `/admin/payments[/{ref}]` | admin | UC-A08, FR-PY-06 |
| P-23 | Refund management | `/admin/refunds[/{ref}]` | admin | UC-A07, FR-RF-02…07 |
| P-24 | User management (passengers) | `/admin/users` | admin | UC-A02, FR-PM-03/04 |
| P-25 | Staff management | `/admin/staff` | admin | UC-A03, FR-OM-01…05 |
| P-26 | Train management | `/admin/trains` | admin, operator¹ | UC-O02, FR-TR-01…05 |
| P-27 | Station management | `/admin/stations` | admin, operator¹ | UC-O03, FR-ST-01…05 |
| P-28 | Schedule management | `/admin/schedules` | admin, operator¹ | UC-O04, FR-SC-01…07 |
| P-29 | Settings | `/admin/settings` | admin | UC-A04, FR-AD-08 |
| P-30 | Reports | `/admin/reports` | admin | **[GATED OQ-24]** |
| P-31 | Audit logs | `/admin/audit` | admin | **[GATED AD-10]** |

¹ Operator sees these surfaces scoped to their own services (OQ-02 — shape undecided, API-04 §1); the same components serve both roles.

### 2.4 The booking funnel (cross-page state)

The funnel is a wizard with **server-authoritative checkpoints**:

```
P-02 Search ──► P-03 Train details ──► P-07 Travellers ──► POST /bookings ──► P-08 Checkout ──► SSLCommerz ──► P-09 Result ──► P-10 Confirmation ──► P-12 Ticket
   (public)        (public)             (client state)      (creates booking,   (server state:   (hosted)        (polls server)      (server state)      (server state)
                                                              seats held)         ref + expiresAt)
```

- State before `POST /bookings` lives in the client only (search params + form state) — a refresh loses it harmlessly **[ASSUMPTION]**.
- State after `POST /bookings` is **server state**: the booking exists with a `bookingRef` and `expiresAt`; the user can leave and return (UC-P09 → P-11 "Continue payment").
- Back-navigation within the funnel is allowed; no step may re-submit a mutation (Idempotency-Key on `POST /bookings`, one attempt in flight for payments — API-01 §8).

---

## 3. Cross-cutting UX rules

### 3.1 Response handling (the contract made visible)

| Contract | UI rule |
|---|---|
| Success `{ data, meta? }` | Render `data`; lists use `meta` for pagination (page, limit, total, totalPages) |
| Error `{ code, message, details? }` | **Branch on `code`, display `message`** (API-07 §1). `details[]` maps to field errors via dot/bracket paths (e.g. `travellers[1].age`) — preserve all input (NFR-ERR-06) |
| 401 `AUTH_REQUIRED` / `SESSION_EXPIRED` | Redirect to `/login?next=<return-path>`; after login return to the same page (AC-AU-09). Bookings survive — state is server-side |
| 403 `FORBIDDEN` | Render the "not authorised" view (role gate failed — layout guard already handles most) |
| 404 `NOT_FOUND` | Render P-04 — **identical** for "doesn't exist" and "not yours" (IDOR defence, API-01 §3); never hint at existence |
| 409 `CONFLICT_*` | Re-read the resource, show the server message (`INVALID_STATE`, `CANCEL_WINDOW_CLOSED`, `INSUFFICIENT_AVAILABILITY`, `PAYMENT_IN_FLIGHT`, …), never blind-retry |
| 429 `RATE_LIMITED` | Show `Retry-After` countdown message; disable resubmit; do not loop (API-07 §4) |
| 500/502/503 | Generic actionable copy + correlation id (if present) for support; 502 on payment init → "try again in a moment, your seats are still held" (NFR-REL-05); 503 `SERVICE_DISABLED` → disable Pay with explanation |
| `X-Correlation-Id` | Logged by the API client on every error for support hand-off (NFR-ERR-04) |

### 3.2 Standard page states

Every data-bearing page defines all three (NFR-ERR-02, FR-SE-06):

1. **Loading** — skeleton matching final layout (never a bare spinner for lists) · `loading.tsx` for route-level, inline skeletons for refetches.
2. **Empty** — explicit illustration/icon + sentence + next action ("No trains on this date — try 19 Dec" with date arrows).
3. **Error** — message from contract + Retry button for GETs; for mutations, re-read state (API-07 §4).

### 3.3 Mutations, double-clicks and idempotency

- Submit buttons **disable after first click** with a pending label (ARCH-03 §8.5) — belt-and-braces beside server idempotency.
- `POST /bookings` sends a client-generated `Idempotency-Key` (UUID per form session) — replay returns the original booking (API-01 §8).
- Payment initiation: one attempt in flight; `409 PAYMENT_IN_FLIGHT` response carries the existing `paymentRef`/`redirectUrl` → navigate there, never create a second session.
- All destructive actions use a confirm dialog (D5) that states the consequence and the money involved (fee/refund shown before cancel — REQ-05 §7 policy tiers, values from `GET /settings`).

### 3.4 Formatting rules

| Data | Rule | Ref |
|---|---|---|
| Money | `BDT 1,490.00` — thousands separators, always 2 dp, never rounded in display | NFR-CMP-04 **[CONFIRMED]**; exact rendering **[ASSUMPTION — pending OQ-19]** |
| Service date | `20 Dec 2026` (Asia/Dhaka business day) | NFR-CMP-03 **[CONFIRMED]** |
| Timestamps | Rendered in Asia/Dhaka with date; absolute ISO never shown raw | NFR-CMP-03 |
| Times | 24-hour `16:30` | **[ASSUMPTION]** |
| Duration | `6h 30m` from `durationMinutes` | FR-SE-02 |
| Names/refs | Booking refs `RB-…` monospace, copyable; passenger names as entered | API-01 §5 |

### 3.5 Status vocabulary (single source for badges)

Full token mapping: [design-system.md §6](./design-system.md). Summary:

| Domain | Values (contract enums) | UI treatment |
|---|---|---|
| Booking (9) | `pending_payment, confirmed, expired, cancelled_no_refund, cancelled, refund_pending, refunded, departed, completed` | Badge with dot + text — **colour never replaces text** (WCAG 1.4.1) |
| Payment (7) | `initiated, session_active, validated, failed, cancelled, pending_reported, expired` | Badge; `pending_reported` reads "Awaiting confirmation" (D1) |
| Refund (5) | `requested, approved, processing, completed, failed` | Badge + stepper on detail |
| Roles | `passenger, operator, admin` | Chip in user menu; never editable by self |

### 3.6 Notifications (in-app only in MVP)

- Types: `booking_confirmed, payment_failed, payment_pending, booking_expired, booking_cancelled, refund_updated` (DB-03 §10).
- Bell shows `unreadCount` from `meta`; clicking a notification marks it read (`POST /notifications/{id}/read`, idempotent) and deep-links to the related booking.
- No delivery-status UI (OQ-16 open — MVP in-app only, API-OPEN-8).

---

## 4. Open questions that shape the UI

| ID | Question | UI impact | Interim design treatment |
|---|---|---|---|
| **OQ-12** | Seat numbering: auto / seat map / check-in | Whole "seat selection" step | **Class + quantity selector**; seat map = Phase 2 (FR-AV-07/08). P-03 wording avoids promising seat choice |
| **OQ-14** | Search before login? | P-01…03 public vs gated | **Public** (FR-SE-07 MVP assumption); booking still requires login |
| **OQ-09/09a** | Payment window, cancellation tiers | Countdown copy, cancel dialog figures | All values read live from `GET /settings` — no hard-coded copy |
| **OQ-20** | Max seats per booking | Quantity stepper max | Stepper max from `GET /settings.maxSeatsPerBooking` (assumed 6) |
| **OQ-16** | Email/SMS channels | Confirmation delivery UI | In-app only; no delivery UI |
| **OQ-19** | Currency/timezone/language | All formatting (§3.4) | BDT + Asia/Dhaka + English |
| **OQ-07** | Operator books on behalf | P-19 existence | **[GATED]** — page and nav entry omitted from MVP build |
| **OQ-02/03** | Operator scope / station ownership | P-26…28 visibility for operators | Same components; scope injected server-side; no UI branching |
| **OQ-11** | Who cancels/approves | P-21/P-23 action buttons | Admin-only actions rendered; operator variants gated |
| **OQ-24 / AD-10** | Reports / audit viewer | P-30/P-31 | **[GATED]** — excluded from MVP nav and routes |

---

## 5. Traceability (screens → approved use cases)

| Flow group | Screens | Use cases (REQ-06) | Spec |
|---|---|---|---|
| Registration & session | P-05, P-06 | UC-P01, UC-P02, UC-O01 | UIUX-02 §1 |
| Search | P-01, P-02, P-03 | UC-P03, UC-P04 | UIUX-02 §2 |
| Booking | P-03, P-07, P-08 | UC-P05 | UIUX-02 §3 |
| Payment | P-08, P-09, P-10 | UC-P06, UC-P07 | UIUX-02 §4–6 |
| Cancellation & refund view | P-11, P-12 | UC-P10, UC-P11 | UIUX-02 §8 |
| Operator operations | P-15…18 | UC-O05, UC-O07 (+ UC-O02/O04 via P-26/28) | UIUX-03 |
| Admin management | P-20…29 | UC-A01…A08 | UIUX-04 |
| System | P-13, P-14 | UC-S02, UC-P12 | UIUX-02 |

Any screen not listed above is **[NEW SCOPE]** and must be justified against REQ-03 before build (README rule 2).

---

*End of UIUX-01. Next: `passenger-user-flow.md`.*
