/**
 * Role constants — exactly the three roles of REQ-02. Single role per account
 * (OQ-15 assumption). Enforcement: middleware/authorize.ts (Gate 1) + service
 * scoping (Gate 2). Never infer extra roles.
 */
export const ROLES = ['passenger', 'operator', 'admin'] as const;

export type Role = (typeof ROLES)[number];
