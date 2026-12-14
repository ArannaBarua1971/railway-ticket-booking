/**
 * Cancellations controller — HTTP layer, deliberately thin (ARCH-02 §1.3).
 *
 * Does: parse/validate request (params, query, body), call cancellation.service.ts, shape the response envelope
 *       (`{ data, meta? }` on success, `{ code, message, details? }` on error — API-01 §4, API-07).
 * Does NOT: contain business logic, call the database directly, or touch the payment gateway.
 * Cancellation policy evaluation and state transitions operate on the booking’s embedded cancellation record — no cancellations collection (DB-01 §3). Refund records belong to the refunds module.
 *
 * PLACEHOLDER — created during the scaffolding phase; no business logic implemented yet.
 */
