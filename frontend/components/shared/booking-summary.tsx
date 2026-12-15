import { cn } from "@/lib/utils"
import { formatMoney } from "@/lib/format"

export interface SummaryLine {
  label: string
  value: string
  muted?: boolean
}

interface BookingSummaryProps {
  title?: string
  lines: SummaryLine[]
  totalLabel?: string
  total: string
  footer?: React.ReactNode
  className?: string
}

/** Fare breakdown — every figure comes from the server contract, displayed as-is. */
export function BookingSummary({
  title = "Booking summary",
  lines,
  totalLabel = "Total payable",
  total,
  footer,
  className,
}: BookingSummaryProps) {
  return (
    <div className={cn("overflow-hidden rounded-lg border bg-card", className)}>
      <h2 className="border-b px-4 py-3 text-sm font-semibold sm:px-5">{title}</h2>
      <dl className="space-y-2.5 px-4 py-4 text-sm sm:px-5">
        {lines.map((line) => (
          <div
            key={line.label}
            className={cn(
              "flex items-baseline justify-between gap-4",
              line.muted && "text-muted-foreground"
            )}
          >
            <dt className="min-w-0">{line.label}</dt>
            <dd className={cn("shrink-0 text-right font-mono tnum", !line.muted && "font-medium")}>
              {line.value}
            </dd>
          </div>
        ))}
      </dl>
      <div className="flex items-baseline justify-between gap-4 border-t bg-muted/40 px-4 py-3.5 sm:px-5">
        <span className="text-sm font-semibold">{totalLabel}</span>
        <span className="font-mono text-lg font-semibold tnum">{total}</span>
      </div>
      {footer && (
        <div className="border-t px-4 py-3 text-xs text-muted-foreground sm:px-5">{footer}</div>
      )}
    </div>
  )
}

/** Convenience: build summary lines from class fares. */
export function fareLines(
  items: { name: string; quantity: number; unitFare: number }[]
): SummaryLine[] {
  return items.map((item) => ({
    label: `${item.quantity} × ${item.name}`,
    value: formatMoney(item.unitFare * item.quantity),
  }))
}
