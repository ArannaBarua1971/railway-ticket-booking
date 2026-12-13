# Functional Requirements — Railway Booking System

| Field | Value |
|---|---|
| Document ID | REQ-03 |
| Version | 0.1 |
| Status | Draft — for stakeholder review |
| Date | 2026-12-13 |
| Prerequisite | [REQ-01](./project-overview.md), [REQ-02](./user-roles-and-permissions.md) |

---

## 1. How to read this document

Requirements are identified as `FR-XX-NN` and carry a priority:

| Priority | Meaning |
|---|---|
| **MVP** | Required for the first release. Blocked items are marked accordingly. |
| **Phase 2** | Planned for the immediately following release. |
| **Future** | Desirable but not committed; listed so scope is explicit. |

Markers **[CONFIRMED]**, **[ASSUMPTION]**, **[OPEN QUESTION]** are defined in `project-overview.md` §2. A requirement marked **[OPEN QUESTION]** is written to state *what must be decided*, not a chosen behaviour.

No API endpoints, data models, or code are specified here — only behaviour.

---

## 2. Authentication and Authorization

| ID | Priority | Requirement |
|---|---|---|
| FR-AU-01 | MVP | A passenger shall be able to register with name, email, phone, and password. **[CONFIRMED]** (field set **[ASSUMPTION]** — OQ-18) |
| FR-AU-02 | MVP | The system shall allow only an Admin to create Operator and Admin accounts. **[CONFIRMED]** |
| FR-AU-03 | MVP | The system shall authenticate users by email/username and password and establish an authenticated session. **[CONFIRMED]** |
| FR-AU-04 | MVP | The system shall restrict every protected resource and action by role, enforced on the server. **[CONFIRMED]** |
| FR-AU-05 | MVP | The system shall verify resource ownership (e.g. a passenger viewing only their own bookings) on every access, not merely by UI visibility. **[CONFIRMED]** |
| FR-AU-06 | MVP | The system shall expire sessions after inactivity and allow the user to log out. **[ASSUMPTION]** |
| FR-AU-07 | MVP | The system shall allow password change by the authenticated user and by an Admin for staff/passenger accounts. **[ASSUMPTION]** |
| FR-AU-08 | Phase 2 | The system shall allow a passenger to reset a forgotten password via a time-limited emailed link. |
| FR-AU-09 | Phase 2 | The system shall temporarily lock an account after a defined number of consecutive failed logins. |
| FR-AU-10 | Future | The system shall support multi-factor authentication for Operator and Admin accounts. |

## 3. Passenger Management

| ID | Priority | Requirement |
|---|---|---|
| FR-PM-01 | MVP | The system shall store and display a passenger's profile (name, email, phone, account status). **[ASSUMPTION]** |
| FR-PM-02 | MVP | A passenger shall be able to edit their own profile details. **[ASSUMPTION]** |
| FR-PM-03 | MVP | An Admin shall be able to list, search, view, and deactivate passenger accounts. **[ASSUMPTION]** |
| FR-PM-04 | MVP | Deactivation shall prevent new logins without deleting booking or payment history. **[ASSUMPTION — OQ-17]** |
| FR-PM-05 | Phase 2 | A passenger shall be able to save frequent traveller details for faster checkout. |
| FR-PM-06 | Future | The system shall support identity (NID/passport) verification for travellers, if legally required. **[OPEN QUESTION — OQ-08]** |

## 4. Train Management

| ID | Priority | Requirement |
|---|---|---|
| FR-TR-01 | MVP | An Admin, and an Operator within their scope **[OQ-02]**, shall be able to create a train with a name, unique train number/code, and operating description. **[CONFIRMED]** |
| FR-TR-02 | MVP | The system shall allow editing train details without affecting historical tickets that reference the train. **[ASSUMPTION]** |
| FR-TR-03 | MVP | The system shall allow a train to be **deactivated** (no new bookings) rather than deleted, so past and future-linked records stay intact. **[ASSUMPTION]** |
| FR-TR-04 | MVP | The system shall prevent deletion of a train that is referenced by any schedule or booking; deactivation is required instead. **[ASSUMPTION]** |
| FR-TR-05 | MVP | The system shall prevent two trains from sharing the same train number/code. **[ASSUMPTION]** |
| FR-TR-06 | Phase 2 | The system shall support configuration of coach layout and seat numbering per train class. |
| FR-TR-07 | Future | The system shall support multiple operators owning disjoint train fleets (if OQ-02 = Option A). **[OPEN QUESTION]** |

## 5. Station Management

| ID | Priority | Requirement |
|---|---|---|
| FR-ST-01 | MVP | An Admin, and an Operator if permitted **[OQ-03]**, shall be able to create a station with a unique code, name, city, and address. **[CONFIRMED]** |
| FR-ST-02 | MVP | The system shall allow editing station details and deactivating a station that is in use, preventing selection in new searches. **[ASSUMPTION]** |
| FR-ST-03 | MVP | The system shall prevent hard deletion of a station referenced by any schedule or booking. **[ASSUMPTION]** |
| FR-ST-04 | MVP | The system shall prevent duplicate station codes. **[ASSUMPTION]** |
| FR-ST-05 | MVP | The system shall allow a station to be selected as origin and/or destination in search. **[CONFIRMED]** |
| FR-ST-06 | Phase 2 | The system shall provide station name autocomplete during search. |
| FR-ST-07 | Future | The system shall display stations with geographic/map information. |

## 6. Train Schedules

| ID | Priority | Requirement |
|---|---|---|
| FR-SC-01 | MVP | An Admin, and an Operator within scope, shall be able to create a schedule binding a train to an origin, a destination, days of operation, departure time, and arrival time. **[CONFIRMED]** |
| FR-SC-02 | MVP | A schedule shall define the travel classes offered and the fare for each class. **[ASSUMPTION — fare placement is OQ-06]** |
| FR-SC-03 | MVP | The system shall allow editing a schedule for future dates without altering tickets already sold for past dates. **[ASSUMPTION]** |
| FR-SC-04 | MVP | The system shall allow a schedule to be **paused** (no new bookings for affected dates) without deleting it. **[ASSUMPTION]** |
| FR-SC-05 | MVP | The system shall validate that departure time precedes arrival time and that origin ≠ destination. **[ASSUMPTION]** |
| FR-SC-06 | MVP | The system shall list schedules filtered by train, route, or date for management purposes. **[ASSUMPTION]** |
| FR-SC-07 | MVP | A schedule shall apply only on its configured operating days. **[ASSUMPTION]** |
| FR-SC-08 | MVP | **Intermediate stops:** the system shall support (or explicitly exclude) additional stops between origin and destination, each with arrival/departure times, and shall support boarding at an intermediate stop. **[OPEN QUESTION — OQ-04]** — MVP scope cannot be finalised until answered. |
| FR-SC-09 | Phase 2 | The system shall support seasonal/exception calendars (special trains, cancelled days, holiday runs). |
| FR-SC-10 | Future | The system shall support dynamic/surge pricing rules. |

## 7. Train Search

| ID | Priority | Requirement |
|---|---|---|
| FR-SE-01 | MVP | A user shall be able to search by origin, destination, and travel date. **[CONFIRMED]** |
| FR-SE-02 | MVP | Results shall show, per matching schedule: train name/number, departure and arrival times, duration, available classes, fare per class, and remaining seat count per class. **[CONFIRMED]** |
| FR-SE-03 | MVP | Results shall include only trains operating on the requested date and routes whose origin/destination match the query. **[ASSUMPTION]** |
| FR-SE-04 | MVP | Results shall be sortable by departure time, arrival time, duration, and fare. **[ASSUMPTION]** |
| FR-SE-05 | MVP | The user shall be able to move to adjacent dates to view availability for those days. **[ASSUMPTION]** |
| FR-SE-06 | MVP | The system shall display a clear "no results" state and validation errors for invalid date/route input. **[ASSUMPTION]** |
| FR-SE-07 | MVP | Search shall be available to unauthenticated users. **[OPEN QUESTION — OQ-14]** (stated as MVP assumption; booking still requires login) |
| FR-SE-08 | Phase 2 | Search shall support filters (train type, class, departure window) and a return-journey search. |
| FR-SE-09 | Future | Search shall support multi-city/through-journey queries and fuzzy station matching. |

## 8. Seat Availability

| ID | Priority | Requirement |
|---|---|---|
| FR-AV-01 | MVP | The system shall compute remaining seats per class for a schedule on a given date, reflecting all confirmed bookings and cancellations. **[CONFIRMED]** |
| FR-AV-02 | MVP | Remaining seats shall never exceed the configured capacity, and confirmed bookings shall never exceed capacity under any sequence of concurrent requests. **[CONFIRMED — core rule, see BR-09]** |
| FR-AV-03 | MVP | When a booking is created, the requested seat count shall be reserved (held) immediately so concurrent users cannot buy the same seats. **[CONFIRMED]** |
| FR-AV-04 | MVP | Held seats shall be released when payment fails, is cancelled, or the payment window expires. **[ASSUMPTION — OQ-09]** |
| FR-AV-05 | MVP | The system shall reject a booking request for more seats than remain available. **[CONFIRMED]** |
| FR-AV-06 | MVP | Availability shown in search shall be refreshed at booking time; the booking action re-validates availability rather than trusting the earlier search result. **[ASSUMPTION]** |
| FR-AV-07 | MVP | **Seat numbering:** either seats are auto-assigned at confirmation or the passenger chooses from a seat map. **[OPEN QUESTION — OQ-12]** — MVP default assumption: quantity-based booking, seat numbers assigned automatically at confirmation. |
| FR-AV-08 | Phase 2 | Interactive seat-map selection with visual availability. |
| FR-SE/AV-09 | Future | Waiting list, RAC, and quota (ladies/senior/physically challenged) allocation. |

## 9. Ticket Booking

| ID | Priority | Requirement |
|---|---|---|
| FR-BK-01 | MVP | An authenticated passenger shall be able to create a booking for a schedule, date, class, and seat quantity. **[CONFIRMED]** |
| FR-BK-02 | MVP | A booking shall be created in **pending payment** state; it is not a ticket until payment succeeds. **[CONFIRMED — BR-05]** |
| FR-BK-03 | MVP | The system shall generate a unique booking reference (PNR) at creation. **[CONFIRMED]** |
| FR-BK-04 | MVP | The system shall capture traveller information for each seat in the booking (see §10). **[CONFIRMED]** |
| FR-BK-05 | MVP | The system shall hold the booking open for a defined payment window; on expiry the booking becomes **expired** and seats are released. **[ASSUMPTION — window length is OQ-09]** |
| FR-BK-06 | MVP | The system shall compute and display the total fare (sum of class fares × quantity) before payment. **[ASSUMPTION]** |
| FR-BK-07 | MVP | A passenger shall be able to abandon a pending booking (cancel before paying) without penalty. **[ASSUMPTION]** |
| FR-BK-08 | MVP | The system shall support a maximum number of seats per booking. **[OPEN QUESTION — OQ-20]**; assumption: 6. |
| FR-BK-09 | MVP | The system shall prevent double submission of the same booking (idempotent creation/checkout). **[ASSUMPTION]** |
| FR-BK-10 | MVP | A passenger shall be able to view the full detail of any of their own bookings. **[CONFIRMED]** |
| FR-BK-11 | MVP | **Bookings on behalf of others:** whether an Operator/Admin may create a booking for a passenger, and who pays in that case. **[OPEN QUESTION — OQ-07]** |
| FR-BK-12 | Phase 2 | Partial cancellation (cancel individual passengers within a booking) and name correction before departure. |
| FR-BK-13 | Future | Round-trip and multi-segment bookings in a single transaction. |

## 10. Passenger (Traveller) Information

| ID | Priority | Requirement |
|---|---|---|
| FR-PI-01 | MVP | For each seat the system shall capture: full name, age, and gender. **[ASSUMPTION]** |
| FR-PI-02 | MVP | The system shall capture a contact phone and email for the booking (the booking passenger's). **[ASSUMPTION]** |
| FR-PI-03 | MVP | The system shall validate required traveller fields before the booking can proceed to payment. **[ASSUMPTION]** |
| FR-PI-04 | MVP | Traveller details shall be printed on the ticket and used for verification. **[CONFIRMED]** |
| FR-PI-05 | MVP | Traveller details on a confirmed ticket shall be immutable in MVP. **[ASSUMPTION — OQ-13]** |
| FR-PI-06 | MVP | Traveller data shall be visible only to the booking owner and to Operator/Admin roles. **[ASSUMPTION]** |
| FR-PI-07 | Phase 2 | Controlled traveller-name correction before departure, with audit trail. |
| FR-PI-08 | Future | Government ID capture/verification at booking or boarding. **[OPEN QUESTION — OQ-08]** |

## 11. SSLCommerz Payment Integration

| ID | Priority | Requirement |
|---|---|---|
| FR-PY-01 | MVP | For a pending booking the system shall initiate a payment session with SSLCommerz and redirect the passenger to the SSLCommerz hosted page. **[CONFIRMED]** |
| FR-PY-02 | MVP | The system shall send the correct order ID, amount, currency, success/failure/cancel URLs, and customer info in the init call. **[ASSUMPTION]** |
| FR-PY-03 | MVP | The system shall handle SSLCommerz **IPN (server-to-server)** notification as the authoritative trigger for payment status. **[ASSUMPTION — OQ-10]** |
| FR-PY-04 | MVP | The system shall **independently verify** the transaction with SSLCommerz (query/validate API) before treating payment as successful; client-side redirect parameters alone shall never confirm a booking. **[CONFIRMED — BR-06]** |
| FR-PY-05 | MVP | The system shall tolerate duplicate, out-of-order, and repeated callbacks idempotently: processing the same notification twice must not change the outcome. **[ASSUMPTION]** |
| FR-PY-06 | MVP | The system shall record for each payment attempt: SSLCommerz transaction ID, status, amount, and timestamp. **[ASSUMPTION]** |
| FR-PY-07 | MVP | The system shall never collect, transmit, or store card numbers, CVV, or cardholder secrets. **[CONFIRMED — SSLCommerz hosted page]** |
| FR-PY-08 | MVP | On payment **failure** the booking shall remain pending (retry allowed) until the payment window expires; the user shall see a clear failure message. **[CONFIRMED — BR-07]** |
| FR-PY-09 | MVP | On payment **cancellation by the user** at the gateway, the user returns to the system with the booking still pending. **[ASSUMPTION]** |
| FR-PY-10 | MVP | On payment **pending** (e.g. instrument/network delay reported by the gateway) the booking shall stay pending and must not be confirmed until verification succeeds. **[CONFIRMED — BR-08]** |
| FR-PY-11 | MVP | The system shall detect amount/currency mismatch between the booking and the verified transaction and reject the match. **[ASSUMPTION]** |
| FR-PY-12 | MVP | Payment credentials (store ID, password, key) shall be held in server configuration, never in the client bundle. **[ASSUMPTION]** |
| FR-PY-13 | Phase 2 | Retry-payment entry point from the booking detail page for still-pending bookings. |
| FR-PY-14 | Future | Additional payment methods (card alternatives, mobile wallets, EMI). |

## 12. Booking Confirmation

| ID | Priority | Requirement |
|---|---|---|
| FR-CF-01 | MVP | A booking shall become **confirmed** only when SSLCommerz payment is verified as successful. **[CONFIRMED — BR-05]** |
| FR-CF-02 | MVP | Confirmation shall be idempotent: repeated success callbacks for the same transaction must not create duplicate confirmations or duplicate tickets. **[ASSUMPTION]** |
| FR-CF-03 | MVP | The system shall show a confirmation page containing the booking reference immediately after successful payment. **[CONFIRMED]** |
| FR-CF-04 | MVP | **Manual approval step:** whether an Operator/Admin must approve a paid booking before it is confirmed. **[OPEN QUESTION — OQ-10a]** — MVP assumption: no manual approval; verification alone confirms. |
| FR-CF-05 | MVP | The system shall notify the passenger of confirmation (email/SMS). **[OPEN QUESTION — OQ-16]**; MVP assumption: email if a provider exists, otherwise in-app only. |
| FR-CF-06 | MVP | Confirmation shall atomically finalise the seat reservation (convert hold into confirmed consumption). **[ASSUMPTION]** |

## 13. Ticket Generation

| ID | Priority | Requirement |
|---|---|---|
| FR-TK-01 | MVP | The system shall generate a ticket for every confirmed booking containing: booking reference, passenger name, train name/number, date, origin/destination, departure/arrival times, class, seat number(s), traveller names, fare paid, and booking status. **[CONFIRMED]** |
| FR-TK-02 | MVP | The ticket shall be viewable in the browser and printable (print-optimised layout). **[ASSUMPTION]** |
| FR-TK-03 | MVP | Tickets shall be retrievable by the booking owner at any time while the booking exists. **[CONFIRMED]** |
| FR-TK-04 | MVP | A cancelled booking's ticket shall display **CANCELLED** and be unusable for travel. **[ASSUMPTION]** |
| FR-TK-05 | Phase 2 | Downloadable PDF ticket. |
| FR-TK-06 | Phase 2 | QR/barcode on the ticket for boarding validation. |
| FR-TK-07 | Future | Delivery of the ticket via SMS/mobile wallet pass. |

## 14. Booking History

| ID | Priority | Requirement |
|---|---|---|
| FR-BH-01 | MVP | A passenger shall see a chronological list of their own bookings with status, date, route, amount, and booking reference. **[CONFIRMED]** |
| FR-BH-02 | MVP | The list shall be filterable by status and by date range. **[ASSUMPTION]** |
| FR-BH-03 | MVP | Selecting an entry shall open the full booking detail and ticket. **[CONFIRMED]** |
| FR-BH-04 | MVP | An Admin shall see all bookings; an Operator shall see bookings within their scope. **[CONFIRMED — scope per OQ-02]** |
| FR-BH-05 | MVP | The system shall preserve history for cancelled and expired bookings. **[ASSUMPTION]** |
| FR-BH-06 | Phase 2 | Export of booking lists to CSV for Admin/Operator. |
| FR-BH-07 | Future | Advanced reporting (occupancy, revenue by route/train, cancellation rates). |

## 15. Ticket Cancellation

| ID | Priority | Requirement |
|---|---|---|
| FR-CN-01 | MVP | A passenger shall be able to cancel their own **confirmed** booking before the cancellation deadline. **[CONFIRMED]** |
| FR-CN-02 | MVP | The system shall compute the cancellation fee and refundable amount from the applicable policy at cancellation time. **[CONFIRMED — policy values are OQ-09a]** |
| FR-CN-03 | MVP | Cancellation shall release the reserved seats back to availability immediately. **[CONFIRMED]** |
| FR-CN-04 | MVP | The system shall record who cancelled, when, and the reason (system, user, admin). **[ASSUMPTION]** |
| FR-CN-05 | MVP | Cancellation shall be blocked after the deadline and after departure, with a clear message. **[ASSUMPTION — OQ-09a]** |
| FR-CN-06 | MVP | A passenger shall be able to cancel (abandon) a **pending** booking without penalty. **[ASSUMPTION]** |
| FR-CN-07 | MVP | An Admin shall be able to cancel any booking (support action). Operator authority: **[OPEN QUESTION — OQ-11]** |
| FR-CN-08 | MVP | Cancellation granularity: whole booking vs. individual passengers. **[OPEN QUESTION — OQ-21]**; MVP assumption: whole booking only. |
| FR-CN-09 | MVP | The cancelled state shall be final and shall not be reversible in MVP. **[ASSUMPTION]** |
| FR-CN-10 | Phase 2 | Partial (per-passenger) cancellation and self-service name correction. |
| FR-CN-11 | Future | Automated no-show handling after departure. |

## 16. Refund Management

| ID | Priority | Requirement |
|---|---|---|
| FR-RF-01 | MVP | The system shall create a refund record for every cancellation with amount, reason, and status. **[CONFIRMED]** |
| FR-RF-02 | MVP | The system shall support refund statuses: **requested → approved → processing → completed / failed** (exact set may be simplified — **[ASSUMPTION]**). |
| FR-RF-03 | MVP | Refunds shall be executed against the original SSLCommerz transaction where the gateway supports it, or processed manually by an Admin with the record tracked. **[OPEN QUESTION — OQ-10]** |
| FR-RF-04 | MVP | An Admin shall be able to approve/process pending refunds from the dashboard. **[ASSUMPTION]** |
| FR-RF-05 | MVP | The refund amount shall never exceed the amount actually paid for the booking. **[ASSUMPTION]** |
| FR-RF-06 | MVP | The passenger shall be able to see refund status and amount for their cancelled booking. **[CONFIRMED]** |
| FR-RF-07 | MVP | A failed refund shall remain visible as an exception requiring manual resolution. **[ASSUMPTION]** |
| FR-RF-08 | Phase 2 | Fully automatic refund execution on cancellation. |
| FR-RF-09 | Future | Wallet credit / instant refund alternatives. |

## 17. Operator Management

| ID | Priority | Requirement |
|---|---|---|
| FR-OM-01 | MVP | An Admin shall be able to create an Operator account with name, email, password, and role. **[CONFIRMED]** |
| FR-OM-02 | MVP | An Admin shall be able to edit, deactivate, and reactivate Operator accounts. **[ASSUMPTION]** |
| FR-OM-03 | MVP | An Admin shall be able to assign a scope (trains/routes) to an Operator if OQ-02 = Option A. **[OPEN QUESTION — OQ-02]** |
| FR-OM-04 | MVP | Operator accounts shall not be able to self-register. **[CONFIRMED]** |
| FR-OM-05 | MVP | An Admin shall be able to view the list of Operators and their activity. **[ASSUMPTION]** |
| FR-OM-06 | Phase 2 | Per-operator performance views and scoped reporting. |
| FR-OM-07 | Future | Operator self-service onboarding and contract/SLA management. |

## 18. Admin Dashboard

| ID | Priority | Requirement |
|---|---|---|
| FR-DB-01 | MVP | The dashboard shall show key metrics for a selected day/period: total bookings, confirmed bookings, revenue collected, cancellations, and refunds pending. **[CONFIRMED]** |
| FR-DB-02 | MVP | The dashboard shall show the current status distribution of bookings (pending, confirmed, cancelled, expired). **[ASSUMPTION]** |
| FR-DB-03 | MVP | The dashboard shall list recent bookings with quick access to detail. **[ASSUMPTION]** |
| FR-DB-04 | MVP | The dashboard shall surface exceptions requiring action: pending refunds, failed payments, expired bookings. **[ASSUMPTION]** |
| FR-DB-05 | MVP | Metrics shall be filterable by date range. **[ASSUMPTION]** |
| FR-DB-06 | Phase 2 | Charts (bookings/revenue trend, occupancy by train), CSV export. |
| FR-DB-07 | Future | Custom report builder, scheduled report delivery. |

## 19. Notifications (cross-cutting)

| ID | Priority | Requirement |
|---|---|---|
| FR-NT-01 | MVP | The system shall inform the user in-app of every material state change (payment result, confirmation, cancellation, refund). **[CONFIRMED]** |
| FR-NT-02 | MVP | Email/SMS notifications for booking confirmation, cancellation, and refund. **[OPEN QUESTION — OQ-16]** |
| FR-NT-03 | Phase 2 | Payment-window expiry reminder before a pending booking expires. |
| FR-NT-04 | Future | Marketing/ promotional messaging (explicit opt-in only). |

---

## 20. Priority summary

| Area | MVP count | Phase 2 | Future | Blocked by |
|---|---|---|---|---|
| Authentication | 7 | 2 | 1 | OQ-15 |
| Passenger management | 4 | 1 | 1 | OQ-17, OQ-18 |
| Trains | 5 | 1 | 1 | OQ-02 |
| Stations | 5 | 1 | 1 | OQ-03 |
| Schedules | 7 | 1 | 2 | **OQ-04 (critical)** |
| Search | 7 | 1 | 1 | OQ-14 |
| Seat availability | 7 | 1 | 1 | **OQ-12** |
| Booking | 10 | 1 | 2 | **OQ-07, OQ-09** |
| Traveller info | 6 | 1 | 1 | OQ-08, OQ-13 |
| Payment | 12 | 1 | 1 | **OQ-10** |
| Confirmation | 5 | 0 | 0 | OQ-10a, OQ-16 |
| Ticket | 4 | 2 | 1 | — |
| History | 5 | 1 | 1 | OQ-02 |
| Cancellation | 9 | 1 | 1 | OQ-09a, OQ-11, OQ-21 |
| Refunds | 7 | 1 | 1 | **OQ-10, OQ-11** |
| Operator mgmt | 5 | 1 | 1 | OQ-02 |
| Dashboard | 5 | 1 | 1 | — |
| Notifications | 2 | 1 | 1 | OQ-16 |

**Critical-path blockers for MVP design:** OQ-02 (operator scope), OQ-04 (intermediate stops), OQ-07 (booking on behalf), OQ-09 (payment window), OQ-10 (payment confirmation & refunds), OQ-12 (seat numbering).

---

*End of REQ-03. Next: `non-functional-requirements.md`.*
