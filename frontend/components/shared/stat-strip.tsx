import { cn } from "@/lib/utils"

export interface StatItem {
  label: string
  value: string
  hint?: string
  tone?: "default" | "success" | "warning" | "destructive"
}

const toneClasses = {
  default: "text-foreground",
  success: "text-success",
  warning: "text-warning",
  destructive: "text-destructive",
}

/**
 * KPI strip — figures separated by hairlines instead of a grid of boxed cards.
 * Tabular numerals keep the columns aligned like a timetable.
 */
export function StatStrip({ items, className }: { items: StatItem[]; className?: string }) {
  return (
    <div
      className={cn(
        "grid grid-cols-2 divide-x divide-y overflow-hidden rounded-lg border bg-card sm:grid-cols-3 lg:grid-cols-4 lg:divide-y-0",
        className
      )}
    >
      {items.map((item) => (
        <div key={item.label} className="flex min-w-0 flex-col gap-0.5 px-4 py-3.5 sm:px-5">
          <span className="truncate text-xs text-muted-foreground">{item.label}</span>
          <span
            className={cn(
              "font-mono text-xl leading-tight font-semibold tnum sm:text-2xl",
              toneClasses[item.tone ?? "default"]
            )}
          >
            {item.value}
          </span>
          {item.hint && <span className="truncate text-xs text-muted-foreground">{item.hint}</span>}
        </div>
      ))}
    </div>
  )
}
