/**
 * Role-guard middleware (Gate 1 of the two-gate model, ARCH-06 §3).
 * Route declares allowed roles from the REQ-02 §5 matrix; failure -> 403 FORBIDDEN.
 * Note: ownership/scope failures are Gate 2 and return 404 NOT_FOUND — done in the
 * service layer, never here (API-01 §3, IDOR defence).
 * PLACEHOLDER — not implemented during scaffolding.
 */

import { Role } from "../constants/roles";
import { auth } from "../lib/auth";
import { fromNodeHeaders } from "better-auth/node";
import type { NextFunction, Request, Response } from "express";

const authorize = async (...roles: Role[]) => {
  return async (req: Request, res: Response, next: NextFunction) => {

    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    console.log(session)
    next()
  };
};

export {authorize};
