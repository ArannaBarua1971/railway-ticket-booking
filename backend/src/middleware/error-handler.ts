import type { Request, Response, NextFunction } from 'express';
import { ApiError } from '../utils/api-error';
import { logger } from '../config/logger';

/**
 * Centralized error handler (ARCH-02 §1.5, API-07 §1).
 * Every error leaves the process as { code, message, details? } with the
 * correlation id header. Unknown errors become 500 INTERNAL with NO stack trace,
 * query strings or internals in the response (NFR-SEC-13); full context is logged.
 */
export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction): void {
  const correlationId = res.locals.correlationId as string | undefined;

  if (err instanceof ApiError) {
    if (err.statusCode >= 500) {
      logger.error(err.message, { code: err.code, correlationId, path: req.path });
    }
    res.status(err.statusCode).json({
      code: err.code,
      message: err.message,
      ...(err.details ? { details: err.details } : {}),
    });
    return;
  }

  logger.error('Unhandled error', {
    correlationId,
    path: req.path,
    error: err instanceof Error ? err.message : String(err),
  });

  res.status(500).json({ code: 'INTERNAL', message: 'Something went wrong. Quote the correlation id when reporting this.' });
}
