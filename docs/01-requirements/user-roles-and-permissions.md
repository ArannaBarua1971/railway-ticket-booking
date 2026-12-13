# User Roles and Permissions — Railway Booking System

| Field | Value |
|---|---|
| Document ID | REQ-02 |
| Version | 0.1 |
| Status | Draft — for stakeholder review |
| Date | 2026-12-13 |
| Prerequisite | [REQ-01 — Project Overview](./project-overview.md) |

---

## 1. Overview

The system has three roles: **Passenger**, **Operator**, and **Admin**. Access is role-based: every protected capability is granted explicitly to a role, and all enforcement happens **server-side** (UI hiding is a convenience, never the control).

| Marker | Meaning |
|---|---|
| **[CONFIRMED]** | Explicitly stated in the brief. |
| **[ASSUMPTION]** | Reasonable interpretation; requires confirmation. |
| **[OPEN QUESTION]** | Unknown; see `business-rules.md`. |

---

## 2. Role 1 — Passenger

### 2.1 Definition

**[CONFIRMED]** The end customer who searches for trains, books tickets, and pays for them.

### 2.2 Responsibilities

- Maintain their own account and contact details.
- Search trains and evaluate availability and fares.
- Create bookings and provide accurate traveller information.
- Complete payment through SSLCommerz.
- Keep track of their bookings and tickets.
- Initiate cancellation of their own eligible bookings and monitor refund status.

### 2.3 Permissions

| # | Permission | Notes |
|---|---|---|
| P-01 | Register an account **[CONFIRMED]** | Self-service |
| P-02 | Log in / log out **[CONFIRMED]** | |
| P-03 | Search trains and view schedules/fares/availability **[CONFIRMED]** | Search may also be available pre-login — see OQ-14 |
| P-04 | Create a booking for themselves **[CONFIRMED]** | |
| P-05 | Pay for a booking via SSLCommerz **[CONFIRMED]** | |
| P-06 | View and print their own ticket **[CONFIRMED]** | |
| P-07 | View their own booking history **[CONFIRMED]** | |
| P-08 | Cancel their own confirmed booking, subject to policy **[CONFIRMED]** | Policy in `business-rules.md` |
| P-09 | View the status of their own refund **[CONFIRMED]** | |
| P-10 | View and edit their own profile **[ASSUMPTION]** | Name, contact details, password |

### 2.4 Limitations

- **Own data only.** Strictly no access to other passengers' bookings, tickets, or personal data (server-side ownership check on every read/write — see NFR-SEC).
- **No operational data.** Cannot create, edit, or delete trains, stations, schedules, or fares.
- **No administrative data.** Cannot see system-wide bookings, revenue, dashboards, or user lists.
- **No staff accounts.** Cannot create Operator or Admin accounts.
- **No refund execution.** Can request cancellation only; cannot approve or disburse refunds.
- **No modification of confirmed tickets** (traveller name changes, seat swaps) in MVP — **[OPEN QUESTION — OQ-13]**.

---

## 3. Role 2 — Operator

### 3.1 Definition

**[CONFIRMED]** One of the three roles. **[OPEN QUESTION — OQ-02]:** the brief does not define what an Operator operates. Two candidate interpretations:

| Option | Description | Consequence |
|---|---|---|
| **A. Railway operating company / fleet owner** | Each operator owns a subset of trains and manages only those | Requires scoping all train/schedule/booking queries by operator (multi-tenant-lite) |
| **B. Station or counter staff** | Staff who manage schedules and assist passengers operationally | Single shared inventory; no per-operator scoping |

All Operator requirements below are written so that both options remain viable; the scoping rule is the single biggest design input pending from this role.

### 3.2 Responsibilities **[ASSUMPTION — subject to OQ-02]**

- Maintain the accuracy of the trains, stations, and schedules they are responsible for.
- Ensure seat inventory and fares are correct before the sale window opens.
- Monitor bookings and occupancy for their own services.
- Assist with operational exceptions (payment issues, cancellations) within granted authority.

### 3.3 Permissions

| # | Permission | Notes |
|---|---|---|
| OP-01 | Log in with an assigned account **[CONFIRMED]** | Accounts are provisioned, never self-registered |
| OP-02 | Create / edit / deactivate trains **[ASSUMPTION]** | Scope: all trains (Option B) or own trains (Option A) |
| OP-03 | Create / edit / deactivate stations **[ASSUMPTION]** | Possibly shared/master data — see OQ-03 |
| OP-04 | Create / edit / pause schedules and fares **[ASSUMPTION]** | |
| OP-05 | View bookings and occupancy for services in scope **[ASSUMPTION]** | |
| OP-06 | View an operational dashboard (occupancy, upcoming departures) **[ASSUMPTION]** | |
| OP-07 | Assist with cancellation/refund handling **[OPEN QUESTION — OQ-11]** | Admin-only vs. Operator+Admin is undecided |

### 3.4 Limitations

- **Cannot manage users.** No passenger account creation, editing, or deactivation.
- **Cannot manage staff.** No creation or modification of Operator or Admin accounts.
- **Cannot see the whole system.** No global revenue/reporting access (Admin only).
- **Cannot approve refunds** unless OQ-11 resolves that way.
- **Cannot alter completed financial records.** Bookings and transactions are append-only.
- **Cannot grant or escalate their own permissions.**

---

## 4. Role 3 — Admin

### 4.1 Definition

**[CONFIRMED]** The system owner role with full oversight and configuration authority.

### 4.2 Responsibilities

- Own the user base: passengers, operators, and roles.
- Own system configuration, including payment settings and booking policies.
- Maintain master data (trains, stations, schedules) where not delegated to Operators.
- Oversee all bookings, cancellations, and refunds.
- Provide management reporting through the dashboard.
- Resolve escalated exceptions (failed payments, stuck refunds).

### 4.3 Permissions

| # | Permission | Notes |
|---|---|---|
| AD-01 | Log in with an assigned account **[CONFIRMED]** | Provisioned, never self-registered |
| AD-02 | Full CRUD on trains, stations, schedules, fares **[CONFIRMED]** | Even when Operators manage their own scope |
| AD-03 | View **all** bookings and booking details **[CONFIRMED]** | |
| AD-04 | Create / edit / deactivate Operator and Admin accounts **[CONFIRMED]** | Sole authority for staff accounts |
| AD-05 | View, search, and deactivate passenger accounts **[ASSUMPTION]** | Support function |
| AD-06 | Cancel any booking (support/exception handling) **[ASSUMPTION]** | Requires OQ-11 confirmation for refunds |
| AD-07 | Approve and execute refunds **[ASSUMPTION]** | Subject to OQ-10/OQ-11 |
| AD-08 | Configure business settings: cancellation policy, payment credentials, booking window **[ASSUMPTION]** | |
| AD-09 | View the admin dashboard with system-wide metrics **[CONFIRMED]** | |
| AD-10 | View audit/security logs **[ASSUMPTION]** | Phase 2 if not MVP |

### 4.4 Limitations

- **No card data access.** SSLCommerz hosted page means card details never enter the system; Admin cannot view them.
- **No destructive deletion of financial history.** Bookings, payments, and refunds are deactivated/closed, never hard-deleted.
- **Actions are audited.** Privileged actions are logged (NFR-SEC).

---

## 5. Permission Matrix

Legend: **✓** full access · **◐** scoped or conditional · **✗** no access

| Capability | Passenger | Operator | Admin |
|---|---|---|---|
| Register (self-service) | ✓ | ✗ | ✗ |
| Log in | ✓ | ✓ | ✓ |
| Search trains / view availability | ✓ | ✓ | ✓ |
| Create booking for self | ✓ | ✓ (if allowed — **OQ-07**) | ✓ (if allowed — **OQ-07**) |
| Create booking for someone else | ✗ | **OQ-07** | **OQ-07** |
| Pay via SSLCommerz | ✓ | ✓ | ✓ |
| View own ticket / history | ✓ | ✓ | ✓ |
| View all bookings | ✗ | ◐ (own scope) | ✓ |
| Cancel own booking | ✓ | ✓ | ✓ |
| Cancel any booking | ✗ | **OQ-11** | ✓ |
| Approve/execute refund | ✗ | **OQ-11** | ✓ |
| Manage trains | ✗ | ◐ (scope per OQ-02) | ✓ |
| Manage stations | ✗ | ◐ (**OQ-03**) | ✓ |
| Manage schedules / fares | ✗ | ◐ (scope per OQ-02) | ✓ |
| Manage passengers | ✗ | ✗ | ✓ |
| Manage operators / admins | ✗ | ✗ | ✓ |
| Configure policies & payment settings | ✗ | ✗ | ✓ |
| View dashboard | ✗ | ◐ (operational) | ✓ (system-wide) |

---

## 6. Authentication and Session Rules (applies to all roles)

| ID | Requirement | Priority |
|---|---|---|
| AUTH-01 | Passengers self-register; **Operator and Admin accounts are created only by an Admin** | MVP |
| AUTH-02 | Credentials verified server-side; passwords stored as salted hashes (never plaintext, never reversible) | MVP |
| AUTH-03 | Authenticated session/token with inactivity and absolute expiry | MVP |
| AUTH-04 | Logout invalidates the session server-side | MVP |
| AUTH-05 | Every protected endpoint re-validates role **and** resource ownership server-side | MVP |
| AUTH-06 | Failed-login throttling / temporary lockout | Phase 2 (see NFR-SEC) |
| AUTH-07 | Password self-reset via email | Phase 2 |
| AUTH-08 | Multi-factor authentication for Operator/Admin | Future |
| AUTH-09 | Role changes take effect on the user's next request | MVP |

> **Multi-role accounts:** **[ASSUMPTION]** a single account holds exactly one role. **[OPEN QUESTION — OQ-15]:** may one person hold both Operator and Admin roles (one account, multiple roles, or separate accounts)?

---

## 7. Role Assignment and Lifecycle

| Stage | Rule |
|---|---|
| Provisioning | Passenger: self-registration. Operator/Admin: Admin creates the account with an explicit role. |
| Modification | Only an Admin changes a role, resets a password, or deactivates an account. |
| Deactivation | Deactivated accounts cannot log in; existing bookings and history remain intact and readable by the user where applicable (**[ASSUMPTION]**: deactivation blocks login but does not cancel bookings — **OQ-17**). |
| Revocation | Role removal applies immediately to subsequent requests. |

---

## 8. Open questions tied to this document

| ID | Question | Affects |
|---|---|---|
| OQ-02 | What exactly does an Operator operate? Single shared inventory vs. per-operator trains | Whole Operator role, data scoping |
| OQ-03 | Who owns station master data — Admin only, or Operators too? | OP-03 |
| OQ-07 | Can Operators/Admins book on behalf of passengers? | Booking flow, payment responsibility |
| OQ-11 | Who may cancel arbitrary bookings and approve refunds? | AD-06/07, OP-07 |
| OQ-13 | May confirmed ticket details be modified? | Passenger permissions |
| OQ-15 | May one account carry more than one role? | Authentication model |
| OQ-17 | What happens to bookings when an account is deactivated? | Account lifecycle |

Full list and options: [`business-rules.md` §6](./business-rules.md).

---

*End of REQ-02. Next: `functional-requirements.md`.*
