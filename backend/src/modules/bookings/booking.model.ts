/**
 * Booking model — data layer (ARCH-02 §1.1).
 *
 * Collection: `bookings` (DB-03 §6).
 * Responsibilities: document structure, field-level validation, defaults and indexes.
 * Does NOT contain business workflows or state transitions — those live in booking.service.ts (ARCH-02 §1.1).
 * Field definitions follow docs/04-database/schema-specifications.md (DB-03) exactly.
 * Booking lifecycle (9-state machine), hold-first creation, cancellation transitions, optional idempotency key (API-OPEN-11).
 *
 * PLACEHOLDER — created during the scaffolding phase; no business logic implemented yet.
 */

import { db } from "../../config/database";
import { BookingStatus } from "../../constants/booking-status";

export interface Pricing {
  subtotal: number;
  total: number;
  currency: "BDT";
}
export interface Traveller {
  name: string;
  age: number;
  gender: string;
  seatNumber?: string;
}

export interface Booking {
  _id: string;
  bookingRef: string;
  userId: string;
  status: BookingStatus;
  seatCount: number;
  classCode: string;
  travellers: Traveller[];
  contact: string;
  pricing: Pricing;
  expiresAt?: Date;
  confirmedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export const BookingCollection=db.collection("bookings")