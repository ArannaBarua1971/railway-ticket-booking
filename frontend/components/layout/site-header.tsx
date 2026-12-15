"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Bell } from "lucide-react"
import { Brand } from "@/components/layout/brand"
import { ProfileMenu } from "@/components/layout/profile-menu"
import { ThemeToggle } from "@/components/layout/theme-toggle"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { asSession, authClient } from "@/lib/auth-client"
import { cn } from "@/lib/utils"

interface SiteHeaderProps {
  /** Chooses the nav: "public" = signed out, "passenger" = account nav */
  variant?: "public" | "passenger"
  className?: string
}

const passengerNav = [
  { label: "Dashboard", href: "/dashboard" },
  { label: "Search trains", href: "/dashboard/search" },
  { label: "My bookings", href: "/dashboard/bookings" },
]

const publicNav = [{ label: "Search trains", href: "/search" }]

function NavLink({ href, label, pathname }: { href: string; label: string; pathname: string }) {
  const active = pathname === href || pathname.startsWith(`${href}/`)
  return (
    <Link
      href={href}
      className={cn(
        "relative rounded-md px-2 py-1.5 text-sm transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
        active ? "font-medium text-foreground" : "text-muted-foreground hover:text-foreground"
      )}
      aria-current={active ? "page" : undefined}
    >
      {label}
      {active && (
        <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-primary" aria-hidden />
      )}
    </Link>
  )
}

export function SiteHeader({ variant = "public", className }: SiteHeaderProps) {
  const pathname = usePathname()
  const { data, isPending } = authClient.useSession()
  const session = asSession(data)
  const nav = variant === "passenger" ? passengerNav : publicNav
  const signedIn = Boolean(session)

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80",
        className
      )}
    >
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4 sm:gap-6 sm:px-6">
        <Brand />
        <nav className="flex items-center gap-1" aria-label="Main">
          {nav.map((item) => (
            <NavLink key={item.href} {...item} pathname={pathname} />
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          {signedIn && (
            <>
              <Button variant="ghost" size="icon" aria-label="Notifications (1 unread)">
                <span className="relative">
                  <Bell />
                  <span
                    className="absolute -top-0.5 -right-0.5 size-2 rounded-full bg-signal ring-2 ring-background"
                    aria-hidden
                  />
                </span>
              </Button>
              <ProfileMenu />
            </>
          )}
          <ThemeToggle />
          {!signedIn &&
            (variant === "passenger" && isPending ? (
              <div className="flex items-center gap-1.5" aria-hidden>
                <Skeleton className="h-8 w-20 rounded-md" />
                <Skeleton className="h-8 w-28 rounded-md" />
              </div>
            ) : (
              <>
                <Button variant="ghost" nativeButton={false} render={<Link href="/login" />}>
                  Sign in
                </Button>
                <Button nativeButton={false} render={<Link href="/register" />}>
                  Create account
                </Button>
              </>
            ))}
        </div>
      </div>
    </header>
  )
}
