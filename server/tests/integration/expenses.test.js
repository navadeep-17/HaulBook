import test from "node:test";
import assert from "node:assert/strict";
import {fixture} from "../fixtures/application.js";
import {owner} from "../fixtures/owner.js";
import {enquiry} from "../fixtures/trip.js";

async function setup(t){
 const {request}=await fixture(t),a=await owner(request),b=await owner(request);
 const {path}=await enquiry(a),tripId=path.split("/")[1];
 const general={amountPaise:10000,category:"fuel",expenseAt:"2025-12-01T00:00:00+05:30"};
 const linked={...general,amountPaise:2000,tripId,category:"toll"};
 const confirm=()=>a(path+"/status","PATCH",{version:0,status:"confirmed",agreedPaise:120000});
 return {a,b,path,tripId,general,linked,confirm};
}
test("linked and general expenses reconcile once, filter, paginate, edit and delete",async t=>{
 const {a,path,tripId,general,linked,confirm}=await setup(t);
 await confirm();assert.equal((await a(path)).data.expenseTotalPaise,0);
 const first=await a("expenses","POST",general),second=await a("expenses","POST",linked);
 assert.equal(first.status,201);assert.equal(first.data.tripId,null);assert.equal(second.status,201);
 const filter="expenses?from=2025-11-30T18:30:00Z&to=2025-12-31T18:30:00Z&category=toll&tripId="+tripId;
 assert.equal((await a(filter)).meta.total,1);assert.equal((await a("expenses?limit=1&page=2")).data.length,1);
 assert.equal((await a("expenses")).data.reduce((n,e)=>n+e.amountPaise,0),12000);
 assert.equal((await a(path)).data.expenseTotalPaise,2000);
 const resource="expenses/"+second.data._id;
 assert.equal((await a(resource,"PATCH",{amountPaise:3500})).status,200);
 assert.equal((await a(path)).data.expenseTotalPaise,3500);
 assert.equal((await a(resource,"DELETE")).status,204);assert.equal((await a(path)).data.expenseTotalPaise,0);
});
test("invalid amounts, dates, categories, lifecycle and foreign references",async t=>{
 const {a,b,path,tripId,linked,general,confirm}=await setup(t);
 assert.equal((await a("expenses","POST",linked)).status,400);
 await confirm();
 for(const change of [{amountPaise:0},{amountPaise:-1},{amountPaise:1.1},{category:"x"},{expenseAt:"2025-02-30T00:00Z"}])
 assert.equal((await a("expenses","POST",{...general,...change})).status,400);
 const saved=(await a("expenses","POST",linked)).data,resource="expenses/"+saved._id;
 assert.equal((await b("expenses?tripId="+tripId)).meta.total,0);
 assert.equal((await b("expenses","POST",linked)).status,404);
 assert.equal((await b(resource,"PATCH",{amountPaise:100})).status,404);
 assert.equal((await b(resource,"DELETE")).status,404);
 assert.equal((await a(path+"/status","PATCH",{version:1,status:"cancelled"})).status,200);
 assert.equal((await a("expenses","POST",linked)).status,400);
 assert.equal((await a(resource,"PATCH",{note:"Already incurred",tripId})).status,200);
 assert.equal((await a(path)).data.expenseTotalPaise,2000);
});
