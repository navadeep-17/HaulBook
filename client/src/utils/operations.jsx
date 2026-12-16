import React,{useState,useEffect} from "react";
import {api} from "../services/api";
export function useRecord(path,list=false){
 const [state,set]=useState({}),[revision,reload]=useState(0);
 useEffect(()=>{let active=true;set({});api(path,undefined,{list}).then(data=>active&&set({data})).catch(error=>active&&set({error}));return()=>{active=false}},[path,revision,list]);
 return {...state,reload:()=>reload(n=>n+1)};
}
export function Result({state,children}){
 if(state.error)return <p role="alert">{state.error.message} <button onClick={state.reload}>Retry</button></p>;
 if(state.data===undefined)return <p role="status">Loading…</p>;
 return children(state.data);
}
export function Form({submit,children,label="Save"}){
 const [error,setError]=useState(""),[busy,setBusy]=useState(false);
 return <form className="operation" onSubmit={async e=>{e.preventDefault();if(busy)return;setBusy(true);setError("");try{await submit(Object.fromEntries(new FormData(e.currentTarget)),e.nativeEvent.submitter?.value)}catch(err){setError(Object.entries(err.fields??{}).map(([k,v])=>k+" — "+v).join(" ")||err.message)}finally{setBusy(false)}}}>
 {children}{error&&<p className="error" role="alert">{error}</p>}<button className="primary" disabled={busy}>{label}</button></form>
}
export function Input({name,label,value="",required=true,...props}){
 return <label className="field">{label}<input name={name} defaultValue={value} required={required} {...props}/></label>
}
export function Pager({meta,set}){
 return <div><button type="button" disabled={meta.page<=1} onClick={()=>set(meta.page-1)}>Previous</button> Page {meta.page} <button type="button" disabled={meta.page*meta.limit>=meta.total} onClick={()=>set(meta.page+1)}>Next</button></div>
}
