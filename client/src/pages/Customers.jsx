import React,{useState} from "react";
import {money} from "./Pricing";
import {api} from "../services/api";
import {useRecord,Result,Form,Input,Pager} from "../utils/operations";
export function CustomerForm({record={},done}){
 return <Form label="Save customer" submit={async values=>done(await api("/customers"+(record._id?"/"+record._id:""),values,{method:record._id?"PATCH":"POST"}))}>
 <div className="form-grid"><Input label="Customer name" name="name" maxLength={100} placeholder="Name or business" value={record.name}/><Input label="Mobile number" hint="10-digit Indian mobile, with or without +91." name="phone" type="tel" autoComplete="tel" value={record.phone}/></div>
 <Input label="Notes (optional)" name="notes" required={false} value={record.notes}/></Form>
}
export function CustomerDetails({id}){
 const state=useRecord("/customers/"+id),[edit,set]=useState(false);
 return <Result state={state}>{c=><><a href="#/customers">← All customers</a><h1>{c.name}</h1><a href={"tel:"+c.phoneNormalized}>Call {c.phone}</a><p>{c.notes}</p><section className="card"><h2>Customer history · {c.tripCount} trips</h2><dl className="metrics">{[["Completed revenue",c.revenuePaise],["Money collected",c.collectionsPaise],["Completed-trip dues",c.duesPaise]].map(([label,value])=><div key={label}><dt>{label}</dt><dd>{money(value)}</dd></div>)}</dl></section><a href={"#/trips?customerId="+id}>View customer trips →</a><button aria-expanded={edit} onClick={()=>set(!edit)}>Edit customer</button>{edit&&<CustomerForm record={c} done={()=>{set(false);state.reload()}}/>}</>}</Result>
}
export default function Customers({openNew=false}){
 const [search,setSearch]=useState(""),[page,setPage]=useState(1),[add,setAdd]=useState(openNew);
 const state=useRecord("/customers?"+new URLSearchParams({search,page}),true);
 return <><div className="page-heading"><div><h1>Customers</h1><p>Contacts and their booking history.</p></div><button className="button-link" aria-expanded={add} onClick={()=>setAdd(!add)}>Add customer</button></div>{add&&<CustomerForm done={c=>location.hash="/customers/"+c._id}/>}
 <Input label="Search name or mobile" name="search" onChange={e=>{setPage(1);setSearch(e.target.value)}}/>
 <Result state={state}>{({data,meta})=><>{data.length===0&&<div className="empty-state"><h2>No matching customers.</h2><p>Try a different name or mobile number, or add your first customer above.</p></div>}<div className="report-columns">{data.map(c=><article className="card" key={c._id}><h2><a href={"#/customers/"+c._id}>{c.name}</a></h2><a href={"tel:"+c.phoneNormalized}>Call {c.phone}</a><p><a href={"#/customers/"+c._id}>View history →</a></p></article>)}</div><Pager meta={meta} set={setPage}/></>}</Result></>
}
