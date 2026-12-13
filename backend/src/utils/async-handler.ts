import type { Request, Response, NextFunction } from 'express';

/**
 * Wraps async route handlers so rejections reach the centralized error handler
 * instead of crashing the process (ARCH-02 §1.5).
 */
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>,
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    void fn(req, res, next).catch(next);
  };
}
