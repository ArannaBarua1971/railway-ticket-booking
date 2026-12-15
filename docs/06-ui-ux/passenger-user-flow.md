# Passenger User Flows — Railway Booking System

| Field | Value |
|---|---|
| Document ID | UIUX-02 |
| Version | 0.1 |
| Status | Draft — for design review |
| Date | 2026-12-15 |
| Sources | [REQ-06 use-cases](../01-requirements/use-cases.md) (UC-P01…P12) · [REQ-03 FRs](../01-requirements/functional-requirements.md) · [API-02/03/06/07](../05-api/) · [UIUX-01](./design-overview.md) (page IDs, cross-cutting rules) |
| Companions | [UIUX-03 operator flows](./operator-user-flow.md) · [UIUX-04 admin flows](./admin-user-flow.md) · [UIUX-05 page specs](./page-specifications.md) |

> Paths relative to `/api/v1`. Every flow ends in a **server-truth state** — the UI never assumes an outcome (D1). Error branches show only the codes the contract actually returns (API-07); all form failures preserve input (NFR-ERR-06).

---

## 1. Passenger registration (UC-P01, UC-P02, FR-AU-01/03)

```mermaid
flowchart TD
    A["P-01 Home / any page"] -->|Create account| B["P-06 /register"]
    B --> C["Submit: name, email, phone, password"]
    C --> D["POST /auth/register"]
    D --> E{Result}
    E -->|"201"| F["Account created - NO session cookie set"]
    E -->|"409 EMAIL_TAKEN / PHONE_TAKEN"| C
    E -->|"400 VALIDATION_ERROR details[]"| C
    E -->|"429 RATE_LIMITED"| G["Show Retry-After message, disable submit"]
    F --> H["Redirect P-05 /login with success banner"]
    H --> I["Submit: email + password"]
    I --> J["POST /auth/login"]
    J --> K{Result}
    K -->|"200 + sid cookie"| L["GET /auth/me - resolve role"]
    K -->|"401 INVALID_CREDENTIALS"| I
    K -->|"403 ACCOUNT_DEACTIVATED"| M["Show: account deactivated, contact admin"]
    K -->|"429 RATE_LIMITED"| G
    L --> N{Role}
    N -->|"passenger"| O["Redirect ?next= or P-01"]
    N -->|"operator"| P["/operator"]
    N -->|"admin"| Q["/admin"]
```

| Step | Rule |
|---|---|
| Registration fields | `name` 1–100 · `email` valid, unique · `phone` `^\+?[0-9]{8,15}$`, unique · `password` min 8 (API-02 §2.1). Phone required **[ASSUMPTION — OQ-18]** |
| Role field | **Never shown** — role is server-owned (NFR-SEC-06); registration always creates `passenger` (AUTH-01) |
| No auto-login | 201 does not set a cookie — user logs in explicitly (API-02 §2.1) |
| Login identifier | `email` **[ASSUMPTION — OQ-18/API-OPEN-9]** |
| Return path | Unauthenticated deep link → `/login?next=…` → return after login (AC-AU-09) |
| Forgot password | Not in MVP (FR-AU-08 Phase 2) — login shows a disabled "Forgot password?" hint only **[ASSUMPTION]** |

---

## 2. Train searching (UC-P03, UC-P04, FR-SE-01…07, FR-AV-01)

```mermaid
flowchart TD
    A["P-01 Home"] --> B["Search form: origin, destination, date"]
    B --> C{Validation}
    C -->|"origin = destination / bad date"| D["Field errors, input preserved"]
    C -->|"valid"| E["Navigate P-02 /search?origin&destination&date"]
    E --> F["GET /stations (once, for pickers)"]
    E --> G["GET /search/schedules?origin&destination&date&sortBy"]
    G --> H{Result}
    H -->|"200 data: []"| I["Empty state: no trains on this date<br/>+ prev/next date arrows"]
    H -->|"200 rows"| J["Result cards: train, times, duration,<br/>classes with fare + remaining"]
    H -->|"400 DATE_OUT_OF_RANGE"| K["Date out of booking horizon - message"]
    H -->|"404 STATION_NOT_FOUND"| D
    H -->|"429 RATE_LIMITED"| L["Retry-After message"]
    J --> M{"User action"}
    M -->|"Sort: departure / arrival / duration / fare"| N["Re-query with sortBy, sortOrder"]
    M -->|"Date arrows FR-SE-05"| O["Same query, adjacent date"]
    M -->|"Select train"| P["P-03 /trains/[scheduleId]?date=…"]
    P --> Q["GET /schedules/{id}/availability?date="]
    Q --> R{"Availability"}
    R -->|"200"| S["Per-class rows: fare, capacity, remaining<br/>remaining=0 → Sold out, selectable=false"]
    R -->|"404 (paused/archived)"| T["Schedule unavailable - back to results"]
    S --> U{"Session?"}
    U -->|"No"| V["Login ?next=P-03 - search state preserved in URL"]
    U -->|"Yes - Continue"| W["P-07 travellers (FR-PI-01…03)"]
```

| Step | Rule |
|---|---|
| Search params | `origin`/`destination` = **station codes** from `GET /stations` (API-01 §5.4); `date` `YYYY-MM-DD` within `[today, today+bookingHorizonDays]` |
| Public search | No session required **[ASSUMPTION — OQ-14]** |
| Sorting | `sortBy=departureTime` (default) \| `arrivalTime` \| `duration` \| `fare` (FR-SE-04) |
| Stale counts | Availability may be ≤ 2 s stale — booking re-validates live (FR-AV-06); detail page refetches (NFR-DC-10) |
| Sold-out rows | Listed with `remaining: 0`, never hidden (API-03 §1.2) |
| Performance | p95 ≤ 1.5 s (NFR-PERF-01) → skeleton cards, no blocking spinners |

---

## 3. Ticket booking (UC-P05, FR-BK-01…09, FR-PI-01…03)

```mermaid
flowchart TD
    A["P-03 Train details"] --> B["Select class + seat count<br/>stepper 1..settings.maxSeatsPerBooking"]
    B --> C["Continue → P-07 travellers"]
    C --> D["Repeatable traveller rows: name, age, gender<br/>rows must equal seat count"]
    D --> E["Contact: phone, email (prefilled from profile)"]
    E --> F{Client validation}
    F -->|"invalid"| D
    F -->|"valid"| G["POST /bookings + Idempotency-Key header"]
    G --> H{Result}
    H -->|"201 / idempotent 200"| I["P-08 /checkout/[bookingRef]<br/>ref, journey snapshot, total, expiresAt countdown"]
    H -->|"401 SESSION_EXPIRED"| J["→ /login?next=/book/travellers"]
    H -->|"409 INSUFFICIENT_AVAILABILITY"| K["Toast: 'Only N seats left'<br/>→ re-fetch availability on P-03"]
    H -->|"409 SCHEDULE_UNAVAILABLE"| L["Schedule paused - back to results"]
    H -->|"400 SEAT_LIMIT_EXCEEDED"| M["Stepper max enforced + field error"]
    H -->|"400 VALIDATION_ERROR"| D
    H -->|"429 RATE_LIMITED"| N["Retry-After message"]
    I --> O{"User decides"}
    O -->|"Pay"| P["Flow §4 payment"]
    O -->|"Abandon (FR-BK-07)"| Q["Confirm dialog → POST /bookings/{ref}/cancel<br/>→ cancelled_no_refund, seats released, no charge"]
    O -->|"Leave site"| R["Booking survives server-side;<br/>P-11 shows 'Continue payment' until expiresAt"]
```

| Step | Rule |
|---|---|
| Seat model | **Class + quantity only** — no seat map (OQ-12 MVP: auto-assign at confirmation) |
| Traveller rows | `travellers.length === seatCount` exactly; `seatNumber` never sent (API-03 §2.1) |
| Price | Server-computed — client never sends amounts (FR-BK-06, NFR-SEC-06); display `pricing.total` from response |
| Idempotency | One UUID per checkout attempt; a replayed POST returns the **original** booking with 200 — navigate to it, never fork |
| Expiry | `expiresAt` starts the countdown (payment window from `GET /settings`) — at 0 the booking auto-expires (FR-BK-05, UC-P13) |
| Session mid-flow | 401 → login with `next` return; traveller form state survives via URL + re-fill (server never received it yet) |

---

## 4. Payment through SSLCommerz (UC-P06, FR-PY-01/02/04, ADR-009)

```mermaid
flowchart TD
    A["P-08 Checkout"] -->|"Pay now (disabled after click)"| B["POST /bookings/{ref}/payments body: {}"]
    B --> C{Result}
    C -->|"201 {redirectUrl}"| D["FULL-PAGE redirect to SSLCommerz hosted checkout"]
    C -->|"409 PAYMENT_IN_FLIGHT"| E["Reuse existing attempt's redirectUrl<br/>(double-click / retry)"]
    C -->|"409 PAYMENT_WINDOW_EXPIRED"| F["Expired state: seats released, offer new search"]
    C -->|"502 GATEWAY_UNAVAILABLE"| G["'Payment service busy - try again'<br/>booking stays pending, Pay re-enabled"]
    C -->|"503 SERVICE_DISABLED"| H["Payments temporarily unavailable"]
    C -->|"429 RATE_LIMITED"| I["Retry-After countdown"]
    D --> J["User pays on gateway (card data never enters our origin, FR-PY-07)"]
    J --> K{Gateway outcome}
    K -->|"Success"| L["GET|POST /payments/callbacks/success<br/>server validates with SSLCommerz (FR-PY-04)"]
    K -->|"Fail"| M["GET|POST /payments/callbacks/fail<br/>attempt → failed, booking stays pending"]
    K -->|"Cancel"| N["GET|POST /payments/callbacks/cancel<br/>attempt → cancelled, booking stays pending"]
    L --> O["302 → /payments/result?ref=RB-…&outcome=success"]
    M --> O2["302 → …&outcome=fail"]
    N --> O3["302 → …&outcome=cancel"]
    O --> P["Flow §5"]
    O2 --> Q["Flow §6"]
    O3 --> Q
```

| Step | Rule |
|---|---|
| Redirect | Full-page navigation to `redirectUrl` — no embedding, no iframe (ADR-009, ADR-006) |
| `outcome` param | **Display hint only** — the page then polls server state (API-06 §3.3); a faked URL is inert (AC-PY-03) |
| Button discipline | Submit disabled after first click (ARCH-03 §8.5); server still enforces one attempt in flight |
| What we never show | Card fields of any kind — NFR-SEC-04; no gateway internals (`valId`, `bankTranId`) to passengers (NFR-SEC-14) |

---

## 5. Successful payment → confirmation (UC-P07, FR-CF-01…03)

```mermaid
flowchart TD
    A["P-09 /payments/result?ref=…&outcome=success"] --> B["GET /bookings/{ref} → latest paymentRef"]
    B --> C["POLL GET /payments/{paymentRef}"]
    C --> D{bookingStatus}
    D -->|"confirmed"| E["P-10 Confirmation view:<br/>booking ref, train, date, total<br/>+ 'View / print ticket' CTA"]
    D -->|"pending_payment + status pending_reported"| F["'Being confirmed…' spinner state<br/>keep polling (max ~60 s)"]
    D -->|"pending_payment + failed"| G["→ Flow §6 failed"]
    D -->|"expired"| H["Late-payment edge case → 'Payment received but booking expired<br/>- contact support' + correlation id<br/>(never auto-confirm, OQ-10)"]
    E --> I["In-app notification arrives: booking_confirmed (FR-NT-01)"]
    E --> J["P-12 ticket payload is live: printable, seat numbers assigned"]
    F -->|"poll timeout"| K["'Still confirming - this can take a minute'<br/>+ 'Check My bookings' CTA; keep state honest (D1)"]
```

| Step | Rule |
|---|---|
| Authoritative signal | `bookingStatus` from `GET /payments/{paymentRef}` — **not** the arrival URL (AC-PY-03, FR-CF-03) |
| Confirmation content | Booking reference immediately visible (FR-CF-03); full ticket per FR-TK-01 on P-12 |
| Idempotent | Re-visiting P-09 at any time re-reads state — no duplicate side effects (FR-CF-02) |
| Notification | `booking_confirmed` in-app (OQ-16: MVP in-app only) |

---

## 6. Failed payment (FR-PY-08, BR-A-04)

```mermaid
flowchart TD
    A["P-09 outcome=fail"] --> B["GET /bookings/{ref}<br/>payment attempt = failed, booking = pending_payment"]
    B --> C["Message: 'Payment failed - your seats are still held until HH:MM'<br/>(window end from expiresAt)"]
    C --> D{User choice}
    D -->|"Try again"| E["POST /bookings/{ref}/payments → new attempt N+1<br/>→ hosted checkout (Flow §4)"]
    D -->|"Not now"| F["P-11 My bookings - badge 'Pending payment'<br/>+ Continue payment until window ends"]
    E --> G{Result}
    G -->|"201"| A2["Hosted checkout"]
    G -->|"502"| C
    G -->|"409 PAYMENT_WINDOW_EXPIRED"| H["Window closed → booking expires (UC-P13)"]
    F --> I["Window ends → booking_expired notification<br/>booking → expired, seats released (FR-AV-04)"]
```

| Step | Rule |
|---|---|
| Booking state | Stays `pending_payment` on failure — retry allowed until window expiry (BR-A-04, FR-PY-08) |
| Distinct copy | Failure / cancel / pending each get **different** messages (NFR-ERR-05, API-06 §8) |
| No auto-cancel | A failed payment never cancels the booking **[ASSUMPTION — BR-A-04]** |

---

## 7. Pending payment (FR-PY-10, BR-A-05)

```mermaid
flowchart TD
    A["Gateway reports pending<br/>or IPN not yet received"] --> B["P-09 polling: payment status = pending_reported<br/>bookingStatus = pending_payment"]
    B --> C["Copy: 'Your payment is being confirmed by the bank.'<br/>NEVER render success (BR-A-05)"]
    C --> D["Keep polling GET /payments/{paymentRef}"]
    D --> E{Server state changes}
    E -->|"validated → confirmed"| F["P-10 confirmation (Flow §5)"]
    E -->|"failed"| G["Flow §6 failed - retry offered"]
    E -->|"no change after timeout"| H["'Still confirming' + 'Check My bookings'<br/>state resolves asynchronously via IPN / admin revalidate"]
    H --> I["If unresolved: surfaces in admin exception queue<br/>(pendingReported) - NOT shown to passenger as error"]
    F --> J["notification: booking_confirmed"]
    G --> K["notification: payment_failed"]
```

| Step | Rule |
|---|---|
| Golden rule | Only server-side validation confirms a booking — redirect params and IPN are claims (FR-PY-04, BR-A-06) |
| User patience | Poll ≤ ~60 s on-page, then a resting state with a way to check later — no infinite spinners |
| Money edge | Payment succeeding **after** expiry never auto-confirms; passenger sees a support message (OQ-10 follow-up) |

---

## 8. Ticket cancellation (UC-P10, UC-P11, FR-CN-01…06, FR-RF-06)

```mermaid
flowchart TD
    A["P-11 My bookings / P-12 detail"] --> B{"Booking status"}
    B -->|"pending_payment"| C["'Abandon booking' action"]
    B -->|"confirmed + before deadline + before departure"| D["'Cancel booking' action"]
    B -->|"expired / cancelled / refund_* / departed / completed"| E["Cancel hidden or disabled + reason tooltip"]
    C --> F["Confirm dialog: 'No charge was made.<br/>Seats are released immediately.'"]
    D --> G["Confirm dialog showing policy tiers<br/>(GET /settings cancellationPolicy):<br/>'Fee X% - you receive BDT Y' + optional reason"]
    F -->|Confirm| H["POST /bookings/{ref}/cancel {reason?}"]
    G -->|Confirm| H
    H --> I{Result}
    I -->|"200"| J["P-12 updated: status badge → cancelled / cancelled_no_refund<br/>ticket watermark CANCELLED (FR-TK-04)<br/>refund block: status requested, amount (FR-RF-06)<br/>seats released immediately (FR-CN-03)"]
    I -->|"409 CANCEL_WINDOW_CLOSED"| K["'Cancellation closed - deadline passed / train departed'<br/>no state change"]
    I -->|"409 INVALID_STATE"| L["'Already cancelled' - re-read, update badge"]
    I -->|"404"| M["P-04 not found (own-booking scope)"]
    I -->|"401 SESSION_EXPIRED"| N["→ /login?next=<detail>"]
    J --> O["notification: booking_cancelled"]
    J --> P["Refund lifecycle visible on P-12:<br/>requested → (admin) approved → processing → completed/failed"]
```

| Step | Rule |
|---|---|
| Policy source | Fee tiers come from `GET /settings` at display time and are **re-computed server-side at execution** (FR-CN-02, NFR-MNT-02) — dialog copy says "final amount confirmed on cancel" **[ASSUMPTION]** |
| Granularity | Whole booking only (OQ-21 MVP assumption); no per-passenger cancel (FR-CN-10 Phase 2) |
| Finality | Cancelled is final in MVP (FR-CN-09, BR-A-12) — no undo UI |
| Passenger power | Passenger requests only — refund approval/execution is Admin (API-03 §5); status shown read-only |
| After departure | Blocked with clear message (FR-CN-05) — never a generic error |

---

## 9. Supporting flows (compact)

### 9.1 View booking history (UC-P09, FR-BH-01/02)

`P-11` → `GET /bookings?status=&serviceDateFrom=&page=` → paginated rows (ref, status badge, route, date, total) → row click → `P-12`. Filters: status multi-select (9-value enum), date range (both service-date and created-date pairs offered — API-OPEN-14). Empty state: "No bookings yet — find a train". Loading: row skeletons.

### 9.2 View / print ticket (UC-P08, FR-TK-01…04)

`P-12` renders the booking payload **as the ticket** (API-03 §2.3 — no separate tickets collection): booking ref, travellers + seat numbers, train, date, origin/destination, times, class, fare paid, status. Print button → print CSS hides chrome, A4-friendly, greyscale-legible (AC-TK-03). Cancelled bookings show a CANCELLED watermark. PDF/QR = Phase 2.

### 9.3 Track refund (UC-P11, FR-RF-06)

Inside `P-12` — `refund` block: `refundRef`, status badge, amount, policy snapshot, `processedAt` when present. No write actions for passengers. Failed refunds display as "being reprocessed by our team" — never a raw gateway reason **[ASSUMPTION — copy]**.

### 9.4 Manage profile (UC-P12, FR-PM-02, FR-AU-07)

`P-14` → `PATCH /auth/me` (name, phone, DOB, gender — **email not editable** in MVP, API-02 §2.5) and `POST /auth/password` (current + new, min 8, ≠ email). Success → toast; `401 INVALID_CREDENTIALS` on wrong current password → field error; `409 PHONE_TAKEN` → field error. Email change is deferred **[ASSUMPTION]**.

### 9.5 Notifications (UC-S02, FR-NT-01)

Bell (unread count from `meta.unreadCount`) → `P-13` list (`GET /notifications`, `unreadOnly` toggle) → item click → `POST /notifications/{id}/read` → deep link (booking ref → P-12). Types map to badges per UIUX-01 §3.6. Empty: "You're all caught up".

---

*End of UIUX-02. Next: `operator-user-flow.md`.*
