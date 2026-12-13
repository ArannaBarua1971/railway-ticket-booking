/**
 * Audit service — business logic and data access (ARCH-02 §1.4).
 *
 * Owns: workflows, state transitions, scoping/ownership checks and invariants for this module.
 * Data access: through the `audit-log.model.ts` of this module only.
 * Cross-module calls go service-to-service, never controller-to-controller.
 * Audit writing is MVP (privileged staff actions are recorded — NFR-SEC-10). The /admin/audit-logs viewer is GATED (API-OPEN-12), so no route/controller exists yet.
 *
 * PLACEHOLDER — created during the scaffolding phase; no business logic implemented yet.
 */
