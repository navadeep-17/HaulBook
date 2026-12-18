import React,{useState} from "react";
import {money} from "../pages/Pricing";
import {useRecord,Result} from "../utils/operations";

const labels={revenuePaise:"Trip revenue",collectionsPaise:"Money collected",expensesPaise:"Recorded expenses",
 operatingSurplusPaise:"Operating surplus",cashSurplusPaise:"Cash surplus",completedCount:"Completed trips"};
export function Metrics({metrics,secondary=false}){
 const entries=Object.entries(labels).filter((_,i)=>secondary?i>=3:i<3);
 return <dl className="metrics">{entries.map(([key,label])=><div key={key} className={secondary?"secondary-metric":undefined}>
 <dt>{label}</dt><dd className={metrics[key]<0?"negative":""}>{key==="completedCount"?metrics[key]:money(metrics[key])}</dd></div>)}</dl>;
}
function PeriodData({endpoint,month,children}){
 const state=useRecord(endpoint+"?month="+month);
 return <Result state={state}>{children}</Result>;
}
export function ReportingPage({title,endpoint,children}){
 const [month,setMonth]=useState(()=>new Date(Date.now()+19800000).toISOString().slice(0,7));
 return <div className="analytics"><div className="period"><div><p className="eyebrow">Your business, clearly</p><h1>{title}</h1></div>
 <label>Calendar month · IST<input type="month" value={month} onChange={e=>{if(e.target.value)setMonth(e.target.value)}}/></label></div>
 <PeriodData key={month} month={month} endpoint={endpoint}>{children}</PeriodData></div>;
}
