/**
 * Passengers controller — HTTP layer, deliberately thin (ARCH-02 §1.3).
 *
 * Does: parse/validate request (params, query, body), call passenger.service.ts, shape the response envelope
 *       (`{ data, meta? }` on success, `{ code, message, details? }` on error — API-01 §4, API-07).
 * Does NOT: contain business logic, call the database directly, or touch the payment gateway.
 * Traveller data is embedded in bookings — there is no passengers collection (DB-01 §3). This module provides traveller validation, operator-scoped passenger lookup (FR-PI-06) and contact helpers.
 *
 * PLACEHOLDER — created during the scaffolding phase; no business logic implemented yet.
 */
