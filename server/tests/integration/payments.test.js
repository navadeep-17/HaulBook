import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {ObjectId} from "mongodb";
import {fixture} from "../fixtures/application.js";
import {owner} from "../fixtures/owner.js";
import {enquiry} from "../fixtures/trip.js";

async function setup(t){
 const {request,db}=await fixture(t),call=await owner(request);
 const {path,body}=await enquiry(call);
 const payload={mode:"upi",paidAt:"2025-01-01T12:00:00+05:30"};
 const pay=(amountPaise,key=randomUUID(),overrides={})=>call(path+"/payments","POST",{...payload,amountPaise,...overrides},{"Idempotency-Key":key});
 async function transition(status,fields={}){
   const {data}=await call(path);
   return call(path+"/status","PATCH",{status,version:data.version,...fields});
 }
 async function read(){
   const {data}=await call(path+"/payments");
   assert.equal(data.paidPaise,data.payments.reduce((sum,p)=>sum+p.amountPaise,0));
   return data;
 }
 return {db,request,call,body,path,pay,transition,read,identity:{_id:new ObjectId(path.split("/")[1])}};
}

test("advance, previous-month dues, customer totals, partial and final receipt",async t=>{
 const {call,body,pay,transition,read,db,identity}=await setup(t);
 await transition("confirmed",{agreedPaise:240000});
 assert.equal((await pay(100000)).status,201);
 assert.equal((await call("dashboard/dues")).totalPaise,0);
 await transition("in_progress");await transition("completed");
 await db.collection("trips").updateOne(identity,{$set:{completedAt:new Date("2025-01-01")}});
 const key=randomUUID(),paid=await pay(50000,key);
 assert.equal(paid.data.balancePaise,90000);assert.equal(paid.data.paymentStatus,"partially_paid");
 const dues=await call("dashboard/dues");assert.equal(dues.data[0].balancePaise,90000);assert.equal(dues.totalPaise,90000);
 const customer=(await call("customers/"+body.customerId)).data;
 assert.equal(customer.collectionsPaise,150000);assert.equal(customer.duesPaise,90000);
 assert.equal((await pay(90000)).data.paymentStatus,"fully_paid");
 const replay=await pay(50000,key,{paidAt:"2025-01-01T06:30:00Z"});
 assert.equal(replay.status,200);assert.equal(replay.data.payment.id,paid.data.payment.id);assert.equal(replay.data.balancePaise,0);
 assert.equal((await read()).payments.length,3);assert.equal((await call("dashboard/dues")).meta.total,0);
});
test("validation, owner isolation and conflicts leave the ledger unchanged",async t=>{
 const {request,path,pay,call,transition,read}=await setup(t),other=await owner(request);
 assert.equal((await pay(10)).error.code,"INVALID_TRANSITION");
 await transition("confirmed",{agreedPaise:240000});
 assert.equal((await other(path+"/payments")).status,404);
 assert.equal((await other(path+"/payments","POST",{amountPaise:10,mode:"cash",paidAt:"2025-01-01T00:00Z"},{"Idempotency-Key":randomUUID()})).status,404);
 const key=randomUUID();await pay(100,key);
 const before=(await call(path)).data;
 for(const value of [0,-1,0.1])assert.equal((await pay(value)).status,400);
 assert.equal((await pay(10,"bad")).status,400);
 assert.equal((await pay(10,randomUUID(),{paidAt:"2099-01-01T00:00Z"})).status,400);
 assert.equal((await pay(10,randomUUID(),{mode:"other"})).status,400);
 assert.equal((await pay(240000)).error.code,"OVERPAYMENT");
 assert.equal((await pay(101,key)).error.code,"IDEMPOTENCY_CONFLICT");
 assert.deepEqual((await call(path)).data,before);await read();
});
test("entry cap rejects new payment and preserves entries",async t=>{
 const {db,identity,pay,transition,read}=await setup(t);await transition("confirmed",{agreedPaise:240000});
 const payments=Array.from({length:1000},()=>({id:new ObjectId(),requestKey:randomUUID(),amountPaise:1,mode:"cash",paidAt:new Date(),createdAt:new Date()}));
 await db.collection("trips").updateOne(identity,{$set:{payments,paidPaise:1000}});
 assert.equal((await pay(1)).error.code,"PAYMENT_LIMIT");assert.equal((await read()).payments.length,1000);
});
for(const scenario of ["overpayment","identical","cancellation"]){
 test("concurrent "+scenario,async t=>{
  const {pay,path,read,call,transition}=await setup(t);
  await transition("confirmed",{agreedPaise:100000});
  const key=randomUUID();
  const second=scenario==="cancellation"?()=>call(path+"/status","PATCH",{version:1,status:"cancelled"}):
    ()=>pay(70000,scenario==="identical"?key:randomUUID());
  const results=await Promise.all([pay(70000,key),second()]);
  const record=(await call(path)).data,ledger=await read();
  if(scenario==="identical"){assert.deepEqual(results.map(r=>r.status).sort(),[200,201]);assert.equal(results[0].data.payment.id,results[1].data.payment.id)}
  else assert.equal(results.filter(r=>r.status===409).length,1);
  if(scenario==="overpayment")assert.equal(results.find(r=>r.status===409).error.code,"OVERPAYMENT");
  assert.equal(ledger.paidPaise,record.status==="cancelled"?0:70000);
  assert.equal(record.version,2);
  if(scenario==="cancellation"){
    if(record.status==="cancelled")assert.equal((await pay(1)).error.code,"INVALID_TRANSITION");
    else assert.equal((await transition("cancelled")).status,409);
  }
 });
}
test("cancelled trip rejects payment",async t=>{
 const {transition,pay,read}=await setup(t);await transition("cancelled");
 assert.equal((await pay(1)).status,409);assert.equal((await read()).payments.length,0);
});
