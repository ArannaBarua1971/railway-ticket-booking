import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

/** Geometry-matched loading states — never a bare spinner inside a list. */

export function TrainRowSkeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex items-center gap-4 rounded-lg border bg-card px-4 py-4 sm:px-5",
        className
      )}
    >
      <div className="flex-1 space-y-2">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-3 w-24" />
      </div>
      <Skeleton className="h-8 w-36" />
      <Skeleton className="hidden h-8 w-24 sm:block" />
    </div>
  )
}

export function TableRowSkeletons({ rows = 6 }: { rows?: number }) {
  return (
    <div className="space-y-px overflow-hidden rounded-lg border bg-card">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 px-4 py-3.5">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-4 w-36" />
          <Skeleton className="hidden h-4 w-24 md:block" />
          <Skeleton className="ml-auto h-5 w-20 rounded-full" />
        </div>
      ))}
    </div>
  )
}

export function TicketSkeleton() {
  return (
    <div className="overflow-hidden rounded-lg border bg-card">
      <div className="space-y-3 p-5">
        <Skeleton className="h-5 w-44" />
        <Skeleton className="h-8 w-full max-w-md" />
        <Skeleton className="h-4 w-64" />
      </div>
      <div className="border-t border-dashed" />
      <div className="space-y-2 p-5">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-3/4" />
      </div>
    </div>
  )
}
