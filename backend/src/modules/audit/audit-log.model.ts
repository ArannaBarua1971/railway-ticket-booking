/**
 * AuditLog model — data layer (ARCH-02 §1.1).
 *
 * Collection: `audit_logs` (DB-03).
 * Responsibilities: document structure, field-level validation, defaults and indexes.
 * Does NOT contain business workflows or state transitions — those live in audit.service.ts (ARCH-02 §1.1).
 * Field definitions follow docs/04-database/schema-specifications.md (DB-03) exactly.
 * Audit writing is MVP (privileged staff actions are recorded — NFR-SEC-10). The /admin/audit-logs viewer is GATED (API-OPEN-12), so no route/controller exists yet.
 *
 * PLACEHOLDER — created during the scaffolding phase; no business logic implemented yet.
 */
