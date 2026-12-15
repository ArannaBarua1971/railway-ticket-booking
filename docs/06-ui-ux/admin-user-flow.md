# Admin User Flows — Railway Booking System

| Field | Value |
|---|---|
| Document ID | UIUX-04 |
| Version | 0.1 |
| Status | Draft — for design review |
| Date | 2026-12-15 |
| Sources | [REQ-06 use-cases](../01-requirements/use-cases.md) (UC-A01…A08) · [REQ-02 §4 AD-01…10](../01-requirements/user-roles-and-permissions.md) · [API-05](../05-api/admin-apis.md), [API-07](../05-api/error-handling.md) · [UIUX-01](./design-overview.md) |
| Companions | [UIUX-02 passenger flows](./passenger-user-flow.md) · [UIUX-03 operator flows](./operator-user-flow.md) · [UIUX-05 page specs](./page-specifications.md) |

> Paths relative to `/api/v1`. Admin is the only role that mutates money-adjacent state (refund approve/process) and staff accounts — every action below is audit-logged server-side (NFR-SEC-10); no audit viewer exists in MVP (**[GATED — AD-10]**).

---

## 1. Admin dashboard and exception queues (UC-A01, UC-A08, FR-DB-01…05)

```mermaid
flowchart TD
    A["P-20 /admin — GET /admin/dashboard?from&to<br/>(default last 30 days)"] --> B{Result}
    B -->|"200"| C["KPI strip: bookings, confirmed, revenue BDT,<br/>cancellations, refundsPending<br/>+ statusDistribution (9 statuses) + recent 10"]
    B -->|"400 VALIDATION_ERROR"| D["Range invalid (from>to or >366d) - field error"]
    B -->|"401 SESSION_EXPIRED"| E["→ /login?next=/admin"]
    C --> F["GET /admin/dashboard/exceptions"]
    F --> G["Queue cards with exact counts:<br/>paymentMismatches · pendingReported ·<br/>failedRefunds · pendingRefunds · stalePendingBookings"]
    G --> H{Queue item click}
    H -->|"paymentMismatches / pendingReported"| I["P-22 /admin/payments (pre-filtered)"]
    H -->|"failedRefunds / pendingRefunds"| J["P-23 /admin/refunds (pre-filtered)"]
    H -->|"stalePendingBookings"| K["P-21 /admin/bookings (status=pending_payment)"]
    I --> L["Flow §4 payment exception resolution"]
    J --> M["Flow §5 refund lifecycle"]
    K --> N["Flow §6 support cancellation"]
    C --> O["Change date range → re-query;<br/>empty range → 'No activity in this period'"]
```

| Step | Rule |
|---|---|
| No charts | `statusDistribution` renders as a **labelled count list/badges** — charts are Phase 2 (FR-DB-06, UIUX-01 §1.2) |
| Counts are exact | Queue `items` capped at 10; the card count is the truth and links paginate via the dedicated endpoints (API-05 §7.2) |
| Revenue | Server-computed Σ validated payments — never re-aggregated client-side (D1) |

---

## 2. Admin train management — *(primary admin flow; UC-O02, FR-TR-01…05)*

```mermaid
flowchart TD
    A["P-26 /admin/trains<br/>GET /trains?status&q&operatorId&page"] --> B{Result}
    B -->|"200 rows + meta"| C["Table: number, name, status badge,<br/>operator (if OQ-02A), schedules count?"]
    B -->|"200 data: []"| D["Empty: 'No trains yet - create the first one'"]
    B -->|"403 FORBIDDEN"| E["Not-authorised view"]
    C --> F{"User action"}
    F -->|"Search / filter"| G["Re-query, page→1, row skeletons"]
    F -->|"New train"| H["Create dialog: number*, name*, description?<br/>(operatorId only if OQ-02A)"]
    H --> I["POST /trains"]
    I --> J{Result}
    J -->|"201"| K["Toast 'Train 701 created' + row appears"]
    J -->|"409 TRAIN_NUMBER_TAKEN"| L["Field error on number, input preserved"]
    J -->|"400 VALIDATION_ERROR details[]"| L
    J -->|"429 RATE_LIMITED"| M["Retry-After message"]
    F -->|"Row → edit"| N["Edit dialog (same fields, partial) → PATCH /trains/{id}"]
    N --> J
    F -->|"Deactivate"| O{"Referenced by schedules/bookings?"}
    O -->|"Yes"| P["Confirm: 'Deactivate stops new bookings.<br/>Existing tickets and history stay valid.' (FR-TR-04)"]
    O -->|"No"| P
    P -->|"Confirm"| Q["PATCH status: inactive<br/>→ badge flips; NO delete option offered anywhere"]
    P -->|"Cancel"| R["No change"]
    Q --> S["Downstream: schedules for this train<br/>stop selling on matching dates (FR-SC-06 search)"]
```

| Step | Rule |
|---|---|
| No delete | There is no DELETE endpoint (API-05 §3.2) — UI never shows a delete button; if a `REFERENCED_RESOURCE` 409 ever arrives, message is "Deactivate instead" |
| Uniqueness | `number` unique (FR-TR-05) — 409 maps to the number field only |
| Scope | Operator sees the identical page pre-scoped (UIUX-03 §4); Admin sees all + optional `operatorId` filter when OQ-02A applies |
| Audit | Create/edit/deactivate → `train.*` audit entries (NFR-SEC-10) — invisible in MVP UI (AD-10 gated) |
| Cascade honesty | Deactivating a train does **not** cascade-pause schedules in the contract — the dialog states only what the API guarantees |

### 2.1 Schedule management (UC-O04, FR-SC-01…07) — same pattern on P-28

```mermaid
flowchart TD
    A["P-28 /schedules — GET /schedules?trainId&origin&destination&status&date"] --> B{"Create"}
    B --> C["Form: train*, origin*, destination*, operatingDays[],<br/>departureTime*, arrivalTime*, classes[]* (code,name,capacity,fare),<br/>stops[] only if OQ-04"]
    C --> D["POST /schedules"]
    D --> E{Result}
    E -->|"201"| F["Active → immediately searchable for matching dates"]
    E -->|"400 details[]"| G["Field errors: origin=destination (FR-SC-05),<br/>arrival<=departure, bad fare/capacity, unknown class"]
    E -->|"409 DUPLICATE_SCHEDULE"| H["Conflict on train+route+departure"]
    A --> I{"Row actions"}
    I -->|"Pause"| J["Confirm: 'No new bookings; existing bookings intact'<br/>→ POST /schedules/{id}/pause"]
    I -->|"Resume"| K["POST /schedules/{id}/resume"]
    I -->|"Edit"| L["PATCH — permanent banner: 'Applies to future dates.<br/>Sold tickets keep their snapshot' (FR-SC-03, DB-02 §4)"]
    J --> M["Badge: active → paused → archived<br/>archived set by system when referenced (no DELETE)"]
```

Station management (UC-A04-adjacent, P-27) follows the identical create/edit/deactivate pattern (`POST/PATCH /stations`, `STATION_CODE_TAKEN` 409, `REFERENCED_RESOURCE` on referenced stations — FR-ST-03).

---

## 3. Staff provisioning (UC-A03, FR-AU-02, FR-OM-01…05)

```mermaid
flowchart TD
    A["P-25 /admin/staff — GET /admin/users?role=operator,admin"] --> B{"Create staff"}
    B --> C["Dialog: name*, email*, phone*, password*,<br/>role* (operator | admin),<br/>scope assignment only if OQ-02=A"]
    C --> D["POST /admin/users"]
    D --> E{Result}
    E -->|"201"| F["Row appears; toast 'Staff account created'<br/>(no self-service registration exists for staff)"]
    E -->|"409 EMAIL_TAKEN / PHONE_TAKEN"| G["Field error, input preserved"]
    E -->|"400 VALIDATION_ERROR"| G
    A --> H{"Row actions"}
    H -->|"Edit role"| I["Confirm dialog: 'Role change takes effect<br/>on next request' → PATCH /admin/users/{id}"]
    H -->|"Deactivate"| J["Confirm: 'Login blocked, history preserved' (FR-PM-04)<br/>→ PATCH status"]
    H -->|"Reactivate"| K["PATCH status: active"]
    H -->|"Reset password"| L["Dialog: temporary password →<br/>POST /admin/users/{id}/password"]
    I --> M{Guards}
    J --> M
    M -->|"Last-admin guard"| N["409 — 'At least one Admin must remain'<br/>button disabled for the final active admin"]
    M -->|"Self-deactivation"| O["Refused (or second-admin confirmation)<br/>[ASSUMPTION — UC-A03 3a]"]
```

| Step | Rule |
|---|---|
| Sole authority | Staff creation/role change is Admin-only (AD-04) — the page is absent from operator/passenger nav; a direct URL 403s server-side |
| Password | Show once, copyable, never retrievable later; no password in list responses (NFR-SEC-14) |
| Scope field | `operatorId` assignment renders only under OQ-02A **[OPEN QUESTION]** |

### 3.1 Passenger account management (UC-A02, FR-PM-03/04) — P-24

`GET /admin/users?role=passenger&q` → search (name/email/phone) → row → detail (profile + booking summary) → actions: reset password (same dialog), deactivate/reactivate (confirm; login blocked, history preserved per **OQ-17** — MVP treats deactivate as login-block **[ASSUMPTION]**). No deletion (FR-PM-04: deactivation over deletion).

---

## 4. Payment exception resolution (UC-A08, FR-PY-04/06, FR-DB-04)

```mermaid
flowchart TD
    A["P-22 /admin/payments<br/>GET /admin/payments?status&createdFrom/To&bookingRef&q"] --> B["Rows: paymentRef, bookingRef, attempt,<br/>amount, status, validation result?, mismatchReason?"]
    A2["Queue entry: paymentMismatches / pendingReported"] -.-> A
    B --> C["Row → detail GET /admin/payments/{paymentRef}<br/>+ booking context (gateway internals valId/bankTranId<br/>visible HERE only — NFR-SEC-14)"]
    C --> D{"Action"}
    D -->|"Stuck / mismatch"| E["POST /admin/payments/{paymentRef}/revalidate"]
    E --> F{Result}
    F -->|"200 verified success"| G["Booking → confirmed exactly once (FR-PY-04)<br/>ticket issued; passenger gets booking_confirmed"]
    F -->|"200 verified failure"| H["Booking stays pending; queue item clears<br/>or moves to failed"]
    F -->|"502 gateway unreachable"| I["'Gateway unreachable - try again'<br/>NO state change (BR-A-06)"]
    F -->|"409 INVALID_STATE"| J["Re-read: already resolved elsewhere"]
    G --> K["Audit: payment.revalidated, actor + before/after"]
    H --> K
```

| Step | Rule |
|---|---|
| Never edit money | No endpoint edits payment amounts/status directly (NFR-DC-08) — only `revalidate` (server-side gateway truth) |
| Late payment | Success-after-expiry handling depends on **OQ-10** — MVP shows the exception in queue and does **not** auto-confirm **[OPEN QUESTION]** |
| No auto-resolve | Reconciliation (OQ-24) is gated; matching is manual in MVP |

---

## 5. Refund lifecycle (UC-A07, FR-RF-01…07)

```mermaid
flowchart TD
    A["P-23 /admin/refunds<br/>GET /admin/refunds?status&page"] --> B["Queue: refundRef, bookingRef, amount,<br/>status badge, failureReason?"]
    B --> C["Row → detail GET /admin/refunds/{refundRef}<br/>booking + payment + policy snapshot + computed amount"]
    C --> D{State}
    D -->|"requested"| E["Review: amount <= amount paid guaranteed by system"]
    E --> F["POST /admin/refunds/{refundRef}/approve"]
    F --> G{Result}
    G -->|"200 → approved"| H["POST /admin/refunds/{refundRef}/process<br/>(execution mode per OQ-10)"]
    G -->|"409 INVALID_STATE"| I["Already acted - re-read, badge updated"]
    H --> J{Gateway result}
    J -->|"success"| K["processing → completed<br/>notification refund_updated → passenger P-12"]
    J -->|"failure"| L["failed + failureReason → stays in queue"]
    L --> M["POST /admin/refunds/{refundRef}/retry<br/>→ back to processing"]
    D -->|"approved / processing"| H
    D -->|"completed"| N["Read-only; link to booking detail"]
```

| Step | Rule |
|---|---|
| Sole authority | Refund approval is Admin-only in MVP (AD-07); operator variant gated on OQ-11 |
| No amount edits | Amount is computed by policy server-side; there is no field to change it (NFR-DC-08) |
| Passenger visibility | Read-only refund block on P-12 (UIUX-02 §9.3) — same record, no separate passenger write path |

---

## 6. Support cancellation of any booking (UC-A06, AD-06, FR-CN-07)

```mermaid
flowchart TD
    A["P-21 /admin/bookings — GET /admin/bookings?<br/>status, serviceDate, created, trainId, q, page"] --> B["Rows incl. userId, passengerName, classCode"]
    A2["Dashboard stalePendingBookings queue"] -.-> A
    B --> C["Row → detail GET /admin/bookings/{ref}<br/>full payments[], cancellation, refund (AD-03)"]
    C --> D{"Cancel action (any state the contract allows)"}
    D --> E["Confirm dialog: reason* REQUIRED (1-500),<br/>policy fee/refund preview, consequence stated (D5)"]
    E --> F["POST /admin/bookings/{ref}/cancel {reason}"]
    F --> G{Result}
    G -->|"200"| H["Badge → cancelled / cancelled_no_refund;<br/>seats released; refund record when paid;<br/>audit booking.cancelled with reason"]
    G -->|"409 INVALID_STATE"| I["'Already cancelled/confirmed elsewhere' - re-read"]
    G -->|"409 CANCEL_WINDOW_CLOSED"| J["Deadline override pending OQ-11<br/>[ASSUMPTION: Admin may cancel after deadline with reason]"]
    G -->|"404"| K["P-04 not found"]
    H --> L["notification booking_cancelled → passenger"]
```

Read-only browsing (UC-A05) covers the rest of P-21: filters (9 statuses, dual date ranges, route/train/passenger `q`), pagination, drill-in. The passenger sees the updated state on next refresh (cross-cutting scenario, REQ-06 §7).

---

## 7. Settings and policies (UC-A04, FR-AD-08)

```mermaid
flowchart TD
    A["P-29 /admin/settings — current values from GET /settings"] --> B["Edit: paymentWindowMinutes 1-120,<br/>maxSeatsPerBooking 1-20, bookingHorizonDays 1-365,<br/>cancellationPolicy tiers[] (label, hoursBefore, feePercent)"]
    B --> C["PATCH /admin/settings (partial)"]
    C --> D{Result}
    D -->|"200"| E["Toast 'Settings saved' + values refresh;<br/>banner: 'Applies to NEW bookings only'<br/>(in-flight bookings keep purchase-time terms)"]
    D -->|"400 VALIDATION_ERROR"| F["Field errors: ranges, overlapping tiers<br/>(tier rules are ASSUMPTION — API-05 §8)"]
    A --> G["Read-only display: currency BDT, timezone Asia/Dhaka,<br/>gateway credentials — NO API surface exists (FR-PY-12)"]
```

All policy copy elsewhere (checkout countdown, cancel dialog fees, footer) reads these values live from `GET /settings` — never hard-coded (NFR-MNT-02).

---

## 8. GATED admin flows (excluded from MVP build)

| Flow | Gate | Planned behaviour when lifted |
|---|---|---|
| **Reports — reconciliation** (P-30) | **OQ-24 / API-OPEN-10** | Date-range report of payments vs gateway `transactionQuery`; mismatch list **never auto-resolved** (ARCH-04 §10) → drill to P-22 |
| **Audit log viewer** (P-31) | **AD-10 / API-OPEN-12** | Filter by actor, action, entityType, entityId, dates → `GET /admin/audit-logs`; writing already happens in MVP |

No routes, nav entries, or client methods for P-30/P-31 until their gates close.

---

## 9. Flow index

| # | Flow | Primary UC/FRs | Page(s) | Gate |
|---|---|---|---|---|
| 1 | Dashboard + exceptions | UC-A01, UC-A08 | P-20 | — |
| 2 | **Train management** | UC-O02, FR-TR-01…05 | P-26 | — |
| 2.1 | Schedule management | UC-O04, FR-SC-01…07 | P-28 | — |
| 2.2 | Station management | UC-O03, FR-ST-01…05 | P-27 | — |
| 3 | Staff provisioning | UC-A03, FR-OM-01…05 | P-25 | — |
| 3.1 | Passenger accounts | UC-A02, FR-PM-03/04 | P-24 | OQ-17 |
| 4 | Payment exceptions | UC-A08, FR-PY-04/06 | P-22 | OQ-10 (late pay) |
| 5 | Refund lifecycle | UC-A07, FR-RF-01…07 | P-23 | OQ-10 (mode) |
| 6 | Support cancellation | UC-A06, FR-CN-07 | P-21 | OQ-11 (override) |
| 7 | Settings/policies | UC-A04, FR-AD-08 | P-29 | OQ-09/09a |
| 8 | Reports / Audit | — | P-30, P-31 | **GATED** OQ-24 / AD-10 |

---

*End of UIUX-04. Next: `page-specifications.md`.*
