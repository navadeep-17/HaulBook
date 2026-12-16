import { allowFields,limits } from "../utils/validate.js";
import { string,number } from "../utils/operations.js";
import { scoped,conflict } from "../repositories/operations.js";
import { AppError } from "../utils/errors.js";
import { pricingSettings,calculateQuote } from "./pricing.js";
export function vehicleService(db,owner){
 const records=scoped(db,"vehicles",owner);
 return {
 get:()=>records.one({}),
 async save(b){
  allowFields(b,["model","registration","pricing","version"]);
  const data={model:string(b.model,"model",limits.model,1),registration:string(b.registration??"","registration",limits.registration),pricing:pricingSettings(b.pricing)};
  if(b.version===undefined){
   try{return await records.add({...data,version:0})}catch(err){if(err.code===11000)conflict();throw err}
  }
  number(b.version,"version",Number.MAX_SAFE_INTEGER,0,true);
  return await records.update({version:b.version},data,true)??conflict();
 },
 async quote(input){
  const v=await records.one({});
  if(!v)throw new AppError(409,"SETTINGS_REQUIRED","Set up your vehicle to calculate a quote.");
  return {settingsVersion:v.version,settings:v.pricing,...calculateQuote(v.pricing,input)};
 }
 };
}
