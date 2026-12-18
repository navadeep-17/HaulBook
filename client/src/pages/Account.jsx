import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";
import { Brand, Journey } from "../components/Brand";
import { ErrorPanel } from "../components/States";
import FormField from "../components/FormField";

export default function Account({ register = false }) {
  const { login, notice, setNotice } = useAuth();
  const [shown, show] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const action = register ? "Create account" : "Sign in";

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    if (busy) return;
    setBusy(true);
    setError(null);
    setNotice("");
    const values = Object.fromEntries(new FormData(form));
    try {
      if (register) {
        await api("/auth/register", values, { publicRoute: true });
        setNotice("Account created. Sign in to continue.");
        location.hash = "/login";
      } else {
        await login(values);
      }
    } catch (failure) {
      const fields = failure.code === "EMAIL_EXISTS"
        ? { email: "An account already exists. Sign in with this email." } : failure.fields;
      setError({ fields, message: fields ? "Check the highlighted field." :
        failure.status ? failure.message : "Unable to connect. Check your connection and try again." });
      const first = fields ? Object.keys(fields)[0] : "password";
      requestAnimationFrame(() => form.elements.namedItem(first)?.focus());
    } finally {
      setBusy(false);
    }
  }

  return <main className="account">
    <aside className="intro">
      <Brand/>
      <h2>Your vehicle.<br/>Your business.</h2>
      <Journey/>
    </aside>
    <section className="access">
      <form onSubmit={submit}>
        <a href="#/">← About HaulBook</a>
        <h1>{action}</h1>
        <p>{register ? "Create your HaulBook driver account." : "Welcome back to HaulBook."}</p>
        {notice && <div className="panel success" role="status">{notice}</div>}
        {error && <ErrorPanel message={error.message}/>}
        {register && <FormField label="Name" name="name" autoComplete="name" maxLength={80} error={error?.fields?.name}/>}
        <FormField label="Email" name="email" type="email" autoComplete="email" maxLength={254} error={error?.fields?.email}/>
        <FormField label="Password" name="password" type={shown ? "text" : "password"}
          autoComplete={register ? "new-password" : "current-password"} minLength={register ? 12 : 1}
          maxLength={128} error={error?.fields?.password}>
          <button className="toggle" type="button" aria-label={shown ? "Hide password" : "Show password"}
            onClick={() => show(!shown)}>{shown ? "Hide" : "Show"}</button>
        </FormField>
        {register && <small>Use 12 to 128 characters.</small>}
        <button className="primary" disabled={busy}>{busy ? (register ? "Creating account…" : "Signing in…") : action}</button>
        <div className="switch">{register ? "Already registered?" : "New to HaulBook?"}{" "}
          <a href={register ? "#/login" : "#/register"} onClick={event => {
            if (busy || (Array.from(event.currentTarget.closest("form").querySelectorAll("input")).some(input => input.value) &&
              !window.confirm("Discard your entries?"))) event.preventDefault();
            else setNotice("");
          }}>{register ? "Sign in" : "Create account"}</a>
        </div>
      </form>
    </section>
  </main>;
}
