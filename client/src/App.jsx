import Reports from "./pages/Reports";
import Expenses from "./pages/Expenses";
import Payments from "./pages/Payments";
import {Trips,TripDetails,TripForm} from "./pages/Trips";
import Pricing,{Vehicle} from "./pages/Pricing";
import Customers,{CustomerDetails} from "./pages/Customers";
import React, { useEffect, useState } from "react";
import Account from "./pages/Account";
import Home from "./pages/Home";
import Layout from "./components/Layout";
import Landing from "./pages/Landing";
import { Loading, ErrorPanel } from "./components/States";
import { useAuth } from "./context/AuthContext";

const path = () => location.hash.slice(1) || "/";

export default function App() {
  const { user, state, restore } = useAuth();
  const [route, setRoute] = useState(path);
  useEffect(() => {
    const change = () => setRoute(path());
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  const account = route === "/login" || route === "/register";
  const landing=route==="/";
  const redirect = user && account ? "/dashboard" : !user && !account && !landing ? "/login" : null;
  useEffect(() => {
    if (state === "ready" && redirect) location.replace("#" + redirect);
  }, [state, redirect]);
  if(landing)return <Landing/>;
  if (state === "error") return <main className="center">
    <ErrorPanel message="Could not check your session." retry={restore}/>
  </main>;
  if (state === "loading" || redirect) return <Loading/>;
  if (account) return <Account key={route} register={route === "/register"}/>;
  if(route==="/trips/new")return <Layout><TripForm/></Layout>;
  if(route.split("?")[0]==="/trips")return <Layout><Trips key={route} initial={route.split("?")[1]}/></Layout>;
  if(route.startsWith("/trips/"))return <Layout><TripDetails key={route} id={route.split("/")[2]} mode={route.split("/")[3]}/></Layout>;
  if(route==="/reports")return <Layout><Reports/></Layout>;
  if(route==="/expenses/new")return <Layout><Expenses openNew/></Layout>;
  if(route==="/customers/new")return <Layout><Customers openNew/></Layout>;
  if(route==="/expenses")return <Layout><Expenses/></Layout>;
  if(route==="/payments")return <Layout><Payments/></Layout>;
  if(route==="/vehicle")return <Layout><Vehicle/></Layout>;
  if(route==="/pricing")return <Layout><Pricing/></Layout>;
  if(route==="/customers")return <Layout><Customers/></Layout>;
  if(route.startsWith("/customers/"))return <Layout><CustomerDetails key={route} id={route.split("/")[2]}/></Layout>;
  if (route === "/dashboard" && user) return <Layout><Home/></Layout>;
  return <main className="center"><h1>Page not found</h1><a href="#/dashboard">Home</a></main>;
}
