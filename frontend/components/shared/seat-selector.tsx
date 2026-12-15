"use client"

import { useState } from "react"
import { Check, Minus, Plus } from "lucide-react"
import { formatMoney } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { TravelClass } from "@/lib/mock/types"

const MAX_SEATS = 6 // settings.maxSeatsPerBooking (sample value)

interface SeatSelectorProps {
  classes: TravelClass[]
}

/**
 * Seat selection MVP: class + quantity (seat numbers are assigned at
 * confirmation — no seat map in this release).
 */
export function SeatSelector({ classes }: SeatSelectorProps) {
  const firstAvailable = classes.find((c) => c.remaining > 0)
  const [selectedCode, setSelectedCode] = useState(firstAvailable?.code ?? classes[0]?.code)
  const [quantity, setQuantity] = useState(1)

  const selected = classes.find((c) => c.code === selectedCode)
  const max = Math.min(selected?.remaining ?? 1, MAX_SEATS)

  function select(cls: TravelClass) {
    if (cls.remaining === 0) return
    setSelectedCode(cls.code)
    setQuantity((q) => Math.min(q, Math.min(cls.remaining, MAX_SEATS)))
  }

  return (
    <div className="space-y-5">
      <fieldset>
        <legend className="mb-2.5 text-sm font-medium">Travel class</legend>
        <div className="space-y-2" role="radiogroup" aria-label="Travel class">
          {classes.map((cls) => {
            const isSelected = cls.code === selectedCode
            const soldOut = cls.remaining === 0
            return (
              <button
                key={cls.code}
                type="button"
                role="radio"
                aria-checked={isSelected}
                disabled={soldOut}
                onClick={() => select(cls)}
                className={cn(
                  "flex w-full items-center justify-between gap-3 rounded-lg border px-4 py-3 text-left transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                  isSelected && "border-primary bg-primary/5 ring-1 ring-primary",
                  !isSelected && !soldOut && "hover:border-primary/40 hover:bg-muted/50",
                  soldOut && "cursor-not-allowed opacity-60"
                )}
              >
                <span className="flex min-w-0 items-center gap-3">
                  <span
                    className={cn(
                      "flex size-4 shrink-0 items-center justify-center rounded-full border",
                      isSelected ? "border-primary bg-primary text-primary-foreground" : "border-input"
                    )}
                    aria-hidden
                  >
                    {isSelected && <Check className="size-3" strokeWidth={3} />}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium">{cls.name}</span>
                    <span className="block text-xs text-muted-foreground">
                      {soldOut
                        ? "No seats on this service"
                        : `${cls.remaining} of ${cls.capacity} seats left`}
                    </span>
                  </span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="block font-mono text-sm font-semibold tnum">
                    {formatMoney(cls.fare)}
                  </span>
                  <span className="block text-xs text-muted-foreground">per seat</span>
                </span>
              </button>
            )
          })}
        </div>
      </fieldset>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/40 px-4 py-3">
        <div>
          <span className="text-sm font-medium">Seats</span>
          <span className="ml-2 text-xs text-muted-foreground">
            Up to {MAX_SEATS} per booking
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Decrease seats"
            disabled={quantity <= 1}
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            className="flex size-8 items-center justify-center rounded-lg border bg-card transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <Minus className="size-4" />
          </button>
          <span
            className="w-10 text-center font-mono text-base font-semibold tnum"
            aria-live="polite"
          >
            {quantity}
          </span>
          <button
            type="button"
            aria-label="Increase seats"
            disabled={quantity >= max}
            onClick={() => setQuantity((q) => Math.min(max, q + 1))}
            className="flex size-8 items-center justify-center rounded-lg border bg-card transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <Plus className="size-4" />
          </button>
        </div>
      </div>

      {selected && quantity > 0 && (
        <div className="flex items-center justify-between border-t pt-4 text-sm">
          <span className="text-muted-foreground">
            {quantity} × {selected.name}
          </span>
          <span className="font-mono text-base font-semibold tnum">
            {formatMoney(selected.fare * quantity)}
          </span>
        </div>
      )}
    </div>
  )
}
