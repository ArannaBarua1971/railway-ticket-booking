"use client"

import { useState } from "react"
import { SearchX } from "lucide-react"
import { EmptyState } from "@/components/shared/empty-state"
import { FilterBar, FilterField } from "@/components/shared/filter-bar"
import { Pagination } from "@/components/shared/pagination"
import { RouteLine } from "@/components/shared/route-line"
import { StatusBadge } from "@/components/shared/status-badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { staffBookings, type StaffBookingRow } from "@/lib/mock/bookings"
import { formatDate, formatMoney } from "@/lib/format"

const statusOptions: { value: string; label: string }[] = [
  { value: "all", label: "All statuses" },
  { value: "confirmed", label: "Confirmed" },
  { value: "pending_payment", label: "Pending payment" },
  { value: "refund_pending", label: "Refund pending" },
  { value: "refunded", label: "Refunded" },
  { value: "cancelled", label: "Cancelled" },
  { value: "completed", label: "Completed" },
]

interface StaffBookingTableProps {
  /** Extra control rendered at the end of the filter bar (e.g. Export). */
  trailing?: React.ReactNode
}

/**
 * Booking management table shared by operator (scoped) and admin
 * (network-wide) views: filters, row detail dialog, pagination.
 */
export function StaffBookingTable({ trailing }: StaffBookingTableProps) {
  const [status, setStatus] = useState("all")
  const [query, setQuery] = useState("")
  const [selected, setSelected] = useState<StaffBookingRow | null>(null)

  const rows = staffBookings.filter((b) => {
    const statusOk =
      status === "all" ||
      b.status === status ||
      (status === "cancelled" && b.status === "cancelled_no_refund")
    const q = query.trim().toLowerCase()
    const queryOk =
      !q ||
      b.bookingRef.toLowerCase().includes(q) ||
      b.passengerName.toLowerCase().includes(q) ||
      b.contactPhone.includes(q)
    return statusOk && queryOk
  })

  return (
    <div className="space-y-5">
      <FilterBar>
        <FilterField label="Search" className="min-w-52 flex-1">
          <Input
            placeholder="Reference, passenger, or phone"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-9"
          />
        </FilterField>
        <FilterField label="Status">
          <Select value={status} onValueChange={(v) => setStatus(v ?? "all")}>
            <SelectTrigger size="sm" className="w-48">
              <SelectValue>{(v) => statusOptions.find((o) => o.value === v)?.label}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {statusOptions.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FilterField>
        {trailing && <div className="ml-auto flex items-end">{trailing}</div>}
      </FilterBar>

      {rows.length > 0 ? (
        <>
          <div className="overflow-x-auto rounded-lg border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Reference</TableHead>
                  <TableHead>Passenger</TableHead>
                  <TableHead>Service</TableHead>
                  <TableHead>Travel date</TableHead>
                  <TableHead className="text-right">Fare</TableHead>
                  <TableHead className="text-right">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((b) => (
                  <TableRow
                    key={b.bookingRef}
                    className="cursor-pointer"
                    onClick={() => setSelected(b)}
                  >
                    <TableCell className="font-mono text-xs font-medium">{b.bookingRef}</TableCell>
                    <TableCell>
                      <span className="block font-medium">{b.passengerName}</span>
                      <span className="font-mono text-xs tnum text-muted-foreground">
                        {b.contactPhone}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="block text-sm">
                        {b.trainNumber} {b.originCode}–{b.destinationCode}
                      </span>
                      <span className="text-xs text-muted-foreground">{b.className}</span>
                    </TableCell>
                    <TableCell className="font-mono text-xs tnum text-muted-foreground">
                      {formatDate(b.date)}
                    </TableCell>
                    <TableCell className="text-right font-mono tnum">
                      {formatMoney(b.total)}
                    </TableCell>
                    <TableCell className="text-right">
                      <StatusBadge status={b.status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <Pagination page={1} totalPages={2} total={staffBookings.length} />
        </>
      ) : (
        <EmptyState
          icon={SearchX}
          title="No bookings match these filters"
          description="Try a different status, or search by reference, passenger name, or phone number."
        />
      )}

      <Dialog open={selected !== null} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent>
          {selected && (
            <>
              <DialogHeader>
                <DialogTitle className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono">{selected.bookingRef}</span>
                  <StatusBadge status={selected.status} />
                </DialogTitle>
                <DialogDescription>
                  {selected.passengerName} · {selected.contactPhone}
                </DialogDescription>
              </DialogHeader>

              <div className="rounded-lg border bg-muted/30 p-3.5">
                <RouteLine
                  originCode={selected.originCode}
                  destinationCode={selected.destinationCode}
                  departureTime={selected.departureTime}
                  className="max-w-sm"
                />
              </div>

              <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">Service</dt>
                  <dd className="font-medium">{selected.trainName}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">Travel date</dt>
                  <dd className="font-mono tnum">{formatDate(selected.date)}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">Class</dt>
                  <dd>{selected.className}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">Seats</dt>
                  <dd className="font-mono tnum">{selected.seats}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">Total fare</dt>
                  <dd className="font-mono font-medium tnum">{formatMoney(selected.total)}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">Booked on</dt>
                  <dd className="font-mono tnum text-muted-foreground">
                    {formatDate(selected.createdAt.slice(0, 10))}
                  </dd>
                </div>
              </dl>

              <div className="flex flex-wrap justify-end gap-2 border-t pt-4">
                <Button variant="outline">View passenger</Button>
                <Button variant="outline">Issue refund</Button>
                <Button>Mark as confirmed</Button>
              </div>
              <p className="text-right text-xs text-muted-foreground">
                Actions are design placeholders in this build.
              </p>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
