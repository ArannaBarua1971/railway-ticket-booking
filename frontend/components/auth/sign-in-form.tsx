"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { InfoNote } from "@/components/shared/info-note"
import { authClient } from "@/lib/auth-client"
import { AUTH_UNREACHABLE, authErrorMessage, isAuthRole, roleHome } from "@/lib/auth"

interface SignInFormProps {
  /** Local path to return to after sign-in; `null` → the account's own area. */
  next: string | null
  /** True when arriving from a successful sign-up (API-02 §2). */
  registered: boolean
}

/** Sign-in form (P-04). Sends real credentials to the API — never fakes success. */
export function SignInForm({ next, registered }: SignInFormProps) {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [resetNote, setResetNote] = useState(false)
  const [pending, setPending] = useState(false)

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()

    const nextErrors: typeof errors = {}
    if (!email.includes("@")) nextErrors.email = "Enter a valid email address."
    if (!password) nextErrors.password = "Enter your password."
    setErrors(nextErrors)
    setFormError(null)
    if (Object.keys(nextErrors).length > 0) return

    setPending(true)
    try {
      const { data, error } = await authClient.signIn.email({ email, password })
      if (error || !data) {
        setFormError(authErrorMessage(error))
        return
      }
      // The API owns the role; fall back to passenger when it isn't returned.
      const user = data.user as { role?: string }
      const role = isAuthRole(user.role) ? user.role : "passenger"
      router.push(next ?? roleHome[role])
    } catch {
      setFormError(AUTH_UNREACHABLE)
    } finally {
      setPending(false)
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold">Welcome back</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Sign in to view your bookings and travel details.
      </p>

      {registered && (
        <InfoNote icon={CheckCircle2} tone="success" className="mt-4">
          Account created — sign in to continue.
        </InfoNote>
      )}

      <form onSubmit={handleSubmit} noValidate aria-busy={pending} className="mt-6 space-y-4">
        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/5 px-3.5 py-3 text-sm"
          >
            <AlertCircle
              className="mt-0.5 size-4 shrink-0 text-destructive"
              strokeWidth={1.75}
              aria-hidden
            />
            <span>{formError}</span>
          </div>
        )}

        <div className="grid gap-1.5">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "email-error" : undefined}
          />
          {errors.email && (
            <p id="email-error" className="text-xs text-destructive">
              {errors.email}
            </p>
          )}
        </div>

        <div className="grid gap-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <button
              type="button"
              onClick={() => setResetNote(true)}
              className="text-xs text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              Forgot password?
            </button>
          </div>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="••••••••"
              className="pr-10"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? "password-error" : undefined}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute top-1/2 right-2 -translate-y-1/2 rounded-md p-1.5 text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
          {errors.password && (
            <p id="password-error" className="text-xs text-destructive">
              {errors.password}
            </p>
          )}
        </div>

        {resetNote && (
          <InfoNote tone="neutral">
            Password reset ships with the account service — for now, ask a station counter to
            reissue your access.
          </InfoNote>
        )}

        <Button type="submit" className="w-full" disabled={pending}>
          {pending ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden />
              Signing in…
            </>
          ) : (
            "Sign in"
          )}
        </Button>
      </form>

      <p className="mt-5 text-center text-sm text-muted-foreground">
        New to Railway?{" "}
        <Link
          href="/register"
          className="font-medium text-primary transition-colors hover:text-primary/80 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          Create an account
        </Link>
      </p>
    </div>
  )
}
