import assert from "node:assert/strict";
import { ObjectId } from "mongodb";
import { performance } from "node:perf_hooks";
import { fixture } from "../tests/fixtures/application.js";
import { owner } from "../tests/fixtures/owner.js";

let cleanup;
try {
  const {db,request}=await fixture({after:fn=>cleanup=fn});
  const call=await owner(request);
  const userId=new ObjectId((await call("auth/me")).data.user.id);
  const customers=Array.from({length:100},(_,i)=>({_id:new ObjectId(),userId,name:"Driver "+i,phoneNormalized:"+919"+String(i).padStart(9,"0")}));
  await db.collection("customers").insertMany(customers);
  const dates=[new Date("2026-12-01"),new Date("2026-11-01")];
  const statuses=["completed","completed","confirmed","in_progress","enquiry","cancelled"];
  const trips=Array.from({length:1000},(_,i)=>{
    const status=statuses[i%statuses.length],priced=["completed","confirmed","in_progress"].includes(status);
    const areas=["Area "+i%12,"Area "+(i+3)%17];
    return {_id:new ObjectId(),userId,customerId:customers[i%100]._id,status,updatedAt:dates[0],scheduledAt:dates[0],
      pickup:{area:areas[0]},drop:{area:areas[1]},routeKey:JSON.stringify(areas),completedAt:status==="completed"?dates[0]:null,
      agreedPaise:priced?240000:null,paidPaise:priced?60000:0,payments:priced?dates.map(d=>({id:new ObjectId(),createdAt:d,paidAt:d,amountPaise:30000,mode:"cash"})):[]};
  });
  await db.collection("trips").insertMany(trips);
  await db.collection("expenses").insertMany(trips.filter(t=>t.status==="completed").map((t,i)=>({userId,tripId:i%2?t._id:null,category:"fuel",amountPaise:5000,expenseAt:dates[0],updatedAt:dates[0]})));
  for(const [collection,filter] of [["trips",{status:"completed",completedAt:{$gte:dates[0]}}],["trips",{"payments.paidAt":{$gte:dates[0]}}],["customers",{name:/Driver/}],["expenses",{expenseAt:{$gte:dates[0]}}]]){
    const plan=await db.collection(collection).find({userId,...filter}).explain("executionStats");
    console.log(collection,JSON.stringify(plan.queryPlanner.winningPlan).match(/"indexName":"([^"]+)"/)?.[1],plan.executionStats.totalDocsExamined);
  }
  for(const path of ["dashboard/summary?month=2026-12","reports/monthly?month=2026-12","trips","customers?search=Driver","dashboard/dues","expenses"]){
    const samples=[];
    for(let i=0;i<23;i++){
      const start=performance.now(),response=await call(path);
      assert.equal(response.status,200);if(i>=3)samples.push(performance.now()-start);
    }
    samples.sort((a,b)=>a-b);
    console.log(path,"median",((samples[9]+samples[10])/2).toFixed(2),"p95",samples[18].toFixed(2),"ms");
  }
} finally { await cleanup?.(); }
