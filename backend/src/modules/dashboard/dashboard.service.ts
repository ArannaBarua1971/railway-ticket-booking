/**
 * Dashboard service — business logic and data access (ARCH-02 §1.4).
 *
 * Owns: workflows, state transitions, scoping/ownership checks and invariants for this module.
 * Data access: read-only projections of other modules’ collections (this module owns no collection — DB-01 §3).
 * Cross-module calls go service-to-service, never controller-to-controller.
 * Read-only aggregate queries (KPIs, status distribution, exception queues) with role-based scoping. Never writes data.
 *
 * PLACEHOLDER — created during the scaffolding phase; no business logic implemented yet.
 */
