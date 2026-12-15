import Link from "next/link"
import { RouteLine } from "@/components/shared/route-line"
import { formatDuration, formatMoney } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { ScheduleResult } from "@/lib/mock/types"

interface TrainCardProps {
  schedule: ScheduleResult
  /** Where "Select train" leads — public details vs passenger seat selection. */
  linkBase?: string
  className?: string
}

function seatLabel(remaining: number) {
  if (remaining === 0) return { text: "Sold out", tone: "text-destructive" }
  if (remaining <= 3) return { text: `${remaining} seats left`, tone: "text-warning" }
  return { text: `${remaining} seats`, tone: "text-muted-foreground" }
}

/** Search result row: identity, journey line, fare, availability, CTA. */
export function TrainCard({ schedule, linkBase = "/trains", className }: TrainCardProps) {
  const fareFrom = Math.min(...schedule.classes.map((c) => c.fare))

  return (
    <article
      className={cn(
        "overflow-hidden rounded-lg border bg-card transition-colors hover:border-primary/40",
        className
      )}
    >
      <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:gap-6 sm:p-5">
        <div className="min-w-0 flex-1">
          <div className="mb-2.5 flex items-baseline gap-2">
            <span className="font-mono text-xs font-medium text-muted-foreground">
              {schedule.trainNumber}
            </span>
            <h3 className="truncate text-sm font-semibold sm:text-[15px]">
              {schedule.trainName}
            </h3>
          </div>
          <RouteLine
            originCode={schedule.origin.code}
            destinationCode={schedule.destination.code}
            departureTime={schedule.departureTime}
            arrivalTime={schedule.arrivalTime}
            durationLabel={formatDuration(schedule.durationMinutes)}
          />
        </div>

        <div className="flex items-center justify-between gap-4 border-t pt-3 sm:flex-col sm:justify-center sm:border-t-0 sm:border-l sm:pt-0 sm:pl-6">
          <div className="sm:text-right">
            <div className="text-xs text-muted-foreground">Fare from</div>
            <div className="font-mono text-lg font-semibold tnum">{formatMoney(fareFrom)}</div>
          </div>
          <Link
            href={`${linkBase}/${schedule.scheduleId}`}
            className="inline-flex h-8 shrink-0 items-center justify-center rounded-lg bg-primary px-3.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            Select train
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 border-t bg-muted/30 px-4 py-2.5 sm:px-5">
        {schedule.classes.map((cls) => {
          const seat = seatLabel(cls.remaining)
          return (
            <span
              key={cls.code}
              className="inline-flex items-center gap-1.5 rounded-md border bg-card px-2 py-1 text-xs"
            >
              <span className="font-medium">{cls.name}</span>
              <span className="font-mono tnum text-muted-foreground">{formatMoney(cls.fare)}</span>
              <span className={cn("font-medium", seat.tone)}>· {seat.text}</span>
            </span>
          )
        })}
      </div>
    </article>
  )
}
