/**
 * Role-guard middleware (Gate 1 of the two-gate model, ARCH-06 §3).
 * Route declares allowed roles from the REQ-02 §5 matrix; failure -> 403 FORBIDDEN.
 * Note: ownership/scope failures are Gate 2 and return 404 NOT_FOUND — done in the
 * service layer, never here (API-01 §3, IDOR defence).
 * PLACEHOLDER — not implemented during scaffolding.
 */
export {};
