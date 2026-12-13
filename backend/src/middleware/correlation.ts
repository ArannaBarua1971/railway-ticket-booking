import type { Request, Response, NextFunction } from 'express';
import { randomUUID } from 'node:crypto';

const HEADER = 'X-Correlation-Id';

/**
 * Correlation middleware (NFR-ERR-04): echo the request's X-Correlation-Id or
 * generate one; attach it to the response and to res.locals for the error handler.
 */
export function correlation(req: Request, res: Response, next: NextFunction): void {
  const incoming = req.header(HEADER);
  const id = incoming && incoming.length <= 64 ? incoming : randomUUID();
  res.locals.correlationId = id;
  res.setHeader(HEADER, id);
  next();
}
