/**
 * Frontend role constants (REQ-02). Used only to shape navigation/redirects —
 * NEVER as an access control: the server enforces every rule (REQ-02 §7).
 */
export const ROLES = ['passenger', 'operator', 'admin'] as const;
export type Role = (typeof ROLES)[number];
