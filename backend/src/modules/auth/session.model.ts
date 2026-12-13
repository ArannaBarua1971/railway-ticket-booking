/**
 * Session model — data layer (ARCH-02 §1.1).
 *
 * Collection: `sessions` (DB-03 §9).
 * Responsibilities: document structure, field-level validation, defaults and indexes.
 * Does NOT contain business workflows or state transitions — those live in auth.service.ts (ARCH-02 §1.1).
 * Field definitions follow docs/04-database/schema-specifications.md (DB-03) exactly.
 * Registration, login, logout, current user and password change. Session records are owned here; identity reads delegate to the users module. Staff accounts are never created here (FR-AU-02 — admin users module only).
 *
 * PLACEHOLDER — created during the scaffolding phase; no business logic implemented yet.
 */
