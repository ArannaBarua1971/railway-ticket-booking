/**
 * Auth service — business logic and data access (ARCH-02 §1.4).
 *
 * Owns: workflows, state transitions, scoping/ownership checks and invariants for this module.
 * Data access: through the `session.model.ts` of this module only.
 * Cross-module calls go service-to-service, never controller-to-controller.
 * Registration, login, logout, current user and password change. Session records are owned here; identity reads delegate to the users module. Staff accounts are never created here (FR-AU-02 — admin users module only).
 *
 * PLACEHOLDER — created during the scaffolding phase; no business logic implemented yet.
 */
