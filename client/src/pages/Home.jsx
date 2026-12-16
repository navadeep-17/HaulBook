import React from "react";
import { useAuth } from "../context/AuthContext";
import { EmptyState } from "../components/States";

export default function Home() {
  const { user } = useAuth();
  return <>
    <h1>Welcome, {user.name}</h1>
    <p>Signed in as {user.email}</p>
    <EmptyState title="Your account is ready">
      <a href="#/trips/new">Create an enquiry</a> or <a href="#/vehicle">set up vehicle pricing</a>.
    </EmptyState>
  </>;
}
