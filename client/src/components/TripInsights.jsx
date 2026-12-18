import React, {useRef, useState} from "react";
import {Form, Input, Result, useRecord} from "../utils/operations";
import {api} from "../services/api";
import {money, hundred} from "../utils/money";

const date = value => new Date(value).toLocaleString("en-IN", {timeZone:"Asia/Kolkata"});
function FinancialValues({values}) {
  return <dl className="insight-values">{values.map(([label,value])=><React.Fragment key={label}><dt>{label}</dt><dd>{value}</dd></React.Fragment>)}</dl>;
}
export function OfferEvaluator({quote, inputs}) {
  const [result,setResult]=useState(null),revision=useRef(0);
  const descriptions={below_cost:"Below break-even — this offer does not cover your estimated costs.",below_target:"Covers estimated costs but below target — there is less room for your intended margin.",meets_target:"Meets or exceeds target — based on your cost assumptions."};
  return <section className="card" aria-label="Counteroffer evaluator"><h2>Is the customer's offer enough?</h2>
    <div onChange={()=>{revision.current++;setResult(null)}}><Form label="Evaluate offer" submit={async f=>{
      const current=++revision.current;setResult(null);
      const response=await api("/pricing/evaluate",{inputs,settingsVersion:quote.settingsVersion,offerPaise:hundred(f.offerPaise)});
      if(current===revision.current)setResult(response);
    }}><Input name="offerPaise" label="Customer counteroffer (₹)" type="number" min=".01" max="1000000" step=".01"/></Form></div>
    {result&&<div className="offer-result" data-classification={result.classification} role="status"><p><strong>{descriptions[result.classification]}</strong></p><FinancialValues values={[
      ["Estimated break-even",money(result.quote.costPaise)],["Target price",money(result.quote.targetPaise)],
      ["Opening quotation",money(result.quote.openingPaise)],["Customer counteroffer",money(result.offerPaise)],
      ["Estimated surplus over cost",money(result.surplusPaise)],["Estimated margin",(result.marginBps/100).toLocaleString("en-IN",{minimumFractionDigits:2})+"%"],
      ["Offer minus target",money(result.targetDifferencePaise)],
    ]}/></div>}
    <p>This is an estimate, not guaranteed profit. Evaluating an offer does not change your saved quotation or agreed fare. If settings changed, calculate again.</p>
  </section>;
}
function HistoryResults({query}) {
  const state=useRecord("/pricing/history?"+new URLSearchParams(query));
  return <Result state={state}>{h=><>
    <p>{h.pickupArea} → {h.dropArea} · {h.loadCategory}</p>
    <p>Checked {date(h.asOf)} IST. {h.count} matching completed trips{h.truncated?" in the latest 100-trip sample":""}.</p>
    {!h.count?<p>No completed trips match yet. Use your cost estimate while you build history.</p>:<>
      {h.smallSample&&<p className="warning">Small sample — fewer than three trips. This is too little history for a reliable recommendation.</p>}
      <FinancialValues values={[["Minimum agreed fare",money(h.minPaise)],["Median agreed fare",money(h.medianPaise)],["Maximum agreed fare",money(h.maxPaise)]]}/>
      <p>Latest completion: {date(h.latestCompletedAt)} IST</p>
      <ul>{h.recent.map(t=><li key={t._id}><a href={"#/trips/"+t._id}>{date(t.completedAt)} IST · {money(t.agreedPaise)}</a></li>)}</ul>
    </>}
    <p>Historical fares describe your records, not future customer acceptance. Distance, goods and conditions may differ. Reverse routes are separate.</p>
    <button onClick={state.reload}>Refresh history</button>
  </>}</Result>;
}
export function RouteInsights({trip}) {
  const [query,setQuery]=useState(null);
  const linked=trip&&{pickupArea:trip.pickup.area,dropArea:trip.drop.area,loadCategory:trip.loadCategory};
  return <section className="card"><h2>Your route pricing history</h2>
    {!trip&&<Form label="Find route history" submit={async f=>setQuery(f)}>
      <Input name="pickupArea" label="Pickup area"/><Input name="dropArea" label="Drop area"/>
      <label>Load category<select name="loadCategory">{["furniture","retail","construction","household","other"].map(c=><option key={c}>{c}</option>)}</select></label>
    </Form>}
    {(linked||query)&&<HistoryResults key={JSON.stringify(linked||query)} query={linked||query}/>}
  </section>;
}
export function ScenarioComparison({quote,inputs,onSave}) {
  const [result,setResult]=useState(null),revision=useRef(0),[chosenInputs,setInputs]=useState(null);
  const labels={totalKm:"Total distance (km)",fuelPaise:"Fuel",wearPaise:"Vehicle wear",timePaise:"Owner time",fixedPaise:"Fixed allocation",extraPaise:"Additional costs",costPaise:"Break-even",targetPaise:"Target price",openingPaise:"Opening quote"};
  return <section className="card"><h2>Compare travel scenarios</h2>
    <p>A is your original plan. In B, try reducing additional travel allocated to this trip when another booking covers part of the return journey. Each booking must account for its own travel and expenses.</p>
    <div onChange={()=>{revision.current++;setResult(null)}}><Form label="Compare scenarios" submit={async f=>{
      const b={loadedKm:Number(f.bLoadedKm),additionalKm:Number(f.bAdditionalKm),hours:Number(f.bHours),extraPaise:hundred(f.bExtra)};
      const current=++revision.current;setResult(null);
      const response=await api("/pricing/compare",{a:inputs,b,settingsVersion:quote.settingsVersion});
      if(current===revision.current){setResult(response);setInputs(b)}
    }}><Input name="bLoadedKm" label="B · Loaded distance (km)" type="number" min="0" max="10000" step="any" value={inputs.loadedKm}/>
      <Input name="bAdditionalKm" label="B · Additional travel (km)" type="number" min="0" max="10000" step="any" value={inputs.additionalKm}/>
      <Input name="bHours" label="B · Estimated hours" type="number" min="0" max="720" step="any" value={inputs.hours}/>
      <Input name="bExtra" label="B · Additional costs (₹)" type="number" min="0" max="1000000" step=".01" value={inputs.extraPaise/100}/>
    </Form></div>
    {result&&<><div className="scenario-results">{[["a","A · Original"],["b","B · Alternative"],["differences","B minus A"]].map(([key,label])=><section key={key}><h3>{label}</h3><FinancialValues values={Object.entries(labels).map(([field,name])=>[name,field==="totalKm"?Number(result[key][field].toFixed(3)).toLocaleString("en-IN"):money(result[key][field])])}/></section>)}</div>
      <OfferEvaluator key={JSON.stringify(chosenInputs)} quote={result.b} inputs={chosenInputs}/>
      {onSave?<><p>Selecting B saves its distances and a new quotation snapshot to this enquiry. Agreed fare and status stay as they are.</p>
        <Form label="Select B and save quote" submit={()=>onSave(chosenInputs,result.b.settingsVersion,true)}/>
      </>:<p>Select or create an enquiry with your preferred distances to save a quotation.</p>}
    </>}
    <p>Comparison alone saves nothing. Use “Save quote to enquiry” above to keep A. If settings changed, calculate again.</p>
  </section>;
}
export function TripPerformance({performance:p}) {
  if(!p)return null;
  return <section className="card" aria-label="Trip performance"><h2>Trip performance</h2>
    <FinancialValues values={[
      ["Saved estimated economic cost",p.estimatedCostPaise===null?"No saved estimate":money(p.estimatedCostPaise)],
      ["Agreed trip revenue",money(p.agreedPaise)],["Amount collected",money(p.paidPaise)],["Outstanding balance",money(p.balancePaise)],
      ["Recorded trip-linked expenses",money(p.expenseTotalPaise)],["Surplus after recorded expenses",money(p.recordedExpenseSurplusPaise)],
      ["Stored planned distance",p.plannedTotalKm===null?"Unavailable":p.plannedTotalKm+" km"],
      ["Revenue per planned kilometre",p.revenuePerKmPaise===null?"Unavailable (zero or missing distance)":money(p.revenuePerKmPaise)+"/km"],
    ]}/>
    <p>Estimated economic cost includes wear and owner time. Recorded cash expenses may be incomplete and exclude unrelated general expenses. This surplus is not guaranteed net profit. Comparable actual economic costs are not recorded, so no actual-cost variance is shown.</p>
  </section>;
}
