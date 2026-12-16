import test from "node:test";
import assert from "node:assert/strict";
import {fixture} from "../fixtures/application.js";
import {owner} from "../fixtures/owner.js";
test("vehicle settings are scoped, unique and versioned",async t=>{
 const {request}=await fixture(t),a=await owner(request),b=await owner(request);
 const v={model:"Demo",pricing:{mileageKmpl:12,dieselPaisePerL:9600,wearPaisePerKm:300,timePaisePerHour:10000,fixedPaise:0,marginBps:2000,bufferBps:1000}};
 assert.equal((await a("vehicle","PUT",v)).status,201);
 assert.equal((await a("vehicle","PUT",v)).status,409);
 assert.equal((await b("vehicle")).data,null);
 assert.equal((await a("vehicle","PUT",{...v,version:0})).data.version,1);
 assert.equal((await a("vehicle","PUT",{...v,version:0})).status,409);
 assert.equal((await a("pricing/calculate","POST",{loadedKm:30,additionalKm:30,hours:3,extraPaise:10000})).data.openingPaise,150000);
});
