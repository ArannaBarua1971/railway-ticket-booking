import { createAuthClient } from "better-auth/client"
import type { AuthSession } from "@/lib/auth"

export type SessionLookup =
  | { status: "authenticated"; session: AuthSession }
  | { status: "anonymous" | "invalid" | "unreachable" }

/**
 * Validates the incoming `sid` cookie against this app's own `/api/auth/*`
 * handler (`GET /get-session`, API-02 §4) before a protected page renders.
 *
 * `origin` is taken from the request so the check follows whatever port the
 * app is running on; a fresh client per call keeps the proxy free of shared
 * module state (see the proxy docs' "don't rely on shared modules" note).
 *
 * - `anonymous`   no cookie was sent — nothing to clear.
 * - `invalid`     the API answered and rejected it — clear the cookie so the
 *                 browser can't bounce between `/login` and the account area.
 * - `unreachable` the API or the database is down — keep the cookie (a blip
 *                 must not log the user out) and fall through to sign-in.
 */
export async function lookupSession(
  cookieHeader: string | null,
  origin: string
): Promise<SessionLookup> {
  if (!cookieHeader) return { status: "anonymous" }

  try {
    const client = createAuthClient({ baseURL: origin })
    const response = await client.getSession({
      fetchOptions: { headers: { cookie: cookieHeader } },
    })
    if (response.error) {
      const status = response.error.status ?? 0
      return status >= 500 || status === 0 ? { status: "unreachable" } : { status: "invalid" }
    }
    const session = response.data as AuthSession | null | undefined
    return session?.user ? { status: "authenticated", session } : { status: "invalid" }
  } catch {
    return { status: "unreachable" }
  }
}
