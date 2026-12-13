/**
 * Operators service — business logic and data access (ARCH-02 §1.4).
 *
 * Owns: workflows, state transitions, scoping/ownership checks and invariants for this module.
 * Data access: read-only projections of other modules’ collections (this module owns no collection — DB-01 §3).
 * Cross-module calls go service-to-service, never controller-to-controller.
 * An operator is a user with role=operator (DB-01 §3 — no operators collection). This module owns operator scoping rules (which trains/schedules/bookings are in scope — OQ-02) and the composition of operator-facing endpoints.
 *
 * PLACEHOLDER — created during the scaffolding phase; no business logic implemented yet.
 */
