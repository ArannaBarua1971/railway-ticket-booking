/**
 * API client — the single place the frontend talks to the backend (ARCH-03).
 * - Base URL from NEXT_PUBLIC_API_BASE_URL (/api/v1, same origin).
 * - credentials: 'include' so the httpOnly `sid` cookie travels (ADR-003).
 * - Unwraps the success envelope { data, meta } and throws a typed error for
 *   { code, message, details } (API-01 §4, API-07 §1).
 * - 401 SESSION_EXPIRED -> redirect to login; never store tokens (there are none).
 * PLACEHOLDER — no implementation during scaffolding.
 */
export {};
