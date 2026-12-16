import React,{useState,useRef} from "react";
import {Input,Form,useRecord,Result} from "../utils/operations";
import {api} from "../services/api";
export const money=n=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format(n/100);
export function hundred(value){
 if(!/^\d+(\.\d{1,2})?$/.test(value))throw Error("Enter a non-negative amount with at most two decimals.");
 const [whole,frac=""]=value.split(".");
 return Number(whole)*100+Number(frac.padEnd(2,"0"));
}
const rates={dieselPaisePerL:"Diesel (₹/litre)",wearPaisePerKm:"Wear (₹/km)",timePaisePerHour:"Owner time (₹/hour)",fixedPaise:"Fixed allocation (₹/trip)",marginBps:"Profit margin (%)",bufferBps:"Negotiation buffer (%)"};
export function Vehicle(){
 const state=useRecord("/vehicle"),[message,set]=useState("");
 return <><h1>My vehicle</h1><p role="status">{message}</p><Result state={state}>{v=><Form label="Save settings" submit={async f=>{
 const pricing={mileageKmpl:Number(f.mileageKmpl)};
 for(const k in rates)pricing[k]=hundred(f[k]);
 await api("/vehicle",{model:f.model,registration:f.registration,version:v?.version,pricing},{method:"PUT"});
 set("Vehicle settings saved.");state.reload();
 }}><Input name="model" label="Vehicle model" value={v?.model}/><Input name="registration" label="Registration (optional)" value={v?.registration} required={false}/>
 <Input name="mileageKmpl" label="Mileage (km/litre)" type="number" step="any" value={v?.pricing.mileageKmpl}/>
 {Object.entries(rates).map(([k,label])=><Input key={k} label={label} name={k} type="number" min="0" step=".01" value={v?v.pricing[k]/100:""}/>)}</Form>}</Result></>
}
export function Breakdown({quote}){
 const labels={fuelPaise:"Fuel",wearPaise:"Wear",timePaise:"Owner time",fixedPaise:"Fixed allocation",extraPaise:"Extras",costPaise:"Break-even",targetPaise:"Target selling price",openingPaise:"Suggested opening quote"};
 return <section className="card"><h2>Quotation estimate</h2><p>{quote.totalKm} km total travel</p><dl>{Object.entries(labels).map(([k,label])=><React.Fragment key={k}><dt>{label}</dt><dd>{money(quote[k])}</dd></React.Fragment>)}</dl></section>
}
export default function Pricing({trip,onSave}){
 const revision=useRef(0);
 const [quote,set]=useState(null),[input,setInput]=useState(null);
 return <><h1>Price assistant</h1><p>Estimate costs using <a href="#/vehicle">your vehicle settings</a>.</p>
 <div onChange={()=>{revision.current++;set(null)}}><Form label="Calculate quote" submit={async f=>{
 const inputs={loadedKm:Number(f.loadedKm),additionalKm:Number(f.additionalKm),hours:Number(f.hours),extraPaise:hundred(f.extra)};
 set(null);const current=++revision.current;const result=await api("/pricing/calculate",inputs);
 if(current===revision.current){set(result);setInput(inputs)}
 }}><Input label="Loaded distance (km)" name="loadedKm" type="number" step="any" min="0" readOnly={!!trip} value={trip?.loadedKm}/>
 <Input label="Additional travel (km)" name="additionalKm" type="number" step="any" min="0" readOnly={!!trip} value={trip?.additionalKm}/>
 <Input label="Estimated hours" name="hours" type="number" min="0" step="any"/><Input label="Tolls, loading and other extras (₹)" name="extra" type="number" step=".01" min="0"/></Form></div>
 {quote&&<><Breakdown quote={quote}/>{!onSave&&<p><a href="#/trips">Select an enquiry</a> or <a href="#/trips/new">create one</a> to save a quote using its distances.</p>}{onSave&&<Form label="Save quote to enquiry" submit={()=>onSave(input,quote.settingsVersion)}/>}</>}</>
}
