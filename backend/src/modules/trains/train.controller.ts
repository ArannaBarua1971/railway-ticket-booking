/**
 * Trains controller — HTTP layer, deliberately thin (ARCH-02 §1.3).
 *
 * Does: parse/validate request (params, query, body), call train.service.ts, shape the response envelope
 *       (`{ data, meta? }` on success, `{ code, message, details? }` on error — API-01 §4, API-07).
 * Does NOT: contain business logic, call the database directly, or touch the payment gateway.
 * Train catalogue; create/edit/deactivate only — referenced trains are never hard-deleted (FR-TR-04).
 *
 * PLACEHOLDER — created during the scaffolding phase; no business logic implemented yet.
 */

import TrainService from "./train.service"
import type { Request, Response } from "express";

const getAllTrainDetails=async(req:Request,res:Response)=>{
    const trains=await TrainService.loadTrains();

    res.send({data:trains});
}


export default {
    getAllTrainDetails
}