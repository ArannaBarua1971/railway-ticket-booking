import { createAuthClient } from "better-auth/react"
import type { AuthSession } from "@/lib/auth"

/**
 * better-auth client for the browser. No `baseURL` on purpose: the handler is
 * mounted on this very app at `/api/auth/*`, so requests stay same-origin —
 * no CORS, and the `sid` cookie set by the API travels back with every call
 * (API-02 §1).
 *
 * Sign-up / sign-in / sign-out / get-session are the only authenticated
 * requests this frontend makes — everything else still reads mock data.
 */
export const authClient = createAuthClient()

/** `useSession()` is typed loosely until the server options are bridged — narrow it once. */
export function asSession(data: unknown): AuthSession | null {
  const value = data as AuthSession | null | undefined
  return value && value.user ? value : null
}
