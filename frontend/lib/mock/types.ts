/**
 * Mock data types — visual design only.
 * Shapes loosely follow the documented API payloads (docs/05-api) so the UI
 * matches the real contract, but nothing here is fetched or submitted.
 */

export type BookingStatus =
  | "pending_payment"
  | "confirmed"
  | "expired"
  | "cancelled_no_refund"
  | "cancelled"
  | "refund_pending"
  | "refunded"
  | "departed"
  | "completed"

export type PaymentStatus =
  | "initiated"
  | "session_active"
  | "validated"
  | "failed"
  | "cancelled"
  | "pending_reported"
  | "expired"

export type RefundStatus = "requested" | "approved" | "processing" | "completed" | "failed"

export type Role = "passenger" | "operator" | "admin"

export interface Station {
  code: string
  name: string
  city: string
}

export interface Train {
  number: string
  name: string
  description?: string
  status: "active" | "inactive"
  operator?: string
}

export interface TravelClass {
  code: string
  name: string
  fare: number
  capacity: number
  remaining: number
}

export interface ScheduleResult {
  scheduleId: string
  trainNumber: string
  trainName: string
  origin: Station
  destination: Station
  date: string // ISO yyyy-mm-dd
  departureTime: string // HH:mm
  arrivalTime: string // HH:mm
  durationMinutes: number
  classes: TravelClass[]
}

export interface Traveller {
  name: string
  age: number
  gender: "male" | "female" | "other"
  seatNumber: string
}

export interface Booking {
  bookingRef: string
  status: BookingStatus
  trainNumber: string
  trainName: string
  origin: Station
  destination: Station
  date: string
  departureTime: string
  arrivalTime: string
  classCode: string
  className: string
  travellers: Traveller[]
  contactPhone: string
  contactEmail: string
  total: number
  createdAt: string
  expiresAt?: string
  payment?: {
    paymentRef: string
    status: PaymentStatus
    amount: number
    method?: string
    bankTranId?: string
  }
  cancellation?: {
    reason?: string
    cancelledAt: string
    feePercent: number
    feeAmount: number
    refundAmount: number
    source: "passenger" | "operator" | "admin"
  }
  refund?: {
    refundRef: string
    status: RefundStatus
    amount: number
    requestedAt: string
    processedAt?: string
  }
}

export interface PassengerAccount {
  userId: string
  name: string
  email: string
  phone: string
  status: "active" | "deactivated"
  createdAt: string
  bookingCount: number
}

export interface StaffAccount {
  userId: string
  name: string
  email: string
  phone: string
  role: "operator" | "admin"
  status: "active" | "deactivated"
  createdAt: string
  scope?: string
}

export interface PaymentRow {
  paymentRef: string
  bookingRef: string
  attempt: number
  amount: number
  status: PaymentStatus
  mismatchReason?: string
  createdAt: string
  validatedAt?: string
  bankTranId?: string
  valId?: string
}

export interface RefundRow {
  refundRef: string
  bookingRef: string
  passengerName: string
  amount: number
  status: RefundStatus
  failureReason?: string
  requestedAt: string
  processedAt?: string
}

export interface OccupancyClass {
  classCode: string
  className: string
  capacity: number
  held: number
  consumed: number
  remaining: number
}

export interface OccupancyRow {
  scheduleId: string
  trainNumber: string
  trainName: string
  origin: Station
  destination: Station
  departureTime: string
  classes: OccupancyClass[]
}
