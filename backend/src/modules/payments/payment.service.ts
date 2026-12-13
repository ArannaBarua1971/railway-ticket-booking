/**
 * Payments service — business logic and data access (ARCH-02 §1.4).
 *
 * Owns: workflows, state transitions, scoping/ownership checks and invariants for this module.
 * Data access: through the `payment.model.ts` of this module only.
 * Cross-module calls go service-to-service, never controller-to-controller.
 * Payment attempts, gateway session lifecycle, validation gate and IPN handling. All gateway calls are delegated to integrations/sslcommerz — never invoked from controllers (ARCH-04).
 *
 * PLACEHOLDER — created during the scaffolding phase; no business logic implemented yet.
 */
