/**
 * Schedules service — business logic and data access (ARCH-02 §1.4).
 *
 * Owns: workflows, state transitions, scoping/ownership checks and invariants for this module.
 * Data access: through the `schedule.model.ts` of this module only.
 * Cross-module calls go service-to-service, never controller-to-controller.
 * Recurring schedule patterns (operating days, times, classes, optional stops) with pause/resume and future-instance edits only — sold history is never rewritten (FR-SC-03).
 *
 * PLACEHOLDER — created during the scaffolding phase; no business logic implemented yet.
 */
