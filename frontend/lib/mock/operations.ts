import type { OccupancyRow, PaymentRow, RefundRow } from "./types"

const dac = { code: "DAC", name: "Dhaka", city: "Dhaka" }
const ctg = { code: "CTG", name: "Chattogram", city: "Chattogram" }
const syl = { code: "SYL", name: "Sylhet", city: "Sylhet" }
const khl = { code: "KHL", name: "Khulna", city: "Khulna" }

/* ---------------- Passenger profile ---------------- */

export const profile = {
  name: "Rafiul Haque",
  email: "rafiul@example.com",
  phone: "+8801712345678",
  dateOfBirth: "1995-04-18",
  gender: "male" as const,
  memberSince: "August 2026",
  bookingCount: 6,
}

/* ---------------- Operator dashboard ---------------- */

export const operatorTotals = {
  departures: 5,
  confirmedBookings: 118,
  pendingBookings: 9,
  cancellations: 4,
}

export const operatorDepartures = [
  {
    scheduleId: "sch-701-dac-ctg",
    trainNumber: "701",
    trainName: "Sonar Bangla Express",
    origin: dac,
    destination: ctg,
    departureTime: "16:30",
    classes: [
      { classCode: "ac_b", className: "AC Berth", capacity: 40, held: 3, consumed: 25, remaining: 12 },
      { classCode: "sleeper", className: "Sleeper", capacity: 64, held: 5, consumed: 56, remaining: 3 },
      { classCode: "shovon", className: "Shovon Chair", capacity: 80, held: 0, consumed: 80, remaining: 0 },
    ],
  },
  {
    scheduleId: "sch-702-ctg-dac",
    trainNumber: "702",
    trainName: "Subarna Express",
    origin: ctg,
    destination: dac,
    departureTime: "07:00",
    classes: [
      { classCode: "ac_b", className: "AC Berth", capacity: 40, held: 1, consumed: 14, remaining: 25 },
      { classCode: "sleeper", className: "Sleeper", capacity: 64, held: 2, consumed: 21, remaining: 41 },
      { classCode: "shovon", className: "Shovon Chair", capacity: 80, held: 4, consumed: 18, remaining: 58 },
    ],
  },
  {
    scheduleId: "sch-771-dac-khl",
    trainNumber: "771",
    trainName: "Chitra Express",
    origin: dac,
    destination: khl,
    departureTime: "19:00",
    classes: [
      { classCode: "ac_b", className: "AC Berth", capacity: 36, held: 2, consumed: 26, remaining: 8 },
      { classCode: "sleeper", className: "Sleeper", capacity: 64, held: 3, consumed: 39, remaining: 22 },
      { classCode: "shovon", className: "Shovon Chair", capacity: 90, held: 5, consumed: 38, remaining: 47 },
    ],
  },
  {
    scheduleId: "sch-703-dac-syl",
    trainNumber: "703",
    trainName: "Parabat Express",
    origin: dac,
    destination: syl,
    departureTime: "06:30",
    classes: [
      { classCode: "ac_s", className: "AC Seat", capacity: 40, held: 4, consumed: 22, remaining: 14 },
      { classCode: "snigdha", className: "Snigdha", capacity: 70, held: 6, consumed: 61, remaining: 3 },
      { classCode: "shovon", className: "Shovon Chair", capacity: 110, held: 8, consumed: 36, remaining: 66 },
    ],
  },
]

export const occupancy: OccupancyRow[] = operatorDepartures

/* ---------------- Admin dashboard ---------------- */

export const adminTotals = {
  bookings: 1284,
  confirmed: 902,
  revenue: 1043850,
  currency: "BDT",
  cancellations: 74,
  refundsPending: 5,
}

export const statusDistribution: { status: string; count: number }[] = [
  { status: "pending_payment", count: 31 },
  { status: "confirmed", count: 902 },
  { status: "expired", count: 214 },
  { status: "cancelled", count: 61 },
  { status: "cancelled_no_refund", count: 13 },
  { status: "refund_pending", count: 3 },
  { status: "refunded", count: 5 },
  { status: "departed", count: 0 },
  { status: "completed", count: 55 },
]

export const recentBookings = [
  { bookingRef: "RB-7QK4M2XD", status: "confirmed" as const, passengerName: "Rafiul Haque", total: 2980, createdAt: "12 Dec, 10:24" },
  { bookingRef: "RB-9XT2P8WA", status: "pending_payment" as const, passengerName: "Rafiul Haque", total: 545, createdAt: "15 Dec, 09:02" },
  { bookingRef: "RB-2VB7X5ND", status: "confirmed" as const, passengerName: "Tanjila Rahman", total: 1860, createdAt: "14 Dec, 20:11" },
  { bookingRef: "RB-5QW2N9PL", status: "confirmed" as const, passengerName: "Sabbir Ahmed", total: 1120, createdAt: "14 Dec, 08:30" },
  { bookingRef: "RB-6YH8K3ZT", status: "expired" as const, passengerName: "Farhana Islam", total: 355, createdAt: "15 Dec, 07:55" },
  { bookingRef: "RB-7PL2C6XB", status: "cancelled_no_refund" as const, passengerName: "Shirin Akter", total: 310, createdAt: "15 Dec, 06:20" },
]

export const exceptions = {
  paymentMismatches: {
    count: 2,
    items: [
      { paymentRef: "PY-5K2M90QR", bookingRef: "RB-8FD3J7RS", mismatchReason: "amount_mismatch", createdAt: "13 Dec, 16:52" },
      { paymentRef: "PY-1Z7L33TN", bookingRef: "RB-2VB7X5ND", mismatchReason: "currency_mismatch", createdAt: "14 Dec, 20:18" },
    ],
  },
  pendingReported: {
    count: 1,
    items: [{ paymentRef: "PY-4B9X61HG", bookingRef: "RB-5QW2N9PL", createdAt: "14 Dec, 08:36" }],
  },
  failedRefunds: {
    count: 1,
    items: [{ refundRef: "RF-22C8PQ04", bookingRef: "RB-4MN6R1TC", failureReason: "gateway_timeout", amount: 580.5 }],
  },
  pendingRefunds: {
    count: 5,
    items: [
      { refundRef: "RF-71V3KM9C", bookingRef: "RB-8FD3J7RS", amount: 580.5 },
      { refundRef: "RF-60Q8ZT2L", bookingRef: "RB-3HP9W6YU", amount: 560 },
      { refundRef: "RF-54J1NB7X", bookingRef: "RB-1C9V4RQW", amount: 1275 },
      { refundRef: "RF-48H5MD3K", bookingRef: "RB-9K2T7PLZ", amount: 355 },
      { refundRef: "RF-39F2SC6V", bookingRef: "RB-4L8W1JYT", amount: 645 },
    ],
  },
  stalePendingBookings: {
    count: 3,
    items: [
      { bookingRef: "RB-9XT2P8WA", expiresAt: "15 Dec, 09:32" },
      { bookingRef: "RB-6RT1G4MK", expiresAt: "15 Dec, 09:17" },
      { bookingRef: "RB-3A7Q9ZKM", expiresAt: "15 Dec, 09:05" },
    ],
  },
}

/* ---------------- Payments & refunds (admin) ---------------- */

export const payments: PaymentRow[] = [
  { paymentRef: "PY-3F8K29QX", bookingRef: "RB-7QK4M2XD", attempt: 1, amount: 2980, status: "validated", createdAt: "12 Dec, 10:26", validatedAt: "12 Dec, 10:27", bankTranId: "261220114753198273", valId: "val_982173" },
  { paymentRef: "PY-8H1M40ZR", bookingRef: "RB-9XT2P8WA", attempt: 1, amount: 545, status: "session_active", createdAt: "15 Dec, 09:03" },
  { paymentRef: "PY-5K2M90QR", bookingRef: "RB-8FD3J7RS", attempt: 1, amount: 700, status: "validated", mismatchReason: "amount_mismatch", createdAt: "13 Dec, 16:49", validatedAt: "13 Dec, 16:52", bankTranId: "261220114753199104", valId: "val_982199" },
  { paymentRef: "PY-4B9X61HG", bookingRef: "RB-5QW2N9PL", attempt: 2, amount: 1120, status: "pending_reported", createdAt: "14 Dec, 08:33" },
  { paymentRef: "PY-1Z7L33TN", bookingRef: "RB-2VB7X5ND", attempt: 1, amount: 1860, status: "validated", mismatchReason: "currency_mismatch", createdAt: "14 Dec, 20:15", validatedAt: "14 Dec, 20:18", bankTranId: "261220114753199871", valId: "val_982244" },
  { paymentRef: "PY-6D5N11LK", bookingRef: "RB-4MN6R1TC", attempt: 1, amount: 645, status: "validated", createdAt: "20 Nov, 18:44", validatedAt: "20 Nov, 18:45", bankTranId: "261120114753181245", valId: "val_971812" },
  { paymentRef: "PY-2W8C5RJN", bookingRef: "RB-7PL2C6XB", attempt: 1, amount: 310, status: "failed", createdAt: "15 Dec, 06:22" },
  { paymentRef: "PY-9A7T63BB", bookingRef: "RB-1LK5V3JE", attempt: 1, amount: 560, status: "validated", createdAt: "02 Nov, 14:20", validatedAt: "02 Nov, 14:21", bankTranId: "261102114753160998", valId: "val_960998" },
  { paymentRef: "PY-7N3Q8LKZ", bookingRef: "RB-6YH8K3ZT", attempt: 1, amount: 355, status: "expired", createdAt: "15 Dec, 07:57" },
  { paymentRef: "PY-3R6V1MDP", bookingRef: "RB-0RE4M8QV", attempt: 1, amount: 1090, status: "cancelled", createdAt: "06 Dec, 12:04" },
]

export const refunds: RefundRow[] = [
  { refundRef: "RF-71V3KM9C", bookingRef: "RB-8FD3J7RS", passengerName: "Imran Chowdhury", amount: 580.5, status: "requested", requestedAt: "14 Dec, 09:12" },
  { refundRef: "RF-60Q8ZT2L", bookingRef: "RB-3HP9W6YU", passengerName: "Rafiul Haque", amount: 560, status: "approved", requestedAt: "16 Oct, 09:45" },
  { refundRef: "RF-54J1NB7X", bookingRef: "RB-1C9V4RQW", passengerName: "Arif Mahmud", amount: 1275, status: "processing", requestedAt: "13 Dec, 14:02" },
  { refundRef: "RF-22C8PQ04", bookingRef: "RB-4MN6R1TC", passengerName: "Rafiul Haque", amount: 580.5, status: "failed", failureReason: "gateway_timeout", requestedAt: "26 Nov, 12:10" },
  { refundRef: "RF-11D7XPS5", bookingRef: "RB-9K2T7PLZ", passengerName: "Mehnaz Karim", amount: 355, status: "completed", requestedAt: "01 Dec, 10:40", processedAt: "02 Dec, 11:15" },
  { refundRef: "RF-05G4WTN8", bookingRef: "RB-4L8W1JYT", passengerName: "Zahid Hasan", amount: 645, status: "completed", requestedAt: "28 Nov, 16:25", processedAt: "29 Nov, 09:50" },
]

/* ---------------- Operator passenger lookup ---------------- */

export const lookupPassengers = [
  { name: "Rafiul Haque", maskedEmail: "rafiul@e***.com", maskedPhone: "+88017***5678", bookingCount: 3 },
  { name: "Tanjila Rahman", maskedEmail: "tanjila.r@e***.com", maskedPhone: "+88018***5432", bookingCount: 2 },
  { name: "Sabbir Ahmed", maskedEmail: "sabbir.a@e***.com", maskedPhone: "+88013***7654", bookingCount: 2 },
  { name: "Farhana Islam", maskedEmail: "farhana.i@e***.com", maskedPhone: "+88016***1122", bookingCount: 1 },
  { name: "Kamrul Hasan", maskedEmail: "kamrul.h@e***.com", maskedPhone: "+88019***3344", bookingCount: 1 },
]
