/**
 * Refunds service — business logic and data access (ARCH-02 §1.4).
 *
 * Owns: workflows, state transitions, scoping/ownership checks and invariants for this module.
 * Data access: through the `refund.model.ts` of this module only.
 * Cross-module calls go service-to-service, never controller-to-controller.
 * Refund machine requested→approved→processing→completed|failed with gateway or manual execution (OQ-10 modes behind one interface, ARCH-04 §9).
 *
 * PLACEHOLDER — created during the scaffolding phase; no business logic implemented yet.
 */
