import dotenv from 'dotenv';

dotenv.config();

/**
 * Application configuration — single place that reads process.env (ARCH-02 §1.5).
 * Fail fast at boot if a required variable is missing; never log secret values.
 * PLACEHOLDER — env schema/required-key validation is added when implementation begins.
 */
export const config = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT ?? 4000),
  logLevel: process.env.LOG_LEVEL ?? 'info',
  mongodbUri: process.env.MONGODB_URI ?? 'mongodb://localhost:27017/railway_booking',
  appOrigin: process.env.APP_ORIGIN ?? 'http://localhost:3000',
  corsDevAllowlist: (process.env.CORS_DEV_ALLOWLIST ?? 'http://localhost:3000').split(','),
  session: {
    cookieName: process.env.SESSION_COOKIE_NAME ?? 'sid',
    secret: process.env.SESSION_SECRET ?? '',
    inactivityMinutes: Number(process.env.SESSION_INACTIVITY_MINUTES ?? 30),
    absoluteHours: Number(process.env.SESSION_ABSOLUTE_HOURS ?? 12),
  },
  sslcommerz: {
    storeId: process.env.SSLCOMMERZ_STORE_ID ?? '',
    storePasswd: process.env.SSLCOMMERZ_STORE_PASSWD ?? '',
    isLive: process.env.SSLCOMMERZ_IS_LIVE === 'true',
    baseUrl: process.env.SSLCOMMERZ_BASE_URL ?? 'https://sandbox.sslcommerz.com',
    successUrl: process.env.SSLCOMMERZ_SUCCESS_URL ?? '',
    failUrl: process.env.SSLCOMMERZ_FAIL_URL ?? '',
    cancelUrl: process.env.SSLCOMMERZ_CANCEL_URL ?? '',
    ipnUrl: process.env.SSLCOMMERZ_IPN_URL ?? '',
  },
} as const;

export type AppConfig = typeof config;
