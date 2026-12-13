/**
 * Stations controller — HTTP layer, deliberately thin (ARCH-02 §1.3).
 *
 * Does: parse/validate request (params, query, body), call station.service.ts, shape the response envelope
 *       (`{ data, meta? }` on success, `{ code, message, details? }` on error — API-01 §4, API-07).
 * Does NOT: contain business logic, call Mongoose directly, or touch the payment gateway.
 * Station create/edit/deactivate (never delete — FR-ST-03) plus the public station picker list.
 *
 * PLACEHOLDER — created during the scaffolding phase; no business logic implemented yet.
 */
