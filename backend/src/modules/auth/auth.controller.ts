/**
 * Auth controller — HTTP layer, deliberately thin (ARCH-02 §1.3).
 *
 * Does: parse/validate request (params, query, body), call auth.service.ts, shape the response envelope
 *       (`{ data, meta? }` on success, `{ code, message, details? }` on error — API-01 §4, API-07).
 * Does NOT: contain business logic, call the database directly, or touch the payment gateway.
 * Registration, login, logout, current user and password change. Session records are owned here; identity reads delegate to the users module. Staff accounts are never created here (FR-AU-02 — admin users module only).
 *
 * PLACEHOLDER — created during the scaffolding phase; no business logic implemented yet.
 */
