

/**
 * Database connection — native MongoDB driver (no ODM).
 * One client per process; connection errors surface to server.ts so boot fails loudly.
 * Note: with the native driver there is no schema layer — field validation lives in
 * each module's *.validation.ts (HTTP boundary) and business guards live in services.
 * PLACEHOLDER — retry/backoff policy to be added at implementation.
 */

import { MongoClient } from 'mongodb';
import 'dotenv/config';

export const client = new MongoClient(process.env.MONGODB_URI as string);

export async function connectToMongoDB() {
  try {
    await client.connect();
    console.log('You successfully connected to MongoDB!');
    return client;
  } catch (err) {
    console.error('Failed to connect to MongoDB');
    console.dir(err);
    throw err;
  }
}

export const db = client.db('railwayDB');

// Call this only when your application terminates
export async function disconnectFromMongoDB() {
  await client.close();
}