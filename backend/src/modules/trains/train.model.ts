/**
 * Train model — data layer (ARCH-02 §1.1).
 *
 * Collection: `trains` (DB-03).
 * Responsibilities: document structure, field-level validation, defaults and indexes.
 * Does NOT contain business workflows or state transitions — those live in train.service.ts (ARCH-02 §1.1).
 * Field definitions follow docs/04-database/schema-specifications.md (DB-03) exactly.
 * Train catalogue; create/edit/deactivate only — referenced trains are never hard-deleted (FR-TR-04).
 *
 * PLACEHOLDER — created during the scaffolding phase; no business logic implemented yet.
 */

import { db } from "../../config/database";

export interface Train {
  _id: string;
  name: string;
  number: string;
  origin: string;
  destination: string;
  departureTime: string;
  arrivalTime: string;
  timezone: "Asia/Dhaka";
  fare: {
    amountMinor: number;
    currency: "BDT";
  };
  capacity: 100;
  confirmedCount: number;
  /** User id of the Operator or Admin who created the train. */
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export const TrainCollection=db.collection("trains")

