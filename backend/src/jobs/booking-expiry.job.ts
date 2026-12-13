/**
 * Booking expiry sweep (ADR-005, DB-06 §5): in-process scheduler that expires
 * `pending_payment` bookings past expiresAt and releases their inventory holds
 * (W1), then handles stale non-terminal payment records.
 * Runs at a fixed interval; must be safe to run concurrently with requests
 * (conditional atomic updates only — ADR-004).
 * PLACEHOLDER — no implementation during scaffolding.
 */
export {};
