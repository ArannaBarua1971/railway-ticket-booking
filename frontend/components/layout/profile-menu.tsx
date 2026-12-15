"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ChevronDown, LayoutDashboard, Loader2, LogOut, Ticket, User } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"
import { RoleChip } from "@/components/shared/status-badge"
import { asSession, authClient } from "@/lib/auth-client"
import { roleHome, roleOf } from "@/lib/auth"
import { profile } from "@/lib/mock/operations"

interface ProfileMenuProps {
  /** Area the menu is rendered in — the fallback identity while the session loads. */
  role?: "passenger" | "operator" | "admin"
  name?: string
}

/**
 * Signed-in user menu. Shows the live account the API returns (name + role)
 * and falls back to the area's own identity only while the session is
 * loading. Log out is real: `POST /auth/logout` clears the `sid` cookie.
 */
export function ProfileMenu({ role = "passenger", name = profile.name }: ProfileMenuProps) {
  const router = useRouter()
  const { data, isPending } = authClient.useSession()
  const [signingOut, setSigningOut] = useState(false)

  const session = asSession(data)
  const displayName = session?.user.name?.trim() || name
  const activeRole = roleOf(session, role)
  const initials = displayName
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")

  async function handleSignOut() {
    setSigningOut(true)
    try {
      await authClient.signOut()
    } catch {
      /* API unreachable — the guard re-checks the cookie on the way out */
    }
    router.push("/login")
    router.refresh()
  }

  if (isPending) {
    return (
      <div className="flex items-center gap-1.5" aria-hidden>
        <Skeleton className="size-7 rounded-full" />
        <Skeleton className="hidden h-4 w-24 rounded sm:block" />
      </div>
    )
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex items-center gap-1.5 rounded-lg py-1 pr-1.5 pl-1 outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
        <span className="flex size-7 items-center justify-center rounded-full bg-primary font-mono text-[11px] font-semibold text-primary-foreground">
          {initials}
        </span>
        <span className="hidden text-sm font-medium sm:inline">{displayName}</span>
        <ChevronDown className="size-3.5 text-muted-foreground" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        {/* Base UI's GroupLabel needs a Group: it registers itself as the
            group's accessible name (`<div role="group" aria-labelledby>`). */}
        <DropdownMenuGroup>
          <DropdownMenuLabel className="flex flex-col gap-1">
            <span className="text-sm font-medium">{displayName}</span>
            <RoleChip role={activeRole} className="w-fit" />
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link href={roleHome[activeRole]} />}>
          <LayoutDashboard />
          Dashboard
        </DropdownMenuItem>
        {/* Staff have no passenger booking/profile pages — keep every item inside their area. */}
        {activeRole === "passenger" ? (
          <>
            <DropdownMenuItem render={<Link href="/dashboard/bookings" />}>
              <Ticket />
              My bookings
            </DropdownMenuItem>
            <DropdownMenuItem render={<Link href="/dashboard/profile" />}>
              <User />
              Profile
            </DropdownMenuItem>
          </>
        ) : (
          <DropdownMenuItem render={<Link href={`${roleHome[activeRole]}/bookings`} />}>
            <Ticket />
            Bookings
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          disabled={signingOut}
          onClick={handleSignOut}
        >
          {signingOut ? <Loader2 className="animate-spin" /> : <LogOut />}
          {signingOut ? "Signing out…" : "Log out"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
