import React,{useState,useEffect,useId,useRef,createContext,useContext} from "react";
import {api} from "../services/api";
export function useRecord(path,list=false){
 const [state,set]=useState({}),[revision,reload]=useState(0);
 useEffect(()=>{let active=true;set({});api(path,undefined,{list}).then(data=>active&&set({data})).catch(error=>active&&set({error}));return()=>{active=false}},[path,revision,list]);
 return {...state,reload:()=>reload(n=>n+1)};
}
export function Result({state,children}){
 if(state.error)return <div className="panel error" role="alert"><strong>Could not load this section</strong><p>{state.error.message}</p><button onClick={state.reload}>Retry</button></div>;
 if(state.data===undefined)return <p className="loading-state" role="status" aria-busy="true">Loading your records…</p>;
 return children(state.data);
}
const FieldErrors=createContext({});
const fieldAliases={amountPaise:["amount","expenseAmount"],expenseAt:["businessTime"],paidAt:["receipt"],extraPaise:["extra","bExtra"],agreedPaise:["agreed"],quotedPaise:["quoted"],scheduledAt:["schedule"],loadCategory:["category"],pickup:["pickup"],drop:["drop"]};
export function Form({submit,children,label="Save",className=""}){
 const [error,setError]=useState(""),[busy,setBusy]=useState(false);
 const [fields,setFields]=useState({});
 const errorId=useId(), submitting=useRef(false),formRef=useRef(null);
 useEffect(()=>{for(const select of formRef.current?.querySelectorAll("select")??[]){if(fields[select.name]){select.setAttribute("aria-invalid","true");select.setAttribute("aria-describedby",errorId)}else{select.removeAttribute("aria-invalid");select.removeAttribute("aria-describedby")}}},[fields,errorId]);
 return <form ref={formRef} className={"operation "+className} aria-describedby={error?errorId:undefined} aria-busy={busy}
 onInvalid={e=>{setFields(old=>({...old,[e.target.name]:e.target.validationMessage}));setError("Check the highlighted fields.")}}
 onChange={e=>setFields(old=>({...old,[e.target.name]:undefined}))}
 onSubmit={async e=>{e.preventDefault();if(submitting.current)return;submitting.current=true;const form=e.currentTarget;setBusy(true);setError("");setFields({});try{await submit(Object.fromEntries(new FormData(form)),e.nativeEvent.submitter?.value)}catch(err){
 const mapped={};for(const [key,message] of Object.entries(err.fields??{})){const name=[key,...(fieldAliases[key]??[])].find(n=>form.elements.namedItem(n));if(name)mapped[name]=message}
 setFields(mapped);const first=form.elements.namedItem(Object.keys(mapped)[0]);
 if(first){for(let p=first.parentElement;p&&p!==form;p=p.parentElement)if(p.tagName==="DETAILS")p.open=true;first.focus()}
 setError(Object.values(err.fields??{}).join(" ")||err.message);
 }finally{submitting.current=false;setBusy(false)}}}>
 <FieldErrors.Provider value={fields}>{children}</FieldErrors.Provider>{error&&<p id={errorId} className="panel error" role="alert">{error} Your entries are kept. Review them and try again.</p>}
 {busy&&<span className="sr-only" role="status">Working… Please wait.</span>}
 <button className={/^(Delete|Cancel)/.test(label)?"danger":"primary"} disabled={busy}>{label}</button></form>
}
export function Input({name,label,value="",required=true,hint,...props}){
 const errors=useContext(FieldErrors),id=useId(),error=errors[name];
 return <label className="field">{label}<input name={name} defaultValue={value} required={required} aria-invalid={error?true:undefined} aria-describedby={error||hint?id:undefined} {...props}/>
 {(error||hint)&&<small id={id} className={error?"error":undefined}>{error||hint}</small>}</label>
}
export function Pager({meta,set}){
 if(meta.total<=meta.limit)return null;
 return <div className="pager"><button type="button" disabled={meta.page<=1} onClick={()=>set(meta.page-1)}>Previous</button> Page {meta.page} <button type="button" disabled={meta.page*meta.limit>=meta.total} onClick={()=>set(meta.page+1)}>Next</button></div>
}
