/**
 * Booking model — data layer (ARCH-02 §1.1).
 *
 * Collection: `bookings` (DB-03 §6).
 * Responsibilities: document structure, field-level validation, defaults and indexes.
 * Does NOT contain business workflows or state transitions — those live in booking.service.ts (ARCH-02 §1.1).
 * Field definitions follow docs/04-database/schema-specifications.md (DB-03) exactly.
 * Booking lifecycle (9-state machine), hold-first creation, cancellation transitions, optional idempotency key (API-OPEN-11).
 *
 * PLACEHOLDER — created during the scaffolding phase; no business logic implemented yet.
 */
