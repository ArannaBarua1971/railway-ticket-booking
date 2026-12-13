# Payment Architecture (SSLCommerz) — Railway Booking System

| Field | Value |
|---|---|
| Document ID | ARCH-04 |
| Version | 0.1 |
| Status | Draft — for stakeholder approval |
| Date | 2026-12-13 |
| Sources | REQ-01…REQ-07 (esp. FR-PY-*, FR-CF-*, BR-A-02…05) · [ARCH-01](./system-architecture.md), [ARCH-05](./booking-architecture.md) |

---

## 1. Reference basis and verification policy

This design is based on **SSLCommerz's official documentation and their officially supported Node.js library (`sslcommerz-lts`, "Officially supported by SSLCommerz Integration Team")**, which documents the following API surface:

| Operation | Confirmed signature (from the official library) | Purpose |
|---|---|---|
| **Init** | `init(data)` → response containing `GatewayPageURL` | Create a hosted payment session; browser is redirected to that URL |
| **Validate** | `validate({ val_id })` | Verify a transaction after success — the library's own guidance is to call it *"inside success and IPN controller methods"* |
| **Refund** | `initiateRefund({ refund_amount, refund_remark, bank_tran_id, refe_id })` | Start a refund against an original transaction |
| **Refund query** | `refundQuery({ refund_ref_id })` | Poll refund status |
| **Transaction query** | `transactionQueryByTransactionId({ tran_id })` · `transactionQueryBySessionId({ sessionkey })` | Query transaction state (reconciliation, exceptions) |

**Init parameters confirmed** by the official library example: `total_amount`, `currency`, `tran_id` (*"use unique tran_id for each api call"*), `success_url`, `fail_url`, `cancel_url`, `ipn_url`, `shipping_method`, `product_name`, `product_category`, `product_profile`, `cus_name`, `cus_email`, `cus_add1/add2`, `cus_city`, `cus_state`, `cus_postcode`, `cus_country`, `cus_phone`, `cus_fax`, `ship_*`. Client configuration uses `store_id`, `store_passwd`, and an `is_live` flag (sandbox vs. live).

> **Verification checkpoint (M5):** the developer portal (`developer.sslcommerz.com/doc/v4/`) was unreachable while writing this document. Before implementation, confirm against the live docs: (a) exact validation-response fields and status values, (b) IPN payload contents, (c) sandbox/live hostnames, (d) refund permission requirements for the merchant account. Anything not confirmed there is treated as **unknown**, not assumed. → tracked as **AD-OPEN-7**.

**What is deliberately NOT used:** EasyCheckout/pop-up embedding and any client-side SDK. The MVP uses **hosted checkout only** — the browser leaves our site for the gateway page. This keeps all card data out of our origin (FR-PY-07, NFR-SEC-04).

## 2. Actors and trust boundaries

| Actor | Trust | Can do |
|---|---|---|
| Browser | **Untrusted** | Display data; carry redirects; *never* confirms a payment |
| Express API | Trusted | Initiate, validate, record, confirm, refund |
| SSLCommerz | Trusted (external authority) | Charge card; assert transaction outcome |

**Golden rule (FR-PY-04, NFR-DC-03):** *a booking is confirmed only on server-side validation with SSLCommerz.* Redirect parameters and IPN payloads are treated as **claims to be verified**, never as truth.

## 3. End-to-end workflow

```mermaid
sequenceDiagram
    participant B as Browser (Passenger)
    participant F as Next.js
    participant A as Express API
    participant G as SSLCommerz
    participant DB as MongoDB

    B->>F: proceed to pay for pending booking
    F->>A: initiate payment (booking ref)
    A->>DB: create pending payment record (internal id)
    A->>G: init(tran_id=internal ref, amount, currency, callback URLs)
    G-->>A: GatewayPageURL + session
    A-->>F: redirect URL
    F-->>B: redirect to hosted gateway page
    B->>G: pays on gateway page (card data never touches us)

    alt Payment succeeds
        G-->>B: browser → success_url (carries val_id etc.)
        G->>A: IPN (server-to-server)
        A->>G: validate(val_id)  ← always, in BOTH handlers
        G-->>A: validated result (status, amount, currency, tran_id)
        A->>DB: idempotent transition: booking PENDING → CONFIRMED
        A-->>B: show confirmation + ticket link
    else Payment failed
        G-->>B: browser → fail_url
        A->>DB: record attempt; booking stays PENDING (retry allowed)
    else User cancelled at gateway
        G-->>B: browser → cancel_url
        A->>DB: record attempt; booking stays PENDING
    else Gateway reports pending
        A->>DB: booking stays PENDING — NEVER confirmed until validated
    end
```

## 4. Checkout initiation

| Step | Behaviour | Requirement |
|---|---|---|
| 1 | Passenger selects **Pay** on a pending booking within its payment window | FR-BK-05, **OQ-09** |
| 2 | API creates an **internal payment record** (unique internal ID) referencing the booking — one per attempt | FR-PY-06 |
| 3 | API calls **init** with: `tran_id` = the **internal payment reference** (unique per attempt, per official guidance), exact booking total, `BDT`, our four callback URLs, and passenger contact fields | FR-PY-01/02 |
| 4 | API receives `GatewayPageURL` and returns it; the frontend performs a full-page redirect | FR-PY-01 |
| 5 | Duplicate-click protection: the frontend disables the action, and a second init for the same booking attempt is refused while one is in flight | FR-BK-09 |

**Design choice — `tran_id` carries our internal payment reference** (not the booking reference), because one booking may have several payment attempts; each attempt must be independently traceable at the gateway. The payment record maps attempt ↔ booking.

**Never sent to the gateway:** card data (we never have it), and no credentials in URLs or client code (FR-PY-12, NFR-SEC-05).

## 5. Callback handling

All three browser callbacks are **display routes**, not trust points. Each one identifies the attempt, triggers/awaits validation, and renders an accurate state:

| Callback | Backend behaviour | Booking outcome |
|---|---|---|
| **success_url** | Extract `val_id`; call **validate**; verify; apply state transition idempotently; render confirmation. If validation has not yet succeeded, render a truthful *"payment is being confirmed"* state and let IPN finish the job | → CONFIRMED |
| **fail_url** | Record the failed attempt; render a clear failure message with retry | stays PENDING |
| **cancel_url** | Record the cancellation; render "you cancelled — your seats are still held until \<deadline\>" | stays PENDING |

**The user-visible state always reflects server state**, never the URL they arrived on (AC-PY-03: a faked success redirect must not confirm a booking).

## 6. IPN handling

IPN is the **authoritative asynchronous trigger** (FR-PY-03):

1. Endpoint is public, unauthenticated, and cheap — no session, no rate-limit that would drop gateway traffic.
2. Payload is read only to obtain the validation reference; **no field is trusted**.
3. Immediately calls **validate** with the gateway (the official library explicitly instructs validating inside the IPN handler).
4. Verification outcome is applied through the **same idempotent service operation** as the success callback — one code path, two triggers.
5. Responds `200` quickly regardless of outcome; work happens inside the handler with its own error handling.
6. Failures are logged with the correlation ID and are safe to replay: the gateway's retry simply re-runs a no-op if already processed.

### 6.1 Verification checklist (every validation)

A transaction is accepted only if **all** hold:

| Check | Rejects |
|---|---|
| Validation status indicates success (exact enum confirmed at M5 — AD-OPEN-7) | Failed/invalid transactions |
| `tran_id` maps to a known internal payment record | Unknown/forged references |
| Amount matches the booking total exactly | Underpayment, tampering |
| Currency is `BDT` | Currency confusion |
| Store/merchant identity matches ours | Cross-merchant replay |
| Booking is still in a state that accepts confirmation | Confirming a cancelled/expired booking |

Failure of any check → transaction recorded as a **mismatch exception**, booking untouched, surfaced in the admin exception queue (FR-DB-04, AC-PY-08).

## 7. Idempotency and ordering

| Problem | Defence |
|---|---|
| Duplicate IPN / duplicate success callback | State transition is a **conditional update**: only `PENDING → CONFIRMED` succeeds; later attempts match zero documents and become no-ops (FR-PY-05, DB-04) |
| Out-of-order delivery (IPN before browser return, or reverse) | Both paths converge on the same operation; first writer wins, second is a no-op |
| Repeated validation calls | Validation is read-only at our side; results are cached on the payment record so repeat calls are cheap |
| Late success after expiry | **Undefined by requirements — OQ-10.** Until answered: the transition guard simply refuses to confirm an expired/cancelled booking, the payment is recorded as an exception, and it appears in the admin queue for manual resolution (AC-PY-11 pending) |
| Concurrent IPN + callback | Conditional update ensures exactly one wins |

**Exactly-once confirmation** is a property of the state machine, not of the transport (NFR-DC-04).

## 8. Payment status model (architectural)

Conceptual states — field-level design deferred to `docs/04-database/`:

| State | Meaning | Allowed next |
|---|---|---|
| INITIATED | Record created, init call in flight | SESSION_ACTIVE · FAILED_INIT |
| SESSION_ACTIVE | Gateway page opened, awaiting user | VALIDATED · FAILED · CANCELLED · PENDING_REPORTED · EXPIRED |
| VALIDATED | Server-side validation succeeded | → drives booking CONFIRMED |
| FAILED / CANCELLED | Gateway reported failure/cancel | terminal for this attempt (new attempt may start) |
| PENDING_REPORTED | Gateway says pending (delayed instrument) | VALIDATED · FAILED · EXPIRED |
| EXPIRED | Booking payment window elapsed with no success | terminal |
| REFUND_* | Refund sub-lifecycle (see §9) | — |

Booking-side mapping (ARCH-05): only **VALIDATED** can move a booking to CONFIRMED, and only if the booking is still PENDING.

## 9. Refunds

| Step | Behaviour | Source |
|---|---|---|
| 1 | Cancellation creates a refund record (amount = paid − policy fee, capped at paid) | FR-CN-02, FR-RF-05 |
| 2 | Admin approves → API calls **initiateRefund** with `refund_amount`, `refund_remark`, the original `bank_tran_id`, and a merchant reference (`refe_id`) | FR-RF-04, official library |
| 3 | Status polled/updated via **refundQuery** with the returned refund reference | FR-RF-02 |
| 4 | Failure stays visible in the exception queue for retry/manual resolution | FR-RF-07 |

**Blocked on OQ-10:** whether refunds run through this API automatically (CF-03, +2–4 days in M6) or are processed manually by Admin with the record tracked (FR-RF-03). The architecture supports both behind one refund service interface.

**Refund authority** (who may approve) is **OQ-11** — enforced by the role guard, not by this module.

## 10. Reconciliation

- **Continuous invariant (AC-NFR-10):** every CONFIRMED booking ↔ exactly one VALIDATED payment of matching amount; every VALIDATED payment ↔ exactly one booking.
- **On-demand report (OQ-24):** compare our payment records against the gateway's transaction queries (`transactionQueryByTransactionId`) for a date range and list mismatches. Architecture: a script using the same gateway client — no new infrastructure.
- Discrepancies land in the admin exception queue, never auto-resolved.

## 11. Configuration, environments, and failure behaviour

| Topic | Design |
|---|---|
| Credentials | `store_id`, `store_passwd` server-side env only; `is_live` flag selects sandbox vs. production (official library) |
| URL configuration | Success/fail/cancel/IPN URLs are per-environment config; IPN URL must be registered with the merchant account |
| Feature flag | Payments can be disabled without redeploy → app degrades to read-only search/history/tickets (NFR-AVA-03) |
| Gateway down | Init returns a clear retry message; booking stays pending; validation retries with backoff; no state change on unknown outcomes (NFR-REL-05) |
| Timeouts | Every gateway call has an explicit bounded timeout (NFR-ERR-07); a timeout never equals a failure — the record waits for IPN or a later query |
| Secrets in logs | Gateway credentials and full callback payloads are redacted (NFR-SEC-05) |

## 12. Open items for this document

| ID | Item | Blocks |
|---|---|---|
| AD-OPEN-7 | Confirm validation/IPN payload fields, status enums, hostnames, refund permissions against `developer.sslcommerz.com/doc/v4` | M5 implementation detail |
| OQ-10 | Verification source of truth, refund mechanism, **late-payment-after-expiry rule** | §7 handling, §9 automation |
| OQ-10a | Whether manual approval is required before confirmation | §3 confirmation step |
| OQ-24 | Whether a reconciliation report ships in MVP | §10 |

---

*End of ARCH-04. Next: `booking-architecture.md`.*
