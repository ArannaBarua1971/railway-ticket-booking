# Acceptance Criteria — Railway Booking System

| Field | Value |
|---|---|
| Document ID | REQ-07 |
| Version | 0.1 |
| Status | Draft — for stakeholder review |
| Date | 2026-12-13 |
| Prerequisite | [REQ-03](./functional-requirements.md), [REQ-05](./business-rules.md), [REQ-06](./use-cases.md) |

---

## 1. How to use this document

- Each criterion is uniquely identified (`AC-<AREA>-<NN>`) and written in **Given / When / Then** format so it can be turned directly into a test case.
- Every AC references the functional requirement(s) and business rule(s) it verifies.
- **[BLOCKED]** criteria cannot be finalised until the referenced open question is answered; the *Then* clause states what must be decided.
- All criteria assume the confirmed versions of the assumptions in `business-rules.md` §3.

### Traceability key

| Area | Prefix | Source |
|---|---|---|
| Authentication & RBAC | AC-AU | FR-AU-*, FR-* role rules |
| Passenger management | AC-PM | FR-PM-* |
| Trains & stations | AC-TS | FR-TR-*, FR-ST-* |
| Schedules | AC-SC | FR-SC-* |
| Search | AC-SE | FR-SE-* |
| Availability | AC-AV | FR-AV-*, DB-01..06 |
| Booking | AC-BK | FR-BK-*, FR-PI-* |
| Payment | AC-PY | FR-PY-*, BR-A-03..05 |
| Confirmation & ticket | AC-TK | FR-CF-*, FR-TK-* |
| History | AC-BH | FR-BH-* |
| Cancellation & refund | AC-CN | FR-CN-*, FR-RF-* |
| Operator & admin | AC-OM / AC-DB | FR-OM-*, FR-DB-* |
| Non-functional | AC-NFR | REQ-04 |

---

## 2. Authentication and authorization

| ID | Criterion | Refs |
|---|---|---|
| **AC-AU-01** | **Given** a guest on the registration page, **when** they submit valid details, **then** an account is created, they are signed in, and no other account with that email exists. | FR-AU-01 |
| **AC-AU-02** | **Given** a guest submits an already-registered email, **when** the form is submitted, **then** a clear "already registered" error is shown and no duplicate account is created. | FR-AU-01 |
| **AC-AU-03** | **Given** any user, **when** they log in with correct credentials, **then** an authenticated session is established and they land on the page for their role. | FR-AU-03 |
| **AC-AU-04** | **Given** a user with 10 consecutive wrong passwords, **when** the next attempt is made, **then** the attempt is rejected (Phase 2 lockout) and the event is logged. | FR-AU-09, NFR-SEC-08 |
| **AC-AU-05** | **Given** a Passenger session, **when** they call any Operator/Admin endpoint, **then** access is denied by the server (not merely hidden in the UI). | FR-AU-04 |
| **AC-AU-06** | **Given** a Passenger, **when** they request another passenger's booking ID, **then** the request is refused and the attempt is logged. | FR-AU-05, NFR-SEC-03 |
| **AC-AU-07** | **Given** an Operator/Admin account, **when** anyone attempts self-registration with that role, **then** it is impossible — staff roles can only be created by an Admin. | FR-AU-02 |
| **AC-AU-08** | **Given** a logged-in user, **when** they log out, **then** the session is invalidated server-side and the old token/cookie no longer works. | FR-AU-06 |
| **AC-AU-09** | **Given** an expired session, **when** the user returns to a protected page, **then** they are redirected to login and return to the intended page after re-authentication. | FR-AU-06 |
| **AC-AU-10** | **Given** an Admin changes a user's role, **when** that user makes their next request, **then** the new permissions apply immediately. | REQ-02 §7 |

## 3. Passenger management

| ID | Criterion | Refs |
|---|---|---|
| **AC-PM-01** | **Given** a logged-in passenger, **when** they edit their profile with valid data, **then** the change is persisted and visible after reload. | FR-PM-02 |
| **AC-PM-02** | **Given** an Admin, **when** they deactivate a passenger, **then** that passenger can no longer log in while their booking history remains intact. | FR-PM-03/04, **OQ-17** |

## 4. Trains and stations

| ID | Criterion | Refs |
|---|---|---|
| **AC-TS-01** | **Given** an authorised user, **when** they create a train with a unique code, **then** it appears in the train list and can be selected when creating a schedule. | FR-TR-01 |
| **AC-TS-02** | **Given** an existing train code, **when** another train is created with the same code, **then** validation fails and no data is saved. | FR-TR-05 |
| **AC-TS-03** | **Given** a train referenced by a booking, **when** an Admin tries to delete it, **then** deletion is refused and deactivation is offered instead. | FR-TR-03/04, NFR-DC-07 |
| **AC-TS-04** | **Given** a deactivated train, **when** a user searches, **then** no new bookings can be made for it while existing tickets remain valid. | FR-TR-03 |
| **AC-TS-05** | **Given** an authorised user, **when** they create a station with a unique code, **then** it becomes selectable as origin/destination in search. | FR-ST-01/05 |
| **AC-TS-06** | **Given** a station used by a schedule, **when** deletion is attempted, **then** it is refused; deactivation prevents its selection in new searches. | FR-ST-02/03 |
| **AC-TS-07** | **Given** an unauthorised role, **when** train or station write endpoints are called, **then** the request is refused. | REQ-02 matrix |

## 5. Schedules

| ID | Criterion | Refs |
|---|---|---|
| **AC-SC-01** | **Given** an authorised user, **when** they create a schedule with valid train, route, days, times, classes and fares, **then** it becomes searchable for matching dates. | FR-SC-01/02/07 |
| **AC-SC-02** | **Given** a schedule whose arrival time is earlier than departure time, **when** it is submitted, **then** validation fails. | FR-SC-05 |
| **AC-SC-03** | **Given** a schedule with origin equal to destination, **when** it is submitted, **then** validation fails. | FR-SC-05 |
| **AC-SC-04** | **Given** a schedule with tickets already sold, **when** it is edited for future dates, **then** previously issued tickets are unchanged. | FR-SC-03, NFR-DC-08 |
| **AC-SC-05** | **Given** a paused schedule, **when** a user attempts to book it, **then** booking is refused with a clear message while existing bookings stay valid. | FR-SC-04 |
| **AC-SC-06** | **Given** a schedule that does not operate on the requested date, **when** a search is run for that date, **then** the schedule does not appear. | FR-SC-07 |
| **AC-SC-07** | **[BLOCKED: OQ-04]** — *Then* clause to be written once intermediate stops are decided: either multi-stop schedules with boarding at intermediate stations are supported and tested, or the requirement is formally excluded from MVP. | FR-SC-08 |

## 6. Search

| ID | Criterion | Refs |
|---|---|---|
| **AC-SE-01** | **Given** valid origin, destination, and date, **when** search is submitted, **then** all and only matching schedules are returned within the performance target (NFR-PERF-01). | FR-SE-01/03 |
| **AC-SE-02** | **Given** results, **when** displayed, **then** each row shows train name/number, departure and arrival times, duration, classes, fares, and remaining seats. | FR-SE-02 |
| **AC-SE-03** | **Given** origin equal to destination, **when** search is submitted, **then** a validation error is shown, not an empty result set. | FR-SE-06 |
| **AC-SE-04** | **Given** a route with no services, **when** search is submitted, **then** a clear "no results" state is displayed with the query echoed. | FR-SE-06 |
| **AC-SE-05** | **Given** results, **when** the user sorts by fare or departure time, **then** ordering is applied correctly across the whole result set. | FR-SE-04 |
| **AC-SE-06** | **Given** results, **when** the user moves to the next/previous date, **then** results refresh for that date. | FR-SE-05 |
| **AC-SE-07** | **Given** a date outside the permitted booking horizon, **when** search is submitted, **then** an explicit message explains the allowed range. | FR-SE-06, **OQ-09** context |

## 7. Seat availability (correctness under concurrency)

| ID | Criterion | Refs |
|---|---|---|
| **AC-AV-01** | **Given** a class with capacity *N*, **when** *N* seats are confirmed by different users, **then** availability shows 0 and the next booking attempt is refused. | FR-AV-01/05 |
| **AC-AV-02** | **Given** capacity *N*, **when** 20 users concurrently attempt to buy the last remaining seat, **then** exactly one succeeds and the system never shows availability below 0. | BR-A-08, DB-01, NFR-DC-01 |
| **AC-AV-03** | **Given** a booking holding *k* seats, **when** it expires unpaid, **then** availability increases by exactly *k* — no more, no less. | FR-AV-04, UC-P13 |
| **AC-AV-04** | **Given** a confirmed booking, **when** it is cancelled, **then** availability increases by exactly the cancelled seats exactly once. | FR-CN-03, DB-01 |
| **AC-AV-05** | **Given** a user viewing search results, **when** another user takes the last seat, **then** the booking action re-validates and returns the buyer to results with updated availability instead of overselling. | FR-AV-06 |
| **AC-AV-06** | **Given** a booking is confirmed, **when** the expiry job runs, **then** its seats are never released. | DB-05 |
| **AC-AV-07** | **[BLOCKED: OQ-12]** — seat numbering: auto-assigned numbers are unique per schedule/date/class, or seat-map selection prevents assigning an occupied seat. | FR-AV-07 |

## 8. Booking

| ID | Criterion | Refs |
|---|---|---|
| **AC-BK-01** | **Given** an authenticated passenger with availability, **when** they submit a valid booking, **then** a booking is created in *Pending Payment* with a unique reference and the seats are held. | FR-BK-01..04 |
| **AC-BK-02** | **Given** a newly created booking, **when** its status is inspected before payment, **then** it is *Pending Payment* and no ticket exists. | BR-05 |
| **AC-BK-03** | **Given** a booking with 3 seats and known fares, **when** the total is displayed, **then** it equals the sum of class fare × quantity with no hidden charges. | FR-BK-06 |
| **AC-BK-04** | **Given** missing or invalid traveller fields, **when** the booking is submitted, **then** field-level errors appear, no booking is created, and the user's input is preserved. | FR-PI-03, NFR-ERR-06 |
| **AC-BK-05** | **Given** a double-click or repeated submission, **when** the booking request is sent twice, **then** only one booking and one seat hold exist. | FR-BK-09, DB-04 |
| **AC-BK-06** | **Given** a request exceeding the maximum seats per booking, **when** submitted, **then** it is rejected with a clear limit message. | FR-BK-08, **OQ-20** |
| **AC-BK-07** | **Given** a passenger, **when** they open a booking belonging to another passenger, **then** access is refused. | FR-AU-05 |
| **AC-BK-08** | **Given** a pending booking, **when** the passenger abandons it, **then** no penalty applies and seats are released at expiry. | FR-BK-07, **OQ-09** |
| **AC-BK-09** | **[BLOCKED: OQ-07]** — if booking on behalf is allowed, an Operator/Admin booking for a passenger produces a valid booking with the correct payer and traveller attribution; if not, the capability is refused for staff too. | FR-BK-11 |

## 9. Payment (SSLCommerz)

| ID | Criterion | Refs |
|---|---|---|
| **AC-PY-01** | **Given** a pending booking, **when** the user selects Pay, **then** a payment session is initiated with the correct order ID, amount, currency, and return/notify URLs, and the user is redirected to the SSLCommerz hosted page. | FR-PY-01/02 |
| **AC-PY-02** | **Given** a successful payment at the gateway, **when** the system verifies it, **then** the booking becomes *Confirmed* and a ticket is issued. | FR-PY-04, FR-CF-01 |
| **AC-PY-03** | **Given** a client-side redirect claiming success without a matching verified gateway transaction, **when** the system processes it, **then** the booking is **not** confirmed. | FR-PY-04, NFR-DC-03 |
| **AC-PY-04** | **Given** a failed payment, **when** the user returns, **then** a clear failure message is shown and the booking remains *Pending Payment* with retry available. | FR-PY-08, BR-A-04 |
| **AC-PY-05** | **Given** a payment cancelled by the user at the gateway, **when** they return, **then** the booking is still pending and no charge is recorded. | FR-PY-09 |
| **AC-PY-06** | **Given** a payment reported *pending* by the gateway, **when** the system processes the notification, **then** the booking stays pending and is not confirmed. | FR-PY-10, BR-A-05 |
| **AC-PY-07** | **Given** the same successful IPN delivered 5 times, **when** all are processed, **then** exactly one confirmation and one ticket exist; no duplicate side effects. | FR-PY-05, FR-CF-02, DB-04 |
| **AC-PY-08** | **Given** a transaction whose amount or currency differs from the booking, **when** verification runs, **then** the match is rejected and an exception is logged. | FR-PY-11 |
| **AC-PY-09** | **Given** an unreachable SSLCommerz verification endpoint, **when** the callback arrives, **then** the system retries without changing booking state and no data is corrupted. | NFR-REL-01, NFR-ERR-07 |
| **AC-PY-10** | **Given** any point in the flow, **when** network traffic and logs are inspected, **then** no card number, CVV, or gateway secret appears in client-side code or logs. | FR-PY-07/12, NFR-SEC-04/05 |
| **AC-PY-11** | **[BLOCKED: OQ-10]** — late success after expiry: the agreed rule (auto-reject/refund, re-confirm, or manual exception) is implemented and tested. | OQ-10 follow-up |

## 10. Confirmation and ticket

| ID | Criterion | Refs |
|---|---|---|
| **AC-TK-01** | **Given** a verified successful payment, **when** the confirmation page loads, **then** it shows the booking reference, journey summary, and amount paid. | FR-CF-03 |
| **AC-TK-02** | **Given** a confirmed booking, **when** the ticket is rendered, **then** it contains reference, passenger name, train, date, origin/destination, times, class, seat number(s), traveller names, fare, and status. | FR-TK-01 |
| **AC-TK-03** | **Given** a confirmed ticket, **when** the passenger prints it, **then** the layout fits the page and remains legible. | FR-TK-02 |
| **AC-TK-04** | **Given** a cancelled booking, **when** its ticket is opened, **then** it is visibly marked CANCELLED and cannot be mistaken for a valid ticket. | FR-TK-04 |
| **AC-TK-05** | **Given** a confirmed booking, **when** the passenger revisits it later, **then** the same ticket with identical details is shown. | FR-TK-03, NFR-DC-08 |

## 11. Booking history

| ID | Criterion | Refs |
|---|---|---|
| **AC-BH-01** | **Given** a passenger with several bookings, **when** they open history, **then** only their own bookings appear, newest first, with status, route, date, amount, and reference. | FR-BH-01 |
| **AC-BH-02** | **Given** a history list, **when** filtered by status or date range, **then** only matching entries are shown. | FR-BH-02 |
| **AC-BH-03** | **Given** cancelled and expired bookings, **when** history is viewed, **then** they remain listed with their final status. | FR-BH-05 |
| **AC-BH-04** | **Given** an Operator with scope S, **when** they open bookings, **then** bookings outside S are not visible; an Admin sees all. | FR-BH-04, **OQ-02** |

## 12. Cancellation and refunds

| ID | Criterion | Refs |
|---|---|---|
| **AC-CN-01** | **Given** a confirmed booking before the deadline, **when** the passenger cancels and confirms, **then** status becomes *Cancelled*, the ticket is marked CANCELLED, and a refund record is created. | FR-CN-01/04 |
| **AC-CN-02** | **Given** a cancellation with policy fee *F* on payment *P*, **when** the refund is computed, **then** refund = P − F, never more than P and never negative. | FR-CN-02, FR-RF-05 |
| **AC-CN-03** | **Given** a cancelled booking, **when** availability is re-checked, **then** its seats are available again exactly once (no double release). | FR-CN-03, DB-01 |
| **AC-CN-04** | **Given** a booking past the cancellation deadline, **when** cancellation is attempted, **then** it is refused with the policy reason. | FR-CN-05, **OQ-09a** |
| **AC-CN-05** | **Given** a booking after departure, **when** cancellation is attempted, **then** it is refused. | FR-CN-05 |
| **AC-CN-06** | **Given** an unpaid pending booking, **when** the passenger cancels it, **then** it is abandoned with no refund due and seats released. | FR-CN-06 |
| **AC-CN-07** | **Given** an already-cancelled booking, **when** cancellation is requested again, **then** no second refund record is created. | FR-CN-09, NFR-DC-05 |
| **AC-CN-08** | **Given** a refund in *requested* state, **when** an Admin approves it, **then** status progresses to *Completed* and the passenger sees the updated status and amount. | FR-RF-04/06 |
| **AC-CN-09** | **Given** a failed refund, **when** it occurs, **then** it remains visible in the exception queue until resolved and is not silently dropped. | FR-RF-07, FR-DB-04 |
| **AC-CN-10** | **[BLOCKED: OQ-11]** — an unauthorised role attempting to cancel someone else's booking or approve a refund is refused. | FR-CN-07, FR-RF-04 |

## 13. Operator management

| ID | Criterion | Refs |
|---|---|---|
| **AC-OM-01** | **Given** an Admin, **when** they create an Operator account, **then** the account can log in with only Operator permissions and cannot reach Admin functions. | FR-OM-01, REQ-02 matrix |
| **AC-OM-02** | **Given** a deactivated Operator, **when** they attempt to log in, **then** access is refused. | FR-OM-02 |
| **AC-OM-03** | **Given** any non-Admin user, **when** they call staff-management endpoints, **then** the request is refused. | FR-OM-04 |
| **AC-OM-04** | **[BLOCKED: OQ-02]** — with per-operator scoping, an Operator sees and edits only their assigned trains and schedules; without scoping, they share the common inventory. | FR-OM-03 |

## 14. Admin dashboard

| ID | Criterion | Refs |
|---|---|---|
| **AC-DB-01** | **Given** a date range, **when** the dashboard loads, **then** bookings, confirmed bookings, revenue, cancellations, and pending refunds match the records in that range. | FR-DB-01/05 |
| **AC-DB-02** | **Given** bookings in all four states, **when** the dashboard loads, **then** the status distribution reflects the true counts. | FR-DB-02 |
| **AC-DB-03** | **Given** exceptions exist (pending refunds, failed payments), **when** the dashboard loads, **then** each appears in its queue and links to the relevant record. | FR-DB-04 |
| **AC-DB-04** | **Given** an unauthenticated user, **when** dashboard endpoints are called, **then** they are refused. | FR-DB-01, AC-AU-05 |

## 15. Non-functional acceptance

| ID | Criterion | Refs |
|---|---|---|
| **AC-NFR-01** | Search returns within the agreed p95 target under representative data volume. | NFR-PERF-01 |
| **AC-NFR-02** | The system sustains the agreed concurrent load with zero seat-inconsistency errors. | NFR-PERF-04, DB-06 |
| **AC-NFR-03** | Authorization tests confirm every protected endpoint rejects wrong-role and cross-user access. | NFR-SEC-03 |
| **AC-NFR-04** | A dependency/vulnerability scan reports no high/critical issues at release. | NFR-SEC-12 |
| **AC-NFR-05** | Error responses follow the single documented contract and never expose stack traces or secrets. | NFR-ERR-01/04, NFR-SEC-13 |
| **AC-NFR-06** | A backup restore drill meets the agreed RPO/RTO. | NFR-REL-04 |
| **AC-NFR-07** | Duplicate/late/out-of-order payment notifications are proven idempotent in test. | NFR-REL-02, NFR-DC-04 |
| **AC-NFR-08** | With the payment gateway unavailable, search, history, and ticket viewing continue to work. | NFR-AVA-03 |
| **AC-NFR-09** | Booking, payment, cancellation, and refund paths have automated test coverage that runs in CI. | NFR-MNT-05 |
| **AC-NFR-10** | Reconciliation holds: every confirmed booking maps to exactly one successful payment, and every successful payment maps to exactly one booking, for any tested period. | NFR-DC-06 |

---

## 16. MVP exit checklist

The MVP may be declared complete only when:

- [ ] All **non-blocked** ACs above pass in the test environment.
- [ ] All **[BLOCKED]** ACs are resolved: open questions answered and their criteria written and passing.
- [ ] AC-AV-02 (concurrency/oversell) passes under the agreed load test.
- [ ] AC-PY-02..07 pass against the SSLCommerz **sandbox**, including duplicate and delayed callbacks.
- [ ] AC-NFR-10 (reconciliation) passes for a full test cycle.
- [ ] No open critical/high defects in payment, booking, or cancellation flows.
- [ ] Stakeholder sign-off recorded against REQ-01…REQ-07.

---

*End of REQ-07 — end of the requirements specification set.*
