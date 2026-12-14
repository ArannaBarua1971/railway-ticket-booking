import 'dotenv/config';
import { betterAuth } from 'better-auth';
import { mongodbAdapter } from '@better-auth/mongo-adapter';
import { client, db } from '../config/database';

const trustedOrigins = (
  process.env.BETTER_AUTH_TRUSTED_ORIGINS ?? 'http://localhost:3000'
)
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

export const auth = betterAuth({
  appName: 'Railway Express',
  baseURL: process.env.BETTER_AUTH_URL ?? 'http://localhost:3000',
  // Atlas is a replica set, so passing `client` enables transactions.
  // usePlural -> collections `users` / `sessions`, matching DB-01 §2.
  database: mongodbAdapter(db, { client, usePlural: true }),
  trustedOrigins,
  advanced: {
    // Session cookie is the contract's `sid` (ADR-003, API-02 §1).
    cookies: { session_token: { name: 'sid' } },
  },
  emailAndPassword: {
    enabled: true,
  },
  user: {
    additionalFields: {
      role: {
        // Lowercase, matching REQ-02 §5 and src/constants/roles.ts.
        type: ['passenger', 'operator', 'admin'],
        required: true,
        defaultValue: 'passenger',
        // Roles are server-owned: clients cannot submit or change this field.
        input: false,
      },
    },
  },
});