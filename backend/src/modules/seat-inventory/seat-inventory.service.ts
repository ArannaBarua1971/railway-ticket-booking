/**
 * Seat inventory service — business logic and data access (ARCH-02 §1.4).
 *
 * Owns: workflows, state transitions, scoping/ownership checks and invariants for this module.
 * Data access: through the `seat-inventory.model.ts` of this module only.
 * Cross-module calls go service-to-service, never controller-to-controller.
 * Materialised per-(scheduleId, serviceDate, classCode) counters with atomic conditional updates — the only source of availability (ADR-004, ADR-011). Hold, release and confirm operations live here.
 *
 * PLACEHOLDER — created during the scaffolding phase; no business logic implemented yet.
 */
