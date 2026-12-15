import { NextResponse, type NextRequest } from "next/server"
import { areaRole, roleHome, roleOf } from "@/lib/auth"
import { lookupSession } from "@/lib/auth-session"

/**
 * Route guard for the three signed-in areas (Next 16 renamed middleware to
 * `proxy`; see node_modules/next/dist/docs/.../proxy.md).
 *
 * A page is only rendered when the API itself confirms the `sid` cookie —
 * a stale or forged cookie can never reach `/dashboard`, `/operator` or
 * `/admin`, and a rejected cookie is cleared so `/login` renders once
 * instead of redirecting in a loop.
 */

const areaPaths = ["/dashboard", "/operator", "/admin"] as const
const authPages = ["/login", "/register"] as const

function isArea(pathname: string, area: string) {
  return pathname === area || pathname.startsWith(`${area}/`)
}

export default async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl
  const needsArea = areaPaths.some((area) => isArea(pathname, area))
  const isAuthPage = authPages.some((page) => pathname === page)

  if (!needsArea && !isAuthPage) return NextResponse.next()

  const lookup = await lookupSession(request.headers.get("cookie"), request.nextUrl.origin)

  if (lookup.status === "authenticated") {
    // Signed in already: an auth page hands over to the account's own area…
    if (isAuthPage) {
      const role = roleOf(lookup.session, "passenger")
      return NextResponse.redirect(new URL(roleHome[role], request.url))
    }
    // …and an area page is only rendered for the role that owns it.
    const role = roleOf(lookup.session, areaRole(pathname))
    return isArea(pathname, roleHome[role])
      ? NextResponse.next()
      : NextResponse.redirect(new URL("/forbidden", request.url))
  }

  const clearRejectedCookie = lookup.status === "invalid"

  if (needsArea) {
    const login = new URL("/login", request.url)
    login.searchParams.set("next", `${pathname}${search}`)
    const response = NextResponse.redirect(login)
    if (clearRejectedCookie) response.cookies.delete({ name: "sid", path: "/" })
    return response
  }

  // Auth page with no usable session: render the form (clearing a rejected cookie).
  const response = NextResponse.next()
  if (clearRejectedCookie) response.cookies.delete({ name: "sid", path: "/" })
  return response
}

export const config = {
  matcher: [
    "/dashboard",
    "/dashboard/:path*",
    "/operator",
    "/operator/:path*",
    "/admin",
    "/admin/:path*",
    "/login",
    "/register",
  ],
}
