import React from "react";
import {Metrics,ReportingPage} from "../components/Reporting";
import {money} from "./Pricing";
const series=[["revenuePaise","Revenue","#1d4ed8",""],["collectionsPaise","Collections","#166534","7 3"],["expensesPaise","Expenses","#92400e","2 3"]];
function Trends({daily}){
 const peak=Math.max(0,...daily.flatMap(d=>series.map(([key])=>d[key])));
 return <section><h2>Daily trends</h2><div className="legend">{series.map(([,label,color,dash])=><span key={label}><svg width="24" height="8" aria-hidden="true"><path d="M0 4H24" stroke={color} strokeWidth="3" strokeDasharray={dash}/></svg> {label}</span>)}</div>
 <figure><figcaption>Daily amounts in INR · peak {money(peak)}</figcaption>
 <svg viewBox="0 0 600 150" role="img" aria-label="Daily financial trends. Exact amounts follow in the daily values table.">
 <path d="M8 5V140H592" fill="none" stroke="#94a3b8"/>
 {series.map(([key,label,color,dash])=><polyline key={key} points={daily.map((d,i)=>(8+i*584/(daily.length-1))+","+(140-130*d[key]/(peak||1))).join(" ")} fill="none" stroke={color} strokeWidth="2.5" strokeDasharray={dash}><title>{label}</title></polyline>)}</svg>
 <div className="axis"><span>Day 1</span><span>Day {daily.length}</span></div></figure>
 <details><summary>View daily values</summary><div className="daily-table" tabIndex="0"><table><caption>Daily amounts in INR, by IST date</caption><thead><tr>{["Day","Revenue","Collections","Expenses"].map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{daily.map(d=><tr key={d.date}><th>{Number(d.date.slice(-2))}</th>{series.map(([k])=><td key={k}>{money(d[k])}</td>)}</tr>)}</tbody></table></div></details></section>
}
function Ranking({title,rows,label,total}){
 return <section><h2>{title}</h2>{rows.length?<><ol>{rows.map(r=><li key={r._id??JSON.stringify(r.areas)}>{label(r)} · {money(r.amount)}</li>)}</ol><p>Shown subtotal {money(rows.reduce((s,r)=>s+r.amount,0))} of {money(total)} revenue</p></>:<p>No completed trips this month.</p>}</section>
}
export default function Reports(){
 return <ReportingPage title="Monthly reports" endpoint="/reports/monthly">{({metrics,daily,categories,customers,routes})=><>
 <Metrics metrics={metrics}/><h2>Surplus and completed work</h2><Metrics metrics={metrics} secondary/><p>Operating surplus deducts recorded expenses from completed-trip revenue. Cash surplus deducts them from receipts. Recorded expenses may be incomplete; these are not audited profit figures.</p>
 {!metrics.completedCount&&!metrics.collectionsPaise&&!metrics.expensesPaise&&<p>No activity for this month.</p>}
 <Trends daily={daily}/><section><h2>Expense categories</h2>{categories.length?categories.map(c=><div className="report-row" key={c._id}><span>{c._id}</span><strong>{money(c.amount)} · {(100*c.amount/metrics.expensesPaise).toFixed(1)}%</strong></div>):<p>No recorded expenses this month.</p>}</section>
 <div className="report-columns"><Ranking title="Top customers" rows={customers} label={r=>r.name} total={metrics.revenuePaise}/><Ranking title="Top directional routes" rows={routes} label={r=>r.areas.join(" → ")} total={metrics.revenuePaise}/></div><a href="#/payments">View current dues across all dates</a></>}</ReportingPage>
}
