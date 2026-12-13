/**
 * Bookings validation — request schemas for this module.
 *
 * Rules come from docs/04-database/ (DB-03 field rules) and docs/05-api/ (FR-BK-01…11, FR-BH-* · API-03 §2, API-05 §4).
 * Failures map to HTTP 400 `VALIDATION_ERROR` with per-field `details[]` (API-07 §5).
 * Shared checks (ObjectId, pagination, date ranges) live in src/validators/ — do not duplicate them.
 * Note: the validation library is not yet selected (not decided in docs) — see PROJECT_STRUCTURE.md.
 *
 * PLACEHOLDER — created during the scaffolding phase; no business logic implemented yet.
 */
