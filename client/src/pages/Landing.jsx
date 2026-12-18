import React from "react";
import {Brand} from "../components/Brand";
import {useAuth} from "../context/AuthContext";
import "../styles/landing.css";

const features=[
 ["01","Smart Trip Assistant","Build a cost-based quote, evaluate a counteroffer and compare travel plans before agreeing a fare."],
 ["02","Trips and customers","Keep booking details, customer contacts and the next step together, from enquiry to delivery."],
 ["03","Expenses","Record trip-linked and general business expenses without counting the same spending twice."],
 ["04","Payments and dues","Track advances, partial payments and outstanding balances against the agreed fare."],
 ["05","Route pricing intelligence","See your completed fares for the same directional route and load category. History is context, not a prediction."],
 ["06","Business performance","Review completed-trip revenue, collections and recorded expenses with clear monthly reports."],
];
export default function Landing(){
 const {user,state}=useAuth();
 const action=user?"Open dashboard":"Get started",destination=user?"#/dashboard":"#/register";
 function section(event,id){event.preventDefault();const target=document.getElementById(id);target.focus({preventScroll:true});target.scrollIntoView({block:"start"})}
 return <div className="landing">
 <a className="skip-link" href="#landing-main" onClick={e=>section(e,"landing-main")}>Skip to content</a>
 <header className="landing-header"><a href="#/" aria-label="HaulBook home"><Brand/></a><nav aria-label="Public navigation">
 <a href="#features" onClick={e=>section(e,"features")}>Features</a><a href="#how-it-works" onClick={e=>section(e,"how-it-works")}>How it works</a>
 {!user&&<a href="#/login">Sign in</a>}<a className="button-link" href={destination}>{action}</a></nav></header>
 <main id="landing-main" tabIndex="-1">
 <section className="landing-hero"><div><p className="eyebrow">Built for independent owner-drivers</p><h1>Your transport business, in one place.</h1>
 <p className="hero-copy">Bookings in chats. Expenses on paper. Payments still to collect. HaulBook brings your trips, quotations and money records together, so you can see what needs doing next.</p>
 <div className="actions"><a className="button-link" href={destination}>{user?"Go to dashboard":"Create your account"}</a><a href="#preview" onClick={e=>section(e,"preview")}>See the application ↓</a></div>
 <p className="landing-note">Your vehicle. Your cost assumptions. Your business records.</p>
 {state==="error"&&<p role="status">We couldn't check your session. You can still explore the product or retry from Sign in.</p>}</div>
 <figure className="hero-preview"><div className="preview-bar"><span>HaulBook / Price assistant</span><span>Synthetic example</span></div><img src="/previews/quote-desktop.png" width="1280" height="800" alt="HaulBook price assistant showing a saved example: ₹1,500 opening quote, ₹1,060 estimated break-even and ₹1,325 target."/><figcaption>Real application capture. Estimates use the driver's own settings.</figcaption></figure></section>
 <section id="features" tabIndex="-1" className="landing-section"><p className="eyebrow">From the first call to the final payment</p><h2>Less scattered information. Clearer decisions.</h2>
 <div className="feature-grid">{features.map(([number,title,description])=><article key={number}><span className="feature-number" aria-hidden="true">{number}</span><h3>{title}</h3><p>{description}</p></article>)}</div></section>
 <section id="how-it-works" tabIndex="-1" className="landing-section workflow-section"><div><p className="eyebrow">A simple working day</p><h2>Follow the booking, step by step.</h2><p>Start with an enquiry. Keep the agreed fare, recorded payments and estimated costs clearly separate.</p></div>
 <ol className="workflow-list">{["Receive a booking","Calculate and negotiate the fare","Complete the trip","Track expenses and collect payment","Review business performance"].map((step,i)=><li key={step}><span aria-hidden="true">{i+1}</span>{step}</li>)}</ol></section>
 <section id="preview" tabIndex="-1" className="landing-section"><p className="eyebrow">At your desk or on the move</p><h2>The same records, on every screen.</h2><p>Use a phone for everyday tasks and a larger screen to review the month. All previews below contain synthetic data.</p>
 <div className="product-previews"><figure><img loading="lazy" src="/previews/dashboard-desktop.png" width="1280" height="800" alt="Desktop dashboard with monthly revenue, collections, recorded expenses and pending payments."/><figcaption>Review your business on desktop.</figcaption></figure>
 <figure className="mobile-preview"><img loading="lazy" src="/previews/dashboard-mobile.png" width="390" height="800" alt="Mobile dashboard with New trip, Get a quote, Record payment and Add expense actions."/><figcaption>Keep common tasks close on mobile.</figcaption></figure></div>
 <div className="landing-cta"><h3>Make your next booking easier to manage.</h3><a className="button-link" href={destination}>{action}</a></div></section>
 </main><footer><Brand/><p>Created by Thota Navadeep · HaulBook</p><a href="https://github.com/navadeep-17/HaulBook" target="_blank" rel="noopener noreferrer">View source on GitHub ↗</a></footer>
 </div>;
}
