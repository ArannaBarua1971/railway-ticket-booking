"use client"

import { useMemo, useState } from "react"
import { CalendarDays, ChevronLeft, ChevronRight, SearchX } from "lucide-react"
import { EmptyState } from "@/components/shared/empty-state"
import { PageHeader } from "@/components/shared/page-header"
import { SearchForm } from "@/components/shared/search-form"
import { TrainCard } from "@/components/shared/train-card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { stations, searchResults } from "@/lib/mock/catalog"
import type { ScheduleResult } from "@/lib/mock/types"

type SortKey = "departure" | "arrival" | "fare"

const sortLabels: Record<SortKey, string> = {
  departure: "Earliest departure",
  arrival: "Earliest arrival",
  fare: "Lowest fare first",
}

function prettyDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00`)
  return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })
}

interface SearchResultsProps {
  origin: string
  destination: string
  date: string
}

/**
 * Public search results (P-02): filter summary, sort, date navigation,
 * result list, and an explicit empty state. Local interaction only —
 * sorting/date shifting re-arrange static rows, nothing is fetched.
 */
export function SearchResults({ origin, destination, date }: SearchResultsProps) {
  const [sort, setSort] = useState<SortKey>("departure")
  const [loading, setLoading] = useState(false)

  const originStation = stations.find((s) => s.code === origin)
  const destinationStation = stations.find((s) => s.code === destination)

  // Demo: same origin/destination pair shows the canned result set;
  // any other pair shows the empty state (visual demo of P-02 empty).
  const hasResults = origin === "DAC" && destination === "CTG"

  const results = useMemo(() => {
    const rows: ScheduleResult[] = hasResults ? [...searchResults] : []
    rows.sort((a, b) => {
      if (sort === "fare") {
        return Math.min(...a.classes.map((c) => c.fare)) - Math.min(...b.classes.map((c) => c.fare))
      }
      if (sort === "arrival") return a.arrivalTime.localeCompare(b.arrivalTime)
      return a.departureTime.localeCompare(b.departureTime)
    })
    return rows
  }, [hasResults, sort])

  /** Visual loading demo: briefly show skeletons when changing date. */
  function shiftDay(days: number) {
    setLoading(true)
    window.setTimeout(() => setLoading(false), 450)
    void days
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={originStation && destinationStation ? `${originStation.name} to ${destinationStation.name}` : "Search results"}
        description={`Trains on ${prettyDate(date)} · ${results.length} services found`}
      />

      <SearchForm
        variant="compact"
        actionHref="/search"
        defaultOrigin={origin}
        defaultDestination={destination}
        defaultDate={date}
        className="p-0 shadow-none"
      />

      {/* Date navigation + sort */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => shiftDay(-1)}
            aria-label="Previous day"
            className="flex size-8 items-center justify-center rounded-lg border bg-card transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <ChevronLeft className="size-4" />
          </button>
          <span className="flex items-center gap-1.5 px-1.5 font-mono text-sm font-medium tnum">
            <CalendarDays className="size-4 text-muted-foreground" aria-hidden />
            {prettyDate(date)}
          </span>
          <button
            type="button"
            onClick={() => shiftDay(1)}
            aria-label="Next day"
            className="flex size-8 items-center justify-center rounded-lg border bg-card transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>

        <label className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">Sort by</span>
          <Select value={sort} onValueChange={(v) => setSort(v as SortKey)}>
            <SelectTrigger size="sm" className="w-48" aria-label="Sort results">
              <SelectValue>{(v) => sortLabels[v as SortKey]}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(sortLabels) as SortKey[]).map((key) => (
                <SelectItem key={key} value={key}>
                  {sortLabels[key]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>
      </div>

      {loading ? (
        <div className="space-y-3" aria-label="Loading trains" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-center gap-6 rounded-lg border bg-card p-5">
              <div className="flex-1 space-y-2.5">
                <Skeleton className="h-4 w-44" />
                <Skeleton className="h-8 w-full max-w-sm" />
              </div>
              <Skeleton className="h-9 w-28" />
            </div>
          ))}
        </div>
      ) : results.length > 0 ? (
        <div className="space-y-3">
          {results.map((schedule) => (
            <TrainCard key={schedule.scheduleId} schedule={schedule} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={SearchX}
          title={`No trains from ${origin} to ${destination} on ${prettyDate(date)}`}
          description="Try a different date, or check nearby stations — most corridors run daily."
          action={
            <a
              href="/search?origin=DAC&destination=CTG&date=2026-12-20"
              className="inline-flex h-8 items-center rounded-lg bg-primary px-3.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Show Dhaka–Chattogram trains
            </a>
          }
        />
      )}
    </div>
  )
}
