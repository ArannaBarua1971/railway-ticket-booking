import Link from "next/link"
import { Brand } from "@/components/layout/brand"

const links = [
  { label: "Search trains", href: "/search" },
  { label: "My bookings", href: "/dashboard/bookings" },
  { label: "Sign in", href: "/login" },
]

export function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-3">
          <Brand />
          <p className="text-xs text-muted-foreground">
            Intercity train tickets across Bangladesh.
          </p>
        </div>
        <nav className="flex flex-wrap gap-x-5 gap-y-1.5" aria-label="Footer">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="text-xs text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  )
}
