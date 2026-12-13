import mongoose from 'mongoose';
import { config } from './index';

/**
 * Database connection (ARCH-02 §1.5). One connection for the process;
 * connection errors are surfaced to server.ts so boot fails loudly.
 * PLACEHOLDER — no business logic; retry/backoff policy to be added at implementation.
 */
export async function connectDatabase(): Promise<void> {
  mongoose.set('strictQuery', true);
  await mongoose.connect(config.mongodbUri);
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
}
