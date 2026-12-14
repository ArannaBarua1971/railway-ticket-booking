/**
 * Trains service — business logic and data access (ARCH-02 §1.4).
 *
 * Owns: workflows, state transitions, scoping/ownership checks and invariants for this module.
 * Data access: through the `train.model.ts` of this module only.
 * Cross-module calls go service-to-service, never controller-to-controller.
 * Train catalogue; create/edit/deactivate only — referenced trains are never hard-deleted (FR-TR-04).
 *
 * PLACEHOLDER — created during the scaffolding phase; no business logic implemented yet.
 */

import { Train, TrainCollection } from "./train.model"

const loadTrains=async()=>{
    const data=await TrainCollection.find({}).toArray()

    return data;
}


export  default{
    loadTrains
} 