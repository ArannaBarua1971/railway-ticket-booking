# Use Cases — Railway Booking System

| Field | Value |
|---|---|
| Document ID | REQ-06 |
| Version | 0.1 |
| Status | Draft — for stakeholder review |
| Date | 2026-12-13 |
| Prerequisite | [REQ-02](./user-roles-and-permissions.md), [REQ-03](./functional-requirements.md), [REQ-05](./business-rules.md) |

---

## 1. Actors

| Actor | Type | Description |
|---|---|---|
| **Passenger** | Primary | Registered customer who searches, books, pays, and manages their own tickets |
| **Operator** | Primary | Staff managing operational inventory (trains/stations/schedules) — scope pending **OQ-02** |
| **Admin** | Primary | System owner managing users, configuration, all bookings, refunds, and reporting |
| **SSLCommerz Gateway** | Secondary (system) | External payment gateway performing charging, verification, and notification |
| **System Scheduler** | Secondary (system) | Background process expiring unpaid bookings; sending notifications |

> Use cases marked **[BLOCKED]** depend on an open question and cannot be finalised until it is answered.

## 2. Use case index

| ID | Use case | Primary actor | Priority |
|---|---|---|---|
| UC-P01 | Register | Passenger | MVP |
| UC-P02 | Log in / Log out | Passenger | MVP |
| UC-P03 | Search trains | Passenger (or guest) | MVP |
| UC-P04 | View schedule details and availability | Passenger | MVP |
| UC-P05 | Create booking | Passenger | MVP |
| UC-P06 | Pay for booking via SSLCommerz | Passenger + Gateway | MVP |
| UC-P07 | View booking confirmation | Passenger | MVP |
| UC-P08 | View / print ticket | Passenger | MVP |
| UC-P09 | View booking history | Passenger | MVP |
| UC-P10 | Cancel booking | Passenger | MVP |
| UC-P11 | Track refund status | Passenger | MVP |
| UC-P12 | Manage own profile | Passenger | MVP |
| UC-P13 | Expire unpaid booking | System Scheduler | MVP |
| UC-O01 | Log in (staff) | Operator / Admin | MVP |
| UC-O02 | Manage trains | Operator / Admin | MVP |
| UC-O03 | Manage stations | Operator / Admin | MVP **[BLOCKED: OQ-03]** |
| UC-O04 | Create and maintain schedules | Operator / Admin | MVP |
| UC-O05 | View bookings and occupancy for own services | Operator / Admin | MVP |
| UC-O06 | Assist with cancellation / refund | Operator | **[BLOCKED: OQ-11]** |
| UC-O07 | View operational dashboard | Operator | MVP |
| UC-A01 | View admin dashboard | Admin | MVP |
| UC-A02 | Manage passenger accounts | Admin | MVP |
| UC-A03 | Manage operators and admins | Admin | MVP |
| UC-A04 | Manage system settings and policies | Admin | MVP |
| UC-A05 | View all bookings | Admin | MVP |
| UC-A06 | Cancel any booking | Admin | MVP |
| UC-A07 | Approve and process refunds | Admin | MVP |
| UC-A08 | Resolve payment exceptions | Admin | MVP |
| UC-S01 | Process SSLCommerz notification | Gateway → System | MVP |
| UC-S02 | Send notifications | System | MVP |

---

## 3. Passenger use cases

### UC-P01 — Register

| Field | Content |
|---|---|
| Actor | Guest |
| Goal | Obtain a passenger account |
| Preconditions | Guest is not authenticated |
| Trigger | Guest selects "Register" |
| **Main flow** | 1. Guest opens the registration form.<br>2. Enters name, email, phone, password.<br>3. Submits.<br>4. System validates input (format, uniqueness of email/phone).<br>5. System creates the account and signs the user in. |
| Alternatives | **3a.** Email already registered → show validation error, no account created.<br>**3b.** Invalid field → field-level errors, input preserved. |
| Postconditions | Account exists; user is authenticated; welcome state shown. |
| Rules / refs | FR-AU-01, FR-AU-02; **OQ-18** (field list) |

### UC-P02 — Log in / Log out

| Field | Content |
|---|---|
| Actor | Passenger, Operator, Admin |
| Goal | Establish or terminate an authenticated session |
| Preconditions | Account exists and is active |
| Trigger | User submits credentials / selects Logout |
| **Main flow** | 1. User enters credentials.<br>2. System verifies credentials and account status.<br>3. Session established; user redirected to their landing page.<br>4. (Logout) Session invalidated server-side. |
| Alternatives | **2a.** Invalid credentials → generic error, attempt counter increments.<br>**2b.** Account locked/deactivated → explicit message.<br>**2c.** Session expired → redirect to login with return path preserved. |
| Postconditions | Authenticated (or logged out); no orphaned session. |
| Rules / refs | FR-AU-03, FR-AU-06, NFR-SEC-08 |

### UC-P03 — Search trains

| Field | Content |
|---|---|
| Actor | Passenger (guest allowed per **OQ-14**) |
| Goal | Find trains for a route on a date |
| Preconditions | Stations exist and are active |
| Trigger | User submits origin, destination, date |
| **Main flow** | 1. User enters/selects origin, destination, and date.<br>2. System validates (origin ≠ destination, date valid, within booking horizon).<br>3. System returns matching schedules with times, duration, classes, fares, and remaining seats.<br>4. User sorts/views results. |
| Alternatives | **3a.** No matches → friendly empty state with suggestions.<br>**3b.** All classes full → show results marked "Full".<br>**4a.** User moves to adjacent date → results refreshed. |
| Postconditions | Results displayed; no data changed. |
| Rules / refs | FR-SE-01..07 |

### UC-P04 — View schedule details and availability

| Field | Content |
|---|---|
| Actor | Passenger |
| Goal | Inspect a specific train's timing, classes, and remaining seats before committing |
| Preconditions | A search result row exists |
| Trigger | User selects a result |
| **Main flow** | 1. User opens the result.<br>2. System shows full schedule details, class-wise fare and live remaining seats.<br>3. User selects class and seat quantity. |
| Alternatives | **2a.** Availability changed since search → message "Availability updated" with new count.<br>**2b.** Requested quantity exceeds availability → selection constrained to remaining. |
| Postconditions | User is ready to create a booking; availability re-validated. |
| Rules / refs | FR-SE-02, FR-AV-01, FR-AV-06 |

### UC-P05 — Create booking

| Field | Content |
|---|---|
| Actor | Passenger |
| Goal | Reserve seats and enter traveller information, producing a pending booking |
| Preconditions | Authenticated; schedule/date/class has availability |
| Trigger | User proceeds to book |
| **Main flow** | 1. User confirms schedule, date, class, and seat quantity.<br>2. System re-validates availability and capacity limits.<br>3. System captures traveller details for each seat.<br>4. System validates required fields.<br>5. System computes total fare and displays it.<br>6. System creates the booking with a unique reference, moves it to **Pending Payment**, and **holds the seats**.<br>7. User is directed to payment. |
| Alternatives | **2a.** Seats no longer available → error, return to results with updated counts.<br>**4a.** Missing/invalid traveller data → field errors, no booking created.<br>**6a.** Duplicate submission → same booking returned, no second hold.<br>**7a.** User abandons → booking remains pending until expiry (UC-P13). |
| Postconditions | One pending booking exists; seats held for the payment window; nothing charged yet. |
| Rules / refs | FR-BK-01..10, FR-PI-01..06, BR-A-11, DB-01..03 |

### UC-P06 — Pay for booking via SSLCommerz

| Field | Content |
|---|---|
| Actor | Passenger + SSLCommerz Gateway |
| Goal | Complete payment for a pending booking |
| Preconditions | Booking is Pending Payment and within its payment window |
| Trigger | User selects "Pay" |
| **Main flow** | 1. System initiates a payment session with SSLCommerz (order ID, amount, currency, return/notify URLs).<br>2. User is redirected to the SSLCommerz hosted page.<br>3. User completes payment.<br>4. Gateway sends IPN to the system **and** redirects the user back.<br>5. System verifies the transaction directly with SSLCommerz.<br>6. On verified success → booking **Confirmed** (UC-P07). |
| Alternatives | **3a.** Payment failed → user returns with failure message; booking stays **Pending Payment**, retry allowed.<br>**3b.** User cancels at gateway → returns to system; booking still pending.<br>**3c.** Payment reported *pending* → booking stays pending; **never** confirmed until verified.<br>**3d.** IPN delayed → user sees "payment processing" state; booking resolves when verification succeeds.<br>**3e.** Amount/currency mismatch → transaction rejected, booking stays pending, exception logged.<br>**3f.** Payment window expires before success → UC-P13. |
| Postconditions | Exactly one of: Confirmed, still Pending, or Expired. Seats consistent in every case. |
| Rules / refs | FR-PY-01..12, FR-CF-01/02, BR-A-02..05, UC-S01 |

### UC-P07 — View booking confirmation

| Field | Content |
|---|---|
| Actor | Passenger |
| Goal | See that the booking succeeded and get the reference |
| Preconditions | Payment verified |
| Trigger | Payment verification succeeds (or user re-opens the booking) |
| **Main flow** | 1. System displays confirmation with booking reference, journey summary, and amount paid.<br>2. System offers links to the ticket and booking history.<br>3. Notification sent if configured. |
| Alternatives | **1a.** User arrives before IPN processed → "payment being confirmed" polling state until resolved. |
| Postconditions | User informed; ticket available (UC-P08). |
| Rules / refs | FR-CF-03/05, FR-NT-01/02 |

### UC-P08 — View / print ticket

| Field | Content |
|---|---|
| Actor | Passenger |
| Goal | Obtain a usable ticket |
| Preconditions | Booking is Confirmed |
| Trigger | User opens the booking or selects "Ticket" |
| **Main flow** | 1. System renders the ticket: reference, train, date, times, origin/destination, class, seat number(s), traveller names, fare, status.<br>2. User prints or (Phase 2) downloads the PDF. |
| Alternatives | **1a.** Booking cancelled → ticket rendered with **CANCELLED** status, clearly unusable.<br>**1b.** Non-owner requests the ticket → access denied (server-side check). |
| Postconditions | Ticket displayed; no data changed. |
| Rules / refs | FR-TK-01..05, FR-AU-05 |

### UC-P09 — View booking history

| Field | Content |
|---|---|
| Actor | Passenger |
| Goal | Review all past and current bookings |
| Preconditions | Authenticated |
| Trigger | User opens "My bookings" |
| **Main flow** | 1. System lists the user's bookings newest-first with status, route, date, amount, reference.<br>2. User filters by status/date range.<br>3. User opens a booking for detail and ticket. |
| Alternatives | **1a.** No bookings → empty state.<br>**3a.** Entry belongs to another user → access denied. |
| Postconditions | Only own bookings visible. |
| Rules / refs | FR-BH-01..05 |

### UC-P10 — Cancel booking

| Field | Content |
|---|---|
| Actor | Passenger (own booking) / Admin (any booking) |
| Goal | Cancel a booking and trigger its refund |
| Preconditions | Booking is **Confirmed**; departure not reached; within cancellation window |
| Trigger | User selects "Cancel booking" and confirms |
| **Main flow** | 1. System shows the cancellation policy, fee, and refundable amount.<br>2. User confirms.<br>3. System validates eligibility (window, status).<br>4. System transitions booking to **Cancelled**, **releases the seats**, marks the ticket CANCELLED, and creates a refund record.<br>5. Refund process begins (UC-P11 / UC-A07). |
| Alternatives | **3a.** Past deadline or after departure → cancellation refused with explanation.<br>**3b.** Already cancelled → no-op, current state shown.<br>**3c.** Pending (unpaid) booking → abandoned, no refund due.<br>**4a.** Partial cancellation → only if **OQ-21** allows. |
| Postconditions | Seats released exactly once; one refund record exists; history updated. |
| Rules / refs | FR-CN-01..09, BR-A-06/07, NFR-DC-05 |

### UC-P11 — Track refund status

| Field | Content |
|---|---|
| Actor | Passenger |
| Goal | Know whether and how much refund is coming |
| Preconditions | A cancellation created a refund record |
| Trigger | User opens the cancelled booking |
| **Main flow** | 1. System shows refund status, amount, and expected timeline.<br>2. Status updates as the refund progresses to Completed. |
| Alternatives | **1a.** Refund failed → visible as an exception (Admin resolves, UC-A08). |
| Postconditions | Passenger informed; no financial action taken by passenger. |
| Rules / refs | FR-RF-01, FR-RF-06 |

### UC-P12 — Manage own profile

| Field | Content |
|---|---|
| Actor | Passenger |
| Goal | Keep contact details accurate |
| Preconditions | Authenticated |
| Trigger | User opens profile |
| **Main flow** | 1. User views profile.<br>2. User edits permitted fields and saves.<br>3. System validates and stores changes. |
| Alternatives | **2a.** Invalid input → field errors, values preserved. |
| Postconditions | Profile updated; other users unaffected. |
| Rules / refs | FR-PM-01/02 |

### UC-P13 — Expire unpaid booking (system)

| Field | Content |
|---|---|
| Actor | System Scheduler |
| Goal | Release seats locked by bookings that were never paid |
| Preconditions | Booking is Pending Payment past its payment window |
| Trigger | Scheduled sweep (e.g. every minute) |
| **Main flow** | 1. Scheduler finds pending bookings past deadline.<br>2. For each: transition to **Expired**, release held seats, record reason.<br>3. Log each release; notify passenger if configured. |
| Alternatives | **2a.** Booking confirmed between scan and update → skip (must not release a confirmed seat).<br>**2b.** Job re-run → idempotent, no double release. |
| Postconditions | No permanently orphaned holds; capacity correct. |
| Rules / refs | FR-BK-05, FR-AV-04, NFR-DC-01, DB-05 |

---

## 4. Operator use cases

### UC-O01 — Log in (staff)

Identical to UC-P02, except the account was provisioned by an Admin (FR-AU-02) and landing page is the operational dashboard.

### UC-O02 — Manage trains

| Field | Content |
|---|---|
| Actor | Operator (scope per **OQ-02**), Admin (all) |
| Goal | Maintain the train catalogue |
| Preconditions | Authenticated with train-management permission |
| Trigger | User creates/edits/deactivates a train |
| **Main flow** | 1. User opens train list.<br>2. Creates or edits a train (name, code, description).<br>3. System validates uniqueness of code and required fields.<br>4. System saves; or deactivates a train to stop new bookings. |
| Alternatives | **4a.** Train referenced by schedules/bookings → hard delete refused; deactivate offered instead.<br>**4b.** Duplicate code → validation error. |
| Postconditions | Catalogue accurate; historical tickets unaffected. |
| Rules / refs | FR-TR-01..05 |

### UC-O03 — Manage stations **[BLOCKED: OQ-03]**

Same structure as UC-O02 for station master data (code, name, city, address), including refusal to delete referenced stations. Actor (Admin only vs. Admin+Operator) depends on OQ-03. Refs: FR-ST-01..04.

### UC-O04 — Create and maintain schedules

| Field | Content |
|---|---|
| Actor | Operator (scope per **OQ-02**), Admin |
| Goal | Make a train bookable on a route and dates |
| Preconditions | Train and both stations exist and are active |
| Trigger | User creates/edits/pauses a schedule |
| **Main flow** | 1. User selects train, origin, destination, operating days, departure and arrival times, classes and fares.<br>2. System validates (origin ≠ destination, arrival after departure, valid classes/fares, no conflicting schedule).<br>3. System saves the schedule; it becomes searchable for matching dates.<br>4. User may pause it (no new bookings) or edit future instances. |
| Alternatives | **2a.** Invalid times/route → field errors.<br>**3a.** Editing a past instance with sold tickets → past tickets unchanged.<br>**3b.** Intermediate stops → only if **OQ-04** permits. |
| Postconditions | Searchable schedule exists; sold tickets remain valid. |
| Rules / refs | FR-SC-01..08, **OQ-04** |

### UC-O05 — View bookings and occupancy for own services

| Field | Content |
|---|---|
| Actor | Operator (scoped), Admin (all) |
| Goal | See who is travelling and how full each service is |
| Trigger | User opens bookings/occupancy view |
| **Main flow** | 1. User filters by train, route, date.<br>2. System lists bookings within the user's scope with status, passengers, seats.<br>3. System shows occupancy per class. |
| Alternatives | **1a.** Scope excludes the service → not visible. |
| Postconditions | Read-only; no financial records altered. |
| Rules / refs | FR-BH-04, FR-OM-03, **OQ-02** |

### UC-O06 — Assist with cancellation / refund **[BLOCKED: OQ-11]**

Whether an Operator may cancel a passenger's booking on the passenger's behalf and/or approve refunds is undecided. If permitted: user selects booking → system shows policy → user confirms → same state transition and refund record as UC-P10, with the actor recorded as Operator. Refs: FR-CN-07, FR-RF-04.

### UC-O07 — View operational dashboard

| Field | Content |
|---|---|
| Actor | Operator (scoped), Admin |
| Goal | Monitor upcoming departures and occupancy |
| **Main flow** | 1. User opens dashboard.<br>2. System shows upcoming services in scope, occupancy, pending issues.<br>3. User drills into a service. |
| Postconditions | Read-only. |
| Rules / refs | FR-DB-06 (full metrics), FR-OM-06 |

---

## 5. Admin use cases

### UC-A01 — View admin dashboard

| Field | Content |
|---|---|
| Actor | Admin |
| Goal | Understand system activity and act on exceptions |
| Preconditions | Admin authenticated |
| Trigger | Admin opens dashboard |
| **Main flow** | 1. System shows KPIs for the selected period: bookings, confirmed bookings, revenue, cancellations, refunds pending.<br>2. Shows status distribution and recent bookings.<br>3. Shows exception queues: pending refunds, failed payments, expired bookings.<br>4. Admin changes date range and drills into any item. |
| Alternatives | **1a.** No data in range → empty states. |
| Postconditions | Admin informed; each queue item links to its resolution use case. |
| Rules / refs | FR-DB-01..05 |

### UC-A02 — Manage passenger accounts

Admin lists/searches passengers, views a profile with its booking summary, resets a password, or deactivates an account. Deactivation blocks login and preserves history (**OQ-17**). Refs: FR-PM-03/04.

### UC-A03 — Manage operators and admins

| Field | Content |
|---|---|
| Actor | Admin (only actor) |
| Goal | Provision and revoke staff access |
| **Main flow** | 1. Admin creates a staff account with role (Operator or Admin) and, if **OQ-02 = A**, an assigned scope.<br>2. Admin edits, deactivates, or reactivates accounts.<br>3. System prevents self-registration of staff and prevents removal of the last Admin. |
| Alternatives | **1a.** Duplicate email → validation error.<br>**3a.** Attempt to deactivate own account → refused (or requires second Admin — **assumption**). |
| Postconditions | Every staff account has an owner and an explicit role. |
| Rules / refs | FR-AU-02, FR-OM-01..05 |

### UC-A04 — Manage system settings and policies

Admin edits configuration: cancellation policy tiers, payment window length, seats-per-booking limit, SSLCommerz credentials, notification settings. Changes apply to **new** bookings only; in-flight bookings keep the terms shown at purchase (**assumption**). Refs: FR-BK-05/08, FR-CN-02, FR-PY-12, OQ-09/09a.

### UC-A05 — View all bookings

Admin lists all bookings with filters (status, date, route, train, passenger, payment reference), opens any booking, and sees its full audit trail. Read-only. Refs: FR-BH-04.

### UC-A06 — Cancel any booking

Same flow as UC-P10 with actor = Admin, available even when the passenger cannot act (support escalation). The reason is recorded. Refs: FR-CN-07, **OQ-11**.

### UC-A07 — Approve and process refunds

| Field | Content |
|---|---|
| Actor | Admin (Operator per **OQ-11**) |
| Goal | Execute refunds created by cancellations |
| Preconditions | Refund record in *requested* state |
| **Main flow** | 1. Admin opens the refund queue.<br>2. Reviews booking, payment, policy, and computed amount.<br>3. Approves; system executes refund against the original transaction (or records manual transfer per **OQ-10**).<br>4. Status moves to Processing → Completed; passenger sees the update. |
| Alternatives | **3a.** Gateway refund fails → status Failed, remains in queue for retry/escalation.<br>**3b.** Amount exceeds amount paid → system refuses. |
| Postconditions | Refund completed or visibly outstanding; financial trail intact. |
| Rules / refs | FR-RF-01..07, **OQ-10/11** |

### UC-A08 — Resolve payment exceptions

Admin reviews bookings stuck in pending/failed state, matches them against SSLCommerz transaction records, and either confirms a payment that succeeded late (per **OQ-10** late-payment rule) or clears it. Every action is audited. Refs: FR-PY-06, FR-DB-04, NFR-SEC-10.

---

## 6. System use cases

### UC-S01 — Process SSLCommerz notification

| Field | Content |
|---|---|
| Actor | SSLCommerz Gateway → System |
| Goal | Convert a gateway outcome into the correct booking state |
| Preconditions | A payment session exists for the booking |
| **Main flow** | 1. Gateway posts IPN (or user returns from redirect).<br>2. System locates the booking by order reference.<br>3. System queries SSLCommerz to verify transaction status, amount, and currency.<br>4. On verified success → confirm booking exactly once, issue ticket, notify.<br>5. On verified failure/cancel → leave booking pending, notify.<br>6. Log the transaction attempt. |
| Alternatives | **2a.** Unknown reference → reject and log.<br>**3a.** Verification unreachable → retry later; do not change state.<br>**4a.** Duplicate notification → idempotent no-op.<br>**4b.** Success arrives after expiry → per **OQ-10** late-payment rule (not yet decided). |
| Postconditions | Booking state matches verified gateway truth; exactly one confirmation per payment. |
| Rules / refs | FR-PY-03..05, FR-CF-01/02, DB-04 |

### UC-S02 — Send notifications

System emits email/SMS/in-app messages for: booking confirmed, payment failed, booking expired, cancelled, refund completed. Idempotent per event; failures are logged and do not roll back the business transaction (**assumption**: notifications are non-critical). Channels depend on **OQ-16**. Refs: FR-CF-05, FR-NT-01/02.

---

## 7. Cross-cutting scenarios

| Scenario | Behaviour |
|---|---|
| Two passengers buy the last seat simultaneously | Both reach checkout; exactly one booking succeeds; the other receives "no longer available" and is returned to results with updated counts (BR-A-08, DB-01) |
| Passenger closes the browser mid-payment | Booking remains pending until window expiry; seats released automatically; user can return via history |
| Gateway down during checkout | Clear error, booking untouched and still pending, retry offered |
| Search result is stale | Booking action re-validates; never trusts the earlier availability number (FR-AV-06) |
| Passenger attempts another user's booking | Denied server-side with 404/403, attempt logged (FR-AU-05) |
| Admin cancels a booking the passenger is viewing | Passenger sees updated state on next refresh; no conflicting action possible |

---

*End of REQ-06. Next: `acceptance-criteria.md`.*
