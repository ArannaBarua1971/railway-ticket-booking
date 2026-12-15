"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { AlertCircle, Eye, EyeOff, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { authClient } from "@/lib/auth-client"
import { AUTH_UNREACHABLE, authErrorMessage } from "@/lib/auth"

/**
 * Sign-up form (P-05). Sends `name` / `email` / `password` to better-auth.
 *
 * [ASSUMPTION] P-05 also collects mobile number and gender, but the API's
 * sign-up schema carries only name, email and password and `role` is
 * server-owned (API-02 §2) — so they are not rendered here yet. They join
 * the form once the API declares them as `additionalFields`.
 */
export function SignUpForm() {
  const router = useRouter()
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    
    const next: Record<string, string> = {}
    if (name.trim().length < 2) next.name = "Enter your full name."
    if (!email.includes("@")) next.email = "Enter a valid email address."
    if (password.length < 8) next.password = "Use at least 8 characters."
    setErrors(next)
    setFormError(null)
    if (Object.keys(next).length > 0) return
    
    setPending(true)
    try {
      const { data, error } = await authClient.signUp.email({
        name: name.trim(),
        email,
        password,
      })

      if (error || !data) {
        const code = error?.code
        if (code === "USER_ALREADY_EXISTS" || code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL") {
          setErrors({ email: "An account already exists for this email — sign in instead." })
          return
        }
        if (code === "INVALID_PASSWORD") {
          setErrors({ password: "Use at least 8 characters." })
          return
        }
        if (code === "INVALID_EMAIL") {
          setErrors({ email: "Enter a valid email address." })
          return
        }
        setFormError(authErrorMessage(error))
        return
      }
      // better-auth signs the new account in by default; API-02 §2 says
      // registration must not leave the browser signed in, so drop it here
      // and let the sign-in page confirm the account instead.
      try {
        await authClient.signOut()
      } catch {
        /* nothing to clear — the sign-in step still follows */
      }
      router.push("/login?registered=1")
    } catch {
      setFormError(AUTH_UNREACHABLE)
    } finally {
      setPending(false)
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold">Create your account</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        One account for booking, tickets, and refunds.
      </p>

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
          <Label htmlFor="name">Full name</Label>
          <Input
            id="name"
            autoComplete="name"
            placeholder="As printed on your NID"
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? "name-error" : undefined}
          />
          {errors.name && (
            <p id="name-error" className="text-xs text-destructive">{errors.name}</p>
          )}
        </div>

        <div className="grid gap-1.5">
          <Label htmlFor="reg-email">Email</Label>
          <Input
            id="reg-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "reg-email-error" : undefined}
          />
          {errors.email && (
            <p id="reg-email-error" className="text-xs text-destructive">{errors.email}</p>
          )}
        </div>


        <div className="grid gap-1.5">
          <Label htmlFor="reg-password">Password</Label>
          <div className="relative">
            <Input
              id="reg-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="At least 8 characters"
              className="pr-10"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? "reg-password-error" : undefined}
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
            <p id="reg-password-error" className="text-xs text-destructive">
              {errors.password}
            </p>
          )}
        </div>

        <Button type="submit" className="w-full" disabled={pending}>
          {pending ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden />
              Creating account…
            </>
          ) : (
            "Create account"
          )}
        </Button>
      </form>

      <p className="mt-5 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-medium text-primary transition-colors hover:text-primary/80 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          Sign in
        </Link>
      </p>
    </div>
  )
}
