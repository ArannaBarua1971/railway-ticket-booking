"use client"

import { useState } from "react"
import { CircleAlert, RotateCcw } from "lucide-react"
import { InfoNote } from "@/components/shared/info-note"
import { StatusBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { formatDate, formatMoney } from "@/lib/format"
import type { Booking } from "@/lib/mock/types"

interface BookingActionsProps {
  booking: Booking
}

/**
 * Cancel / refund UI design. The dialog and success note are local
 * visual states — no cancellation or refund is actually requested.
 */
export function BookingActions({ booking }: BookingActionsProps) {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [cancelled, setCancelled] = useState(false)

  const canCancel = booking.status === "confirmed" || booking.status === "pending_payment"
  const isRefunded = booking.status === "refunded" || booking.status === "refund_pending"

  if (cancelled || booking.cancellation) {
    const c = booking.cancellation
    return (
      <InfoNote icon={RotateCcw} tone="neutral">
        <span className="font-medium">Cancelled on {formatDate(c?.cancelledAt ?? booking.date)}</span>
        {c && (
          <>
            {" "}
            · {c.feePercent}% fee ({formatMoney(c.feeAmount)}) · refund of{" "}
            <span className="font-mono font-medium tnum">{formatMoney(c.refundAmount)}</span> to the
            original payment method.
          </>
        )}
        {!c && " This booking was cancelled."}
      </InfoNote>
    )
  }

  if (isRefunded || booking.refund) {
    const r = booking.refund
    return (
      <InfoNote icon={RotateCcw} tone="success">
        <span className="font-medium">Refund {r ? formatMoney(r.amount) : ""}</span>
        {r && (
          <>
            {" "}
            · <StatusBadge status={r.status} domain="refund" className="align-middle" /> ·{" "}
            <span className="font-mono">{r.refundRef}</span>
          </>
        )}
      </InfoNote>
    )
  }

  if (!canCancel) return null

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => setDialogOpen(true)}>
          Cancel booking
        </Button>
        <Button variant="ghost">Download ticket</Button>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel booking {booking.bookingRef}?</DialogTitle>
            <DialogDescription>
              The seats are released immediately. Cancellation fees depend on how close the
              departure is — you’ll see the exact refund before anything happens.
            </DialogDescription>
          </DialogHeader>

          <InfoNote icon={CircleAlert} tone="warning">
            This is a design preview. No booking is cancelled and no refund is initiated here.
          </InfoNote>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Keep booking
            </Button>
            {/* Placeholder — visual demo only */}
            <Button
              variant="destructive"
              onClick={() => {
                setDialogOpen(false)
                setCancelled(true)
              }}
            >
              Cancel booking
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
