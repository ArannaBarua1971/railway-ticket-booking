import Link from "next/link"
import { TrainFront } from "lucide-react"
import { cn } from "@/lib/utils"

interface BrandProps {
  href?: string
  tone?: "light" | "dark"
  className?: string
}

/** Wordmark: track icon + condensed heading — used in headers and sidebars. */
export function Brand({ href = "/", tone = "light", className }: BrandProps) {
  return (
    <Link
      href={href}
      className={cn(
        "flex items-center gap-2 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
        className
      )}
      aria-label="Railway home"
    >
      <span
        className={cn(
          "flex size-7 items-center justify-center rounded-md",
          tone === "dark" ? "bg-white/10 text-signal" : "bg-primary text-primary-foreground"
        )}
      >
        <TrainFront className="size-4" strokeWidth={2} aria-hidden />
      </span>
      <span
        className={cn(
          "font-heading text-lg font-bold tracking-tight",
          tone === "dark" ? "text-sidebar-foreground" : "text-foreground"
        )}
      >
        Railway
      </span>
    </Link>
  )
}
