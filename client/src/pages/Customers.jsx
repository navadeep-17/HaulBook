import React,{useState} from "react";
import {money} from "./Pricing";
import {api} from "../services/api";
import {useRecord,Result,Form,Input,Pager} from "../utils/operations";
export function CustomerForm({record={},done}){
 return <Form label="Save customer" submit={async values=>done(await api("/customers"+(record._id?"/"+record._id:""),values,{method:record._id?"PATCH":"POST"}))}>
 <Input label="Customer name" name="name" value={record.name}/><Input label="Mobile number" name="phone" type="tel" value={record.phone}/>
 <Input label="Notes (optional)" name="notes" required={false} value={record.notes}/></Form>
}
export function CustomerDetails({id}){
 const state=useRecord("/customers/"+id),[edit,set]=useState(false);
 return <Result state={state}>{c=><><h1>{c.name}</h1><a href={"tel:"+c.phoneNormalized}>{c.phone}</a><p>{c.notes}</p><p>{c.tripCount} trips · Completed revenue {money(c.revenuePaise)}</p><a href={"#/trips?customerId="+id}>View customer trips</a><button onClick={()=>set(!edit)}>Edit customer</button>{edit&&<CustomerForm record={c} done={()=>{set(false);state.reload()}}/>}</>}</Result>
}
export default function Customers(){
 const [search,setSearch]=useState(""),[page,setPage]=useState(1),[add,setAdd]=useState(false);
 const state=useRecord("/customers?"+new URLSearchParams({search,page}),true);
 return <><h1>Customers</h1><button onClick={()=>setAdd(!add)}>Add customer</button>{add&&<CustomerForm done={c=>location.hash="/customers/"+c._id}/>}
 <Input label="Search name or mobile" name="search" onChange={e=>{setPage(1);setSearch(e.target.value)}}/>
 <Result state={state}>{({data,meta})=><>{data.length===0&&<p>No matching customers.</p>}{data.map(c=><article className="card" key={c._id}><a href={"#/customers/"+c._id}>{c.name}</a> · <a href={"tel:"+c.phoneNormalized}>{c.phone}</a></article>)}<Pager meta={meta} set={setPage}/></>}</Result></>
}
