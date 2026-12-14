/**
 * Seed script — 20 fake trains (NFR-MNT-08: seed data shall be reproducible;
 * milestone 0.5 "Seed script for stations/trains/schedules").
 *
 * Shape follows src/modules/trains/train.model.ts (Train interface) exactly —
 * this is dev/demo data, not a contract with DB-03.
 *
 * Idempotent: upserts keyed by `number` (unique per FR-TR-05), so re-running
 * updates the same 20 documents instead of duplicating them.
 *
 * Run: npm run seed:trains   (from backend/)
 *
 * Times and fares are fictional but plausible (Bangladesh Railway intercity
 * services); `amountMinor` is BDT in poisha (100 poisha = 1 BDT).
 */

import { connectToMongoDB, disconnectFromMongoDB } from '../src/config/database';
import { TrainCollection, type Train } from '../src/modules/trains/train.model';

/** Seed documents are the Train shape without `_id` — Mongo assigns it. */
type TrainSeed = Omit<Train, '_id'>;

const CREATED_AT = '2026-12-01T08:00:00.000Z';
/** Placeholder for the Operator/Admin who "created" the fleet (no users seeded yet). */
const SEED_ADMIN_ID = 'ad' + '0'.repeat(21) + '1';

const trains: TrainSeed[] = [
  // --- Dhaka ⇄ Chattogram (Bangladesh Railway, east zone) ---
  { name: 'Sonar Bangla Express', number: '701', origin: 'Dhaka', destination: 'Chattogram', departureTime: '07:00', arrivalTime: '12:40', timezone: 'Asia/Dhaka', fare: { amountMinor: 115500, currency: 'BDT' }, capacity: 100, confirmedCount: 82, createdBy: SEED_ADMIN_ID, createdAt: CREATED_AT, updatedAt: CREATED_AT },
  { name: 'Sonar Bangla Express', number: '702', origin: 'Chattogram', destination: 'Dhaka', departureTime: '14:30', arrivalTime: '20:10', timezone: 'Asia/Dhaka', fare: { amountMinor: 115500, currency: 'BDT' }, capacity: 100, confirmedCount: 77, createdBy: SEED_ADMIN_ID, createdAt: CREATED_AT, updatedAt: CREATED_AT },
  { name: 'Subarna Express', number: '787', origin: 'Dhaka', destination: 'Chattogram', departureTime: '16:30', arrivalTime: '22:25', timezone: 'Asia/Dhaka', fare: { amountMinor: 70500, currency: 'BDT' }, capacity: 100, confirmedCount: 64, createdBy: SEED_ADMIN_ID, createdAt: CREATED_AT, updatedAt: CREATED_AT },
  { name: 'Subarna Express', number: '788', origin: 'Chattogram', destination: 'Dhaka', departureTime: '08:00', arrivalTime: '13:55', timezone: 'Asia/Dhaka', fare: { amountMinor: 70500, currency: 'BDT' }, capacity: 100, confirmedCount: 59, createdBy: SEED_ADMIN_ID, createdAt: CREATED_AT, updatedAt: CREATED_AT },
  { name: 'Turna Express', number: '703', origin: 'Dhaka', destination: 'Chattogram', departureTime: '23:30', arrivalTime: '05:25', timezone: 'Asia/Dhaka', fare: { amountMinor: 115000, currency: 'BDT' }, capacity: 100, confirmedCount: 91, createdBy: SEED_ADMIN_ID, createdAt: CREATED_AT, updatedAt: CREATED_AT },
  { name: 'Turna Express', number: '704', origin: 'Chattogram', destination: 'Dhaka', departureTime: '23:15', arrivalTime: '05:10', timezone: 'Asia/Dhaka', fare: { amountMinor: 115000, currency: 'BDT' }, capacity: 100, confirmedCount: 88, createdBy: SEED_ADMIN_ID, createdAt: CREATED_AT, updatedAt: CREATED_AT },
  { name: 'Mohanagar Godhuli', number: '705', origin: 'Dhaka', destination: 'Chattogram', departureTime: '15:00', arrivalTime: '21:25', timezone: 'Asia/Dhaka', fare: { amountMinor: 40500, currency: 'BDT' }, capacity: 100, confirmedCount: 46, createdBy: SEED_ADMIN_ID, createdAt: CREATED_AT, updatedAt: CREATED_AT },
  { name: 'Mohanagar Provati', number: '706', origin: 'Chattogram', destination: 'Dhaka', departureTime: '07:00', arrivalTime: '13:30', timezone: 'Asia/Dhaka', fare: { amountMinor: 40500, currency: 'BDT' }, capacity: 100, confirmedCount: 52, createdBy: SEED_ADMIN_ID, createdAt: CREATED_AT, updatedAt: CREATED_AT },

  // --- Dhaka ⇄ Rajshahi (west zone) ---
  { name: 'Padma Express', number: '759', origin: 'Dhaka', destination: 'Rajshahi', departureTime: '23:45', arrivalTime: '05:25', timezone: 'Asia/Dhaka', fare: { amountMinor: 70000, currency: 'BDT' }, capacity: 100, confirmedCount: 73, createdBy: SEED_ADMIN_ID, createdAt: CREATED_AT, updatedAt: CREATED_AT },
  { name: 'Padma Express', number: '760', origin: 'Rajshahi', destination: 'Dhaka', departureTime: '23:30', arrivalTime: '05:10', timezone: 'Asia/Dhaka', fare: { amountMinor: 70000, currency: 'BDT' }, capacity: 100, confirmedCount: 69, createdBy: SEED_ADMIN_ID, createdAt: CREATED_AT, updatedAt: CREATED_AT },
  { name: 'Silkcity Express', number: '769', origin: 'Dhaka', destination: 'Rajshahi', departureTime: '15:00', arrivalTime: '21:05', timezone: 'Asia/Dhaka', fare: { amountMinor: 65500, currency: 'BDT' }, capacity: 100, confirmedCount: 41, createdBy: SEED_ADMIN_ID, createdAt: CREATED_AT, updatedAt: CREATED_AT },
  { name: 'Silkcity Express', number: '770', origin: 'Rajshahi', destination: 'Dhaka', departureTime: '07:45', arrivalTime: '14:00', timezone: 'Asia/Dhaka', fare: { amountMinor: 65500, currency: 'BDT' }, capacity: 100, confirmedCount: 38, createdBy: SEED_ADMIN_ID, createdAt: CREATED_AT, updatedAt: CREATED_AT },
  { name: 'Banalata Express', number: '753', origin: 'Dhaka', destination: 'Rajshahi', departureTime: '12:00', arrivalTime: '18:10', timezone: 'Asia/Dhaka', fare: { amountMinor: 94500, currency: 'BDT' }, capacity: 100, confirmedCount: 85, createdBy: SEED_ADMIN_ID, createdAt: CREATED_AT, updatedAt: CREATED_AT },
  { name: 'Banalata Express', number: '754', origin: 'Rajshahi', destination: 'Dhaka', departureTime: '08:00', arrivalTime: '14:15', timezone: 'Asia/Dhaka', fare: { amountMinor: 94500, currency: 'BDT' }, capacity: 100, confirmedCount: 79, createdBy: SEED_ADMIN_ID, createdAt: CREATED_AT, updatedAt: CREATED_AT },

  // --- Dhaka ⇄ Khulna (south-west) ---
  { name: 'Chitra Express', number: '771', origin: 'Dhaka', destination: 'Khulna', departureTime: '19:00', arrivalTime: '05:40', timezone: 'Asia/Dhaka', fare: { amountMinor: 66500, currency: 'BDT' }, capacity: 100, confirmedCount: 63, createdBy: SEED_ADMIN_ID, createdAt: CREATED_AT, updatedAt: CREATED_AT },
  { name: 'Chitra Express', number: '772', origin: 'Khulna', destination: 'Dhaka', departureTime: '20:15', arrivalTime: '07:10', timezone: 'Asia/Dhaka', fare: { amountMinor: 66500, currency: 'BDT' }, capacity: 100, confirmedCount: 57, createdBy: SEED_ADMIN_ID, createdAt: CREATED_AT, updatedAt: CREATED_AT },
  { name: 'Sundarban Express', number: '789', origin: 'Dhaka', destination: 'Khulna', departureTime: '08:15', arrivalTime: '19:20', timezone: 'Asia/Dhaka', fare: { amountMinor: 94500, currency: 'BDT' }, capacity: 100, confirmedCount: 71, createdBy: SEED_ADMIN_ID, createdAt: CREATED_AT, updatedAt: CREATED_AT },
  { name: 'Sundarban Express', number: '790', origin: 'Khulna', destination: 'Dhaka', departureTime: '08:30', arrivalTime: '19:35', timezone: 'Asia/Dhaka', fare: { amountMinor: 94500, currency: 'BDT' }, capacity: 100, confirmedCount: 44, createdBy: SEED_ADMIN_ID, createdAt: CREATED_AT, updatedAt: CREATED_AT },

  // --- Dhaka ⇄ Chilahati (north) ---
  { name: 'Nilsagar Express', number: '739', origin: 'Dhaka', destination: 'Chilahati', departureTime: '06:30', arrivalTime: '18:45', timezone: 'Asia/Dhaka', fare: { amountMinor: 76500, currency: 'BDT' }, capacity: 100, confirmedCount: 35, createdBy: SEED_ADMIN_ID, createdAt: CREATED_AT, updatedAt: CREATED_AT },
  { name: 'Nilsagar Express', number: '740', origin: 'Chilahati', destination: 'Dhaka', departureTime: '06:00', arrivalTime: '18:20', timezone: 'Asia/Dhaka', fare: { amountMinor: 76500, currency: 'BDT' }, capacity: 100, confirmedCount: 0, createdBy: SEED_ADMIN_ID, createdAt: CREATED_AT, updatedAt: CREATED_AT },
];

async function run(): Promise<void> {
  await connectToMongoDB();
  try {
    const result = await TrainCollection.bulkWrite(
      trains.map((train) => ({
        updateOne: {
          filter: { number: train.number },
          update: { $set: train },
          upsert: true,
        },
      }))
    );

    console.log(
      JSON.stringify({
        level: 'info',
        message: 'trains seeded',
        matched: result.matchedCount,
        upserted: result.upsertedCount,
        modified: result.modifiedCount,
        total: trains.length,
      })
    );
  } finally {
    await disconnectFromMongoDB();
  }
}

run().catch((err: unknown) => {
  console.error('Seed failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
