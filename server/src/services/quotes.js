import {tripService} from "./trips.js";
import {vehicleService} from "./vehicle.js";
import {allowFields,invalid} from "../utils/validate.js";
import {conflict} from "../repositories/operations.js";
import {number} from "../utils/operations.js";

export async function saveQuote(db,owner,key,body){
 allowFields(body,["version","settingsVersion","loadedKm","additionalKm","hours","extraPaise"]);
 const {version,settingsVersion,...inputs}=body;
 number(settingsVersion,"settingsVersion",Number.MAX_SAFE_INTEGER,0,true);
 const trips=tripService(db,owner),trip=await trips.detail(key);
 if(trip.status!=="enquiry")conflict("INVALID_TRANSITION");
 if(trip.loadedKm!==inputs.loadedKm||trip.additionalKm!==inputs.additionalKm)invalid({loadedKm:"Distances must match the saved enquiry."});
 const {settingsVersion:current,settings,...breakdown}=await vehicleService(db,owner).quote(inputs);
 if(current!==settingsVersion)conflict();
 return trips.change(trip,version,{quoteSnapshot:{calculatedAt:new Date(),settingsVersion,settings,inputs,breakdown,algorithmVersion:1}});
}
