"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowLeftRight, Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { stations } from "@/lib/mock/catalog"
import { cn } from "@/lib/utils"

interface SearchFormProps {
  variant?: "hero" | "compact"
  /** When set, submitting navigates to this path with query params (local routing only). */
  actionHref?: string
  defaultOrigin?: string
  defaultDestination?: string
  defaultDate?: string
  /** Optional local callback (e.g. demo loading state) alongside navigation. */
  onSubmitValues?: (origin: string, destination: string, date: string) => void
  className?: string
}

const stationLabels: Record<string, string> = Object.fromEntries(
  stations.map((s) => [s.code, `${s.name} (${s.code})`])
)

export function SearchForm({
  variant = "hero",
  actionHref,
  defaultOrigin = "DAC",
  defaultDestination = "CTG",
  defaultDate = "2026-12-20",
  onSubmitValues,
  className,
}: SearchFormProps) {
  const router = useRouter()
  const [origin, setOrigin] = useState(defaultOrigin)
  const [destination, setDestination] = useState(defaultDestination)
  const [date, setDate] = useState(defaultDate)
  const [error, setError] = useState<string | null>(null)

  const isHero = variant === "hero"

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (origin === destination) {
      setError("Choose two different stations.")
      return
    }
    setError(null)
    onSubmitValues?.(origin, destination, date)
    // Local navigation only — no data leaves the page.
    if (actionHref) {
      router.push(
        `${actionHref}?origin=${origin}&destination=${destination}&date=${date}`
      )
    }
  }

  function swap() {
    setOrigin(destination)
    setDestination(origin)
    setError(null)
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className={cn("rounded-xl border bg-card p-4 sm:p-5", className)}
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_auto_1fr_11rem_auto] lg:items-end">
        <div className="grid gap-1.5">
          <Label htmlFor={`${variant}-origin`} className="text-xs font-medium text-muted-foreground">
            From
          </Label>
          <Select value={origin} onValueChange={(v) => setOrigin(v ?? defaultOrigin)}>
            <SelectTrigger
              id={`${variant}-origin`}
              className={cn("w-full", isHero && "h-11")}
              aria-label="Departure station"
            >
              <SelectValue>{(v) => stationLabels[v as string] ?? "Select station"}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {stations.map((s) => (
                <SelectItem key={s.code} value={s.code}>
                  {stationLabels[s.code]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="hidden lg:block lg:pb-1.5">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={swap}
            aria-label="Swap departure and arrival stations"
            className="rounded-full"
          >
            <ArrowLeftRight />
          </Button>
        </div>

        <div className="grid gap-1.5">
          <Label htmlFor={`${variant}-destination`} className="text-xs font-medium text-muted-foreground">
            To
          </Label>
          <Select value={destination} onValueChange={(v) => setDestination(v ?? defaultDestination)}>
            <SelectTrigger
              id={`${variant}-destination`}
              className={cn("w-full", isHero && "h-11")}
              aria-label="Arrival station"
            >
              <SelectValue>{(v) => stationLabels[v as string] ?? "Select station"}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {stations.map((s) => (
                <SelectItem key={s.code} value={s.code}>
                  {stationLabels[s.code]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="grid gap-1.5">
          <Label htmlFor={`${variant}-date`} className="text-xs font-medium text-muted-foreground">
            Travel date
          </Label>
          <Input
            id={`${variant}-date`}
            type="date"
            value={date}
            min="2026-12-15"
            onChange={(e) => setDate(e.target.value)}
            className={cn("font-mono", isHero && "h-11")}
          />
        </div>

        <Button
          type="submit"
          className={cn("w-full lg:col-span-1", isHero && "h-11 px-6")}
        >
          <Search />
          Search trains
        </Button>
      </div>

      <div className="mt-2 min-h-5" aria-live="polite">
        {error && <p className="text-xs text-destructive">{error}</p>}
      </div>
    </form>
  )
}
