/**
 * Bookings routes — endpoint definitions + middleware composition only (ARCH-02 §1.2).
 *
 * Mount prefix: `/api/v1/bookings` (contract: docs/05-api/ — API-01 #12–16, API-03 §2).
 * Responsible for: HTTP method/path declarations, validation middleware, auth/role guards (REQ-02 §5).
 * Not responsible for: business rules or DB access — handlers delegate to booking.controller.ts.
 * Wiring: server.ts → app.ts → routes/index.ts → here.
 *
 * NOTE: `/all` below is a local smoke test for the authorize() guard. It is NOT part of
 * the API contract — replace it with the API-03 endpoints (GET /bookings, GET /bookings/{ref}, …)
 * when this module is implemented.
 */

import { Router } from 'express';
import { authorize } from '../../middleware/authorize';

export const bookingRoutes = Router();

// Smoke test for Gate 1 (role guard) — remove when real endpoints land.
bookingRoutes.get('/all', authorize('operator', 'admin'), );
