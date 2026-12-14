/**
 * Bookings controller — HTTP layer, deliberately thin (ARCH-02 §1.3).
 *
 * Does: parse/validate request (params, query, body), call booking.service.ts, shape the response envelope
 *       (`{ data, meta? }` on success, `{ code, message, details? }` on error — API-01 §4, API-07).
 * Does NOT: contain business logic, call the database directly, or touch the payment gateway.
 * Booking lifecycle (9-state machine), hold-first creation, cancellation transitions, optional idempotency key (API-OPEN-11).
 *
 * PLACEHOLDER — created during the scaffolding phase; no business logic implemented yet.
 */


