/**
 * Refunds controller — HTTP layer, deliberately thin (ARCH-02 §1.3).
 *
 * Does: parse/validate request (params, query, body), call refund.service.ts, shape the response envelope
 *       (`{ data, meta? }` on success, `{ code, message, details? }` on error — API-01 §4, API-07).
 * Does NOT: contain business logic, call the database directly, or touch the payment gateway.
 * Refund machine requested→approved→processing→completed|failed with gateway or manual execution (OQ-10 modes behind one interface, ARCH-04 §9).
 *
 * PLACEHOLDER — created during the scaffolding phase; no business logic implemented yet.
 */
