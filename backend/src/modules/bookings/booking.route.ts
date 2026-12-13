/**
 * Bookings routes — endpoint definitions + middleware composition only (ARCH-02 §1.2).
 *
 * Mount prefix: `/api/v1/bookings, /admin/bookings, /operator/bookings` (contract: docs/05-api/, FR-BK-01…11, FR-BH-* · API-03 §2, API-05 §4).
 * Responsible for: HTTP method/path declarations, validation middleware, auth/role guards (REQ-02 §5).
 * Not responsible for: business rules or DB access — handlers are thin controllers.
 * Wiring: server.ts → app.ts → routes/index.ts → here.
 *
 * PLACEHOLDER — created during the scaffolding phase; no business logic implemented yet.
 */
