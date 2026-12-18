import {report} from "../services/reporting.js";
import {evaluate,compare,history} from "../services/assistant.js";
import {tripPerformance} from "../services/performance.js";
import {quotationSharing} from "../services/quotation-sharing.js";
import {expenseService} from "../services/expenses.js";
import {balances,recordPayment} from "../services/payments.js";
import {outstanding} from "../repositories/payments.js";
import {allowFields} from "../utils/validate.js";
import {listing} from "../utils/operations.js";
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
  router.use(["/customers","/trips","/vehicle","/pricing","/dashboard","/reports","/expenses"],requireAuth(authService(db)),(req,res,next)=>{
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
  router.post("/pricing/evaluate",action(r=>evaluate(db,r.auth.userId,r.body)));
  router.post("/pricing/compare",action(r=>compare(db,r.auth.userId,r.body)));
  router.get("/pricing/history",action(r=>history(db,r.auth.userId,r.query)));
  const trips=r=>tripService(db,r.auth.userId);
  router.post("/trips",action(r=>trips(r).add(r.body),201));
  router.get("/trips",action(r=>trips(r).list(r.query),200,true));
  router.get("/trips/:id/sharing",action(r=>{allowFields(r.query,[]);return quotationSharing(db,r.auth.userId,r.params.id,r.auth.user.name)}));
  router.get("/trips/:id",action(async r=>{
    const trip=await trips(r).detail(r.params.id),expenseTotalPaise=await expenses(r).total(trip._id);
    return {...trip,...balances(trip),expenseTotalPaise,performance:tripPerformance(trip,expenseTotalPaise)};
  }));
  router.patch("/trips/:id",action(r=>trips(r).edit(r.params.id,r.body)));
  router.put("/trips/:id/quote",action(r=>saveQuote(db,r.auth.userId,r.params.id,r.body)));
  router.patch("/trips/:id/status",async(r,res)=>{
    const data=await trips(r).status(r.params.id,r.body);
    const below=data.status==="confirmed" && data.agreedPaise<data.quoteSnapshot?.breakdown.costPaise;
    res.json({data,...(below && {warnings:[{code:"BELOW_COST",message:"Agreed price is below estimated break-even."}]})});
  });
  router.delete("/trips/:id",async(r,res)=>{await trips(r).remove(r.params.id,r.get("If-Match"));res.status(204).end()});
  router.get("/trips/:id/payments",action(async r=>{
    const trip=await trips(r).detail(r.params.id);
    return {payments:trip.payments,...balances(trip)};
  }));
  router.post("/trips/:id/payments",async(r,res)=>{
    const result=await recordPayment(db,r.auth.userId,r.params.id,r.get("Idempotency-Key"),r.body);
    res.status(result.status).json({data:result.data});
  });
  router.get("/dashboard/dues",action(r=>{
    allowFields(r.query,["page","limit"]);
    const {page,limit}=listing(r.query);
    return outstanding(db,r.auth.userId,page,limit);
  },200,true));
  const expenses=r=>expenseService(db,r.auth.userId);
  router.get("/expenses",action(r=>expenses(r).list(r.query),200,true));
  router.post("/expenses",action(r=>expenses(r).add(r.body),201));
  router.patch("/expenses/:id",action(r=>expenses(r).edit(r.params.id,r.body)));
  router.delete("/expenses/:id",async(r,res)=>{await expenses(r).remove(r.params.id);res.status(204).end()});
  router.get("/dashboard/summary",action(r=>report(db,r.auth.userId,r.query,false)));
  router.get("/reports/monthly",action(r=>report(db,r.auth.userId,r.query,true)));
  return router;
}
