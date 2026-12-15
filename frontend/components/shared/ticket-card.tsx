import { RouteLine } from "@/components/shared/route-line"
import { StatusBadge } from "@/components/shared/status-badge"
import { formatDate, formatDateTime, formatMoney } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { Booking } from "@/lib/mock/types"

interface TicketCardProps {
  booking: Booking
  className?: string
}

/**
 * The booking payload rendered as a ticket (FR-TK-01): main section,
 * punched divider, stub with reference and fare.
 */
export function TicketCard({ booking, className }: TicketCardProps) {
  const isCancelled = booking.status === "cancelled" || booking.status === "cancelled_no_refund"

  return (
    <article
      className={cn("relative overflow-hidden rounded-lg border bg-card", className)}
      aria-label={`Ticket for booking ${booking.bookingRef}`}
    >
      {isCancelled && (
        <span
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-12 border-4 border-destructive/30 px-4 py-1 font-heading text-3xl font-bold tracking-wide text-destructive/30 select-none sm:text-4xl"
          aria-hidden
        >
          CANCELLED
        </span>
      )}

      <header className="flex flex-wrap items-start justify-between gap-3 px-4 pt-4 pb-3 sm:px-6 sm:pt-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-sm font-semibold tracking-tight">
              {booking.bookingRef}
            </span>
            <StatusBadge status={booking.status} />
          </div>
          <h2 className="mt-1.5 flex flex-wrap items-baseline gap-x-2 text-lg font-semibold">
            {booking.trainName}
            <span className="font-mono text-sm font-normal text-muted-foreground">
              {booking.trainNumber}
            </span>
          </h2>
        </div>
        <div className="text-right text-xs text-muted-foreground">
          <div>Booked on</div>
          <div className="font-mono tnum">{formatDateTime(booking.createdAt)}</div>
        </div>
      </header>

      <div className="px-4 pb-3 sm:px-6">
        <RouteLine
          originCode={booking.origin.code}
          destinationCode={booking.destination.code}
          departureTime={booking.departureTime}
          arrivalTime={booking.arrivalTime}
        />
      </div>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 px-4 py-3 text-sm sm:grid-cols-4 sm:px-6">
        <div>
          <dt className="text-xs text-muted-foreground">Date</dt>
          <dd className="font-mono font-medium tnum">{formatDate(booking.date)}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Class</dt>
          <dd className="font-medium">{booking.className}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Seats</dt>
          <dd className="font-mono font-medium tnum">{booking.travellers.length}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Fare paid</dt>
          <dd className="font-mono font-medium tnum">{formatMoney(booking.total)}</dd>
        </div>
      </dl>

      {/* Punched divider between ticket and stub */}
      <div className="ticket-notch relative h-4" aria-hidden>
        <span className="absolute inset-x-3 top-1/2 -translate-y-1/2 border-t border-dashed border-border" />
      </div>

      <footer className="grid gap-4 px-4 pt-2 pb-4 sm:grid-cols-2 sm:px-6 sm:pb-5">
        <div>
          <h3 className="mb-1.5 text-xs font-medium text-muted-foreground">Passengers</h3>
            <ul className="space-y-1 text-sm">
              {booking.travellers.map((t, i) => (
                <li key={`${t.name}-${i}`} className="flex items-baseline justify-between gap-3">
                  <span className="min-w-0 truncate">
                    {t.name}
                    <span className="ml-1.5 text-xs text-muted-foreground">
                      {t.gender === "other" ? "" : t.gender}
                      {t.gender !== "other" ? ` · ${t.age}` : ""}
                    </span>
                  </span>
                  <span className="shrink-0 font-mono text-xs font-medium tnum">
                    {t.seatNumber}
                  </span>
                </li>
              ))}
            </ul>
        </div>
        <div className="sm:text-right">
          <h3 className="mb-1.5 text-xs font-medium text-muted-foreground">Contact</h3>
          <p className="font-mono text-sm">{booking.contactPhone}</p>
          <p className="font-mono text-sm break-all">{booking.contactEmail}</p>
        </div>
      </footer>
    </article>
  )
}
