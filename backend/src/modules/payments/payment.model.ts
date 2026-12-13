/**
 * Payment model — data layer (ARCH-02 §1.1).
 *
 * Collection: `payments` (DB-03 §7).
 * Responsibilities: document structure, field-level validation, defaults and indexes.
 * Does NOT contain business workflows or state transitions — those live in payment.service.ts (ARCH-02 §1.1).
 * Field definitions follow docs/04-database/schema-specifications.md (DB-03) exactly.
 * Payment attempts, gateway session lifecycle, validation gate and IPN handling. All gateway calls are delegated to integrations/sslcommerz — never invoked from controllers (ARCH-04).
 *
 * PLACEHOLDER — created during the scaffolding phase; no business logic implemented yet.
 */
