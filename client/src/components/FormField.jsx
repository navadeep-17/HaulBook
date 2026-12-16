import React from "react";

export default function FormField({ label, name, error, children, ...props }) {
  return <div className="field">
    <label htmlFor={name}>{label}</label>
    <div className="control">
      <input {...props} name={name} id={name} required aria-invalid={!!error}
        aria-describedby={error ? name + "-error" : undefined}/>
      {children}
    </div>
    {error && <small id={name + "-error"} className="error">{error}</small>}
  </div>;
}
