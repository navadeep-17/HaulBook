import {saveQuote} from "../services/quotes.js";
import { tripService } from "../services/trips.js";
import { vehicleService } from "../services/vehicle.js";
import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { requireCsrf,requireOrigin } from "../middleware/csrf.js";
import { authService } from "../services/auth.js";
import { customerService } from "../services/customers.js";
import { action } from "../controllers/operations.js";
export function operations(db,settings) {
  const router=Router();
  router.use(["/customers","/trips","/vehicle","/pricing"],requireAuth(authService(db)),(req,res,next)=>{
    res.set("Cache-Control","no-store");
    if(req.method==="GET"||req.method==="HEAD")return next();
    requireOrigin(settings.appOrigin)(req,res,()=>requireCsrf(req,res,next));
  });
  const customers=r=>customerService(db,r.auth.userId);
  router.get("/customers",action(r=>customers(r).list(r.query),200,true));
  router.post("/customers",action(r=>customers(r).add(r.body),201));
  router.get("/customers/:id",action(r=>customers(r).detail(r.params.id)));
  router.patch("/customers/:id",action(r=>customers(r).edit(r.params.id,r.body)));
  const vehicle=r=>vehicleService(db,r.auth.userId);
  router.get("/vehicle",action(r=>vehicle(r).get()));
  router.put("/vehicle",async(r,res)=>{const data=await vehicle(r).save(r.body);res.status(data.version===0?201:200).json({data})});
  router.post("/pricing/calculate",action(r=>vehicle(r).quote(r.body)));
  const trips=r=>tripService(db,r.auth.userId);
  router.post("/trips",action(r=>trips(r).add(r.body),201));
  router.get("/trips",action(r=>trips(r).list(r.query),200,true));
  router.get("/trips/:id",action(r=>trips(r).detail(r.params.id)));
  router.patch("/trips/:id",action(r=>trips(r).edit(r.params.id,r.body)));
  router.put("/trips/:id/quote",action(r=>saveQuote(db,r.auth.userId,r.params.id,r.body)));
  router.patch("/trips/:id/status",async(r,res)=>{
    const data=await trips(r).status(r.params.id,r.body);
    const below=data.status==="confirmed" && data.agreedPaise<data.quoteSnapshot?.breakdown.costPaise;
    res.json({data,...(below && {warnings:[{code:"BELOW_COST",message:"Agreed price is below estimated break-even."}]})});
  });
  router.delete("/trips/:id",async(r,res)=>{await trips(r).remove(r.params.id,r.get("If-Match"));res.status(204).end()});
  return router;
}
