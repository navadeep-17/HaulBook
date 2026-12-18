import React,{useState,useRef} from "react";
import {Input,Form,useRecord,Result} from "../utils/operations";
import {api} from "../services/api";
import {OfferEvaluator,RouteInsights,ScenarioComparison} from "../components/TripInsights";
import {money,hundred} from "../utils/money";
export {money,hundred} from "../utils/money";
const rates={dieselPaisePerL:"Diesel (₹/litre)",wearPaisePerKm:"Wear (₹/km)",timePaisePerHour:"Owner time (₹/hour)",fixedPaise:"Fixed allocation (₹/trip)",marginBps:"Profit margin (%)",bufferBps:"Negotiation buffer (%)"};
export function Vehicle(){
 const state=useRecord("/vehicle"),[message,set]=useState("");
 return <><h1>My vehicle</h1><p>Set the costs you use for future quotations. Saved trip estimates will not change.</p><p role="status">{message}</p><Result state={state}>{v=><Form label="Save settings" submit={async f=>{
 const pricing={mileageKmpl:Number(f.mileageKmpl)};
 for(const k in rates)pricing[k]=hundred(f[k]);
 await api("/vehicle",{model:f.model,registration:f.registration,version:v?.version,pricing},{method:"PUT"});
 set("Vehicle settings saved.");state.reload();
 }}><fieldset><legend>Vehicle details</legend><div className="form-grid"><Input name="model" label="Vehicle model" value={v?.model} placeholder="e.g. Bada Dost"/><Input name="registration" label="Registration (optional)" value={v?.registration} required={false}/></div></fieldset>
 <fieldset><legend>Running costs</legend><div className="form-grid"><Input name="mileageKmpl" label="Mileage (km/litre)" hint="Distance covered on one litre of diesel. Must be greater than zero." type="number" min="0" max="100" step="any" value={v?.pricing.mileageKmpl}/>
 {Object.entries(rates).slice(0,4).map(([k,label])=><Input key={k} label={label} name={k} type="number" min="0" step=".01" value={v?v.pricing[k]/100:""}/>)}</div></fieldset>
 <fieldset><legend>Pricing goals</legend><p>Margin is a share of the selling price. The buffer gives you room to negotiate.</p><div className="form-grid">{Object.entries(rates).slice(4).map(([k,label])=><Input key={k} label={label} name={k} type="number" min="0" max={k==="marginBps"?"99.99":"100"} step=".01" value={v?v.pricing[k]/100:""}/>)}</div></fieldset></Form>}</Result></>
}
export function Breakdown({quote}){
 const labels={fuelPaise:"Fuel",wearPaise:"Wear",timePaise:"Owner time",fixedPaise:"Fixed allocation",extraPaise:"Extras"};
 return <section className="card"><h2>Quotation estimate</h2><div className="quote-hero"><p>Suggested opening quote</p><strong>{money(quote.openingPaise)}</strong><small>Based on your costs, not a market rate.</small></div>
 <div className="quote-summary"><div><small>Break-even estimate</small><strong>{money(quote.costPaise)}</strong></div><div><small>Target price</small><strong>{money(quote.targetPaise)}</strong></div></div>
 <details><summary>View cost breakdown · {quote.totalKm} km</summary><dl>{Object.entries(labels).map(([k,label])=><React.Fragment key={k}><dt>{label}</dt><dd>{money(quote[k])}</dd></React.Fragment>)}</dl></details></section>
}
export default function Pricing({trip,onSave}){
 const revision=useRef(0);
 const [quote,set]=useState(null),[input,setInput]=useState(null);
 return <><h1>Price assistant</h1><p>Estimate costs using <a href="#/vehicle">your vehicle settings</a>.</p>
 <div className="pricing-workspace"><div onChange={()=>{revision.current++;set(null)}}><Form label="Calculate quote" submit={async f=>{
 const inputs={loadedKm:Number(f.loadedKm),additionalKm:Number(f.additionalKm),hours:Number(f.hours),extraPaise:hundred(f.extra)};
 set(null);const current=++revision.current;const result=await api("/pricing/calculate",inputs);
 if(current===revision.current){set(result);setInput(inputs)}
 }}><h2>Plan the journey</h2><div className="form-grid"><Input label="Loaded distance (km)" name="loadedKm" type="number" step="any" min="0" readOnly={!!trip} value={trip?.loadedKm}/>
 <Input label="Additional travel (km)" hint="Include empty return and travel to the pickup." name="additionalKm" type="number" step="any" min="0" readOnly={!!trip} value={trip?.additionalKm}/>
 <Input label="Estimated hours" name="hours" type="number" min="0" step="any"/><Input label="Tolls, loading and extras (₹)" name="extra" type="number" step=".01" min="0"/></div></Form></div>
 <div>{quote?<><Breakdown quote={quote}/>{!onSave&&<p><a href="#/trips">Select an enquiry</a> or <a href="#/trips/new">create one</a> to save a quote using its distances.</p>}{onSave&&<Form label="Save quote to enquiry" submit={()=>onSave(input,quote.settingsVersion)}/>}</>:<section className="empty-state"><h2>A clearer starting price</h2><p>Enter your journey to see an opening quote, estimated break-even and target price.</p></section>}</div></div>
 {quote&&<React.Fragment key={revision.current}><OfferEvaluator quote={quote} inputs={input}/><details className="disclosure"><summary>Compare another travel plan</summary><ScenarioComparison quote={quote} inputs={input} onSave={onSave}/></details></React.Fragment>}
 <details className="disclosure"><summary>Check your route history</summary><RouteInsights trip={trip}/></details></>
}
