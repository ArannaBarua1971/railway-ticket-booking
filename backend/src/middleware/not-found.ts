import type { Request, Response } from 'express';

/**
 * 404 handler for unknown API paths (ARCH-02 §1.5 #9) — same error envelope
 * as every other failure (API-07 §3.6).
 */
export function notFound(_req: Request, res: Response): void {
  res.status(404).json({ code: 'NOT_FOUND', message: 'Endpoint not found.' });
}
