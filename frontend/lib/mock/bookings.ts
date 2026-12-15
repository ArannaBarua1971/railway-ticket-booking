import type { Booking } from "./types"

const dac = { code: "DAC", name: "Dhaka", city: "Dhaka" }
const ctg = { code: "CTG", name: "Chattogram", city: "Chattogram" }
const syl = { code: "SYL", name: "Sylhet", city: "Sylhet" }
const rjs = { code: "RJS", name: "Rajshahi", city: "Rajshahi" }
const khl = { code: "KHL", name: "Khulna", city: "Khulna" }

/** Signed-in passenger's bookings (P-11 list, P-12 detail, dashboard overview) */
export const myBookings: Booking[] = [
  {
    bookingRef: "RB-7QK4M2XD",
    status: "confirmed",
    trainNumber: "701",
    trainName: "Sonar Bangla Express",
    origin: dac,
    destination: ctg,
    date: "2026-12-20",
    departureTime: "16:30",
    arrivalTime: "22:50",
    classCode: "ac_b",
    className: "AC Berth",
    travellers: [
      { name: "Rafiul Haque", age: 31, gender: "male", seatNumber: "AB-4" },
      { name: "Nusrat Haque", age: 29, gender: "female", seatNumber: "AB-5" },
    ],
    contactPhone: "+8801712345678",
    contactEmail: "rafiul@example.com",
    total: 2980,
    createdAt: "2026-12-12T10:24:00+06:00",
    payment: {
      paymentRef: "PY-3F8K29QX",
      status: "validated",
      amount: 2980,
      method: "bKash",
      bankTranId: "261220114753198273",
    },
  },
  {
    bookingRef: "RB-9XT2P8WA",
    status: "pending_payment",
    trainNumber: "703",
    trainName: "Parabat Express",
    origin: dac,
    destination: syl,
    date: "2026-12-24",
    departureTime: "06:30",
    arrivalTime: "14:45",
    classCode: "snigdha",
    className: "Snigdha",
    travellers: [{ name: "Rafiul Haque", age: 31, gender: "male", seatNumber: "S-12" }],
    contactPhone: "+8801712345678",
    contactEmail: "rafiul@example.com",
    total: 545,
    createdAt: "2026-12-15T09:02:00+06:00",
    expiresAt: "2026-12-15T09:32:00+06:00",
    payment: { paymentRef: "PY-8H1M40ZR", status: "session_active", amount: 545 },
  },
  {
    bookingRef: "RB-4MN6R1TC",
    status: "refunded",
    trainNumber: "787",
    trainName: "Banalata Express",
    origin: dac,
    destination: rjs,
    date: "2026-11-28",
    departureTime: "11:40",
    arrivalTime: "16:55",
    classCode: "ac_s",
    className: "AC Seat",
    travellers: [{ name: "Rafiul Haque", age: 31, gender: "male", seatNumber: "C-2" }],
    contactPhone: "+8801712345678",
    contactEmail: "rafiul@example.com",
    total: 645,
    createdAt: "2026-11-20T18:41:00+06:00",
    payment: { paymentRef: "PY-6D5N11LK", status: "validated", amount: 645, method: "Visa" },
    cancellation: {
      reason: "Change of plans",
      cancelledAt: "2026-11-26T12:10:00+06:00",
      feePercent: 10,
      feeAmount: 64.5,
      refundAmount: 580.5,
      source: "passenger",
    },
    refund: {
      refundRef: "RF-22C8PQ04",
      status: "completed",
      amount: 580.5,
      requestedAt: "2026-11-26T12:10:00+06:00",
      processedAt: "2026-11-27T15:30:00+06:00",
    },
  },
  {
    bookingRef: "RB-1LK5V3JE",
    status: "completed",
    trainNumber: "771",
    trainName: "Chitra Express",
    origin: dac,
    destination: khl,
    date: "2026-11-10",
    departureTime: "19:00",
    arrivalTime: "07:45",
    classCode: "sleeper",
    className: "Sleeper",
    travellers: [{ name: "Rafiul Haque", age: 31, gender: "male", seatNumber: "S-31" }],
    contactPhone: "+8801712345678",
    contactEmail: "rafiul@example.com",
    total: 560,
    createdAt: "2026-11-02T14:17:00+06:00",
    payment: { paymentRef: "PY-9A7T63BB", status: "validated", amount: 560, method: "Nagad" },
  },
  {
    bookingRef: "RB-5CJ8Z0QF",
    status: "expired",
    trainNumber: "702",
    trainName: "Subarna Express",
    origin: ctg,
    destination: dac,
    date: "2026-10-30",
    departureTime: "07:00",
    arrivalTime: "13:15",
    classCode: "shovon",
    className: "Shovon Chair",
    travellers: [{ name: "Rafiul Haque", age: 31, gender: "male", seatNumber: "SC-44" }],
    contactPhone: "+8801712345678",
    contactEmail: "rafiul@example.com",
    total: 355,
    createdAt: "2026-10-30T06:12:00+06:00",
  },
  {
    bookingRef: "RB-3HP9W6YU",
    status: "cancelled",
    trainNumber: "753",
    trainName: "Sundarban Express",
    origin: dac,
    destination: khl,
    date: "2026-10-18",
    departureTime: "08:15",
    arrivalTime: "20:05",
    classCode: "sleeper",
    className: "Sleeper",
    travellers: [{ name: "Rafiul Haque", age: 31, gender: "male", seatNumber: "S-9" }],
    contactPhone: "+8801712345678",
    contactEmail: "rafiul@example.com",
    total: 560,
    createdAt: "2026-10-10T11:55:00+06:00",
    cancellation: {
      reason: "Train rescheduled",
      cancelledAt: "2026-10-16T09:40:00+06:00",
      feePercent: 0,
      feeAmount: 0,
      refundAmount: 560,
      source: "admin",
    },
  },
]

/** The booking currently in the funnel (checkout / payment summary design) */
export const activeBooking: Booking = {
  bookingRef: "RB-6RT1G4MK",
  status: "pending_payment",
  trainNumber: "701",
  trainName: "Sonar Bangla Express",
  origin: dac,
  destination: ctg,
  date: "2026-12-20",
  departureTime: "16:30",
  arrivalTime: "22:50",
  classCode: "ac_b",
  className: "AC Berth",
  travellers: [
    { name: "Rafiul Haque", age: 31, gender: "male", seatNumber: "Assigned at confirmation" },
    { name: "Nusrat Haque", age: 29, gender: "female", seatNumber: "Assigned at confirmation" },
  ],
  contactPhone: "+8801712345678",
  contactEmail: "rafiul@example.com",
  total: 2980,
  createdAt: "2026-12-15T08:47:00+06:00",
  expiresAt: "2026-12-15T09:17:00+06:00",
}

/** Operator / admin booking management rows (owner + scope fields for staff views) */
export interface StaffBookingRow {
  bookingRef: Booking["bookingRef"]
  status: Booking["status"]
  passengerName: string
  contactPhone: string
  trainNumber: string
  trainName: string
  originCode: string
  destinationCode: string
  date: string
  departureTime: string
  className: string
  seats: number
  total: number
  createdAt: string
}

export const staffBookings: StaffBookingRow[] = [
  { bookingRef: "RB-7QK4M2XD", status: "confirmed", passengerName: "Rafiul Haque", contactPhone: "+8801712345678", trainNumber: "701", trainName: "Sonar Bangla Express", originCode: "DAC", destinationCode: "CTG", date: "2026-12-20", departureTime: "16:30", className: "AC Berth", seats: 2, total: 2980, createdAt: "2026-12-12T10:24:00+06:00" },
  { bookingRef: "RB-9XT2P8WA", status: "pending_payment", passengerName: "Rafiul Haque", contactPhone: "+8801712345678", trainNumber: "703", trainName: "Parabat Express", originCode: "DAC", destinationCode: "SYL", date: "2026-12-24", departureTime: "06:30", className: "Snigdha", seats: 1, total: 545, createdAt: "2026-12-15T09:02:00+06:00" },
  { bookingRef: "RB-2VB7X5ND", status: "confirmed", passengerName: "Tanjila Rahman", contactPhone: "+8801898765432", trainNumber: "701", trainName: "Sonar Bangla Express", originCode: "DAC", destinationCode: "CTG", date: "2026-12-20", departureTime: "16:30", className: "Sleeper", seats: 3, total: 1860, createdAt: "2026-12-14T20:11:00+06:00" },
  { bookingRef: "RB-8FD3J7RS", status: "refund_pending", passengerName: "Imran Chowdhury", contactPhone: "+8801555123456", trainNumber: "787", trainName: "Banalata Express", originCode: "DAC", destinationCode: "RJS", date: "2026-12-22", departureTime: "11:40", className: "AC Seat", seats: 1, total: 645, createdAt: "2026-12-13T16:45:00+06:00" },
  { bookingRef: "RB-4MN6R1TC", status: "refunded", passengerName: "Rafiul Haque", contactPhone: "+8801712345678", trainNumber: "787", trainName: "Banalata Express", originCode: "DAC", destinationCode: "RJS", date: "2026-11-28", departureTime: "11:40", className: "AC Seat", seats: 1, total: 645, createdAt: "2026-11-20T18:41:00+06:00" },
  { bookingRef: "RB-5QW2N9PL", status: "confirmed", passengerName: "Sabbir Ahmed", contactPhone: "+8801311987654", trainNumber: "771", trainName: "Chitra Express", originCode: "DAC", destinationCode: "KHL", date: "2026-12-21", departureTime: "19:00", className: "Sleeper", seats: 2, total: 1120, createdAt: "2026-12-14T08:30:00+06:00" },
  { bookingRef: "RB-6YH8K3ZT", status: "expired", passengerName: "Farhana Islam", contactPhone: "+8801677001122", trainNumber: "702", trainName: "Subarna Express", originCode: "DAC", destinationCode: "CTG", date: "2026-12-19", departureTime: "07:00", className: "Shovon Chair", seats: 1, total: 355, createdAt: "2026-12-15T07:55:00+06:00" },
  { bookingRef: "RB-0RE4M8QV", status: "departed", passengerName: "Kamrul Hasan", contactPhone: "+8801911223344", trainNumber: "703", trainName: "Parabat Express", originCode: "DAC", destinationCode: "SYL", date: "2026-12-14", departureTime: "06:30", className: "Snigdha", seats: 2, total: 1090, createdAt: "2026-12-06T12:00:00+06:00" },
  { bookingRef: "RB-7PL2C6XB", status: "cancelled_no_refund", passengerName: "Shirin Akter", contactPhone: "+8801455667788", trainNumber: "753", trainName: "Sundarban Express", originCode: "DAC", destinationCode: "KHL", date: "2026-12-16", departureTime: "08:15", className: "Shovon Chair", seats: 1, total: 310, createdAt: "2026-12-15T06:20:00+06:00" },
  { bookingRef: "RB-1LK5V3JE", status: "completed", passengerName: "Rafiul Haque", contactPhone: "+8801712345678", trainNumber: "771", trainName: "Chitra Express", originCode: "DAC", destinationCode: "KHL", date: "2026-11-10", departureTime: "19:00", className: "Sleeper", seats: 1, total: 560, createdAt: "2026-11-02T14:17:00+06:00" },
]
