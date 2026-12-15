import { cn } from "@/lib/utils"
import type { BookingStatus, PaymentStatus, RefundStatus } from "@/lib/mock/types"

type Tone = "success" | "warning" | "info" | "destructive" | "muted"

const toneClasses: Record<Tone, string> = {
  success: "bg-success/10 text-success",
  warning: "bg-warning/15 text-warning",
  info: "bg-info/10 text-info",
  destructive: "bg-destructive/10 text-destructive",
  muted: "bg-muted text-muted-foreground",
}

const bookingLabels: Record<BookingStatus, { label: string; tone: Tone }> = {
  pending_payment: { label: "Pending payment", tone: "warning" },
  confirmed: { label: "Confirmed", tone: "success" },
  expired: { label: "Expired", tone: "muted" },
  cancelled_no_refund: { label: "Cancelled (no refund)", tone: "destructive" },
  cancelled: { label: "Cancelled", tone: "destructive" },
  refund_pending: { label: "Refund pending", tone: "info" },
  refunded: { label: "Refunded", tone: "success" },
  departed: { label: "Departed", tone: "muted" },
  completed: { label: "Completed", tone: "success" },
}

const paymentLabels: Record<PaymentStatus, { label: string; tone: Tone }> = {
  initiated: { label: "Initiated", tone: "muted" },
  session_active: { label: "Awaiting payment", tone: "warning" },
  validated: { label: "Paid", tone: "success" },
  failed: { label: "Failed", tone: "destructive" },
  cancelled: { label: "Cancelled at gateway", tone: "muted" },
  pending_reported: { label: "Awaiting confirmation", tone: "warning" },
  expired: { label: "Session expired", tone: "muted" },
}

const refundLabels: Record<RefundStatus, { label: string; tone: Tone }> = {
  requested: { label: "Requested", tone: "muted" },
  approved: { label: "Approved", tone: "info" },
  processing: { label: "Processing", tone: "info" },
  completed: { label: "Completed", tone: "success" },
  failed: { label: "Failed", tone: "destructive" },
}

interface StatusBadgeProps {
  status: string
  domain?: "booking" | "payment" | "refund"
  className?: string
}

/** Plain-text label for a booking status (used outside the badge too). */
export function bookingLabelsFor(status: string): string {
  return bookingLabels[status as BookingStatus]?.label ?? status
}

/**
 * Dot + text badge — colour never replaces the label (WCAG 1.4.1).
 * Mapping follows docs/06-ui-ux/design-system.md §6.
 */
export function StatusBadge({ status, domain = "booking", className }: StatusBadgeProps) {
  const table: Record<string, { label: string; tone: Tone }> =
    domain === "payment"
      ? (paymentLabels as Record<string, { label: string; tone: Tone }>)
      : domain === "refund"
        ? (refundLabels as Record<string, { label: string; tone: Tone }>)
        : (bookingLabels as Record<string, { label: string; tone: Tone }>)
  const entry = table[status] ?? { label: status, tone: "muted" as Tone }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        toneClasses[entry.tone],
        className
      )}
    >
      <span className="size-1.5 shrink-0 rounded-full bg-current" aria-hidden />
      {entry.label}
    </span>
  )
}

export function RoleChip({ role, className }: { role: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full bg-muted px-2 py-0.5 font-mono text-[11px] font-medium text-muted-foreground",
        className
      )}
    >
      {role}
    </span>
  )
}
