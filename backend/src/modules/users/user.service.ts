/**
 * Users service — business logic and data access (ARCH-02 §1.4).
 *
 * Owns: workflows, state transitions, scoping/ownership checks and invariants for this module.
 * Data access: through the `user.model.ts` of this module only.
 * Cross-module calls go service-to-service, never controller-to-controller.
 * All account records (passenger/operator/admin). Profile edits, admin listing, staff provisioning, deactivation — no deletes anywhere.
 *
 * PLACEHOLDER — created during the scaffolding phase; no business logic implemented yet.
 */
