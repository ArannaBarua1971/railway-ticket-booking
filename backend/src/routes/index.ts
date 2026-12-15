import { Router } from 'express';
import { bookingRoutes } from '../modules/bookings/booking.route';
import { TrainRouter } from '../modules/trains/train.route';

/**
 * API router — every module route is mounted here under /api/v1 (API-01 §1).
 * One line per module; no business logic. Unmounted endpoints are simply
 * absent (404), which keeps the running surface equal to the approved contract.
 *
 * Planned mounts (activated as modules are implemented):
// apiRouter.use('<prefix>', authRoutes);   // auth — FR-AU-01…07, FR-PM-01/02 · API-02
// apiRouter.use('<prefix>', userRoutes);   // users — FR-PM-01…04, FR-OM-01…05 · API-02, API-05 §2
// apiRouter.use('<prefix>', stationRoutes);   // stations — FR-ST-01…05 · API-03 §1.1, API-05 §3.1
// apiRouter.use('<prefix>', trainRoutes);   // trains — FR-TR-01…05 · API-05 §3.2
// apiRouter.use('<prefix>', routeRoutes);   // routes — FR-SC-05/08, OQ-04 · DB-01 §3
// apiRouter.use('<prefix>', scheduleRoutes);   // schedules — FR-SC-01…07 · API-05 §3.3
// apiRouter.use('<prefix>', seat-inventoryRoutes);   // seat-inventory — FR-AV-01…06, UC-O05 · DB-06, ADR-004/011
// apiRouter.use('<prefix>', passengerRoutes);   // passengers — FR-PI-01…06 · API-04 §5 · DB-01 §3
// apiRouter.use('<prefix>', paymentRoutes);   // payments — FR-PY-01…14, FR-CF-* · API-06
// apiRouter.use('<prefix>', ticketRoutes);   // tickets — FR-TK-01…04 · DB-01 §3
// apiRouter.use('<prefix>', cancellationRoutes);   // cancellations — FR-CN-01…09 · API-03 §2.4 · DB-01 §3
// apiRouter.use('<prefix>', operatorRoutes);   // operators — REQ-02 §3 (OP-01…07), OQ-02 · API-04
// apiRouter.use('<prefix>', searchRoutes);   // search — FR-SE-01…07, FR-AV-01 · API-03 §1
// apiRouter.use('<prefix>', refundRoutes);   // refunds — FR-RF-01…07 · API-05 §6
// apiRouter.use('<prefix>', notificationRoutes);   // notifications — FR-NT-01 · API-03 §6
// apiRouter.use('<prefix>', dashboardRoutes);   // dashboard — FR-DB-01…05, UC-A01, UC-O07 · API-05 §7, API-04 §2
// apiRouter.use('<prefix>', settingsRoutes);   // settings — FR-AD-08, NFR-MNT-02 · API-05 §8
// apiRouter.use('<prefix>', platformRoutes);   // platform — NFR-REL-07 · API-01 §9
*/
export const apiRouter = Router();
apiRouter.use('/bookings', bookingRoutes);   // bookings — FR-BK-01…11, FR-BH-* · API-03 §2, API-05 §4
apiRouter.use('/trains', TrainRouter);   // bookings — FR-BK-01…11, FR-BH-* · API-03 §2, API-05 §4
