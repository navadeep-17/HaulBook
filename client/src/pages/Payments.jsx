import React,{useRef,useState} from "react";
import {Form,Input,Pager,Result,useRecord} from "../utils/operations";
import {api} from "../services/api";
import {money,hundred} from "./Pricing";

export const istInput=d=>new Date(new Date(d).getTime()+19800000).toISOString().slice(0,16);
export const eligible=["confirmed","in_progress","completed"];
export function TripPicker({onPick,payable=false,includeCancelled=false}) {
 const [status,setStatus]=useState("confirmed"),[page,setPage]=useState(1);
 const state=useRecord("/trips?"+new URLSearchParams({status,page}),true);
 return <section><label>Trip status<select value={status} onChange={e=>{setStatus(e.target.value);setPage(1)}}>{(includeCancelled?[...eligible,"cancelled"]:eligible).map(s=><option key={s} value={s}>{s.replace("_"," ")}</option>)}</select></label>
 <Result state={state}>{({data,meta})=><><label>Select trip<select value="" onChange={e=>{const trip=data.find(t=>t._id===e.target.value);if(trip)onPick(trip)}}><option value="">Choose a trip</option>
 {data.filter(t=>!payable||t.paidPaise<t.agreedPaise).map(t=><option key={t._id} value={t._id}>{t.pickup.area} → {t.drop.area} · {istInput(t.scheduledAt).replace("T"," ")} IST</option>)}</select></label>
 <Pager meta={meta} set={setPage}/></>}</Result></section>
}
export function PaymentLedger({trip,reload,notify}) {
 // Only the opaque intent key survives a same-tab refresh.
 const storageKey="haulbook-receipt-"+trip._id;
 const [savedKey,setSavedKey]=useState(()=>{try{return sessionStorage.getItem(storageKey)}catch{return null}});
 const recorded=savedKey && trip.payments.find(p=>p.requestKey===savedKey);
 function remember(key){
   try { if(key)sessionStorage.setItem(storageKey,key);else sessionStorage.removeItem(storageKey);setSavedKey(key);return true; } catch { return false; }
 }
 const pending=useRef(null),[frozen,freeze]=useState(false);
 async function submit(f){
   const fresh=!pending.current;
   if(!pending.current){
     const payload={amountPaise:hundred(f.amount),mode:f.mode,paidAt:f.receipt+":00+05:30",reference:f.reference,note:f.note};
     pending.current={key:savedKey||crypto.randomUUID(),payload};
   }
   if(fresh&&!savedKey&&!remember(pending.current.key)){pending.current=null;throw new Error("Browser storage is unavailable. Payment was not submitted because it cannot be safely recovered.")}
   freeze(true);
   try{
     await api("/trips/"+trip._id+"/payments",pending.current.payload,{headers:{"Idempotency-Key":pending.current.key}});
   }catch(error){
     if(error.status && error.status<500){pending.current=null;freeze(false);if(!savedKey)remember(null)}
    else freeze(false);
     if(error.code==="IDEMPOTENCY_CONFLICT")reload();
     if(error.code==="OVERPAYMENT"){reload();window.alert(error.message)}
     throw error;
   }
   pending.current=null;remember(null);freeze(false);notify("Payment recorded.");reload();
 }
 return <section className="card"><h2>Payments</h2>
 <p className="badge">{trip.paymentStatus?.replaceAll("_"," ")??"Price not set"}</p><div className="quote-summary"><div><small>Collected</small><strong>{money(trip.paidPaise)}</strong></div><div><small>Still to collect</small><strong>{trip.balancePaise===null?"—":money(trip.balancePaise)}</strong></div></div>
 {recorded&&<div role="status">Previous receipt confirmed for {money(recorded.amountPaise)}. <button onClick={()=>remember(null)}>Acknowledge receipt</button></div>}
 {savedKey&&!recorded&&!frozen&&<p role="status">Review the history. To recover an interrupted receipt, enter its original details and submit again.</p>}
 {!recorded&&eligible.includes(trip.status)&&trip.balancePaise>0&&<Form label={frozen?"Retry same receipt":pending.current?"Retry same receipt":"Record payment"} submit={submit}><fieldset disabled={frozen}><legend className="sr-only">Payment receipt details</legend>
 <Input label="Payment amount (₹)" name="amount" type="number" min=".01" step=".01" max={trip.balancePaise/100}/>
 <label>Payment method<select name="mode"><option value="cash">Cash</option><option value="upi">UPI</option><option value="bank">Bank transfer</option></select></label>
 <Input label="Received at (IST)" name="receipt" type="datetime-local" value={istInput(Date.now())}/>
 <details><summary>Reference and note (optional)</summary><Input name="reference" label="Reference" required={false}/><Input name="note" label="Receipt note" required={false}/></details></fieldset></Form>}
 <h3>Payment history</h3>{trip.payments.length===0?<p>No receipts yet. Payments will appear here after they are recorded.</p>:<ul className="receipt-list">{trip.payments.map(p=><li key={p.id}><strong>{money(p.amountPaise)}</strong> · {p.mode.toUpperCase()}<p>{istInput(p.paidAt).replace("T"," ")} IST</p>{p.reference&&<p>Reference: {p.reference}</p>}{p.note&&<p>{p.note}</p>}</li>)}</ul>}</section>
}
export default function Payments(){
 const [page,setPage]=useState(1),state=useRecord("/dashboard/dues?page="+page,true);
 return <><h1>Payments and dues</h1><p>See who still owes you for completed trips.</p>
 <Result state={state}>{({data,meta,totalPaise})=><><div className="dues-strip"><div><h2>Pending payments</h2><small>Completed trips · all dates</small><strong>{money(totalPaise)}</strong></div></div>
 {!data.length&&<div className="empty-state"><h2>You're up to date</h2><p>No outstanding completed-trip payments.</p></div>}{data.map(g=><details key={g._id} className="card"><summary>{g.customer.name} · {money(g.balancePaise)}</summary>
 {g.trips.map(t=><div className="report-row" key={t._id}><a href={"#/trips/"+t._id}>{t.pickup.area} → {t.drop.area}</a><strong>Due {money(t.balancePaise)}</strong><a href={"#/trips/"+t._id}>Record payment →</a></div>)}</details>)}<Pager meta={meta} set={setPage}/></>}</Result>
 <section className="card"><h2>Record a payment</h2><p>Choose a trip to record an advance or collect its remaining balance.</p><TripPicker payable onPick={t=>location.hash="/trips/"+t._id}/></section></>
}
