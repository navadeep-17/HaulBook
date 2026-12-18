import test from "node:test";
import assert from "node:assert/strict";
import {calculateQuote} from "../../src/services/pricing.js";
const settings={mileageKmpl:12,dieselPaisePerL:9600,wearPaisePerKm:300,timePaisePerHour:10000,fixedPaise:0,marginBps:2000,bufferBps:1000};
const inputs={loadedKm:30,additionalKm:30,hours:3,extraPaise:10000};
test("SRS example matches all components in paise",()=>assert.deepEqual(calculateQuote(settings,inputs),{totalKm:60,fuelPaise:48000,wearPaise:18000,timePaise:30000,fixedPaise:0,extraPaise:10000,costPaise:106000,targetPaise:132500,openingPaise:150000}));
test("reject invalid ranges and unsafe outputs",()=>{for(const change of [{mileageKmpl:0},{mileageKmpl:1e-300},{marginBps:10000},{bufferBps:10001}])assert.throws(()=>calculateQuote({...settings,...change},inputs))});
test("exact opening multiple stays unchanged",()=>assert.equal(calculateQuote({...settings,marginBps:0,bufferBps:0},{loadedKm:0,additionalKm:0,hours:0,extraPaise:5000}).openingPaise,5000));
test("ceils target paise before rounding opening to the next INR 50",()=>{
 const result=calculateQuote({mileageKmpl:1,dieselPaisePerL:0,wearPaisePerKm:0,timePaisePerHour:0,fixedPaise:5001,marginBps:3333,bufferBps:0},{loadedKm:0,additionalKm:0,hours:0,extraPaise:0});
 assert.equal(result.costPaise,5001);
 assert.equal(result.targetPaise,7502);
 assert.equal(result.openingPaise,10000);
});
