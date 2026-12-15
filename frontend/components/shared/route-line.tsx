import { cn } from "@/lib/utils"

interface RouteLineProps {
  originCode: string
  destinationCode: string
  departureTime?: string
  arrivalTime?: string
  durationLabel?: string
  className?: string
}

/**
 * The journey motif: origin ●────────● destination with times and duration.
 * Used in train cards, search results, dashboards and tickets.
 */
export function RouteLine({
  originCode,
  destinationCode,
  departureTime,
  arrivalTime,
  durationLabel,
  className,
}: RouteLineProps) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <div className="shrink-0 text-left">
        {departureTime && (
          <div className="font-mono text-base leading-tight font-medium tnum">
            {departureTime}
          </div>
        )}
        <div className="text-xs leading-tight font-medium text-muted-foreground">
          {originCode}
        </div>
      </div>

      <div className="min-w-10 flex-1">
        <div className="relative h-px w-full bg-border">
          <span className="absolute -top-[3px] -left-[3px] size-[7px] rounded-full bg-primary" />
          <span className="absolute -right-[3px] -top-[3px] size-[7px] rounded-full bg-primary" />
        </div>
        {durationLabel && (
          <div className="mt-1 text-center text-[11px] text-muted-foreground">
            {durationLabel}
          </div>
        )}
      </div>

      <div className="shrink-0 text-right">
        {arrivalTime && (
          <div className="font-mono text-base leading-tight font-medium tnum">
            {arrivalTime}
          </div>
        )}
        <div className="text-xs leading-tight font-medium text-muted-foreground">
          {destinationCode}
        </div>
      </div>
    </div>
  )
}
