/**
 * Rate limiting (NFR-SEC-08/09, API-01 §7) with route classes:
 *   strict (auth) · payment (initiate) · standard (search/public) · default.
 * Gateway intake routes (/payments/callbacks/*, /payments/ipn) are EXEMPT
 * (ARCH-04 §6.1) but still body-size limited.
 * PLACEHOLDER — not implemented during scaffolding; values come from .env.
 */
export {};
