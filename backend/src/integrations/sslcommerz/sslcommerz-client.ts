/**
 * SSLCommerz gateway client — the ONLY module allowed to talk to SSLCommerz
 * (ARCH-04 §1, ADR-006/007: hosted checkout; nothing else touches card flows).
 *
 * Official surface (verified from the `sslcommerz-lts` README, ARCH-04 §1):
 *   init(data)                        -> { GatewayPageURL }   (hosted checkout)
 *   validate({ val_id })              -> transaction verification (the truth)
 *   transactionQueryBy*               -> ambiguity resolution / reconciliation
 *   initiateRefund({ ... })           -> refund execution
 *   refundQuery({ refund_ref_id })    -> refund status
 *
 * Rules: credentials come from config only (env — FR-PY-12, never in code/URLs/logs);
 * every call has a bounded timeout (NFR-ERR-07); timeout != failure (ARCH-04 §11).
 * Exact payload field names / result enums verify at M5 (AD-OPEN-7 / API-OPEN-1).
 * PLACEHOLDER — no implementation during scaffolding.
 */
export {};
