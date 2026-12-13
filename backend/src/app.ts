import express from 'express';
import { apiRouter } from './routes';
import { correlation } from './middleware/correlation';
import { notFound } from './middleware/not-found';
import { errorHandler } from './middleware/error-handler';

/**
 * Express application assembly (ARCH-02 §1): middleware chain and mounting only.
 * Order matters: json body -> correlation -> /api/v1 routes -> 404 -> error handler.
 * Cross-cutting middleware (auth, validate, rate-limit, CORS in dev) is composed
 * per-route inside each module's route file, not globally, so the contract of
 * each endpoint stays visible in one place.
 */
export function createApp(): express.Express {
  const app = express();

  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' })); // NFR-ERR-07 body-size limit
  app.use(correlation);                      // NFR-ERR-04

  app.use('/api/v1', apiRouter);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
