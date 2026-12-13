/**
 * Booking status enum — the 9 legal values (REQ-05 §6, DB-03 §6).
 * Transitions are enforced by the bookings service via atomic conditional
 * updates (ADR-004); never add a value here without an approved state machine.
 */
export const BOOKING_STATUSES = [
  'pending_payment',
  'confirmed',
  'expired',
  'cancelled_no_refund',
  'cancelled',
  'refund_pending',
  'refunded',
  'departed',
  'completed',
] as const;

export type BookingStatus = (typeof BOOKING_STATUSES)[number];
