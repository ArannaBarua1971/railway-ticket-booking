import { mongodbAdapter } from "@better-auth/mongo-adapter"
import { betterAuth } from "better-auth"
import { MongoClient } from "mongodb"

/**
 * Server-only better-auth instance, mounted as `/api/auth/*` by
 * `app/api/auth/[...all]/route.ts`.
 *
 * It lives apart from `lib/auth.ts` on purpose: client components import that
 * module for its types and copy, and pulling `mongodb` into the browser bundle
 * breaks the build (`Can't resolve 'child_process'`).
 *
 * Mirrors `backend/src/lib/auth.ts` so both stay on the same contract:
 * ADR-003 (sid cookie), API-02 (auth), DB-01 §2 (collections users/sessions).
 */

const uri = process.env.MONGODB_URI ?? "mongodb://localhost:27017"
const client = new MongoClient(uri)
const db = client.db(process.env.MONGODB_DB ?? "railwayDB")

const trustedOrigins = (
  process.env.BETTER_AUTH_TRUSTED_ORIGINS ??
  "http://localhost:3000,http://localhost:3001,http://127.0.0.1:3000,http://127.0.0.1:3001"
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean)

export const auth = betterAuth({
  appName: "Railway Express",
  baseURL: process.env.BETTER_AUTH_URL ?? "http://localhost:3000",
  // Atlas is a replica set, so passing `client` enables transactions.
  // usePlural -> collections `users` / `sessions`, matching DB-01 §2.
  database: mongodbAdapter(db, { client, usePlural: true }),
  trustedOrigins,
  advanced: {
    // Session cookie is the contract's `sid` (ADR-003, API-02 §1) — proxy.ts validates it.
    cookies: { session_token: { name: "sid" } },
  },
  emailAndPassword: {
    enabled: true,
    // API-02 §2: registering must not leave the browser signed in, and a
    // duplicate email answers with the generic response (API-02 §3).
    autoSignIn: false,
  },
  user: {
    additionalFields: {
      role: {
        // Lowercase, matching REQ-02 §5 and src/constants/roles.ts.
        type: ["passenger", "operator", "admin"],
        required: true,
        defaultValue: "passenger",
        // Roles are server-owned: clients cannot submit or change this field.
        input: false,
      },
    },
  },
})
