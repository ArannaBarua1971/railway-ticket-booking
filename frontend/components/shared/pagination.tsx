import { ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface PaginationProps {
  page: number
  totalPages: number
  total?: number
  className?: string
}

/** Server-driven pagination display (static demo: buttons are placeholders). */
export function Pagination({ page, totalPages, total, className }: PaginationProps) {
  if (totalPages <= 1) return null

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-between gap-3 sm:flex-row",
        className
      )}
    >
      {total !== undefined && (
        <p className="text-sm text-muted-foreground">
          {total.toLocaleString("en-US")} results · page {page} of {totalPages}
        </p>
      )}
      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" disabled={page <= 1} aria-label="Previous page">
          <ChevronLeft />
          Previous
        </Button>
        <span className="font-mono text-sm tnum text-muted-foreground">
          {page} / {totalPages}
        </span>
        <Button variant="outline" size="sm" disabled={page >= totalPages} aria-label="Next page">
          Next
          <ChevronRight />
        </Button>
      </div>
    </div>
  )
}
