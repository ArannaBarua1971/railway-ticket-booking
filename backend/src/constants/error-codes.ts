/**
 * Error codes are catalogue entries in docs/05-api/error-handling.md (API-07 §3):
 * stable, UPPER_SNAKE_CASE, namespaced by domain (AUTH_*, BOOKING_*, PAYMENT_*,
 * REFUND_*, VAL_*). Clients branch on `code`, never on `message`.
 * PLACEHOLDER — add typed constants here as endpoints are implemented, keeping
 * them in lockstep with API-07 (a doc-consistency check exists in the API phase).
 */
export {};
