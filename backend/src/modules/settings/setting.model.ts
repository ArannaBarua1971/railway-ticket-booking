/**
 * Setting model — data layer (ARCH-02 §1.1).
 *
 * Collection: `settings` (DB-03).
 * Responsibilities: document structure, field-level validation, defaults and indexes.
 * Does NOT contain business workflows or state transitions — those live in settings.service.ts (ARCH-02 §1.1).
 * Field definitions follow docs/04-database/schema-specifications.md (DB-03) exactly.
 * Business policy values as data (payment window, max seats, booking horizon, cancellation tiers). Gateway credentials are never stored here — env only (FR-PY-12).
 *
 * PLACEHOLDER — created during the scaffolding phase; no business logic implemented yet.
 */
