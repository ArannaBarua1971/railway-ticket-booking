/**
 * Tickets service — business logic and data access (ARCH-02 §1.4).
 *
 * Owns: workflows, state transitions, scoping/ownership checks and invariants for this module.
 * Data access: read-only projections of other modules’ collections (this module owns no collection — DB-01 §3).
 * Cross-module calls go service-to-service, never controller-to-controller.
 * Tickets are projections of booking data — there is no tickets collection (DB-01 §3). This module assembles the ticket payload and printable status from the booking snapshot.
 *
 * PLACEHOLDER — created during the scaffolding phase; no business logic implemented yet.
 */
