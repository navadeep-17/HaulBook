import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { Brand } from "./Brand";
import { ErrorPanel } from "./States";

export default function Layout({ children }) {
  const { logout, restore } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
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
  return <div className="shell">
    <header><Brand/>
      <nav aria-label="Main">
        <a href="#/dashboard" >Home</a>
        <a href="#/trips">Trips</a>
        <a href="#/customers">Customers</a>
        <a href="#/vehicle">Vehicle</a><a href="#/pricing">Price</a>
        <button disabled={busy} onClick={signOut}>{busy ? "Signing out…" : "Sign out"}</button>
      </nav>
    </header>
    <main>
      {error && <ErrorPanel message={error} retry={restore}/>}
      {children}
    </main>
  </div>;
}
