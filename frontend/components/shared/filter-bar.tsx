import { cn } from "@/lib/utils"

/** Filter toolbar container — controls sit inline on desktop, wrap on mobile. */
export function FilterBar({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-end gap-3 rounded-lg border bg-card px-4 py-3",
        className
      )}
    >
      {children}
    </div>
  )
}

/** Label + control pair inside a FilterBar. */
export function FilterField({
  label,
  children,
  className,
}: {
  label: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <label className={cn("flex min-w-0 flex-col gap-1", className)}>
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      {children}
    </label>
  )
}
