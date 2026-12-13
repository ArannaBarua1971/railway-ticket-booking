/**
 * Refund model — data layer (ARCH-02 §1.1).
 *
 * Collection: `refunds` (DB-03 §8).
 * Responsibilities: document structure, field-level validation, defaults and indexes.
 * Does NOT contain business workflows or state transitions — those live in refund.service.ts (ARCH-02 §1.1).
 * Field definitions follow docs/04-database/schema-specifications.md (DB-03) exactly.
 * Refund machine requested→approved→processing→completed|failed with gateway or manual execution (OQ-10 modes behind one interface, ARCH-04 §9).
 *
 * PLACEHOLDER — created during the scaffolding phase; no business logic implemented yet.
 */
