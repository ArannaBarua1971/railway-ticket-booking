# Payment APIs (SSLCommerz) — Railway Booking System

| Field | Value |
|---|---|
| Document ID | API-06 |
| Version | 0.1 |
| Status | Draft — for design review |
| Date | 2026-12-13 |
| Sources | API-01 · ARCH-04 (workflow, official `sslcommerz-lts` surface, ADR-006/007/008) · FR-PY-01…14, FR-CF-01…06, BR-A-02…05 · DB-07 (payment data) · DB-06 (confirmation mechanics) |

> **Reference basis:** the official `sslcommerz-lts` library README (init / validate / initiateRefund / refundQuery / transactionQuery, verified 2026-12-13). Exact validation/IPN payload field names and status enums are **unverified** — tracked as **AD-OPEN-7 / API-OPEN-1**, confirmed at M5. Anything unconfirmed is marked *(verify M5)*, never invented.

---

## 1. Trust boundaries (read this first)

| Channel | Direction | Auth | Trust level | May it change state? |
|---|---|---|---|---|
| Initiate / status poll | Browser → our API | Session cookie | Trusted **identity**, untrusted for money facts | Creates attempt only — **never confirms** |
| `success/fail/cancel` redirects | Gateway → browser → our API | None required | **Untrusted claims** | Triggers verification; state changes only after gateway re-verification |
| **IPN** | Gateway → our API (server-to-server) | None | **Untrusted payload, authoritative trigger** | Same: triggers verification only |
| Outbound init/validate/query/refund | Our API → gateway | Merchant credentials (env) | Gateway = external authority | Verification results drive confirmation |

**Golden rule (FR-PY-04, BR-A-06):** *the only thing that confirms a booking is server-side validation with SSLCommerz.* Redirect parameters and IPN payloads are claims; `validate()` is the truth. A faked success redirect is inert (AC-PY-03).

**Hosted checkout only (ADR-006):** card data never touches our origin — no card fields exist in any request, response, or log (FR-PY-07, NFR-SEC-04).

---

## 2. End-to-end flow (contract view)

```
Browser                Our API                     SSLCommerz
  │ POST /bookings/{ref}/payments ──► create attempt (paymentRef = tran_id)
  │ ◄────────────── 201 { redirectUrl } ──────────────│ init(tran_id, amount, BDT,
  │ full-page redirect to redirectUrl ───────────────►│   success/fail/cancel/ipn URLs)
  │                     │                             │
  │  (user pays on gateway page — card data stays there)
  │                     │                             │
  │ browser ──► GET|POST /payments/callbacks/success ─►│  (carries val_id, tran_id …)
  │            │  server calls validate(val_id) ──────►│
  │            │  ◄── validated result ───────────────│
  │            │  idempotent confirm (DB-06 §3.2)      │
  │ 302 ──► /payments/result?ref=… (frontend polls)   │
  │                     ▲                             │
  │                     │ POST /payments/ipn ─────────►│ (async, may duplicate/arrive first)
  │                     │  same validate + same idempotent confirm
```

**Ordering is arbitrary** (IPN before redirect, redirect before IPN, both ×5) — both paths converge on **one** idempotent service operation (ARCH-04 §7, DB-06 §7.3/7.4).

---

## 3. Endpoint specifications

### 3.1 POST `/bookings/{bookingRef}/payments` — initiate

Specified in [passenger-apis.md](./passenger-apis.md) §3.1 (owner, pending booking, one attempt in flight → `PAYMENT_IN_FLIGHT`). Contract points:

| Item | Value |
|---|---|
| Server action | 1) create `payments` attempt (`paymentRef`, status `initiated`) 2) call gateway **init** with `tran_id = paymentRef`, exact `amount`, `currency: BDT`, four callback URLs, passenger contact fields (FR-PY-02) 3) store `gateway.sessionKey`, status → `session_active` 4) return `redirectUrl` |
| Init failure | Status back to… attempt marked `failed` **only if** gateway definitively rejects; on timeout/unknown → attempt stays `initiated`, API returns 502 `GATEWAY_UNAVAILABLE`, retry allowed (NFR-REL-05, ARCH-04 §11) |
| Never sent | Card data (we never have it), credentials in URLs/client (FR-PY-12) |
| Amount authority | Server-computed booking total — client cannot influence init amount (FR-PY-11 precondition) |

### 3.2 GET `/payments/{paymentRef}` — status poll

Specified in [passenger-apis.md](./passenger-apis.md) §3.2. The result page polls this until `bookingStatus` leaves `pending_payment` (or shows the truthful pending/failed state — AC-PY-03: **server state, not the arrival URL, drives the UI**).

### 3.3 Browser callbacks (gateway → browser → us)

Three endpoints, same shape:

| Endpoint | Registered as | Booking outcome |
|---|---|---|
| `GET\|POST /payments/callbacks/success` | `success_url` | Verify → confirm when all checks pass (→ `confirmed`) |
| `GET\|POST /payments/callbacks/fail` | `fail_url` | Record attempt `failed`; booking stays `pending_payment`, retry allowed (FR-PY-08) |
| `GET\|POST /payments/callbacks/cancel` | `cancel_url` | Record attempt `cancelled`; booking stays pending; message: seats held until deadline (FR-PY-09) |

**Common behaviour**

| Aspect | Contract |
|---|---|
| Auth | **None** — the browser may carry our `sid` cookie but the endpoint never trusts identity from it; the attempt is identified by gateway params (`tran_id`), not by session |
| Method | **Both GET and POST accepted** on all three *(assumption — SSLCommerz may deliver either; exact behaviour verify M5, API-OPEN-1)* |
| Input | Form-encoded or query params — read **only** to obtain `tran_id` + `val_id` (success); **no field trusted** (ARCH-04 §6) |
| Success callback action | Extract `val_id` → run **verification** (§4) → if all checks pass and booking still pending → idempotent confirm (DB-06 §3.2) → 302 |
| Fail/cancel action | Look up attempt by `tran_id` → set `failed`/`cancelled` (only if attempt is non-terminal) → 302. Booking untouched (stays pending) |
| Response | **`302 Location: /payments/result?ref={bookingRef}&outcome={success\|fail\|cancel}`** — a frontend route; `outcome` is *display hint only*, the page then polls §3.2 for authoritative state. If the request is non-browser (no redirect semantics expected), respond `200` JSON `{ "received": true }` |
| Unknown `tran_id` | Log with correlation id, 302 to a generic result page (or 404 JSON for non-browser) — **never** a 500, never a confirm |
| Rate limiting | **Exempt** (gateway traffic must not be dropped — ARCH-04 §6.1) but still body-size-limited and schema-validated (NFR-SEC-06) |
| Duplicates | Safe: verification + conditional transitions are idempotent (§6) |

**Expected params** *(names from library README / conventional SSLCommerz — **verify M5**, API-OPEN-1):* `tran_id`, `val_id` (success), `amount`, `currency`, `status` *(verify M5)*. Unknown/extra params ignored.

### 3.4 POST `/payments/ipn` — server-to-server notification

| Field | Value |
|---|---|
| Purpose | **Authoritative asynchronous trigger** (FR-PY-03) — gateway's own record of the outcome |
| Auth | None (public by necessity); **verified by re-reading the transaction from the gateway**, never by payload content (FR-PY-04) |
| Content type | `application/x-www-form-urlencoded` *(assumption — verify M5, API-OPEN-1)* |
| FR/UC | FR-PY-03, FR-PY-05 · UC-S01 |

**Processing contract (all inside the handler, no user waiting):**

1. Read payload → extract `val_id`/`tran_id` *(verify M5)*.
2. Immediately call **validate** with the gateway (official guidance: validate *inside* the IPN handler).
3. Apply the **same verification checks** (§4) and the **same idempotent confirm** operation as the success callback — one code path, two triggers (ARCH-04 §6.3).
4. Increment `payments.ipn.count`, set `ipn.receivedAt` on first delivery (DB-03 §7).
5. **Respond `200` quickly regardless of outcome** — always; a non-200 invites gateway retries we don't need. Processing failures are logged (correlation id) and left to `transactionQuery`/revalidate (§5).

**Duplicate IPN:** the Nth delivery re-runs steps 2–4 as a no-op for state (conditional transitions match nothing — DB-06 §7.4) while `ipn.count` accurately records the duplication (observability, AC-PY-07 ×5).

**Security:** payload is form-encoded and unauthenticated — strict body-size limit, no session, no CSRF token needed (nothing is trusted from it), payload values redacted from logs beyond the identifiers (NFR-SEC-05/14).

---

## 4. Verification (the validation gate)

Invoked by: success callback (§3.3), IPN (§3.4), admin revalidate ([admin-apis.md](./admin-apis.md) §5.3). It is an **outbound** operation (`validate({ val_id })` / `transactionQuery`), not an inbound endpoint.

**Checks — all must pass to confirm (ARCH-04 §6.1, FR-PY-11):**

| # | Check | Compared against | On failure |
|---|---|---|---|
| 1 | Gateway validation status = success *(exact enum **verify M5** — AD-OPEN-7)* | gateway response | definite failure → attempt `failed`; ambiguous → `pending_reported` |
| 2 | `tran_id` resolves to a known attempt | `payments.paymentRef` (U7) | unknown → log + ignore (no state) |
| 3 | Amount equality (exact, 2 dp) | `payments.amount` ≡ `bookings.pricing.total` | `mismatchReason: amount_mismatch` → `pending_reported` + exception queue (AC-PY-08) — **booking untouched** |
| 4 | Currency = `BDT` | `payments.currency` | same as #3 (`currency_mismatch`) |
| 5 | Store/merchant identity = ours | configured `store_id` | `merchant_mismatch` → exception — blocks cross-merchant replay |
| 6 | Booking still accepts confirmation (`pending_payment`) | booking state guard (DB-06 §3.2) | already expired/cancelled/confirmed → **no-op or exception** per §6.4 |

**Confirmation side effects (exactly, in order — DB-06 §3.2):** booking `pending_payment → confirmed` (guard) → inventory `held → consumed` (guard) → payment `validated` + `validation.*` recorded → notification emitted (non-critical, after).

---

## 5. Transaction validation (operational view)

| Trigger | Mechanism | When used |
|---|---|---|
| Success callback | `validate(val_id)` inline | Always (FR-PY-04) |
| IPN | `validate(val_id)` inline | Always (official guidance) |
| Ambiguity resolution | `transactionQueryByTransactionId(tran_id)` / `transactionQueryBySessionId(sessionkey)` | `pending_reported` records, admin revalidate (§3.4 of API-05), reconciliation (DB-07 §7 R4/R5) |
| Admin manual | `POST /admin/payments/{paymentRef}/revalidate` | UC-A08 exception queue |

**Timeout policy:** every gateway call has an explicit bounded timeout (NFR-ERR-07); **timeout ≠ failure** — no state change; the record waits for IPN or a later query (ARCH-04 §11).

---

## 6. Idempotency and duplicate handling

| Scenario | Defence | Result |
|---|---|---|
| Duplicate success callback + IPN + revalidate all fire | Conditional booking transition (`pending_payment` guard) — first writer wins | Exactly-once confirmation (DB-04, AC-PY-07) |
| Same `val_id` replayed | Unique partial index U8 on `gateway.valId` | Second evidence record impossible; processing is a no-op |
| Double-click "Pay" | One active attempt rule → 409 `PAYMENT_IN_FLIGHT` with existing attempt | No duplicate init (FR-BK-09) |
| Two attempts, user pays the older one | Attempt-scoped `tran_id`; validation applies to whichever attempt the gateway reports | Correct attempt validated; other attempt expires with the booking window |
| IPN arrives before browser redirect | Both paths converge; whichever validates first confirms | Order-independent (ARCH-04 §7) |
| **Late success after expiry** (money taken, booking `expired`) | Guard refuses to confirm (seats may be re-released) → attempt → `pending_reported`/`failed` + `mismatchReason: gateway_success_after_expiry` → exception queue | **Never auto-confirms**; resolved by refund or manual action — **rule pending OQ-10** (AC-PY-11) |
| Replaying an IPN days later | Attempt already terminal; conditional updates no-op; `ipn.count` increments | No effect (FR-PY-05) |

---

## 7. Refund gateway operations (server → gateway)

Executed only via Admin endpoints ([admin-apis.md](./admin-apis.md) §6.4/6.5) — there is **no** passenger-facing refund trigger beyond cancellation:

| Official call | Triggered by | Writes |
|---|---|---|
| `initiateRefund({ refund_amount, refund_remark, bank_tran_id, refe_id })` | `POST /admin/refunds/{refundRef}/process` (`mode: gateway`) | `refunds.gateway.refeId` (ours), `refundRefId` (theirs), status → `processing` |
| `refundQuery({ refund_ref_id })` | server-side polling / next detail fetch | `gateway.lastQueriedAt`; `processing → completed\|failed` + `processedAt`/`failureReason` |

**Inputs never come from the client:** amount = stored refund amount (≤ paid, FR-RF-05); `bank_tran_id` copied from the validated payment (DB-07 §3). Gateway refusal (e.g. refund window passed) → `REFUND_NOT_SUPPORTED` 409 with `failureReason` recorded; Admin falls back to `mode: manual` (OQ-10).

---

## 8. Error mapping (payment endpoints)

| Condition | HTTP | `code` | State change |
|---|---|---|---|
| Init gateway timeout/refusal | 502 | `GATEWAY_UNAVAILABLE` | none — attempt stays `initiated`, retry allowed |
| Payments feature flag off | 503 | `SERVICE_DISABLED` | none (NFR-AVA-03) |
| Booking not payable | 409 | `INVALID_STATE` / `PAYMENT_WINDOW_EXPIRED` | none |
| Attempt already in flight | 409 | `PAYMENT_IN_FLIGHT` | none |
| Verification amount/currency/store mismatch | *(async — exception queue)* | `mismatchReason` on record | booking **not** confirmed; surfaced via `/admin/dashboard/exceptions` |
| Validation gateway timeout | *(async)* | record stays non-terminal | no state; retried via revalidate/query |
| Callback with unknown `tran_id` | 302/404 | logged only | none |
| Rate limit (initiate) | 429 | `RATE_LIMITED` | none |

User-facing messages are distinct per outcome (FR-PY-08…10, NFR-ERR-05): failure → "payment failed — seats still held until HH:MM"; cancel → "you cancelled — seats held until HH:MM"; pending → "payment is being confirmed".

---

## 9. Configuration surface (no API exposure)

| Item | Where | API visibility |
|---|---|---|
| `store_id`, `store_passwd`, `is_live` | server env only (FR-PY-12) | **never** — no endpoint reads or returns them (NFR-SEC-05) |
| Callback URLs (`success_url`, `fail_url`, `cancel_url`, `ipn_url`) | per-environment config; IPN URL registered with the merchant account | not exposed; `GET /settings` returns **policy only** |
| Feature flag (payments on/off) | config | implied by 503 `SERVICE_DISABLED` |
| Gateway sandbox vs production | `is_live` flag | not exposed |

---

## 10. Open decisions touching payments

| ID | Decision | Interim treatment |
|---|---|---|
| **API-OPEN-1 / AD-OPEN-7** | Exact callback method(s), payload field names (`val_id`, `tran_id`, `status`…), validation result enums, IPN content type, hostnames | Both methods accepted; params read defensively; enums stored as strings — **confirmed at M5 against `developer.sslcommerz.com/doc/v4`** |
| **OQ-10** | Late-payment-after-expiry rule; manual vs automatic refund execution | Guard refuses auto-confirm; refunds support `gateway` and `manual` modes behind one endpoint |
| **OQ-10a** | Manual approval before confirmation | Assumed none; if added, a confirm step (+ possibly `/admin/bookings/{ref}/confirm`) inserts between validation and `confirmed` |
| OQ-16 | Email/SMS receipt delivery | MVP: in-app notification only (FR-NT-01) |
| OQ-24 | Automated reconciliation report | Endpoint GATED (API-05 §9); checks defined in DB-07 §7 |

---

*End of API-06. Next: `error-handling.md`.*
