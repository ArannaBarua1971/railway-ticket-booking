/**
 * Operators controller — HTTP layer, deliberately thin (ARCH-02 §1.3).
 *
 * Does: parse/validate request (params, query, body), call operator.service.ts, shape the response envelope
 *       (`{ data, meta? }` on success, `{ code, message, details? }` on error — API-01 §4, API-07).
 * Does NOT: contain business logic, call the database directly, or touch the payment gateway.
 * An operator is a user with role=operator (DB-01 §3 — no operators collection). This module owns operator scoping rules (which trains/schedules/bookings are in scope — OQ-02) and the composition of operator-facing endpoints.
 *
 * PLACEHOLDER — created during the scaffolding phase; no business logic implemented yet.
 */
