import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {ObjectId} from "mongodb";
import {fixture} from "../fixtures/application.js";
import {owner} from "../fixtures/owner.js";
import {enquiry} from "../fixtures/trip.js";
import {routeKey} from "../../src/utils/route.js";
const pricing={mileageKmpl:12,dieselPaisePerL:9600,wearPaisePerKm:300,timePaisePerHour:10000,fixedPaise:0,marginBps:2000,bufferBps:1000};
const a={loadedKm:30,additionalKm:30,hours:3,extraPaise:10000};
const b={...a,additionalKm:0};
const historyPath="pricing/history?"+new URLSearchParams({pickupArea:" NORTH  ",dropArea:"south",loadCategory:"retail"});

test("history empty, small samples, odd/even median, exclusions, isolation and index",async t=>{
  const {request,db}=await fixture(t),call=await owner(request),other=await owner(request);
  assert.equal((await call(historyPath)).data.count,0);
  const {path}=await enquiry(call),base=await db.collection("trips").findOne({_id:new ObjectId(path.split("/")[1])});
  const row=(price,extra={})=>({...base,_id:new ObjectId(),status:"completed",completedAt:new Date("2026-12-01"),agreedPaise:price,...extra});
  await db.collection("trips").insertOne(row(100));
  let h=(await call(historyPath)).data;
  assert.equal(h.count,1);assert.equal(h.smallSample,true);assert.equal(h.medianPaise,100);
  await db.collection("trips").insertOne(row(101));
  h=(await call(historyPath)).data;assert.equal(h.medianPaise,101);assert.equal(h.count,2);
  await db.collection("trips").insertMany([row(300),row(1,{status:"cancelled"}),row(1,{status:"confirmed"}),row(1,{status:"in_progress"}),row(1,{status:"enquiry"}),row(1,{routeKey:routeKey("South","North")}),row(1,{loadCategory:"other"}),row(0),row(1.5),row(1,{userId:new ObjectId()}),row(10,{completedAt:null})]);
  h=(await call(historyPath)).data;
  assert.equal(h.count,3);assert.equal(h.smallSample,false);assert.equal(h.minPaise,100);assert.equal(h.medianPaise,101);assert.equal(h.maxPaise,300);
  assert.equal((await other(historyPath)).data.count,0);
  assert.equal((await call(historyPath+"&userId=x")).status,400);
  assert.equal((await call("pricing/history?pickupArea[x]=a")).status,400);
  const explained=await db.collection("trips").find({userId:base.userId,routeKey:base.routeKey,loadCategory:"retail",status:"completed"}).sort({completedAt:-1,_id:1}).limit(101).explain("executionStats");
  assert.match(JSON.stringify(explained.queryPlanner.winningPlan),/userId_1_routeKey_1_loadCategory_1_status_1_completedAt_-1__id_1/);
  assert.doesNotMatch(JSON.stringify(explained.queryPlanner.winningPlan),/"stage":"SORT"/);
});

test("history bounds latest sample and deterministic recent ties",async t=>{
  const {request,db}=await fixture(t),call=await owner(request),{path}=await enquiry(call);
  const base=await db.collection("trips").findOne({_id:new ObjectId(path.split("/")[1])});
  await db.collection("trips").insertMany(Array.from({length:105},(_,i)=>({...base,_id:new ObjectId(),status:"completed",agreedPaise:100+i,completedAt:new Date(1700000000000+i*1000)})));
  const h=(await call(historyPath)).data;
  assert.equal(h.count,100);assert.equal(h.truncated,true);assert.equal(h.minPaise,105);assert.equal(h.maxPaise,204);assert.equal(h.medianPaise,155);
  assert.deepEqual(h.recent.map(r=>r.agreedPaise),[204,203,202,201,200]);
});

test("history uses _id as the deterministic tie-breaker at the sample boundary",async t=>{
  const {request,db}=await fixture(t),call=await owner(request),{path}=await enquiry(call);
  const base=await db.collection("trips").findOne({_id:new ObjectId(path.split("/")[1])});
  const completedAt=new Date("2026-12-01T00:00:00Z");
  await db.collection("trips").insertMany(Array.from({length:101},(_,i)=>({...base,
    _id:new ObjectId((i+1).toString(16).padStart(24,"0")),status:"completed",agreedPaise:100+i,completedAt})));
  const h=(await call(historyPath)).data;
  assert.equal(h.count,100);assert.equal(h.truncated,true);assert.equal(h.minPaise,100);assert.equal(h.maxPaise,199);assert.equal(h.medianPaise,150);
  assert.deepEqual(h.recent.map(r=>r.agreedPaise),[100,101,102,103,104]);
});

test("comparison and offer are read-only; scenario save recomputes atomically and preserves confirmed snapshot",async t=>{
  const {request}=await fixture(t),call=await owner(request),other=await owner(request),{path}=await enquiry(call);
  await call("vehicle","PUT",{model:"Demo",pricing});
  const snap=(await call(path+"/quote","PUT",{...a,version:0,settingsVersion:0})).data.quoteSnapshot;
  const before=(await call(path)).data;
  const comparison=await call("pricing/compare","POST",{a,b,settingsVersion:0});
  assert.equal(comparison.status,200);
  assert.deepEqual(comparison.data.a,(await call("pricing/calculate","POST",a)).data);
  assert.deepEqual(comparison.data.b,(await call("pricing/calculate","POST",b)).data);
  assert.equal(comparison.data.differences.costPaise,-33000);
  const offer=await call("pricing/evaluate","POST",{inputs:a,settingsVersion:0,offerPaise:120000});
  assert.equal(offer.data.surplusPaise,14000);assert.equal(offer.data.marginBps,1167);
  assert.deepEqual((await call(path)).data,before);
  const save={...b,version:1,settingsVersion:0,selectScenario:true};
  assert.equal((await other(path+"/quote","PUT",save)).status,404);
  assert.equal((await call(path+"/quote","PUT",{...save,selectScenario:false})).status,400);
  assert.equal((await call(path+"/quote","PUT",{...save,costPaise:1})).status,400);
  assert.equal((await call(path+"/quote","PUT",{...save,version:0})).status,409);
  assert.deepEqual((await call(path)).data.quoteSnapshot,snap);
  const selected=(await call(path+"/quote","PUT",save)).data;
  assert.equal(selected.additionalKm,0);assert.equal(selected.quoteSnapshot.breakdown.costPaise,73000);
  assert.equal(selected.status,"enquiry");assert.equal(selected.agreedPaise,undefined);
  await call(path+"/status","PATCH",{version:2,status:"confirmed",agreedPaise:240000});
  await call("vehicle","PUT",{model:"Demo",pricing:{...pricing,marginBps:3000},version:0});
  assert.equal((await call("pricing/compare","POST",{a,b,settingsVersion:0})).status,409);
  assert.equal((await call("pricing/evaluate","POST",{inputs:a,settingsVersion:0,offerPaise:120000})).status,409);
  assert.equal((await call(path+"/quote","PUT",{...save,version:3,settingsVersion:1})).status,409);
  assert.deepEqual((await call(path)).data.quoteSnapshot,selected.quoteSnapshot);
});

test("assistant endpoints validate input, require authentication, Origin and CSRF",async t=>{
  const {request}=await fixture(t),call=await owner(request);
  await call("vehicle","PUT",{model:"Demo",pricing});
  assert.equal((await request("pricing/history")).status,401);
  for(const route of ["pricing/evaluate","pricing/compare"]){
    assert.equal((await call(route,"POST",{}, {origin:"https://evil.example"})).status,403);
    assert.equal((await call(route,"POST",{}, {"X-CSRF-Token":"wrong"})).status,403);
  }
  for(const offerPaise of [-1,0,0.1,"120000",null])assert.equal((await call("pricing/evaluate","POST",{inputs:a,settingsVersion:0,offerPaise})).status,400);
  assert.equal((await call("pricing/compare","POST",{a,b:{...b,loadedKm:-1},settingsVersion:0})).status,400);
});

test("completed performance updates with expenses and receipts; general expenses excluded",async t=>{
  const {request}=await fixture(t),call=await owner(request),other=await owner(request),{path}=await enquiry(call);
  async function transition(status,fields={}){const {data}=await call(path);return call(path+"/status","PATCH",{version:data.version,status,...fields})}
  await transition("confirmed",{agreedPaise:240000});await transition("in_progress");await transition("completed");
  const expense={amountPaise:85000,category:"fuel",expenseAt:"2025-01-01T00:00Z",tripId:path.split("/")[1]};
  const created=await call("expenses","POST",expense);assert.equal(created.status,201);
  await call("expenses","POST",{...expense,tripId:null,amountPaise:100000});
  await call(path+"/payments","POST",{amountPaise:150000,mode:"upi",paidAt:"2025-01-01T00:00Z"},{"Idempotency-Key":randomUUID()});
  const performance=async()=>(await call(path)).data.performance;
  let p=await performance();assert.equal(p.recordedExpenseSurplusPaise,155000);assert.equal(p.paidPaise,150000);assert.equal(p.balancePaise,90000);assert.equal(p.estimatedCostPaise,null);
  await call("expenses/"+created.data._id,"PATCH",{amountPaise:90000});
  assert.equal((await performance()).recordedExpenseSurplusPaise,150000);
  await call("expenses/"+created.data._id,"DELETE");assert.equal((await performance()).expenseTotalPaise,0);
  assert.equal((await other(path)).status,404);
});
