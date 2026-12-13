/**
 * Notifications service — business logic and data access (ARCH-02 §1.4).
 *
 * Owns: workflows, state transitions, scoping/ownership checks and invariants for this module.
 * Data access: through the `notification.model.ts` of this module only.
 * Cross-module calls go service-to-service, never controller-to-controller.
 * In-app notification feed (create/list/mark-read). Email/SMS delivery channels are OQ-16 and out of MVP.
 *
 * PLACEHOLDER — created during the scaffolding phase; no business logic implemented yet.
 */
