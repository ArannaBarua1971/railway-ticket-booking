/**
 * Notification model — data layer (ARCH-02 §1.1).
 *
 * Collection: `notifications` (DB-03 §10).
 * Responsibilities: document structure, field-level validation, defaults and indexes.
 * Does NOT contain business workflows or state transitions — those live in notification.service.ts (ARCH-02 §1.1).
 * Field definitions follow docs/04-database/schema-specifications.md (DB-03) exactly.
 * In-app notification feed (create/list/mark-read). Email/SMS delivery channels are OQ-16 and out of MVP.
 *
 * PLACEHOLDER — created during the scaffolding phase; no business logic implemented yet.
 */
