import React, { useState,useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { Brand } from "./Brand";
import { ErrorPanel } from "./States";

export default function Layout({ children }) {
  const { logout, restore } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const route=location.hash;
  useEffect(()=>{document.getElementById("main-content")?.focus({preventScroll:true});window.scrollTo(0,0)},[route]);
  async function signOut() {
    setBusy(true);
    try {
      await logout();
    } catch (failure) {
      setError(failure.status === 403 ? "Session verification failed. Reload and try again." :
        "Could not confirm sign out. Check your connection and retry.");
      setBusy(false);
    }
  }
  const links=[["dashboard","Home"],["trips","Trips"],["payments","Dues"],["customers","Customers"],["expenses","Expenses"],["vehicle","Vehicle"],["pricing","Price"],["reports","Reports"]];
  const active=location.hash.slice(2).split(/[/?]/)[0];
  const link=([path,label])=><a key={path} href={"#/"+path} aria-current={active===path?"page":undefined}>{label}</a>;
  const signOutButton=<button disabled={busy} onClick={signOut}>{busy ? "Signing out…" : "Sign out"}</button>;
  return <div className="shell"><a className="skip-link" href="#main-content" onClick={e=>{e.preventDefault();document.getElementById("main-content").focus()}}>Skip to content</a>
    <header><Brand/>
      <nav className="wide-nav" aria-label="Main">{links.map(link)}{signOutButton}</nav>
      <nav className="mobile-nav" aria-label="Main">{links.slice(0,3).map(link)}
        <details key={location.hash} onKeyDown={e=>{if(e.key==="Escape"){e.currentTarget.open=false;e.currentTarget.querySelector("summary").focus()}}}><summary className={links.slice(3).some(([p])=>p===active)?"more-active":undefined}>More</summary><div>{links.slice(3).map(link)}{signOutButton}</div></details>
      </nav>
    </header>
    <main id="main-content" tabIndex="-1">
      {error && <ErrorPanel message={error} retry={restore}/>}
      {children}
    </main>
  </div>;
}
