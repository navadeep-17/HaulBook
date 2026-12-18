import React,{useState} from "react";
import {Form,Input,Pager,Result,useRecord} from "../utils/operations";
import {eligible,istInput,TripPicker} from "./Payments";
import {api} from "../services/api";
import {money,hundred} from "./Pricing";
const categories=["fuel","toll","loading","parking","maintenance","insurance","other"];

function ExpenseEditor({record,trip,done}){
 const [link,setLink]=useState(record?.tripId??trip?._id??""),[pick,setPick]=useState(false);
 return <section className="card"><h2>{record?"Edit expense":"Add expense"}</h2>
 <p>{link?<a href={"#/trips/"+link}>Linked trip</a>:"General business expense"}</p>
 {!trip&&<><button onClick={()=>setPick(!pick)}>Choose trip</button><button onClick={()=>{setLink("");setPick(false)}}>Use general expense</button></>}
 {pick&&<TripPicker onPick={t=>{setLink(t._id);setPick(false)}}/>}
 <Form label="Save expense" submit={async f=>{
 const expenseAt=record&&f.businessTime===istInput(record.expenseAt)?record.expenseAt:f.businessTime+":00+05:30";
 await api("/expenses"+(record?"/"+record._id:""),{category:f.category,amountPaise:hundred(f.expenseAmount),expenseAt,tripId:link||null,note:f.expenseNote},{method:record?"PATCH":"POST"});
 done("Expense saved.");
 }}><label>Category<select name="category" defaultValue={record?.category}>{categories.map(c=><option key={c}>{c}</option>)}</select></label>
 <Input label="Expense amount (₹)" name="expenseAmount" type="number" min=".01" step=".01" value={record?record.amountPaise/100:""}/>
 <Input label="Expense date and time (IST)" name="businessTime" type="datetime-local" value={istInput(record?.expenseAt??Date.now())}/>
 <Input name="expenseNote" label="Expense note (optional)" required={false} value={record?.note}/></Form></section>
}
export default function Expenses({trip,onWrite,openNew=false}){
 const [query,setQuery]=useState({}),[page,setPage]=useState(1),[editor,edit]=useState(openNew?{}:null);
 const [selected,select]=useState(null),[picking,pick]=useState(false),[message,setMessage]=useState("");
 const params=new URLSearchParams({...query,page,...(trip&&{tripId:trip._id})});
 const state=useRecord("/expenses?"+params,true);
 function done(text){edit(null);setMessage(text);state.reload();onWrite?.(text)}
 return <section>{trip?<><h2>Trip expenses</h2><p>Recorded total {money(trip.expenseTotalPaise)}</p></>:<><h1>Expenses</h1><p>Track cash spent on trips and on your business.</p></>}
 {(!trip||eligible.includes(trip.status))&&<button className="button-link" aria-expanded={!!editor} onClick={()=>edit({})}>Add expense</button>}
 {editor&&<><ExpenseEditor key={editor._id??"new"} record={editor._id?editor:null} trip={trip} done={done}/><button onClick={()=>edit(null)}>Close expense form</button></>}
 <p role="status">{message}</p>
 {!trip&&<details className="disclosure"><summary>Filter expenses</summary>
 <button onClick={()=>pick(!picking)}>Filter by trip</button>{selected&&<p>{selected.pickup.area} → {selected.drop.area} <button onClick={()=>select(null)}>Clear trip</button></p>}
 {picking&&<TripPicker includeCancelled onPick={t=>{select(t);pick(false)}}/>}
 <Form label="Apply expense filters" submit={async f=>{
 const filters={};if(selected)filters.tripId=selected._id;if(f.category)filters.category=f.category;
 if(f.from)filters.from=f.from+"T00:00:00+05:30";if(f.to)filters.to=new Date(Date.parse(f.to+"T00:00:00+05:30")+86400000).toISOString();
 setQuery(filters);setPage(1);
 }}><label>Category<select name="category"><option value="">All categories</option>{categories.map(c=><option key={c}>{c}</option>)}</select></label>
 <Input name="from" label="From" type="date" required={false}/><Input name="to" label="Through" type="date" required={false}/></Form></details>}
 <Result state={state}>{({data,meta})=><>{!data.length&&<p className="empty-state">No recorded expenses match. Add an expense or review your filters.</p>}{data.map(e=><article className="card" key={e._id}><div className="page-heading"><span className="badge">{e.category}</span><strong>{money(e.amountPaise)}</strong></div>
 <p>{istInput(e.expenseAt).replace("T"," ")} IST · {e.tripId?<a href={"#/trips/"+e.tripId}>Trip expense</a>:"General"} {e.note}</p>
 <button onClick={()=>edit(e)}>Edit expense</button><Form label="Delete expense" submit={async()=>{
 if(window.confirm("Delete "+e.category+" expense of "+money(e.amountPaise)+"?")){await api("/expenses/"+e._id,undefined,{method:"DELETE"});done("Expense deleted.")}
 }}/></article>)}<Pager meta={meta} set={setPage}/></>}</Result></section>
}
