"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  CreditCard,
  LayoutDashboard,
  Menu,
  Ticket,
  TrainFront,
  Users,
} from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { Brand } from "@/components/layout/brand"
import { ProfileMenu } from "@/components/layout/profile-menu"
import { ThemeToggle } from "@/components/layout/theme-toggle"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet"
import { staffAccounts } from "@/lib/mock/accounts"
import { cn } from "@/lib/utils"

interface NavItem {
  label: string
  href: string
  icon: LucideIcon
}

const navByRole: Record<"operator" | "admin", NavItem[]> = {
  operator: [
    { label: "Dashboard", href: "/operator", icon: LayoutDashboard },
    { label: "Bookings", href: "/operator/bookings", icon: Ticket },
    { label: "Trains", href: "/operator/trains", icon: TrainFront },
    { label: "Passengers", href: "/operator/passengers", icon: Users },
  ],
  admin: [
    { label: "Dashboard", href: "/admin", icon: LayoutDashboard },
    { label: "Bookings", href: "/admin/bookings", icon: Ticket },
    { label: "Payments", href: "/admin/payments", icon: CreditCard },
    { label: "Users", href: "/admin/users", icon: Users },
    { label: "Trains", href: "/admin/trains", icon: TrainFront },
  ],
}

function isActive(pathname: string, href: string) {
  if (href === "/operator" || href === "/admin") return pathname === href
  return pathname === href || pathname.startsWith(`${href}/`)
}

function SidebarNav({
  role,
  pathname,
  onNavigate,
}: {
  role: "operator" | "admin"
  pathname: string
  onNavigate?: () => void
}) {
  const items = navByRole[role]
  return (
    <nav className="flex-1 space-y-1 p-3" aria-label={`${role} navigation`}>
      {items.map((item) => {
        const active = isActive(pathname, item.href)
        const Icon = item.icon
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative flex items-center gap-2.5 rounded-md px-3 py-2 text-sm transition-colors focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none",
              active
                ? "bg-sidebar-accent font-medium text-white"
                : "text-sidebar-foreground/70 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground"
            )}
          >
            {active && (
              <span
                className="absolute top-1/2 -left-3 h-5 w-1 -translate-y-1/2 rounded-r-full bg-signal"
                aria-hidden
              />
            )}
            <Icon className="size-4 shrink-0" strokeWidth={1.75} aria-hidden />
            {item.label}
          </Link>
        )
      })}
    </nav>
  )
}

function SidebarFoot() {
  return (
    <div className="border-t border-sidebar-border p-3">
      <Link
        href="/"
        className="flex items-center gap-2 rounded-md px-3 py-2 text-xs text-sidebar-foreground/60 transition-colors hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none"
      >
        <TrainFront className="size-3.5" aria-hidden />
        View public site
      </Link>
    </div>
  )
}

interface DashboardShellProps {
  role: "operator" | "admin"
  children: React.ReactNode
}

/**
 * Operator/Admin chrome: dark-green rail sidebar (persistent ≥lg,
 * off-canvas sheet below), top bar with controls, content area.
 */
export function DashboardShell({ role, children }: DashboardShellProps) {
  const pathname = usePathname()
  const [sheetOpen, setSheetOpen] = useState(false)

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground lg:flex">
        <div className="flex h-14 items-center gap-2 border-b border-sidebar-border px-4">
          <Brand tone="dark" />
          <span className="ml-auto rounded-full bg-white/10 px-2 py-0.5 font-mono text-[11px] text-sidebar-foreground/80">
            {role}
          </span>
        </div>
        <SidebarNav role={role} pathname={pathname} />
        <SidebarFoot />
      </aside>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent
          side="left"
          showCloseButton={false}
          className="flex w-3/4 flex-col gap-0 bg-sidebar p-0 text-sidebar-foreground shadow-lg sm:max-w-64 [&_[data-slot=sheet-close]]:hidden [&_nav]:pt-14"
        >
          <SheetTitle className="sr-only">{role} navigation</SheetTitle>
          <div className="absolute inset-x-0 top-0 flex h-14 items-center border-b border-sidebar-border px-4">
            <Brand tone="dark" />
            <Button
              variant="ghost"
              size="icon-sm"
              className="ml-auto text-sidebar-foreground/80 hover:bg-white/10 hover:text-sidebar-foreground"
              onClick={() => setSheetOpen(false)}
              aria-label="Close navigation"
            >
              <span aria-hidden className="text-lg leading-none">
                ×
              </span>
            </Button>
          </div>
          <SidebarNav
            role={role}
            pathname={pathname}
            onNavigate={() => setSheetOpen(false)}
          />
          <SidebarFoot />
        </SheetContent>
      </Sheet>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b bg-background/95 px-4 backdrop-blur sm:px-6">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setSheetOpen(true)}
            aria-label="Open navigation"
          >
            <Menu />
          </Button>
          <span className="lg:hidden">
            <Brand />
          </span>
          <div className="ml-auto flex items-center gap-1.5">
            <ThemeToggle />
            {/* Real name comes from the session; this is the area's own identity while it loads. */}
            <ProfileMenu
              role={role}
              name={staffAccounts.find((account) => account.role === role)?.name}
            />
          </div>
        </header>
        <main className="px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  )
}
