/**
 * Cancellations routes — endpoint definitions + middleware composition only (ARCH-02 §1.2).
 *
 * Mount prefix: `/api/v1(cancellation inside POST /bookings/{bookingRef}/cancel)` (contract: docs/05-api/, FR-CN-01…09 · API-03 §2.4 · DB-01 §3).
 * Responsible for: HTTP method/path declarations, validation middleware, auth/role guards (REQ-02 §5).
 * Not responsible for: business rules or DB access — handlers are thin controllers.
 * Wiring: server.ts → app.ts → routes/index.ts → here.
 *
 * PLACEHOLDER — created during the scaffolding phase; no business logic implemented yet.
 */
