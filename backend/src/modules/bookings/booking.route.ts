/**
 * Resolves the Better Auth session from the request cookies and allows the
 * request only when the persisted (server-owned) role is one of `allowed`.
 *
 * Never reads a role from headers, body, or query parameters.
*/

import { Router } from "express";
import { authorize } from "../../middleware/authorize";

export const BookingRouter=Router()

BookingRouter.get("/all",authorize("operator","admin"),async(req,res)=>{
    
})
