/**
 * Schedule model — data layer (ARCH-02 §1.1).
 *
 * Collection: `schedules` (DB-03 §4).
 * Responsibilities: document structure, field-level validation, defaults and indexes.
 * Does NOT contain business workflows or state transitions — those live in schedule.service.ts (ARCH-02 §1.1).
 * Field definitions follow docs/04-database/schema-specifications.md (DB-03) exactly.
 * Recurring schedule patterns (operating days, times, classes, optional stops) with pause/resume and future-instance edits only — sold history is never rewritten (FR-SC-03).
 *
 * PLACEHOLDER — created during the scaffolding phase; no business logic implemented yet.
 */
