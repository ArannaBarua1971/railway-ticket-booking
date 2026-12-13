/**
 * Search routes — endpoint definitions + middleware composition only (ARCH-02 §1.2).
 *
 * Mount prefix: `/api/v1/search/schedules, /schedules/{scheduleId}/availability` (contract: docs/05-api/, FR-SE-01…07, FR-AV-01 · API-03 §1).
 * Responsible for: HTTP method/path declarations, validation middleware, auth/role guards (REQ-02 §5).
 * Not responsible for: business rules or DB access — handlers are thin controllers.
 * Wiring: server.ts → app.ts → routes/index.ts → here.
 *
 * PLACEHOLDER — created during the scaffolding phase; no business logic implemented yet.
 */
