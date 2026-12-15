import type { LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"

interface InfoNoteProps {
  icon?: LucideIcon
  tone?: "info" | "warning" | "success" | "neutral"
  children: React.ReactNode
  className?: string
}

const tones = {
  info: "border-info/25 bg-info/5 text-foreground",
  warning: "border-warning/30 bg-warning/5 text-foreground",
  success: "border-success/25 bg-success/5 text-foreground",
  neutral: "border-border bg-muted/50 text-foreground",
}

/** Inline explanatory note — policy, countdown, or system state in context. */
export function InfoNote({ icon: Icon, tone = "info", children, className }: InfoNoteProps) {
  return (
    <div
      className={cn(
        "flex items-start gap-2.5 rounded-lg border px-3.5 py-3 text-sm",
        tones[tone],
        className
      )}
    >
      {Icon && (
        <Icon
          className={cn(
            "mt-0.5 size-4 shrink-0",
            tone === "warning" && "text-warning",
            tone === "info" && "text-info",
            tone === "success" && "text-success",
            tone === "neutral" && "text-muted-foreground"
          )}
          strokeWidth={1.75}
          aria-hidden
        />
      )}
      <div className="min-w-0">{children}</div>
    </div>
  )
}
