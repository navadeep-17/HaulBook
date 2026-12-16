import React, { useEffect, useState } from "react";
import Account from "./pages/Account";
import Home from "./pages/Home";
import Layout from "./components/Layout";
import { Loading, ErrorPanel } from "./components/States";
import { useAuth } from "./context/AuthContext";

const path = () => location.hash.slice(1) || "/dashboard";

export default function App() {
  const { user, state, restore } = useAuth();
  const [route, setRoute] = useState(path);
  useEffect(() => {
    const change = () => setRoute(path());
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  const account = route === "/login" || route === "/register";
  const redirect = user && account ? "/dashboard" : !user && route === "/dashboard" ? "/login" : null;
  useEffect(() => {
    if (state === "ready" && redirect) location.replace("#" + redirect);
  }, [state, redirect]);
  if (state === "error") return <main className="center">
    <ErrorPanel message="Could not check your session." retry={restore}/>
  </main>;
  if (state === "loading" || redirect) return <Loading/>;
  if (account) return <Account key={route} register={route === "/register"}/>;
  if (route === "/dashboard" && user) return <Layout><Home/></Layout>;
  return <main className="center"><h1>Page not found</h1><a href="#/dashboard">Home</a></main>;
}
