# Non-Functional Requirements — Railway Booking System

| Field | Value |
|---|---|
| Document ID | REQ-04 |
| Version | 0.1 |
| Status | Draft — for stakeholder review |
| Date | 2026-12-13 |
| Prerequisite | [REQ-01](./project-overview.md), [REQ-03](./functional-requirements.md) |

---

## 1. How to read this document

Each requirement has an ID (`NFR-<CATEGORY>-<NN>`), a **target** (the measurable expectation), and a **verification** method.

> **All numeric targets below are [ASSUMPTIONS].** The brief specifies no performance, availability, or capacity figures. They are stated here so the team has concrete goals to design against; **they must be confirmed or replaced by the stakeholder** before the design phase. Adjusting them later is cheap; discovering them late is not.

---

## 2. Security (NFR-SEC)

| ID | Requirement | Target / control | Verification |
|---|---|---|---|
| NFR-SEC-01 | Passwords shall never be stored in readable form | Salted adaptive hash (bcrypt/argon2) | Code review + DB inspection test |
| NFR-SEC-02 | All traffic shall be encrypted in transit | TLS 1.2+ everywhere; HTTP redirected to HTTPS | Security scan |
| NFR-SEC-03 | Authorization shall be enforced server-side on every protected route | Role + ownership check; no reliance on UI gating | Automated authorization tests (incl. IDOR attempts) |
| NFR-SEC-04 | The system shall never handle card data | SSLCommerz hosted page only; no PAN/CVV fields in forms or logs | Code review + form inspection |
| NFR-SEC-05 | Payment secrets shall be server-side only | API credentials in server config/environment; absent from client bundle | Bundle inspection test |
| NFR-SEC-06 | Input shall be validated and sanitised on the server | Whitelist validation for all inbound fields; parameterised/ODM-safe queries | Fuzz/negative tests, injection test cases |
| NFR-SEC-07 | Common web vulnerabilities shall be mitigated | HTTP security headers, CORS restricted to the app origin, CSRF protection for cookie-based auth, output escaping | Automated header + vulnerability scan |
| NFR-SEC-08 | Authentication endpoints shall be rate-limited | e.g. ≤ 10 attempts / 15 min / account + per-IP throttle (**[ASSUMPTION]**) | Load/negative test |
| NFR-SEC-09 | Search and public endpoints shall be rate-limited | e.g. ≤ 60 req/min/IP (**[ASSUMPTION]**) | Load test |
| NFR-SEC-10 | Privileged actions shall be audited | Actor, action, target, timestamp retained ≥ 12 months (**[ASSUMPTION]**) | Log inspection test |
| NFR-SEC-11 | Secrets shall not be committed to the repository | Environment-based configuration; secret scanning in CI | CI check |
| NFR-SEC-12 | Dependencies shall be kept free of known vulnerabilities | Dependency audit in CI; patch policy (**[ASSUMPTION]: critical CVEs patched within 7 days**) | CI report |
| NFR-SEC-13 | Errors shall not leak internals | No stack traces, connection strings, or query details in responses | Negative test |
| NFR-SEC-14 | Passenger PII shall be minimised and access-restricted | Only data required for travel; visible only to owner + Operator/Admin | Access-control test + data review |

## 3. Performance (NFR-PERF)

| ID | Requirement | Target **[ASSUMPTION]** | Verification |
|---|---|---|---|
| NFR-PERF-01 | Search response time | p95 ≤ **1.5 s** for a route/date query with a normal result set | Load test with representative data |
| NFR-PERF-02 | Non-search API response time | p95 ≤ **500 ms** (booking, payment status, history) | Load test |
| NFR-PERF-03 | Page interactivity | Main booking flow usable within **3 s** on a mid-range mobile over 4G | Lighthouse / field measurement |
| NFR-PERF-04 | Concurrent load | Sustain **100 concurrent active users**, with **20 concurrent booking attempts**, without errors or seat inconsistency | Concurrency test |
| NFR-PERF-05 | Payment callback processing | IPN processed within **5 s** of receipt; never blocks the HTTP response to the gateway | Callback timing test |
| NFR-PERF-06 | Availability calculation | Seat counts reflect new bookings within **2 s** | Integration test |
| NFR-PERF-07 | Database efficiency | Search and availability queries backed by indexes; no full-collection scans on hot paths | Query plan review |
| NFR-PERF-08 | Optimisation of hot paths | Read-heavy data (stations, schedules, availability) cacheable with short TTL without serving stale inventory at booking time | Cache correctness test |

> **Capacity context [ASSUMPTION]:** MVP sizing assumes a single deployment serving up to ~10k bookings/day. Revisit if expectations differ (**OQ-22**).

## 4. Scalability (NFR-SCA)

| ID | Requirement | Approach / target |
|---|---|---|
| NFR-SCA-01 | The API shall be stateless | Session/auth state carried by token so instances can be added horizontally |
| NFR-SCA-02 | The design shall permit horizontal scaling of the API tier | No in-process seat locks or local-only state that would break with multiple instances (**critical for correctness under scale**) |
| NFR-SCA-03 | Database growth shall not degrade core operations | Indexing strategy, archived/paginated history queries, retention policy for logs (**[ASSUMPTION]**: logs 12 months) |
| NFR-SCA-04 | Heavy operations shall be decoupled | Notifications and report generation performed outside the request path |
| NFR-SCA-05 | Growth path documented | Assumed 10× growth path defined before Phase 2 (read replicas, caching tier) — no implementation in MVP |

## 5. Reliability (NFR-REL)

| ID | Requirement | Target **[ASSUMPTION]** | Verification |
|---|---|---|---|
| NFR-REL-01 | Payment notifications shall survive transient failure | Failed IPN processing must be retried (gateway retry + our idempotent reprocessing) with no lost payment | Simulated callback failure test |
| NFR-REL-02 | The system shall be resilient to duplicate/late notifications | Same transaction notified N times → exactly one confirmation | Idempotency test |
| NFR-REL-03 | Scheduled maintenance tasks (booking expiry) shall be observable and restartable | Expiry job logs each release; safe to re-run | Job re-run test |
| NFR-REL-04 | Backups shall be taken and restorable | Daily automated backup + point-in-time change capture; **RPO ≤ 24 h, RTO ≤ 4 h** | Restore drill (quarterly) |
| NFR-REL-05 | Failure of the payment gateway shall not corrupt data | System remains read-only-consistent; bookings stay pending; clear user messaging | Gateway-outage simulation |
| NFR-REL-06 | The application shall fail gracefully | User-facing error page/message rather than raw error; support code presented | Fault injection test |
| NFR-REL-07 | Health checks shall be exposed | Liveness/readiness endpoint used by the deployment platform | Deploy test |

## 6. Data Consistency (NFR-DC)

This is the highest-risk category for a booking system: **the same seat must never be sold twice.**

| ID | Requirement | Control |
|---|---|---|
| NFR-DC-01 | Seat inventory shall never oversell | Seat consumption occurs as a single atomic operation; capacity check and decrement happen together, never as read-then-write across requests |
| NFR-DC-02 | A booking's financial state shall follow a single explicit state machine | Only legal transitions allowed (see `business-rules.md` §5); illegal transitions rejected |
| NFR-DC-03 | Payment success shall be authoritative only from server-side verification | Client redirect data is treated as untrusted (FR-PY-04) |
| NFR-DC-04 | Confirmation shall be idempotent | Duplicate callbacks cannot produce duplicate confirmations or duplicate ticket issuance |
| NFR-DC-05 | A cancellation shall release seats and create its refund record as one consistent outcome | No state where seats are released but no cancellation record exists, or vice versa |
| NFR-DC-06 | Totals shall reconcile | For any period: **confirmed bookings' payments = revenue**; every confirmed booking has exactly one successful payment, and every successful payment maps to exactly one booking |
| NFR-DC-07 | Referential integrity shall be enforced at application level | No booking can reference a deleted train/station/schedule (deletion is prohibited; deactivation is used) |
| NFR-DC-08 | Historical records shall be immutable | Bookings, payments, and cancellations are append-only; corrections are new records, not edits |
| NFR-DC-09 | Concurrent conflicting updates shall be detected | Lost-update protection on schedule/fares edits (optimistic concurrency or equivalent) |
| NFR-DC-10 | Search caches (if any) may be stale, booking validation may not | Cached availability may lag ≤ 2 s; the booking action always re-validates against live inventory |

## 7. Availability (NFR-AVA)

| ID | Requirement | Target **[ASSUMPTION]** | Verification |
|---|---|---|---|
| NFR-AVA-01 | Platform availability | **99.5%** monthly (≈ 3.6 h downtime/month) excluding agreed maintenance | Monitoring over 30 days |
| NFR-AVA-02 | Planned maintenance windows | Announced, outside peak booking hours; target ≤ 1 h/month | Ops log |
| NFR-AVA-03 | Degraded mode | If payment gateway is down: search, history, and ticket viewing continue to work; payment attempts show a clear retry message | Gateway-outage test |
| NFR-AVA-04 | No single point of failure in the application tier | At least 2 instances of the API where the platform permits (**[ASSUMPTION]** — may be relaxed for MVP with documented risk, OQ-22) | Architecture review |
| NFR-AVA-05 | Recovery objectives | Per NFR-REL-04 (RPO ≤ 24 h, RTO ≤ 4 h) | Restore drill |

## 8. Maintainability (NFR-MNT)

| ID | Requirement | Control |
|---|---|---|
| NFR-MNT-01 | The codebase shall be structured by domain, not by technical layer alone | Modules for auth, trains, schedules, bookings, payments, refunds |
| NFR-MNT-02 | Business rules (fees, windows, limits, policies) shall be configuration, not hard-coded | Central policy configuration readable by Admin (**per FR-DB/OM scope**) |
| NFR-MNT-03 | Environment configuration shall be documented and consistent | Single documented `.env` template; no behaviour differences between environments |
| NFR-MNT-04 | Automated checks shall gate changes | Linting, formatting, and automated tests run in CI |
| NFR-MNT-05 | Test coverage of critical paths | Automated tests for: booking creation, seat atomicity, payment verification, cancellation, refund calculation |
| NFR-MNT-06 | Consistent error contract | Single error response shape with machine-readable code + human message across the API |
| NFR-MNT-07 | Documentation shall be kept current | This requirements set, plus runbook and setup README at delivery |
| NFR-MNT-08 | Seed/reference data shall be reproducible | Scripted seed of stations/trains for development and demo |
| NFR-MNT-09 | Third-party integration (SSLCommerz) shall be isolated | All gateway calls behind one module so the provider can be swapped/tested without touching business logic |
| NFR-MNT-10 | Migrations shall be reversible | Data changes versioned and runnable forward/backward where feasible |

## 9. Error Handling (NFR-ERR)

| ID | Requirement | Control |
|---|---|---|
| NFR-ERR-01 | Every error response shall have a consistent shape | `{ code, message, details? }` — field-level validation errors listed per field |
| NFR-ERR-02 | Users shall receive actionable messages | e.g. "Seats just sold out — choose another train", never "Error 500" alone |
| NFR-ERR-03 | Errors shall be classified | Validation (4xx) vs. auth (4xx) vs. conflict (409) vs. server (5xx) vs. third-party failure (mapped, retried) |
| NFR-ERR-04 | Unexpected errors shall be logged with a correlation identifier | Enough context to reproduce; no PII or secrets in logs |
| NFR-ERR-05 | Payment-specific failures shall be mapped to clear states | Failure / pending / cancel each produce distinct user messaging and booking state (FR-PY-08..10) |
| NFR-ERR-06 | Client-side errors shall be recoverable | Form state preserved on validation failure; no data re-entry |
| NFR-ERR-07 | Timeouts shall be bounded | All external calls (SSLCommerz, email) have explicit timeouts; no unbounded hanging requests |
| NFR-ERR-08 | The system shall not leave orphaned pending bookings silently | Expired bookings are actively released and visible in history/dashboard |

## 10. Compatibility, Accessibility, and Compliance

| ID | Requirement | Target **[ASSUMPTION]** |
|---|---|---|
| NFR-CMP-01 | Browser support | Last 2 versions of Chrome, Edge, Firefox, Safari; responsive down to 360 px width |
| NFR-CMP-02 | Accessibility | WCAG 2.1 AA for core booking flows (keyboard navigation, labels, contrast) |
| NFR-CMP-03 | Timezone | All times stored and displayed in **Asia/Dhaka**; date boundaries defined in that timezone |
| NFR-CMP-04 | Currency | **BDT** only in MVP; amounts stored with defined precision (2 decimals) |
| NFR-CMP-05 | Data retention | Booking/payment records retained per legal requirement (**[OPEN QUESTION — OQ-23]**); audit logs ≥ 12 months |
| NFR-CMP-06 | Personal data rights | Process for export/deletion of passenger data on request (**[OPEN QUESTION — OQ-23]**) |
| NFR-CMP-07 | Legal/financial compliance | Ticketing, tax/VAT, and refund timelines per local regulation — **to be confirmed by stakeholder (OQ-23)** |

---

## 11. Verification summary

| Category | Number of NFRs | Primary verification method |
|---|---|---|
| Security | 14 | Automated security tests + review |
| Performance | 8 | Load & concurrency testing |
| Scalability | 5 | Architecture review |
| Reliability | 7 | Fault-injection & backup restore drills |
| Data consistency | 10 | Concurrency + reconciliation tests |
| Availability | 5 | Monitoring over time |
| Maintainability | 10 | CI gates + code review |
| Error handling | 8 | Negative-path test suite |
| Compatibility/compliance | 7 | Cross-browser testing + stakeholder confirmation |

---

## 12. Items requiring stakeholder input

| ID | Item |
|---|---|
| All numeric targets | Confirm or replace assumed performance, availability, capacity, and retention figures (OQ-22) |
| NFR-CMP-05/06/07 | Legal requirements for retention, data rights, tax, and refund timelines (OQ-23) |
| NFR-AVA-04 | Whether MVP may run on a single instance with documented risk |

---

*End of REQ-04. Next: `business-rules.md`.*
