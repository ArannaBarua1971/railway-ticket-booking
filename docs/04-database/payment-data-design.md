# Payment Data Design — Railway Booking System

| Field | Value |
|---|---|
| Document ID | DB-07 |
| Version | 0.1 |
| Status | Draft — for design review |
| Date | 2026-12-13 |
| Sources | ARCH-04 (payment workflow, ADR-006/007/008) · REQ-03 (FR-PY-*, FR-RF-*) · REQ-04 (NFR-*) · DB-01…DB-06 · **Official SSLCommerz Node library (`sslcommerz-lts`) README** (verified 2026-12-13) |

> This document specifies the **data shape of payment and refund records**: which gateway values are stored, how status evolves, how idempotency is enforced, and how money-side data is reconciled with booking-side data. No card data, no credentials, no application code.

---

## 1. Payment record lifecycle (status model)

One `payments` document per **attempt** (DB-02 §7). The status enum (DB-03 §7) and the transitions:

```
initiated ──(init API ok, redirect issued)──► session_active ──(validation ok)──► validated  [TERMINAL-SUCCESS]
    │                                            │
    │                                            ├──(validation reported failure)──► failed   [terminal]
    │                                            ├──(user closes checkout / abandoned)──► expired [terminal]
    │                                            └──(validation unreachable / ambiguous)──► pending_reported [→ resolved to validated/failed/cancelled]
    ├──(init failed / user never redirected)──► cancelled [terminal]
    └──(reconciliation found gateway SUCCESS not yet validated)──► pending_reported
```

| State | Meaning | Set by |
|---|---|---|
| `initiated` | Record created; `paymentRef` (= gateway `tran_id`) allocated; gateway init not yet called or in flight | payment creation path |
| `session_active` | Gateway init succeeded; checkout URL/session issued to the user | init response handler |
| `validated` | Gateway **validation** (server-to-server) confirmed SUCCESS **and** all internal checks passed (amount, currency, tran_id) | validation handler — **the only state that confirms a booking** |
| `failed` | Gateway reported a definite failure (validation result = failed/cancelled/expire per gateway semantics — enum confirmed at M5, AD-OPEN-7) | validation handler |
| `cancelled` | Attempt abandoned before a session was issued | payment path |
| `expired` | Session issued but never completed within the payment window | sweep / reconciliation |
| `pending_reported` | **Ambiguous**: gateway-side evidence of success/failure exists but our validation couldn't complete (network, timeout, or IPN-only evidence) — requires resolution | IPN handler / reconciliation |

**Transitions are monotonic toward `validated`/`failed`/`expired`/`cancelled`; `pending_reported` is the only "working" state and must always be resolved** (never left dangling — exception queue, FR-DB-04).

**Mirror rule:** `bookings.status → confirmed` happens **only** from a payment reaching `validated` (ARCH-04 §6). Payment state is authoritative on `payments`; booking state is authoritative on `bookings`; reconciliation checks they agree (DB-06 §8.3).

## 2. What is stored — field-by-field policy

### 2.1 Stored (internal identity + gateway *references*)

| Field | Type | Source | Why stored |
|---|---|---|---|
| `paymentRef` | String, unique | **Generated internally** | Internal payment ID; **this exact value is sent to SSLCommerz as `tran_id`** — official guidance requires a unique `tran_id` per API call. It is the join key for every gateway query/validation/IPN |
| `bookingId` | ObjectId | internal | FK to booking |
| `bookingRef` | String | internal (denormalised) | Support lookup by PNR without a join (DB-04 §5) |
| `attempt` | Number | internal | 1,2, 3… per booking; supports "one active attempt" rule (FR-BK-09) |
| `amount` | Number | internal = booking `pricing.total` | Gateway **amount verification** (FR-PY-11): the validated amount must equal this |
| `currency` | String `"BDT"` | internal | Required by gateway init and amount check (NFR-CMP-04) |
| `status` | enum | internal | §1 |
| `gateway.sessionKey` | String | **init response** (session ID) | Official queries support lookup *by session ID*; links the attempt to the gateway session |
| `gateway.valId` | String, unique partial | **validation response** | Gateway's validation reference — the proof of validation; unique index U8 blocks replayed validation data |
| `gateway.bankTranId` | String | validation response | **Required by the refund API** (`initiateRefund` needs `bank_tran_id`) — the single most operationally important gateway value |
| `gateway.cardType`, `gateway.cardIssuer` | String | validation response | Informational display only ("Paid with Visa") — **not** sensitive credentials |
| `validation.validatedAt` | Date | internal | When validation completed |
| `validation.result` | String | validation response | Raw gateway result code/text (redacted of PII) — exact enum values confirmed at M5 (AD-OPEN-7) |
| `validation.mismatchReason` | String | internal | Set when checks fail (amount/currency/tran_id mismatch) → exception queue (AC-PY-08) |
| `ipn.receivedAt`, `ipn.count` | Date, Number | IPN delivery | Delivery bookkeeping; IPN is a *trigger*, not the source of truth (ARCH-04 §6) |
| `createdAt` / `updatedAt` | Date | internal | Timestamps (DB-01 §4) |

### 2.2 Deliberately NOT stored (FR-PY-07, NFR-SEC-04/05/14)

| Never stored | Why |
|---|---|
| Card number (PAN), CVV, expiry, cardholder name from the card | No card data touches our systems — hosted checkout only (ADR-006); storing any of these would bring PCI scope in |
| `store_passwd` / any SSLCommerz merchant credential | Server-side env config only; **"must not expose this to your client side code"** (official README) — and not persisted to DB either |
| Gateway request/response **raw payloads** | May contain credentials or unnecessary PII; store extracted *references* only. If debug logging of payloads is needed, it goes to redacted, access-controlled logs with short retention — never to `payments` |
| Bank account / wallet credentials of the payer | Not returned by hosted checkout; never requested |
| Full IPN POST body | Store `receivedAt`, `count`, and the *verified* outcome only |

**Redaction rule for any stored gateway string:** strip anything matching card/credential patterns before persisting `validation.result` or error text.

## 3. Gateway interaction points (what each official call writes)

Based on the official `sslcommerz-lts` library API (README verified 2026-12-13): `init`, `validate`, `initiateRefund`, `refundQuery`, `transactionQuery`.

| Official call | Trigger | Data written to `payments` / `refunds` |
|---|---|---|
| **`init`** | User clicks "Pay" | `payments`: status → `session_active`, `gateway.sessionKey` ← session ID from response; checkout URL returned to browser (not stored — transient) |
| **`validate`** | After redirect back (success or fail page), server-to-server | `payments`: `gateway.valId`, `gateway.bankTranId`, `gateway.cardType/Issuer`, `validation.*`; status → `validated`/`failed`; **on validated → booking confirm (DB-06 §3.2)** |
| **IPN** (dashboard-configured webhook) | Gateway pushes asynchronously | `payments`: `ipn.*` incremented; outcome cross-checked against `validate` — **IPN never confirms a booking by itself** (ARCH-04 §6); ambiguity → `pending_reported` |
| **`transactionQuery`** | Reconciliation / ambiguity resolution | Read-only: compares gateway-reported status with stored `status`; drives `pending_reported` resolution (§5) |
| **`initiateRefund`** | Admin approves refund (FR-RF-04) | `refunds`: status → `processing`, `gateway.refeId` (merchant refund reference sent), `gateway.bankTranId` (copied from payment), `gateway.refundRefId` ← returned refund reference |
| **`refundQuery`** | Refund status polling / verification | `refunds`: `gateway.lastQueriedAt`, status → `completed`/`failed`, `processedAt`/`failureReason` |

**Field-name mapping (gateway ↔ our schema):**

| Gateway concept | Our field | Notes |
|---|---|---|
| `tran_id` | `payments.paymentRef` | We generate it; uniqueness is our idempotency anchor |
| session ID (init response) | `payments.gateway.sessionKey` | Query-by-session support |
| `valId` (validation) | `payments.gateway.valId` | Unique partial index (U8) |
| `bank_tran_id` | `payments.gateway.bankTranId` → copied to `refunds.gateway.bankTranId` | Refund API input |
| refund `refeId` (our ref) | `refunds.gateway.refeId` | We generate |
| refund reference (theirs) | `refunds.gateway.refundRefId` | For `refundQuery` |
| amount / currency | `payments.amount` / `payments.currency` | Must match init and validation |

*(Exact response field spellings and result enums are confirmed against the live gateway at M5 — AD-OPEN-7. The mapping above follows the official library README; any deviation is corrected in this table at that checkpoint, not guessed.)*

## 4. Idempotency design

| Layer | Mechanism | Prevents |
|---|---|---|
| **Gateway call** | Unique `paymentRef` per attempt as `tran_id` (official: *unique tran_id for each api call*) | Replaying an init against the wrong attempt |
| **Record creation** | Unique index U7 on `paymentRef` | Two attempts sharing an id |
| **Validation insert** | Unique partial index U8 on `gateway.valId` | The same validation evidence recorded twice |
| **Validation → booking confirm** | Booking guard `status = pending_payment` (DB-06 §3.2) + payment guard `status ∈ {initiated, session_active}` | Double confirmation from duplicate validate/IPN (DB-06 §7.4) |
| **Refund creation** | Unique partial index U10 on `refunds.bookingId` (MVP: one refund per booking) | Double refund record for one booking |
| **Refund execution** | Refund guard `status ∈ {approved}` before `processing`; `refundRefId` recorded before re-issue | Double gateway refund call for one approval |
| **User-facing retry** | New attempt = new document with `attempt + 1` (never mutate a terminal attempt) | Retry corrupting history (P3) |

**Key idempotency rule:** *terminal payment records are immutable.* A retry never edits `failed` → `validated`; it creates attempt N+1. The only in-place transitions are within the lifecycle of a single attempt.

## 5. The validation gate (why confirmation is safe)

ARCH-04 §6/§7: the booking confirms only when **all** of these hold — each is a field check:

| # | Check | Data compared | On failure |
|---|---|---|---|
| 1 | `tran_id` matches an existing attempt | `payments.paymentRef` | Unknown tran_id → log, ignore (or exception if it matches a bookingRef pattern) |
| 2 | Amount equality | gateway amount ≡ `payments.amount` ≡ `bookings.pricing.total` | `mismatchAmount` → `pending_reported` + exception queue (never confirm) |
| 3 | Currency equality | gateway currency ≡ `payments.currency` (BDT) | `mismatchCurrency` → same |
| 4 | Validation status = SUCCESS (per gateway result semantics — AD-OPEN-7) | `validation.result` | → `failed` (definite) or `pending_reported` (ambiguous) |
| 5 | Booking still `pending_payment` | `bookings.status` guard | Already moved → abort (§7.3/7.5 in DB-06) |

**Only after 1–5 pass** does the confirm sequence run (DB-06 §3.2). This is why **IPN alone never confirms** — it may arrive before/without validation and lacks the full evidence set; it triggers a `transactionQuery`/`validate` re-check instead (ARCH-04 §6).

## 6. Refund data design

`refunds` collection (DB-03 §8). Lifecycle: `requested → approved → processing → completed | failed`.

| Concern | Design |
|---|---|
| Anchor | `paymentId` → the **validated** payment being refunded (its `bankTranId` is the gateway's refund handle) |
| Amount | ≤ payment `amount`; = booking `cancellation.policy.refundableAmount` snapshot (AC-CN-02) — computed once at cancellation, never re-derived |
| Policy snapshot | `policy { tierLabel, feeAmount, refundableAmount, computedAt }` — the terms shown to the user cannot drift (DB-04 §5) |
| Gateway refs | `refeId` (ours), `refundRefId` (theirs), `bankTranId` (copied) — §3 |
| Failure | `failed` + `failureReason` stays visible until manually resolved (FR-RF-07); re-issue is a guarded re-run of `initiateRefund` under `status = processing`/`failed` approval rules — **never** a second refund record (U10) |
| Booking mirror | `bookings.status: refund_pending → refunded` written alongside refund state changes where possible; mismatches found by reconciliation (DB-06 §8.3) |
| Never | Deleted, amount-edited, or silently dropped (P3) |

## 7. Reconciliation queries (read-only checks)

Run daily; results feed the Admin exception dashboard (FR-DB-04). Each check names its data sources.

| # | Check | Sources | Expected | On violation |
|---|---|---|---|---|
| R1 | Every `validated` payment has a `confirmed` (or later) booking | `payments` × `bookings` (by `bookingId`) | 1:1 | Exception: booking not confirmed → investigate W2 window or bug; **never auto-confirm** (seats may be sold) |
| R2 | Every `confirmed` booking has exactly one `validated` payment with equal amount | `bookings` × `payments` | equal `pricing.total` | Exception: amount mismatch or missing validation → hold refund operations, investigate |
| R3 | No booking `confirmed` *without* a payment `validated` older than the W5 window (e.g. 15 min) | both | — | Critical: possible guard bypass |
| R4 | `pending_reported` payments older than 1 h | `payments` (I12) | none | Resolve via `transactionQuery` (§3) → `validated`/`failed`, or escalate |
| R5 | Expired/swept bookings whose payment shows gateway SUCCESS | `bookings` × `payments` × `transactionQuery` | none unresolved | §7.5 compensation path (DB-06): refund or manual resolution |
| R6 | Every `refunded` booking has a `completed` refund ≤ payment amount | `bookings` × `refunds` | 1:1 | Exception queue |
| R7 | Every `completed` refund has a gateway `refundRefId` and recent `refundQuery` confirmation | `refunds` × gateway | yes | Re-query gateway; fix `processedAt` |
| R8 | Sum check per day: Σ `validated` payments (amount) per date vs gateway settlement report (manual/Phase 2 automated) | `payments` (I13) + gateway dashboard | equal | Financial investigation (NFR-DC-06) |

**R8 note:** automated settlement-file import is **Phase 2**; MVP does the sum check against the merchant dashboard (manual, weekly) — documented as an operational task, not a code task.

## 8. Retention and privacy

| Data | Retention | Basis |
|---|---|---|
| `payments` records (references, amounts, status) | Life of the booking + **≥ 5 years** financial practice *(assumption — confirm with legal, OQ-23)* | Financial record-keeping; append-only (P3) |
| `refunds` records | Same as payments | Same |
| Gateway reference strings (`valId`, `bankTranId`, `refundRefId`) | Same as their parent record | Needed for disputes/audits |
| Any accidental PII in `validation.result` | Redacted at write (§2.2) | NFR-SEC-14 |
| `audit_logs` for payment/refund admin actions | ≥ 12 months (NFR-SEC-10) | Security requirement |

**Deletion policy:** payments/refunds are **never deleted** by application paths (DB-01 P3). Retention-driven archival (if legal requires it) is a documented, reviewed offline process — not a user-facing feature.

## 9. Open items affecting payment data

| ID | Item | Impact |
|---|---|---|
| **AD-OPEN-7** | Exact SSLCommerz validation result enums, IPN field names, refund response fields unverified (portal unreachable) | `validation.result` enum + §3 field spellings confirmed at M5 — **data shape already accommodates** (strings + exception states) |
| OQ-10 | Payment providers beyond SSLCommerz | Adds a `provider` field (`"sslcommerz"`) to `payments`/`refunds` — one field, no structural change; each provider needs its own reference subdoc |
| OQ-09 | Payment window | `settings.paymentWindowMinutes` (already in DB-03 §12) |
| OQ-24 | Reconciliation cadence/automation | Determines whether §7 checks are a scheduled job (assumed daily) vs on-demand |
| OQ-23 | Retention periods | §8 values are assumptions pending legal guidance |

---

*End of DB-07. Next: `sample-documents.md`.*
