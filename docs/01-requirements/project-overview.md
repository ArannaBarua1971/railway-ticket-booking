# Project Overview — Railway Booking System

| Field | Value |
|---|---|
| Document ID | REQ-01 |
| Version | 0.1 |
| Status | Draft — for stakeholder review |
| Date | 2026-12-13 |
| Author | Business Analysis / Requirements Engineering |
| Related documents | [02 — User Roles and Permissions](./user-roles-and-permissions.md), [03 — Functional Requirements](./functional-requirements.md), [04 — Non-Functional Requirements](./non-functional-requirements.md), [05 — Business Rules](./business-rules.md), [06 — Use Cases](./use-cases.md), [07 — Acceptance Criteria](./acceptance-criteria.md) |

---

## 1. Purpose

This document establishes the business requirements for a **Railway Booking System**: a web platform where passengers search for trains, reserve seats, purchase tickets online through **SSLCommerz**, and manage their bookings.

It is the first artifact of the development lifecycle. No application code, database schemas, or API designs are produced at this stage. The document set is intended to be implementation-ready for the next phase (solution design).

## 2. Source of Information and Document Status

> **Important:** The project repository (`D:\backend\bus-ticket`) contained **no existing documentation or code** at the time of writing (2026-12-13). Everything in this specification is therefore derived from the project brief alone.

Consequently, each requirement in this document set carries one of three markers:

| Marker | Meaning |
|---|---|
| **[CONFIRMED]** | Stated explicitly in the project brief. |
| **[ASSUMPTION]** | Not stated in the brief; a reasonable interpretation chosen to keep the specification usable. **Must be confirmed before design.** |
| **[OPEN QUESTION]** | Genuinely unknown. Options are listed in `business-rules.md`. Development of the affected feature is blocked until answered. |

Nothing marked **[ASSUMPTION]** or **[OPEN QUESTION]** should be treated as agreed scope.

### 2.1 Discrepancy noted in the brief

The working directory is named **`bus-ticket`**, while the brief describes a **railway** booking system. These are different domains (buses have fixed seat rows and no route stop complexity; trains have coaches, classes, quotas, and intermediate stops).

- **[OPEN QUESTION — OQ-01]:** Is this project a railway (train) system, a bus system, or a shared platform serving both? All documents in this set assume **railways/trains**, per the explicit wording of the brief. If the answer is "buses", sections on train classes, intermediate stops, and seat maps require revision.

## 3. Business Context and Goals

### 3.1 Problem

Ticketing for rail travel is typically handled at counters with limited visibility into availability, no ability to plan ahead, and manual handling of cancellations and refunds. Passengers cannot reliably know whether a seat is available before travelling to a station.

### 3.2 Business goals

| ID | Goal | How the system contributes |
|---|---|---|
| G1 | Sell tickets online, 24/7 | Self-service search → booking → payment flow |
| G2 | Reduce counter workload | Passengers self-serve; staff handle exceptions only |
| G3 | Guarantee no overselling of seats | Enforced seat-availability rules at booking time |
| G4 | Make payment collection reliable and auditable | Server-verified SSLCommerz transactions with a complete status trail |
| G5 | Give operations staff control over inventory | Operator/Admin management of trains, stations, schedules |
| G6 | Provide management visibility | Admin dashboard with booking, revenue, and cancellation metrics |

### 3.3 Success indicators (proposed — **[ASSUMPTION]**, for confirmation)

- ≥ 90% of bookings completed without support intervention.
- Zero confirmed incidents of double booking.
- 100% of successful payments matched to a confirmed booking (and vice versa).
- Search response time within the targets defined in `non-functional-requirements.md`.

## 4. Scope

### 4.1 In scope — MVP

- Passenger registration, login, and profile management.
- Train, station, and schedule management (Admin / Operator).
- Train search by origin, destination, and date.
- Seat availability display and enforcement.
- Ticket booking with traveller information.
- SSLCommerz payment (initiation, callback, verification).
- Booking confirmation, ticket view/print.
- Booking history.
- Ticket cancellation and refund processing.
- Operator account management.
- Admin dashboard.

### 4.2 Out of scope — future releases

Listed in `functional-requirements.md` as **Phase 2** or **Future**. Summary:

- Interactive seat-map selection, waiting lists / RAC, and quotas.
- Multi-language (Bangla) UI, mobile applications, offline/counter ticketing.
- Loyalty programs, corporate/bulk accounts, travel insurance.
- Live train tracking, platform information, station navigation.
- Business intelligence beyond the MVP dashboard.
- Integration with national ID / KYC verification services.

### 4.3 Explicit non-goals

- No code, schema, or API design in this document set.
- No enterprise features that the brief does not require (e.g., multi-region deployment, complex workflow engines, event sourcing).

## 5. Stakeholders

| Stakeholder | Interest |
|---|---|
| Passengers | Fast search, trustworthy availability, simple payment, easy cancellation |
| Operators | Correct and timely management of their trains and schedules |
| Admin / system owner | Control, oversight, revenue accuracy, security |
| Development team | Clear, testable, unambiguous requirements |
| Payment partner (SSLCommerz) | Correct implementation of init/callback/verify flows |
| Support staff | Ability to resolve failed payments, cancellations, and refunds |

## 6. Technology Stack

| Layer | Technology | Notes and constraints implied |
|---|---|---|
| Frontend | **Next.js** | Server-side rendering for search pages (SEO + first-load performance); React ecosystem |
| UI | **Shadcn UI** | Accessible, composable components; keeps UI consistent without a heavy design system |
| Backend | **Node.js + Express.js** | REST API; JSON; stateless authentication |
| Database | **MongoDB + Mongoose** | Document model; requires explicit transactional/atomic handling for seat inventory (see NFR-DC) |
| Payment | **SSLCommerz** | Hosted payment page; initiates via API, notifies via redirect + IPN; **no card data touches our servers** |

**[ASSUMPTION]:** Single currency (BDT) and single locale (English) for MVP. **[OPEN QUESTION — OQ-19]** confirms currency, timezone (Asia/Dhaka assumed), and whether Bangla is required at MVP.

## 7. Solution Summary (happy path)

1. Passenger registers or logs in.
2. Passenger searches by origin, destination, and date.
3. System returns trains with times, classes, fares, and available seats.
4. Passenger selects a train, class, and quantity of seats, and enters traveller details.
5. A booking is created in **pending payment** state; seats are held.
6. Passenger is redirected to SSLCommerz and pays.
7. SSLCommerz notifies the system; the server **verifies** the transaction directly with SSLCommerz.
8. On verified success the booking becomes **confirmed** and a ticket with a booking reference (PNR) is issued.
9. Passenger views/prints the ticket, can review booking history, and may cancel subject to policy.
10. Cancellation releases seats and triggers a refund calculation; refunds are tracked to completion.
11. Operators and Admins maintain trains, stations, and schedules; Admins oversee bookings, refunds, and metrics.

## 8. Constraints

| ID | Constraint |
|---|---|
| C1 | Web-only platform for MVP (responsive desktop + mobile browsers). |
| C2 | Payment must go through SSLCommerz; no card data may be collected or stored by the system. |
| C3 | The system is the single channel of record for seat inventory. |
| C4 | Development team is expected to be small; solutions should match the stated stack, with no unnecessary infrastructure. |
| C5 | Requirements in this document must be confirmed before design; blocked items are tracked in `business-rules.md`. |

## 9. Dependencies

- **SSLCommerz merchant account** with API credentials, IPN URL configured, and refund capability enabled (**[OPEN QUESTION — OQ-10]**).
- **SMTP/email (and optionally SMS) provider** for notifications — provider not specified (**[OPEN QUESTION — OQ-16]**).
- Confirmed answers to all open questions in `business-rules.md`.

## 10. Glossary

| Term | Definition |
|---|---|
| Booking | A reservation request for one or more seats on a specific schedule and date, in a specific class |
| PNR / Booking reference | Unique identifier issued to a booking; used to look up the ticket |
| Schedule | A train running on a route on given days, with departure/arrival times and fares |
| Class | Seat category on a train (e.g., AC, Sleeper, General) — final list is **[OPEN QUESTION — OQ-05]** |
| Seat hold | Temporary reservation of seat inventory while payment is in progress |
| Confirmed booking | A booking whose payment has been verified by the system as successful |
| Expired booking | A pending booking whose payment window elapsed; seats released |
| IPN | Instant Payment Notification — server-to-server callback from SSLCommerz |
| Refund | Return of part or all of the paid fare after cancellation |
| Operator | Role responsible for operational inventory (see **[OPEN QUESTION — OQ-02]** for exact scope) |

---

*End of REQ-01. Next: `user-roles-and-permissions.md`.*
