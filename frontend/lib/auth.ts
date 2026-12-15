/**
 * Auth vocabulary shared by the browser client, the forms, and the route
 * guard. Framework-free on purpose: `proxy.ts` (server) and the React
 * components (browser) both import it — so no `mongodb`, no `betterAuth()`
 * (those live in `lib/auth-server.ts`, served at `/api/auth/*`).
 *
 * Contract: docs/05-api/authentication-apis.md (API-02).
 */

export type AuthRole = "passenger" | "operator" | "admin"

export interface AuthUser {
  id: string
  name: string
  email: string
  /** Server-owned field — the client never submits it (API-02 §2). */
  role?: string
}

export interface AuthSession {
  user: AuthUser
  session: { id?: string; expiresAt?: string | Date }
}

/** The `error` half of better-auth's `{ data, error }` answer (API-02 §5). */
export interface AuthError {
  code?: string
  message?: string
  status?: number
  statusText?: string
}

/** Where each role lands after sign-in, and which area it owns. */
export const roleHome: Record<AuthRole, string> = {
  passenger: "/dashboard",
  operator: "/operator",
  admin: "/admin",
}

export function isAuthRole(value: unknown): value is AuthRole {
  return value === "passenger" || value === "operator" || value === "admin"
}

/** Live role when the API returned one, otherwise the area being viewed. */
export function roleOf(
  session: AuthSession | null | undefined,
  fallback: AuthRole
): AuthRole {
  return isAuthRole(session?.user?.role) ? session.user.role : fallback
}

/** Role implied by a protected pathname — used when a session omits `role`. */
export function areaRole(pathname: string): AuthRole {
  if (pathname === "/operator" || pathname.startsWith("/operator/"))
    return "operator"
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return "admin"
  return "passenger"
}

/** One generic message for rejected credentials — never says which half was wrong (API-02 §3). */
export const INVALID_CREDENTIALS =
  "Email or password is incorrect. Check both and try again."

/** Shown when the API cannot be reached at all (not mounted, offline, starting up). */
export const AUTH_UNREACHABLE =
  "We couldn't reach the account service. It may still be starting up — try again in a moment."

/** Copy for every better-auth failure the sign-in / sign-up forms can see. */
export function authErrorMessage(error: AuthError | null | undefined): string {
  switch (error?.code) {
    case "INVALID_EMAIL_OR_PASSWORD":
    case "INVALID_PASSWORD":
    case "USER_NOT_FOUND":
      return INVALID_CREDENTIALS
    case "USER_ALREADY_EXISTS":
    case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
      return "An account already exists for this email."
    case "INVALID_EMAIL":
      return "Enter a valid email address."
    case "EMAIL_NOT_VERIFIED":
      return "Confirm your email address before signing in."
    default:
      return "The account service refused the request. Try again."
  }
}

