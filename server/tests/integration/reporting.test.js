import test from "node:test";
import assert from "node:assert/strict";
import {ObjectId} from "mongodb";
import {fixture} from "../fixtures/application.js";
import {owner} from "../fixtures/owner.js";

const dec=new Date("2026-11-30T18:30:00Z"),jan=new Date("2026-12-31T18:30:00Z");
async function setup(t){
 const {db,request}=await fixture(t),call=await owner(request);
 const userId=new ObjectId((await call("auth/me")).data.user.id);
 const customerId=new ObjectId();
 await db.collection("customers").insertOne({_id:customerId,userId,name:"Alpha",phoneNormalized:"+919000000001"});
 const receipt=(amountPaise,paidAt=dec)=>({id:new ObjectId(),mode:"cash",createdAt:paidAt,paidAt,amountPaise});
 async function trip(fields={}){
  const data={userId,customerId,status:"completed",agreedPaise:240000,completedAt:dec,scheduledAt:dec,
   pickup:{area:"North"},drop:{area:"South"},routeKey:'["north","south"]',payments:[],updatedAt:dec,...fields};
  data.paidPaise=data.payments.reduce((s,p)=>s+p.amountPaise,0);
  return (await db.collection("trips").insertOne(data)).insertedId;
 }
 async function expense(category,amountPaise,tripId=null,expenseAt=dec){
  await db.collection("expenses").insertOne({userId,tripId,category,amountPaise,expenseAt,updatedAt:expenseAt});
 }
 const read=async(path,month="2026-12")=>{
  const res=await call(path+"?month="+month);assert.equal(res.status,200);return res.data;
 };
 return {db,request,call,userId,customerId,receipt,trip,expense,dashboard:m=>read("dashboard/summary",m),report:m=>read("reports/monthly",m)};
}
const metrics=(revenuePaise,collectionsPaise,expensesPaise,completedCount)=>({revenuePaise,collectionsPaise,expensesPaise,completedCount,
 operatingSurplusPaise:revenuePaise-expensesPaise,cashSurplusPaise:collectionsPaise-expensesPaise});
function reconcile(r){
 for(const k of ["revenuePaise","collectionsPaise","expensesPaise"])assert.equal(r.daily.reduce((s,d)=>s+d[k],0),r.metrics[k]);
 assert.equal(r.categories.reduce((s,c)=>s+c.amount,0),r.metrics.expensesPaise);
}
test("empty accounts, leap February, validation and authentication",async t=>{
 const {report,dashboard,request,call}=await setup(t);
 for(const [month,days] of [["2024-02",29],["2025-02",28],["2026-04",30]]){
  const r=await report(month);assert.deepEqual(r.metrics,metrics(0,0,0,0));assert.equal(r.daily.length,days);
  assert.equal(r.daily.at(-1).date,month+"-"+days);reconcile(r);
 }
 assert.equal((await dashboard()).currentDuesPaise,0);
 for(const path of ["dashboard/summary","reports/monthly"]){
  assert.equal((await request(path+"?month=2026-12")).status,401);
  for(const query of ["","?month=2026-13","?month=2026-2","?month=2026-12&userId=x","?month=0000-01"])assert.equal((await call(path+query)).status,400);
 }
});
test("required reconciliation before and after collecting remaining balance",async t=>{
 const {db,trip,expense,receipt,dashboard,report,call}=await setup(t);
 const id=await trip({payments:[receipt(50000),receipt(100000)]});
 await expense("fuel",60000);await expense("toll",15000,id);await expense("loading",10000,id);
 for(const paid of [150000,240000]){
  const expected=metrics(240000,paid,85000,1),d=await dashboard(),r=await report();
  assert.deepEqual(d.metrics,expected);assert.deepEqual(r.metrics,expected);reconcile(r);
  assert.equal(d.currentDuesPaise,240000-paid);assert.equal((await call("dashboard/dues")).totalPaise,d.currentDuesPaise);
  if(paid===150000)await db.collection("trips").updateOne({_id:id},{$push:{payments:receipt(90000)},$inc:{paidPaise:90000}});
 }
});
test("IST half-open year boundary, mixed receipt months, advances and retained expenses",async t=>{
 const {trip,expense,receipt,dashboard,report}=await setup(t);
 await trip({completedAt:jan,payments:[receipt(50000,dec),receipt(100000,jan)]});
 await trip({completedAt:new Date(jan-1),agreedPaise:10000});
 await trip({status:"confirmed",completedAt:null,payments:[receipt(1000,dec)]});
 const cancelled=await trip({status:"cancelled",completedAt:null});
 await expense("maintenance",90000,cancelled,dec);await expense("toll",1000,null,jan);
 const december=await report(),january=await report("2027-01");
 assert.deepEqual(december.metrics,metrics(10000,51000,90000,1));assert.deepEqual(january.metrics,metrics(240000,100000,1000,1));
 assert.equal(december.daily[0].collectionsPaise,51000);assert.equal(december.daily.at(-1).revenuePaise,10000);
 for(const month of ["2026-12","2027-01"])assert.equal((await dashboard(month)).currentDuesPaise,100000);
 reconcile(december);reconcile(january);
});
test("rankings preserve direction and deterministic ties, all views owner scoped",async t=>{
 const {trip,receipt,expense,report,dashboard,db,userId,request}=await setup(t);
 const second=new ObjectId();await db.collection("customers").insertOne({_id:second,userId,name:"Beta",phoneNormalized:"+919000000002"});
 await trip({payments:[receipt(10)]});await trip({customerId:second,routeKey:'["south","north"]',pickup:{area:"South"},drop:{area:"North"}});
 await expense("fuel",100);const r=await report();
 assert.deepEqual(r.customers.map(c=>c.name),["Alpha","Beta"]);assert.deepEqual(r.routes.map(c=>c.areas),[["north","south"],["south","north"]]);
 const other=await owner(request);
 for(const path of ["dashboard/summary","reports/monthly"]){
  const res=await other(path+"?month=2026-12");assert.deepEqual(res.data.metrics,metrics(0,0,0,0));
  if(res.data.activity){assert.deepEqual(res.data.activity,[]);assert.equal(res.data.currentDuesPaise,0)}
  else {assert.deepEqual(res.data.customers,[]);assert.deepEqual(res.data.routes,[]);assert.deepEqual(res.data.categories,[])}
 }
 assert.ok((await dashboard()).activity.length);
});
test("upcoming order, bounded activity and predictable tie order",async t=>{
 const {trip,dashboard,receipt,expense}=await setup(t);
 const late=await trip({status:"confirmed",scheduledAt:new Date("2099-01-02")});
 const early=await trip({status:"confirmed",scheduledAt:new Date("2099-01-01")});
 await trip({status:"confirmed",scheduledAt:new Date("2000-01-01")});
 for(let i=0;i<10;i++)await trip();
 await trip({payments:[receipt(5,jan)]});await expense("fuel",5,null,jan);
 const d=await dashboard();assert.deepEqual(d.upcoming.map(x=>x._id),[early.toString(),late.toString()]);
 assert.equal(d.activity.length,8);assert.deepEqual(d.activity.map(a=>a.type).slice(0,2),["expense","payment"]);
 assert.deepEqual((await dashboard()).activity,d.activity);
});
