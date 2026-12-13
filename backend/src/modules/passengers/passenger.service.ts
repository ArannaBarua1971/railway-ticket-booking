/**
 * Passengers service — business logic and data access (ARCH-02 §1.4).
 *
 * Owns: workflows, state transitions, scoping/ownership checks and invariants for this module.
 * Data access: read-only projections of other modules’ collections (this module owns no collection — DB-01 §3).
 * Cross-module calls go service-to-service, never controller-to-controller.
 * Traveller data is embedded in bookings — there is no passengers collection (DB-01 §3). This module provides traveller validation, operator-scoped passenger lookup (FR-PI-06) and contact helpers.
 *
 * PLACEHOLDER — created during the scaffolding phase; no business logic implemented yet.
 */
