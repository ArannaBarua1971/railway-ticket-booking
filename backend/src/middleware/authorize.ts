/**
 * Role-guard middleware (Gate 1 of the two-gate model, ARCH-06 §3).
 *
 * A route declares the roles allowed to reach it (REQ-02 §5 matrix):
 *   authorize('operator', 'admin')
 *
 * Outcomes:
 *   no / expired session      -> 401 AUTH_REQUIRED
 *   session but wrong role    -> 403 FORBIDDEN
 *   right role                -> res.locals.user set, next()
 *
 * The role is read from the server-owned session record only — never from
 * headers, body or query (NFR-SEC-06, mass-assignment defence).
 *
 * Ownership/scope failures are Gate 2 and return 404 NOT_FOUND; that check lives
 * in the service layer, never here (API-01 §3, IDOR defence — ARCH-06 §3.2).
 *
 * Session resolution is provided by better-auth (stack amendment — ADR-003).
 */

import type { NextFunction, Request, Response } from 'express';
import { fromNodeHeaders } from 'better-auth/node';
import type { Role } from '../constants/roles';
import { auth } from '../lib/auth';

/** Shape of the authenticated user we rely on (better-auth session.user + role field). */
type SessionUser = {
  id: string;
  role?: string;
  email?: string;
  name?: string;
};

/**
 * Returns Express middleware that enforces authentication, then the role allow-list.
 * `authorize()` with no arguments only requires a valid session (any role).
 */
export function authorize(...allowed: Role[]) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const session = await auth.api.getSession({
        headers: fromNodeHeaders(req.headers),
      });

      const user = session?.user as SessionUser | undefined;
      if (!user) {
        res.status(401).json({
          code: 'AUTH_REQUIRED',
          message: 'Sign in to continue.',
        });
        return;
      }

      // Server-owned role; compared case-insensitively so records written before
      // the casing normalisation still resolve to the documented lowercase roles.
      const role = String(user.role ?? '').toLowerCase() as Role;

      if (allowed.length > 0 && !allowed.includes(role)) {
        res.status(403).json({
          code: 'FORBIDDEN',
          message: 'You do not have permission to perform this action.',
        });
        return;
      }

      res.locals.user = { userId: user.id, role, email: user.email, name: user.name };
      next();
    } catch (err) {
      // Express 4 does not catch rejected promises — forward explicitly.
      next(err);
    }
  };
}
