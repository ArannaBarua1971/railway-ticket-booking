/**
 * Payment status enum — the 7 legal values (DB-03 §7).
 * Terminal vs non-terminal classification drives the one-attempt-in-flight rule
 * (FR-BK-09) and duplicate-notification idempotency (API-06 §6).
 */
export const PAYMENT_STATUSES = [
  'initiated',
  'session_active',
  'validated',
  'failed',
  'cancelled',
  'pending_reported',
  'expired',
] as const;

export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];
