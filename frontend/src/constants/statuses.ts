/**
 * Status label maps for display (9 booking statuses, 7 payment statuses —
 * DB-03). Presentation only: state transitions happen exclusively on the server.
 */
export const BOOKING_STATUS_LABELS: Record<string, string> = {
  pending_payment: 'Pending payment',
  confirmed: 'Confirmed',
  expired: 'Expired',
  cancelled_no_refund: 'Cancelled (no refund)',
  cancelled: 'Cancelled',
  refund_pending: 'Refund pending',
  refunded: 'Refunded',
  departed: 'Departed',
  completed: 'Completed',
};
