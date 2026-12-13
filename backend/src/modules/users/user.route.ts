/**
 * Users routes — endpoint definitions + middleware composition only (ARCH-02 §1.2).
 *
 * Mount prefix: `/api/v1/admin/users (+ profile fields on /auth/me)` (contract: docs/05-api/, FR-PM-01…04, FR-OM-01…05 · API-02, API-05 §2).
 * Responsible for: HTTP method/path declarations, validation middleware, auth/role guards (REQ-02 §5).
 * Not responsible for: business rules or DB access — handlers are thin controllers.
 * Wiring: server.ts → app.ts → routes/index.ts → here.
 *
 * PLACEHOLDER — created during the scaffolding phase; no business logic implemented yet.
 */
