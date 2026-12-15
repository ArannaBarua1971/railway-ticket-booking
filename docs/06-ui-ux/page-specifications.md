# Page Specifications — Railway Booking System

| Field | Value |
|---|---|
| Document ID | UIUX-05 |
| Version | 0.1 |
| Status | Draft — for design review |
| Date | 2026-12-15 |
| Sources | [UIUX-01](./design-overview.md) (page inventory P-01…P-31, cross-cutting rules) · [API-01…07](../05-api/) · [REQ-03 FRs](../01-requirements/functional-requirements.md), [REQ-06 UCs](../01-requirements/use-cases.md) · [ARCH-03](../03-architecture/frontend-architecture.md) |
| Companions | [UIUX-06 component inventory](./component-inventory.md) · [UIUX-08 routing](./frontend-routing.md) · [UIUX-09 responsive](./responsive-design.md) |

> **Template (10 attributes per page):** Purpose · Layout · Components · Interactions · Data requirements · API dependencies · Loading · Empty · Error · Access. Paths relative to `/api/v1`. Every error state branches on the contract's `code`, displays the server `message`, and preserves input (NFR-ERR-06). Component IDs resolve in [UIUX-06](./component-inventory.md).

---

## 1. Public & auth pages

### P-01 — Home `/`

| Attribute | Specification |
|---|---|
| **Purpose** | Entry point: start a search in one glance; establish trust (FR-SE-07). |
| **Layout** | Public shell: header → hero with **SearchForm** (centered, max-w-2xl) → popular-routes strip **[ASSUMPTION]** → footer with policy values from `GET /settings`. |
| **Components** | `PublicHeader`, `SearchForm`, `StationSelect`, `DatePicker`, `RouteCard` (optional), `SiteFooter`, `ThemeToggle`. |
| **Interactions** | Submit search → `/search?origin&destination&date`; client validation (origin≠destination, date ≥ today ≤ horizon); theme toggle (Cmd/Ctrl+D). |
| **Data** | Station list (codes/names/cities), booking horizon + payment window from settings. |
| **API** | `GET /stations` · `GET /settings` (both public). |
| **Loading** | Station pickers disabled with skeleton chips until `/stations` resolves. |
| **Empty** | N/A (static shell); if `/stations` returns `[]` → "Station list unavailable" + Retry. |
| **Error** | `/settings` failure → page renders with default copy **[ASSUMPTION]**; `/stations` failure → inline retry, no layout shift. |
| **Access** | Public. Session-aware header only (My bookings / bell appear when `GET /auth/me` succeeds). |

### P-02 — Search results `/search`

| Attribute | Specification |
|---|---|
| **Purpose** | Compare schedules for a route/date; sort and step dates (UC-P03/04). |
| **Layout** | Public shell: sticky search bar (compact) → result count + sort control → list of `TrainCard`s (1-col mobile, max-w-3xl) → date arrows → pagination if `meta.totalPages > 1`. |
| **Components** | `SearchForm` (compact), `SortSelect`, `TrainCard`, `ClassFareChip`, `DateNav`, `Pagination`, `EmptyState`, `SkeletonCard`. |
| **Interactions** | Sort by departure/arrival/duration/fare (`sortBy`,`sortOrder`); date prev/next (FR-SE-05); card → `/trains/[scheduleId]?date=`; filters live in URL (shareable, back/forward safe). |
| **Data** | Rows: train number/name, origin/destination, times, `durationMinutes`, classes[] with fare + `remaining`. |
| **API** | `GET /search/schedules?origin&destination&date&sortBy&sortOrder&page` · `GET /stations` (once). |
| **Loading** | 4–6 `SkeletonCard`s matching final row height (NFR-PERF-01 p95 ≤ 1.5 s). |
| **Empty** | "No trains on 20 Dec" + prev/next date arrows + "change date" CTA (D4). |
| **Error** | `400 DATE_OUT_OF_RANGE` → horizon message; `404 STATION_NOT_FOUND` → field error; `429` → Retry-After; network → Retry button. |
| **Access** | Public (OQ-14 assumption). |

### P-03 — Train details / availability `/trains/[scheduleId]`

| Attribute | Specification |
|---|---|
| **Purpose** | Decide class and quantity against live availability (UC-P04, FR-AV-01). |
| **Layout** | Public shell: journey header (train, date, route, times, duration) → **availability table** per class (fare, capacity, remaining, action) → policy notes from `/settings` → sticky bottom bar (mobile) with selection summary + Continue. |
| **Components** | `JourneyHeader`, `AvailabilityTable`, `ClassRow` (sold-out variant), `QuantityStepper` (max from settings), `PolicyNote`, `ActionBar`. |
| **Interactions** | Select class (radio-like rows); stepper 1…`maxSeatsPerBooking`; Continue → `/book/travellers` with selection in URL/state **[ASSUMPTION — client state]**; no session → `/login?next=…`. |
| **Data** | Per-class: `code`, `name`, `fare`, `capacity`, `remaining`; schedule snapshot; settings (max seats). |
| **API** | `GET /schedules/{scheduleId}/availability?date=` · `GET /settings`. |
| **Loading** | Table row skeletons; stepper disabled until load. |
| **Empty** | No classes configured → "This service has no bookable classes" + back. |
| **Error** | `404` (paused/archived/unknown) → "Service unavailable" + back to results; `429` → Retry-After. Sold-out rows shown, never hidden. |
| **Access** | Public view; Continue requires session. |

### P-04 — Not found `*`

| Attribute | Specification |
|---|---|
| **Purpose** | Single 404/unknown-resource view — also used for "not yours" (IDOR defence, API-01 §3). |
| **Layout** | Centered card: icon, "Page not found", explanation, `Home` + `Search` CTAs. |
| **Components** | `EmptyState`, `Button`. |
| **Interactions** | CTAs navigate; browser back unaffected. |
| **Data** | None. |
| **API** | None (rendered by `not-found.tsx` and by client 404 handling). |
| **Loading** | N/A. |
| **Empty** | N/A. |
| **Error** | This *is* the error surface for 404 `NOT_FOUND`; never hints whether a resource exists elsewhere. |
| **Access** | Public. |

### P-05 — Login `/login`

| Attribute | Specification |
|---|---|
| **Purpose** | Establish session for any role (UC-P02, UC-O01). |
| **Layout** | Auth shell (centered card, max-w-sm): title → form → submit → register link (passenger context) → hint row. |
| **Components** | `AuthCard`, `FormField`, `Input`, `PasswordInput` (show/hide), `Button`, `AlertBanner`. |
| **Interactions** | Submit → `POST /auth/login`; on success resolve `GET /auth/me` → redirect by role (`passenger`→`?next=`/`/`, `operator`→`/operator`, `admin`→`/admin`); "Forgot password?" rendered disabled with "coming later" hint **[ASSUMPTION — FR-AU-08 Phase 2]**. |
| **Data** | email **[ASSUMPTION — OQ-18]**, password. |
| **API** | `POST /auth/login` · `GET /auth/me`. |
| **Loading** | Submit button pending state (disabled after first click). |
| **Empty** | N/A. |
| **Error** | `401 INVALID_CREDENTIALS` → banner, input preserved; `403 ACCOUNT_DEACTIVATED` → explicit message; `429` → Retry-After; `400` → field errors. |
| **Access** | Guest; already-authenticated users redirect out by role. |

### P-06 — Register `/register`

| Attribute | Specification |
|---|---|
| **Purpose** | Create a passenger account (UC-P01, FR-AU-01). |
| **Layout** | Auth shell: name, email, phone, password, confirm password, terms note **[ASSUMPTION]** → submit → login link. |
| **Components** | `AuthCard`, `FormField`, `Input`, `PasswordInput`, `Button`. |
| **Interactions** | Client zod validation mirroring contract; submit → `POST /auth/register` → 201 → redirect `/login` with success banner (**no auto-login**). |
| **Data** | name 1–100 · email valid/unique · phone `^\+?[0-9]{8,15}$` unique · password ≥ 8 (API-02 §2.1). **No role field ever.** |
| **API** | `POST /auth/register`. |
| **Loading** | Pending submit. |
| **Empty** | N/A. |
| **Error** | `409 EMAIL_TAKEN`/`PHONE_TAKEN` → per-field errors; `400 VALIDATION_ERROR details[]` → field mapping; `429` → Retry-After. |
| **Access** | Guest only. |

---

## 2. Passenger pages

### P-07 — Traveller information `/book/travellers`

| Attribute | Specification |
|---|---|
| **Purpose** | Collect travellers + contact to create a booking (UC-P05, FR-PI-01…03). |
| **Layout** | Passenger-funnel shell (minimal header + stepper: Search → Details → Pay): journey recap card → repeatable **traveller rows** (name, age, gender) → contact block (phone, email prefilled from profile) → summary rail/bottom bar (class, qty, total **display-only**) → Create booking. |
| **Components** | `FunnelStepper`, `JourneyRecap`, `TravellerRowList`, `FormField`, `ContactFields`, `BookingSummary`, `Button`. |
| **Interactions** | Add/remove traveller rows locked to `seatCount`; per-field validation; submit → `POST /bookings` with `Idempotency-Key` → 201 → `/checkout/[ref]`; back → P-03 (selection preserved in URL). |
| **Data** | scheduleId, date, classCode, seatCount, travellers[] (name/age/gender — **no seat numbers**), contactPhone, contactEmail. Price is **server-computed** (FR-BK-06). |
| **API** | `POST /bookings` · `GET /settings` (max seats, window) · session via `GET /auth/me`. |
| **Loading** | Page skeleton pre-fill from profile; submit pending. |
| **Empty** | N/A (form always has ≥ 1 row). |
| **Error** | `401 SESSION_EXPIRED` → `/login?next=`; `409 INSUFFICIENT_AVAILABILITY` → toast + re-fetch P-03; `409 SCHEDULE_UNAVAILABLE` → back to results; `400 SEAT_LIMIT_EXCEEDED`/`VALIDATION_ERROR` → field errors, **all input preserved**; `429` → Retry-After. |
| **Access** | Session required (role passenger; staff may reuse later under OQ-07). |

### P-08 — Checkout `/checkout/[bookingRef]`

| Attribute | Specification |
|---|---|
| **Purpose** | Review the held booking and pay (UC-P05/06, FR-BK-05/06). |
| **Layout** | Funnel stepper (…→ Pay): booking ref (copyable, monospace) → journey + travellers recap → price breakdown (server figures) → **countdown to `expiresAt`** → `Pay now` primary + `Abandon booking` secondary → policy note. |
| **Components** | `BookingSummary`, `CountdownBadge`, `Button`, `ConfirmDialog` (abandon), `AlertBanner`. |
| **Interactions** | Pay → `POST /bookings/{ref}/payments` → 201 → full-page redirect to `redirectUrl`; `409 PAYMENT_IN_FLIGHT` → reuse existing `redirectUrl`; Abandon → confirm → `POST /bookings/{ref}/cancel` → cancelled_no_refund → P-11; leaving site is safe (server state). |
| **Data** | Full booking payload: ref, journey snapshot, travellers, `pricing.total`, `expiresAt`, payment status. |
| **API** | `GET /bookings/{bookingRef}` · `POST /bookings/{bookingRef}/payments` · `POST /bookings/{bookingRef}/cancel`. |
| **Loading** | Booking fetch skeleton; Pay disabled while loading and after first click. |
| **Empty** | N/A. |
| **Error** | `404` → P-04 (foreign/expired-cleared); `409 PAYMENT_WINDOW_EXPIRED` → expired view (seats released, new-search CTA); `502 GATEWAY_UNAVAILABLE` → "try again, seats still held", Pay re-enabled; `503 SERVICE_DISABLED` → Pay disabled with explanation; `401` → login with `next`. |
| **Access** | Owner only (404 otherwise). |

### P-09 — Payment result `/payments/result`

| Attribute | Specification |
|---|---|
| **Purpose** | Honest post-gateway state: success / failed / pending (UC-P06, FR-PY-08…10). |
| **Layout** | Funnel stepper final: status icon + headline → detail sentence → primary CTA per state → secondary "My bookings". **No card/gateway internals anywhere** (NFR-SEC-14). |
| **Components** | `PaymentStatus` (icon, headline, body), `CountdownBadge`, `Button`, `Spinner` (bounded), `AlertBanner`. |
| **Interactions** | On mount: `GET /bookings/{ref}` → latest `paymentRef` → poll `GET /payments/{paymentRef}` every ~3 s until `bookingStatus` ≠ `pending_payment` (cap ≈ 60 s); `outcome` query param is a **display hint only** (AC-PY-03); success → render P-10 confirmation; failed → "Try again" → new attempt (flow UIUX-02 §6); pending → resting state + "Check My bookings". |
| **Data** | `bookingRef`, payment `status`, `bookingStatus`, `validation.result`, `expiresAt`. |
| **API** | `GET /bookings/{bookingRef}` · `GET /payments/{paymentRef}` (poll). |
| **Loading** | "Confirming your payment…" spinner with elapsed hint — never a success state. |
| **Empty** | Unknown ref → P-04. |
| **Error** | Poll network error → keep last known state + Retry; `401` → login with return; timeout → "Still confirming — check My bookings" (D1); expired-after-success edge → support message + correlation id (OQ-10). |
| **Access** | Session + owner; result reachable via `?ref=` only for own booking (404 otherwise). |

### P-10 — Booking confirmation (view on P-09 → P-12)

| Attribute | Specification |
|---|---|
| **Purpose** | Confirm success with reference immediately (UC-P07, FR-CF-01…03). |
| **Layout** | Success panel: ✓ + "Booking confirmed" → ref (copyable) → mini journey card → total → CTAs: `View / print ticket` (→ P-12) + `Search again`. |
| **Components** | `PaymentStatus`, `BookingSummary`, `Button`, `CopyButton`. |
| **Interactions** | Deep-link to P-12; notification `booking_confirmed` arrives in-app; re-visits re-read server state (idempotent). |
| **Data** | Confirmed booking: ref, status, train, date, total. |
| **API** | `GET /bookings/{ref}` (rendered after poll confirms). |
| **Loading** | Inherited from P-09 polling. |
| **Empty** | N/A. |
| **Error** | If state regresses (never assumed) → render actual status per P-09 rules. |
| **Access** | Owner + session. |

### P-11 — My bookings `/bookings`

| Attribute | Specification |
|---|---|
| **Purpose** | History, resumption of pending payments, refund tracking entry (UC-P09, FR-BH-01/02). |
| **Layout** | Passenger shell: filter bar (status multi-select, date range) → paginated table/cards (ref, status badge, route, service date, total, action) → pagination. |
| **Components** | `FilterBar`, `StatusBadge`, `DataTable` (mobile: card list), `Pagination`, `EmptyState`, `SkeletonRow`. |
| **Interactions** | Filter/page → URL params → re-query; row → `/bookings/[ref]`; `pending_payment` rows show **Continue payment** (→ P-08) until `expiresAt`. |
| **Data** | Rows: ref, status, route/date, total; `meta` pagination. |
| **API** | `GET /bookings?status=&serviceDateFrom=&serviceDateTo=&page=&limit=`. |
| **Loading** | Row skeletons (fixed height, no spinner). |
| **Empty** | "No bookings yet — find a train" + CTA (D4); filtered-empty → "No bookings match — Clear filters". |
| **Error** | `401` → login with `next`; `400` → filter field error; network → Retry. |
| **Access** | Session; server scopes to own bookings (404 for others' refs). |

### P-12 — Booking detail & ticket `/bookings/[bookingRef]`

| Attribute | Specification |
|---|---|
| **Purpose** | The ticket + full lifecycle view (UC-P07/08/10/11, FR-TK-01…04, FR-RF-06). |
| **Layout** | Passenger shell: status badge + ref → **ticket block** (travellers + seat numbers, train, date, origin/destination, times, class, fare paid) → status timeline → payment summary → refund block (if any) → actions (Cancel, Print). Cancelled: CANCELLED watermark (FR-TK-04). |
| **Components** | `StatusBadge`, `TicketCard`, `StatusTimeline`, `PaymentSummary`, `RefundBlock`, `ConfirmDialog`, `PrintStyles`. |
| **Interactions** | Cancel → confirm showing policy tiers + "you receive BDT X" → `POST /bookings/{ref}/cancel {reason?}`; print → print CSS (A4, greyscale-legible, chrome hidden — AC-TK-03); copy ref. |
| **Data** | Full booking payload; `cancellation`; `refund` (refundRef, status, amount); settings policy for preview. |
| **API** | `GET /bookings/{bookingRef}` · `POST /bookings/{bookingRef}/cancel` · `GET /settings`. |
| **Loading** | Ticket skeleton. |
| **Empty** | Unknown ref → P-04. |
| **Error** | `409 CANCEL_WINDOW_CLOSED` → "cancellation closed" message, no state change; `409 INVALID_STATE` → re-read + update; `401` → login `next`; `404` → P-04. |
| **Access** | Owner + session. |

### P-13 — Notifications `/notifications`

| Attribute | Specification |
|---|---|
| **Purpose** | In-app event feed (UC-S02, FR-NT-01). |
| **Layout** | Passenger shell: `UnreadOnly` toggle → list rows (icon by type, message, time, unread dot) → pagination. |
| **Components** | `Switch`, `NotificationRow`, `Pagination`, `EmptyState`. |
| **Interactions** | Row click → `POST /notifications/{id}/read` (idempotent) → deep link (booking ref → P-12); unread filter. |
| **Data** | 6 types (booking_confirmed, payment_failed, payment_pending, booking_expired, booking_cancelled, refund_updated); `meta.unreadCount` for bell. |
| **API** | `GET /notifications?unreadOnly=&page=` · `POST /notifications/{id}/read`. |
| **Loading** | Row skeletons. |
| **Empty** | Unfiltered: "You're all caught up"; filtered: "No unread notifications". |
| **Error** | `401` → login; network → Retry. Mark-read failure → row stays unread + toast retry. |
| **Access** | Session (own notifications only). |

### P-14 — Profile & password `/profile`

| Attribute | Specification |
|---|---|
| **Purpose** | Manage own details and password (UC-P12, FR-PM-02, FR-AU-07). |
| **Layout** | Passenger shell: two cards — **Profile** (name, email **read-only**, phone, DOB, gender) and **Password** (current, new, confirm). |
| **Components** | `FormField`, `Input`, `Select`, `Button`, `AlertBanner`. |
| **Interactions** | Save profile → `PATCH /auth/me`; change password → `POST /auth/password`; success → toast. |
| **Data** | Editable: name, phone, DOB, gender. Email immutable in MVP **[ASSUMPTION]**. |
| **API** | `GET /auth/me` · `PATCH /auth/me` · `POST /auth/password`. |
| **Loading** | Prefill skeleton; pending buttons. |
| **Empty** | N/A. |
| **Error** | `401 INVALID_CREDENTIALS` → current-password field error; `409 PHONE_TAKEN` → phone field error; `400 details[]` → field mapping; input preserved. |
| **Access** | Session. |

---

## 3. Operator pages

### P-15 — Operator dashboard `/operator`

| Attribute | Specification |
|---|---|
| **Purpose** | Day view: departures, occupancy, totals (UC-O07, OP-06). |
| **Layout** | Operator shell (sidebar): date nav → totals strip (departures, confirmed, pending, cancellations) → upcoming departures list with per-class occupancy bars → drill links. |
| **Components** | `DashboardShell`, `StatStrip`, `DateNav`, `DepartureRow`, `OccupancyBar`, `SkeletonCard`. |
| **Interactions** | Date change → re-query; row → P-17; totals → P-16. |
| **Data** | `date`, `upcomingDepartures[]` (with per-class capacity/held/consumed/remaining), `totals`. |
| **API** | `GET /operator/dashboard?date=&limit=`. |
| **Loading** | Card + row skeletons. |
| **Empty** | "No departures on 20 Dec" + prev/next date. |
| **Error** | `403` → not-authorised; `401` → login `next`; `429` → Retry-After; network → Retry. |
| **Access** | `role: operator` (server-enforced). |

### P-16 — Operator bookings `/operator/bookings` + detail `/operator/bookings/[bookingRef]`

| Attribute | Specification |
|---|---|
| **Purpose** | Scoped operational booking view + assistance context (UC-O05, FR-BH-04, FR-PI-06). |
| **Layout** | Sidebar shell: filter bar (status, service date, `q`) → paginated table (masked PII) → row → detail panel/page: travellers + seats, journey, **full contact**, payment summary, timeline; read-only actions + "Escalate to Admin" note (MVP). |
| **Components** | `FilterBar`, `DataTable`, `StatusBadge`, `Pagination`, `DetailPanel`, `MaskedValue`. |
| **Interactions** | Filter/page → URL → re-query; row → detail; gated cancel button **hidden** until OQ-11. |
| **Data** | List rows (masked); detail = passenger payload + contact + payments summary. |
| **API** | `GET /operator/bookings?…` · `GET /operator/bookings/{bookingRef}`. |
| **Loading** | Row skeletons; detail skeleton. |
| **Empty** | "No bookings match these filters" + Clear filters. |
| **Error** | `404` (out of scope) → P-04 identical to unknown; `401/403` → as P-15. |
| **Access** | `role: operator`, scope injected server-side (OQ-02 — no UI branching). |

### P-17 — Occupancy `/operator/occupancy`

| Attribute | Specification |
|---|---|
| **Purpose** | Capacity counters per service (UC-O05). |
| **Layout** | Sidebar shell: date + train filters → table: schedule, train, route, times → per-class columns capacity / held / consumed / remaining → Full badge at 0. |
| **Components** | `FilterBar`, `DataTable`, `OccupancyCell`, `StatusBadge`. |
| **Interactions** | Filter → URL → re-query; row → P-16 filtered by schedule/date. |
| **Data** | `seat_inventories` counters (read-only, DB-01 P2). |
| **API** | `GET /operator/occupancy?date=&trainId=&page=`. |
| **Loading** | Row skeletons. |
| **Empty** | "No services for this date" + date arrows. |
| **Error** | `400` → filter field error; `401/403` → as P-15. |
| **Access** | `role: operator`, scoped. |

### P-18 — Passenger lookup `/operator/passengers`

| Attribute | Specification |
|---|---|
| **Purpose** | Find a passenger with in-scope bookings to assist (FR-PI-06). |
| **Layout** | Sidebar shell: search input (name/phone/email) → masked result rows with in-scope booking count → expand → mini booking rows → detail (P-16). |
| **Components** | `SearchInput`, `ResultRow`, `MaskedValue`, `EmptyState`. |
| **Interactions** | Debounced `q` query; row expand; booking → P-16. |
| **Data** | Masked email/phone (NFR-SEC-14); full contact only inside booking detail. |
| **API** | `GET /operator/passengers?q=&page=`. |
| **Loading** | Inline row skeletons under input. |
| **Empty** | "No passenger found **on your services**" + scope hint (deliberate copy — API-04 §5). |
| **Error** | `400` → query-too-short hint; `401/403` → as P-15. |
| **Access** | `role: operator`, scoped; read-only. |

### P-19 — Create booking on behalf `/operator/bookings/new` — **[GATED: OQ-07]**

| Attribute | Specification |
|---|---|
| **Purpose** | Counter-assisted booking (FR-BK-11). **Excluded from MVP build.** |
| **Layout** | Would mirror P-03 → P-07 → P-08 in the operator shell with a passenger-identification step first. |
| **Components** | Reuse `SearchForm`, `TravellerRowList`, `BookingSummary` + `PassengerFinder`. |
| **Interactions** | Identify/create walk-in passenger → search → travellers → `POST /operator/bookings` (endpoint designed, gated). |
| **Data** | Same as passenger booking + actor = operator (audited). |
| **API** | `POST /operator/bookings` **GATED OQ-07** (payment sub-question unresolved: gateway vs counter record). |
| **Loading / Empty / Error** | Mirror P-07/P-08 (availability, validation, window codes). |
| **Access** | `role: operator` when gate lifts; **no route, nav entry, or client method in MVP.** |

---

## 4. Admin pages

### P-20 — Admin dashboard `/admin`

| Attribute | Specification |
|---|---|
| **Purpose** | System KPIs + actionable exception queues (UC-A01, FR-DB-01…05). |
| **Layout** | Admin shell: date-range picker → KPI strip (bookings, confirmed, revenue, cancellations, refundsPending) → status distribution as **labelled counts (no charts)** → exception queue cards (exact counts, ≤10 items each) → recent 10 bookings. |
| **Components** | `DateRangePicker`, `StatStrip`, `StatusCountList`, `QueueCard`, `DataTable` (recent), `EmptyState`. |
| **Interactions** | Range change → `?from&to` re-query; queue item → pre-filtered P-22/P-23/P-21; recent row → P-21 detail. |
| **Data** | `totals`, `statusDistribution` (9 statuses), `recent[10]`; exceptions: paymentMismatches, pendingReported, failedRefunds, pendingRefunds, stalePendingBookings. |
| **API** | `GET /admin/dashboard?from=&to=` · `GET /admin/dashboard/exceptions`. |
| **Loading** | KPI + queue skeletons. |
| **Empty** | "No activity in this period" for range; "No exceptions — all clear" for queues. |
| **Error** | `400` (range invalid) → field error; `403` → not-authorised; `401` → login; network → Retry. |
| **Access** | `role: admin`. |

### P-21 — Booking management `/admin/bookings` + detail `/admin/bookings/[bookingRef]`

| Attribute | Specification |
|---|---|
| **Purpose** | All-bookings support view + exception cancellation (UC-A05/A06, FR-BH-04, FR-CN-07). |
| **Layout** | Sidebar: filter bar (status multi, service/created date ranges, train/schedule, `q` = ref/name/phone) → paginated table (incl. userId, passengerName, classCode) → detail: passenger payload + **full payments[]**, cancellation, refund, timeline → actions: `Cancel booking` (reason required). |
| **Components** | `FilterBar`, `DataTable`, `StatusBadge`, `Pagination`, `DetailPanel`, `ConfirmDialog` (reason textarea), `RefundBlock`. |
| **Interactions** | Filters → URL; cancel → dialog (policy preview + required reason) → `POST /admin/bookings/{ref}/cancel {reason}`; no delete anywhere. |
| **Data** | Admin booking list rows + full detail (AD-03). |
| **API** | `GET /admin/bookings?…` · `GET /admin/bookings/{bookingRef}` · `POST /admin/bookings/{bookingRef}/cancel`. |
| **Loading** | Row/detail skeletons. |
| **Empty** | "No bookings match" + Clear filters. |
| **Error** | `409 INVALID_STATE` / `CANCEL_WINDOW_CLOSED` (OQ-11 override assumption) → message + re-read; `404` → P-04; `401/403` → as P-20. |
| **Access** | `role: admin`. |

### P-22 — Payment management `/admin/payments` + detail

| Attribute | Specification |
|---|---|
| **Purpose** | Payment lookup + exception resolution (UC-A08, FR-PY-06, FR-DB-04). |
| **Layout** | Sidebar: filters (status incl. `failed`/`pending_reported`, dates, bookingRef, `q`) → table (paymentRef, bookingRef, attempt, amount, status, mismatchReason) → detail: validation info, **gateway internals (valId/bankTranId) admin-only** (NFR-SEC-14) + `Revalidate` action. |
| **Components** | `FilterBar`, `DataTable`, `StatusBadge`, `DetailPanel`, `Button` (Revalidate), `ConfirmDialog`. |
| **Interactions** | Revalidate → `POST /admin/payments/{paymentRef}/revalidate` → re-read; never any amount-edit control (NFR-DC-08). |
| **Data** | List rows + detail payload. |
| **API** | `GET /admin/payments?…` · `GET /admin/payments/{paymentRef}` · `POST …/revalidate`. |
| **Loading** | Row/detail skeletons; revalidate pending state. |
| **Empty** | "No payments match". |
| **Error** | `502` → "gateway unreachable, no state changed"; `409 INVALID_STATE` → re-read; `404` → P-04. |
| **Access** | `role: admin`. |

### P-23 — Refund management `/admin/refunds` + detail

| Attribute | Specification |
|---|---|
| **Purpose** | Approve/process/retry refunds (UC-A07, FR-RF-02…07). |
| **Layout** | Sidebar: status filter → queue table (refundRef, bookingRef, amount, status, failureReason) → detail: booking + payment + policy snapshot + computed amount → state-dependent actions (Approve → Process → Retry). |
| **Components** | `FilterBar`, `DataTable`, `StatusBadge`, `RefundStepper`, `ConfirmDialog`. |
| **Interactions** | `POST /admin/refunds/{refundRef}/approve` → `/process` → (fail) `/retry`; amount never editable; each step confirm-stated (D5). |
| **Data** | Refund rows + detail; policy snapshot for review. |
| **API** | `GET /admin/refunds?status=&page=` · `GET /admin/refunds/{refundRef}` · `approve` · `process` · `retry`. |
| **Loading** | Skeletons; action pending states. |
| **Empty** | "No refunds in this state". |
| **Error** | `409 INVALID_STATE` → re-read (double-approval race); `404` → P-04; gateway failure surfaces as `failed` state + retry (not an HTTP error). |
| **Access** | `role: admin` (operator gated OQ-11). |

### P-24 — User management (passengers) `/admin/users`

| Attribute | Specification |
|---|---|
| **Purpose** | Search passenger accounts; reset password; deactivate (UC-A02, FR-PM-03/04). |
| **Layout** | Sidebar: role tab fixed to passenger + `q` search → table (name, email, phone, status, created) → row actions: view profile (+ booking summary), reset password, deactivate/reactivate. |
| **Components** | `FilterBar`, `DataTable`, `StatusBadge`, `ConfirmDialog`, `PasswordResetDialog`. |
| **Interactions** | `GET /admin/users?role=passenger&q=`; `POST /admin/users/{id}/password`; `PATCH /admin/users/{id}` (status). **No delete.** |
| **Data** | Passenger users (no password fields in responses). |
| **API** | `GET /admin/users` · `GET /admin/users/{userId}` · `PATCH /admin/users/{userId}` · `POST /admin/users/{userId}/password`. |
| **Loading** | Row skeletons. |
| **Empty** | "No passengers found". |
| **Error** | `409 EMAIL_TAKEN/PHONE_TAKEN` → field errors; last-admin guard N/A here (staff page); `403` → not-authorised. |
| **Access** | `role: admin`. |

### P-25 — Staff management `/admin/staff`

| Attribute | Specification |
|---|---|
| **Purpose** | Provision/edit/deactivate operators & admins (UC-A03, FR-OM-01…05, AD-04). |
| **Layout** | Sidebar: `Create staff` primary → table (name, email, role chip, status, scope if OQ-02A) → row actions: edit role, deactivate/reactivate, reset password. |
| **Components** | `DataTable`, `RoleChip`, `CreateStaffDialog`, `ConfirmDialog`, `PasswordResetDialog`. |
| **Interactions** | `POST /admin/users {role: operator|admin}` → 201; role change with confirm; deactivation confirm ("login blocked, history preserved"); guards: last-admin (button disabled + 409 message), self-deactivation refused **[ASSUMPTION]**. |
| **Data** | Staff accounts; scope field only under OQ-02A. |
| **API** | `GET /admin/users?role=operator,admin` · `POST /admin/users` · `PATCH /admin/users/{id}` · `POST /admin/users/{id}/password`. |
| **Loading** | Row skeletons; dialog pending. |
| **Empty** | "No staff accounts yet". |
| **Error** | `409 EMAIL_TAKEN` → field; last-admin 409 → banner; `400 details[]` → fields. |
| **Access** | `role: admin` only — absent from other navs; direct URL 403s server-side. |

### P-26 — Train management `/admin/trains`

| Attribute | Specification |
|---|---|
| **Purpose** | Maintain train catalogue (UC-O02, FR-TR-01…05). |
| **Layout** | Sidebar: search (`q` on number/name) + status filter → table (number, name, status, operator if OQ-02A) → `New train` primary → create/edit dialog → row actions: edit, deactivate. |
| **Components** | `FilterBar`, `DataTable`, `StatusBadge`, `TrainFormDialog`, `ConfirmDialog`. |
| **Interactions** | `POST /trains` / `PATCH /trains/{id}`; deactivate confirm ("existing tickets stay valid"); **no delete control** (no DELETE endpoint exists). |
| **Data** | number (unique), name, description?, operatorId? (OQ-02A). |
| **API** | `GET /trains?status=&q=&operatorId=&page=` · `POST /trains` · `GET /trains/{id}` · `PATCH /trains/{id}`. |
| **Loading** | Row skeletons; dialog pending. |
| **Empty** | "No trains yet — create the first one". |
| **Error** | `409 TRAIN_NUMBER_TAKEN` → number field; `400 details[]` → fields; `409 REFERENCED_RESOURCE` → "Deactivate instead" message. |
| **Access** | `role: admin` (+ operator scoped when OQ-02 allows — same components). |

### P-27 — Station management `/admin/stations`

| Attribute | Specification |
|---|---|
| **Purpose** | Station master data (UC-O03, FR-ST-01…05). |
| **Layout** | Same pattern as P-26: `q`/status filter → table (code, name, city, status) → create/edit dialog (code, name, city, address?) → edit/deactivate. |
| **Components** | Reuse P-26 set with `StationFormDialog`. |
| **Interactions** | `POST/PATCH /stations`; code unique; deactivate-only (FR-ST-03); operator visibility **gated OQ-03**. |
| **Data** | code 2–10 `A-Z0-9-` unique, name, city, address?, status. |
| **API** | `GET /stations?status=&q=&page=` · `POST /stations` · `GET /stations/{id}` · `PATCH /stations/{id}`. |
| **Loading / Empty / Error** | Mirror P-26 (`STATION_CODE_TAKEN`, `REFERENCED_RESOURCE`). |
| **Access** | `role: admin` (operator per OQ-03 — **[OPEN QUESTION]**). |

### P-28 — Schedule management `/admin/schedules`

| Attribute | Specification |
|---|---|
| **Purpose** | Make trains bookable on routes/dates; pause/edit (UC-O04, FR-SC-01…07). |
| **Layout** | Sidebar: filters (train, origin, destination, status, date) → table (train, route, days, times, status) → create/edit **stepper form** (route → times/days → classes[] rows: code/name/capacity/fare) → row actions: pause/resume, edit. |
| **Components** | `FilterBar`, `DataTable`, `StatusBadge`, `ScheduleForm` (multi-section), `ClassRowEditor`, `ConfirmDialog`. |
| **Interactions** | `POST /schedules`; `PATCH` with permanent "future dates only" banner (FR-SC-03); pause confirm ("no new bookings; existing intact"); stops[] field only if OQ-04. |
| **Data** | trainId, origin/destination station ids, operatingDays[0–6], HH:mm times, classes[] (≥1), stops[]? (OQ-04). |
| **API** | `GET /schedules?…` · `POST /schedules` · `GET /schedules/{id}` · `PATCH /schedules/{id}` · `POST /schedules/{id}/pause` · `/resume`. |
| **Loading** | Row skeletons; train/station pickers skeleton. |
| **Empty** | "No schedules match" / "No schedules yet". |
| **Error** | `400 details[]`: origin=destination, arrival≤departure, bad fare/capacity, unknown class, inactive train/station; `409 DUPLICATE_SCHEDULE` → conflict on train+route+departure; `409 REFERENCED_RESOURCE` → archive-instead message. |
| **Access** | `role: admin` (+ operator scoped per OQ-02). |

### P-29 — Settings `/admin/settings`

| Attribute | Specification |
|---|---|
| **Purpose** | Edit business policies as data (UC-A04, FR-AD-08, NFR-MNT-02). |
| **Layout** | Sidebar: form cards — Booking (paymentWindowMinutes, maxSeatsPerBooking, bookingHorizonDays) → Cancellation policy tier editor (label, hours-before, fee % rows, add/remove) → read-only block (currency BDT, timezone, gateway creds "server-side only"). |
| **Components** | `FormField`, `NumberInput`, `TierEditor` (row list), `Button`, `AlertBanner`. |
| **Interactions** | Partial `PATCH /admin/settings`; banner "applies to NEW bookings only"; save → toast + refresh; no control exists for currency/timezone/secrets (API-05 §8). |
| **Data** | Ranges: window 1–120, seats 1–20, horizon 1–365, tiers sorted desc by hours, fees 0–100. |
| **API** | `GET /settings` (display) · `PATCH /admin/settings`. |
| **Loading** | Form prefill skeleton. |
| **Empty** | N/A (settings always exist). |
| **Error** | `400 details[]` → range/overlap field errors (tier rules = assumption, API-05 §8); `403` → not-authorised. |
| **Access** | `role: admin` (AD-08 sole authority). |

### P-30 — Reports `/admin/reports` — **[GATED: OQ-24]**

| Attribute | Specification |
|---|---|
| **Purpose** | Payments-vs-gateway reconciliation over a date range. **Excluded from MVP.** |
| **Layout** | Planned: date range → mismatch list table → row → P-22 detail. Never auto-resolves anything (ARCH-04 §10). |
| **Components** | `DateRangePicker`, `DataTable`. |
| **Interactions** | Query `GET /admin/reports/reconciliation` (**GATED OQ-24 / API-OPEN-10**). |
| **Data / API** | Designed only — no MVP contract. |
| **Loading / Empty / Error** | Would follow P-20 patterns. |
| **Access** | `role: admin` when gate lifts; **no route/nav/client method in MVP.** |

### P-31 — Audit logs `/admin/audit` — **[GATED: AD-10]**

| Attribute | Specification |
|---|---|
| **Purpose** | View append-only audit trail (NFR-SEC-10). **Excluded from MVP** (writing happens; viewing undecided). |
| **Layout** | Planned: filters (actor, action, entityType, entityId, dates) → paginated rows. |
| **Components** | `FilterBar`, `DataTable`. |
| **Interactions** | Query `GET /admin/audit-logs` (**GATED API-OPEN-12**). |
| **Data / API** | Indices I22–I24 exist regardless (DB-05). |
| **Loading / Empty / Error** | Would follow P-20 patterns. |
| **Access** | `role: admin` when gate lifts; **no route/nav/client method in MVP.** |

---

## 5. Page ↔ API quick reference

| Page | Primary GETs | Mutations |
|---|---|---|
| P-01 | `/stations`, `/settings` | — |
| P-02 | `/stations`, `/search/schedules` | — |
| P-03 | `/schedules/{id}/availability`, `/settings` | — |
| P-05 / P-06 | `/auth/me` (post-login) | `POST /auth/login`, `POST /auth/register` |
| P-07 | `/settings`, `/auth/me` | `POST /bookings` |
| P-08 | `/bookings/{ref}` | `POST /bookings/{ref}/payments`, `POST /bookings/{ref}/cancel` |
| P-09 / P-10 | `/bookings/{ref}`, `/payments/{ref}` (poll) | — |
| P-11 | `/bookings` | — |
| P-12 | `/bookings/{ref}`, `/settings` | `POST /bookings/{ref}/cancel` |
| P-13 | `/notifications` | `POST /notifications/{id}/read` |
| P-14 | `/auth/me` | `PATCH /auth/me`, `POST /auth/password` |
| P-15 | `/operator/dashboard` | — |
| P-16 | `/operator/bookings[/{ref}]` | *(gated OQ-11)* |
| P-17 | `/operator/occupancy` | — |
| P-18 | `/operator/passengers` | — |
| P-19 | *(gated)* | `POST /operator/bookings` **GATED OQ-07** |
| P-20 | `/admin/dashboard`, `/admin/dashboard/exceptions` | — |
| P-21 | `/admin/bookings[/{ref}]` | `POST /admin/bookings/{ref}/cancel` |
| P-22 | `/admin/payments[/{ref}]` | `POST …/revalidate` |
| P-23 | `/admin/refunds[/{ref}]` | `approve`, `process`, `retry` |
| P-24 / P-25 | `/admin/users…` | `POST /admin/users`, `PATCH …/{id}`, `POST …/{id}/password` |
| P-26 / P-27 / P-28 | `/trains`, `/stations`, `/schedules…` | `POST`/`PATCH` each + `pause`/`resume` |
| P-29 | `/settings` | `PATCH /admin/settings` |
| P-30 / P-31 | **GATED** | **GATED** |

---

*End of UIUX-05. Next: `component-inventory.md`.*
