import React from "react";
import {ReportingPage,Metrics} from "../components/Reporting";
import {money} from "./Pricing";
import {LinkActions} from "../components/QuickActions";
import {useRecord,Result} from "../utils/operations";
const time=new Intl.DateTimeFormat("en-IN",{timeZone:"Asia/Kolkata",day:"numeric",month:"short",hour:"numeric",minute:"2-digit"});
function TodayTrips(){
 const today=new Date(Date.now()+19800000).toISOString().slice(0,10),start=today+"T00:00:00+05:30";
 const state=useRecord("/trips?"+new URLSearchParams({from:start,to:new Date(Date.parse(start)+86400000).toISOString(),limit:100}),true);
 return <section><h2>Today's trips</h2><Result state={state}>{({data,meta})=>{
 const active=data.filter(t=>["confirmed","in_progress"].includes(t.status));
 return <>{!active.length&&<p>No confirmed or active trips in today's results.</p>}{active.map(t=><div className="report-row" key={t._id}><a href={"#/trips/"+t._id}>{t.pickup.area} → {t.drop.area}</a><span>{time.format(new Date(t.scheduledAt))} IST · {t.status.replace("_"," ")}</span></div>)}{meta.total>100&&<p>Showing the latest 100 scheduled records. <a href="#/trips">View all trips</a></p>}</>
 }}</Result></section>
}
export default function Home(){
 return <ReportingPage title="Business dashboard" endpoint="/dashboard/summary">{data=><>
 <LinkActions/>
 <Metrics metrics={data.metrics}/>
 <div className="dues-strip"><div>Pending payments · completed trips, all dates<strong>{money(data.currentDuesPaise)}</strong></div><a href="#/payments">View dues →</a></div>
 {!data.hasVehicle&&<a href="#/vehicle">Set up your vehicle for quotations</a>}
 <TodayTrips/>
 <div className="report-columns"><section><h2>Upcoming confirmed trips</h2>
 {!data.upcoming.length&&<p>No upcoming confirmed trips.</p>}
 {data.upcoming.map(t=><div className="report-row" key={t._id}><a href={"#/trips/"+t._id}>{t.pickup.area} → {t.drop.area}</a><span>{time.format(new Date(t.scheduledAt))} IST</span></div>)}</section>
 <section><h2>Recent activity</h2>{!data.activity.length&&<p>No activity yet. <a href="#/trips/new">Create your first trip</a></p>}
 {data.activity.map(a=><div className="report-row" key={a.type+a._id}><a href={a.tripId?"#/trips/"+a.tripId:"#/expenses"}>{a.type==="trip"?a.pickup.area+" → "+a.drop.area:a.type==="expense"?a.category+" expense":"Payment received"}</a>
 <span>{a.type==="trip"?a.status.replace("_"," "):money(a.amount)} · {time.format(new Date(a.at))} IST</span></div>)}</section></div>
 <h2>More monthly details</h2><Metrics metrics={data.metrics} secondary/><p>Operating surplus is revenue minus recorded expenses. Cash surplus is collections minus recorded expenses; neither is guaranteed net profit.</p></>}</ReportingPage>
}
