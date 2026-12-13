/**
 * SeatInventory model — data layer (ARCH-02 §1.1).
 *
 * Collection: `seat_inventories` (DB-03).
 * Responsibilities: document structure, field-level validation, defaults and indexes.
 * Does NOT contain business workflows or state transitions — those live in seat-inventory.service.ts (ARCH-02 §1.1).
 * Field definitions follow docs/04-database/schema-specifications.md (DB-03) exactly.
 * Materialised per-(scheduleId, serviceDate, classCode) counters with atomic conditional updates — the only source of availability (ADR-004, ADR-011). Hold, release and confirm operations live here.
 *
 * PLACEHOLDER — created during the scaffolding phase; no business logic implemented yet.
 */
