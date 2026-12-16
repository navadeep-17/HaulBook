import React from "react";

export function Loading() {
  return <p className="center" role="status" aria-busy="true">Checking your session…</p>;
}
export function ErrorPanel({ message, retry }) {
  return <div className="error panel" role="alert">{message}
    {retry && <button type="button" onClick={retry}>Retry</button>}
  </div>;
}
export function EmptyState({ title, children }) {
  return <section className="card"><h2>{title}</h2><p>{children}</p></section>;
}
