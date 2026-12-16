import React,{useState} from "react";
import {Form,Input,Pager,Result,useRecord} from "../utils/operations";
import {CustomerForm} from "./Customers";
import Pricing,{money,hundred,Breakdown} from "./Pricing";
import {api} from "../services/api";
const statuses=["enquiry","confirmed","in_progress","completed","cancelled"];
const display=s=>s.replace("_"," ");
const localInput=d=>new Date(new Date(d).getTime()+19800000).toISOString().slice(0,16);
function CustomerPicker({value,onChange,optional=false}){
 const [search,set]=useState(""),[page,setPage]=useState(1);
 const state=useRecord("/customers?"+new URLSearchParams({search,page}),true);
 return <section><Input label="Find customer" name="find" required={false} onChange={e=>{set(e.target.value);setPage(1)}}/>
 <label>Customer<select value={value} required={!optional} onChange={e=>onChange(e.target.value)}>
 <option value="">{optional?"All customers":"Select customer"}</option>
 {value&&!state.data?.data.some(c=>c._id===value)&&<option value={value}>Selected customer</option>}
 {state.data?.data.map(c=><option key={c._id} value={c._id}>{c.name} · {c.phone}</option>)}</select></label>
 {state.error&&<p role="alert">{state.error.message}</p>}{state.data?.meta.total>20&&<Pager meta={state.data.meta} set={setPage}/>}</section>
}
export function Trips({initial=""}){
 const [query,set]=useState(new URLSearchParams(initial)),[customer,setCustomer]=useState(query.get("customerId")||""),[page,setPage]=useState(1);
 const state=useRecord("/trips?"+query+"&page="+page,true);
 return <><h1>Trips</h1><a href="#/trips/new">New trip</a><Form key={initial} label="Apply filters" submit={async f=>{
 const q=new URLSearchParams();for(const k of ["search","status"])if(f[k])q.set(k,f[k]);if(customer)q.set("customerId",customer);
 if(f.from)q.set("from",f.from+"T00:00:00+05:30");if(f.to)q.set("to",new Date(Date.parse(f.to+"T00:00:00+05:30")+86400000).toISOString());
 set(q);setPage(1);
 }}><Input label="Search route" name="search" required={false}/><label>Status<select name="status"><option value="">All statuses</option>{statuses.map(s=><option key={s} value={s}>{display(s)}</option>)}</select></label>
 <CustomerPicker value={customer} onChange={setCustomer} optional/><Input label="From date" type="date" name="from" required={false}/><Input label="Through date" type="date" name="to" required={false}/></Form>
 <button onClick={e=>{e.currentTarget.previousElementSibling.reset();setCustomer("");set(new URLSearchParams());setPage(1)}}>Reset filters</button>
 <Result state={state}>{({data,meta})=><>{!data.length&&<p>No trips match these filters.</p>}{data.map(t=><article className="card" key={t._id}><a href={"#/trips/"+t._id}>{t.pickup.area} → {t.drop.area}</a><p>{display(t.status)} · {localInput(t.scheduledAt).replace("T"," ")} IST</p></article>)}<Pager meta={meta} set={setPage}/></>}</Result></>
}
export function TripForm({trip={}}){
 const [customer,set]=useState(trip.customerId||""),[adding,show]=useState(false);
 return <><h1>{trip._id?"Edit enquiry":"New enquiry"}</h1><CustomerPicker value={customer} onChange={set}/>
 <button onClick={()=>show(!adding)}>Add customer</button>{adding&&<CustomerForm done={c=>{set(c._id);show(false)}}/>}
 <Form label="Save enquiry" submit={async(f,action)=>{
 if(!customer)throw Error("Choose or add a customer.");
 const b={customerId:customer,goods:f.goods,loadCategory:f.category,notes:f.notes,loadedKm:Number(f.loadedKm),additionalKm:Number(f.additionalKm),scheduledAt:f.schedule+":00+05:30"};
 for(const key of ["pickup","drop"])b[key]={area:f[key],address:f[key+"address"],mapLink:f[key+"mapLink"]};
 if(f.quoted)b.quotedPaise=hundred(f.quoted);
 if(trip._id)b.version=trip.version;
 const saved=await api("/trips"+(trip._id?"/"+trip._id:""),b,{method:trip._id?"PATCH":"POST"});
 location.hash="/trips/"+saved._id+(action==="quote"?"/quote":"");
 }}>{["pickup","drop"].map(k=><fieldset key={k}><legend>{k==="pickup"?"Pickup":"Drop"}</legend><Input name={k} label="Area" value={trip[k]?.area}/>
 <Input name={k+"address"} label="Address (optional)" required={false} value={trip[k]?.address}/><Input name={k+"mapLink"} label="Map link (optional)" required={false} value={trip[k]?.mapLink}/></fieldset>)}
 <Input label="Schedule (IST)" name="schedule" type="datetime-local" value={trip.scheduledAt?localInput(trip.scheduledAt):""}/>
 <Input name="goods" label="Goods" value={trip.goods}/><label>Load category<select name="category" defaultValue={trip.loadCategory}>{["furniture","retail","construction","household","other"].map(k=><option key={k}>{k}</option>)}</select></label>
 <Input label="Loaded distance (km)" name="loadedKm" type="number" min="0" step="any" value={trip.loadedKm}/><Input label="Additional travel (km)" name="additionalKm" type="number" min="0" step="any" value={trip.additionalKm}/>
 <Input label="Actual price quoted (₹, optional)" name="quoted" required={false} value={trip.quotedPaise?trip.quotedPaise/100:""}/><Input name="notes" label="Notes (optional)" required={false} value={trip.notes}/>
 <button type="submit" value="quote">Save and get quote</button></Form></>
}
export function TripDetails({id,mode}){
 const path="/trips/"+id,state=useRecord(path);
 return <Result state={state}>{t=>{
 if(mode==="quote"&&t.status==="enquiry")return <Pricing trip={t} onSave={async(inputs,settingsVersion)=>{
 await api(path+"/quote",{...inputs,settingsVersion,version:t.version},{method:"PUT"});location.hash=path;
 }}/>;
 if(mode==="edit"&&t.status==="enquiry")return <TripForm trip={t}/>;
 async function transition(status,agreedPaise){
 if(status==="cancelled"&&!window.confirm("Cancel this trip?"))return;
 if(status==="confirmed"&&agreedPaise<t.quoteSnapshot?.breakdown.costPaise&&!window.confirm("Agreed price is below break-even. Confirm anyway?"))return;
 await api(path+"/status",{version:t.version,status,agreedPaise},{method:"PATCH"});state.reload();
 }
 return <><h1>{t.pickup.area} → {t.drop.area}</h1><p className="badge">{display(t.status)}</p><p>{localInput(t.scheduledAt).replace("T"," ")} IST · {t.goods} · {t.loadCategory}</p><p>{t.loadedKm} km loaded + {t.additionalKm} km additional</p>
 <a href={"#/customers/"+t.customerId}>Customer details</a><p>{t.notes}</p><p>Actual quote {t.quotedPaise?money(t.quotedPaise):"—"} · Agreed {t.agreedPaise?money(t.agreedPaise):"—"}</p>
 {t.quoteSnapshot&&<Breakdown quote={t.quoteSnapshot.breakdown}/>}
 {t.status==="enquiry"&&<><a href={"#"+path+"/edit"}>Edit enquiry</a> · <a href={"#"+path+"/quote"}>Calculate quote</a><Form label="Confirm trip" submit={f=>transition("confirmed",hundred(f.agreed))}><Input name="agreed" label="Agreed price (₹)" type="number" min=".01" step=".01"/></Form>
 <Form label="Delete enquiry" submit={async()=>{if(window.confirm("Delete this enquiry?")){await api(path,undefined,{method:"DELETE",headers:{"If-Match":'"'+t.version+'"'}});location.hash="/trips"}}}/></>}
 {["confirmed","in_progress"].includes(t.status)&&<Form label="Save notes" submit={async f=>{await api(path,{notes:f.notes,version:t.version},{method:"PATCH"});state.reload()}}><Input label="Notes" name="notes" required={false} value={t.notes}/></Form>}
 {t.status==="confirmed"&&<Form label="Start trip" submit={()=>transition("in_progress")}/>}
 {t.status==="in_progress"&&<Form label="Complete trip" submit={()=>transition("completed")}/>}
 {["enquiry","confirmed"].includes(t.status)&&!t.paidPaise&&<Form label="Cancel trip" submit={()=>transition("cancelled")}/>}</>
 }}</Result>
}
