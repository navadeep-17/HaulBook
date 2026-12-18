import test from "node:test";
import assert from "node:assert/strict";
import {calculateQuote} from "../../src/services/pricing.js";
import {evaluateOffer} from "../../src/services/assistant.js";
import {tripPerformance} from "../../src/services/performance.js";
const settings={mileageKmpl:12,dieselPaisePerL:9600,wearPaisePerKm:300,timePaisePerHour:10000,fixedPaise:0,marginBps:2000,bufferBps:1000};
const quote=calculateQuote(settings,{loadedKm:30,additionalKm:30,hours:3,extraPaise:10000});
for(const [offer,classification,surplus,margin] of [[100000,"below_cost",-6000,-600],[106000,"below_target",0,0],[120000,"below_target",14000,1167],[132500,"meets_target",26500,2000],[150000,"meets_target",44000,2933]]){
  test("offer boundary "+offer,()=>{
    const result=evaluateOffer(quote,offer);
    assert.equal(result.classification,classification);assert.equal(result.surplusPaise,surplus);
    assert.equal(result.marginBps,margin);assert.equal(result.targetDifferencePaise,offer-132500);
  });
}
test("invalid offers and signed half-basis-point rounding",()=>{
  for(const value of [-1,0,.5,"120000",NaN,Infinity,100000001,null])assert.throws(()=>evaluateOffer(quote,value));
  assert.equal(evaluateOffer({costPaise:19999,targetPaise:20000},20000).marginBps,1);
  assert.equal(evaluateOffer({costPaise:20001,targetPaise:20001},20000).marginBps,-1);
  assert.equal(evaluateOffer({costPaise:0,targetPaise:0},1).classification,"meets_target");
});
test("performance handles missing estimates, zero/missing distance and signed surplus",()=>{
  const trip={status:"completed",agreedPaise:240000,paidPaise:150000,loadedKm:30,additionalKm:30};
  const p=tripPerformance(trip,85000);
  assert.equal(p.estimatedCostPaise,null);assert.equal(p.recordedExpenseSurplusPaise,155000);
  assert.equal(p.revenuePerKmPaise,4000);assert.equal(p.balancePaise,90000);
  for(const distances of [{loadedKm:0,additionalKm:0},{loadedKm:undefined},{additionalKm:null},{loadedKm:1e-300,additionalKm:0}])assert.equal(tripPerformance({...trip,...distances},0).revenuePerKmPaise,null);
  assert.equal(tripPerformance({...trip,status:"enquiry"},0),null);
  assert.equal(tripPerformance(trip,300000).recordedExpenseSurplusPaise,-60000);
});
