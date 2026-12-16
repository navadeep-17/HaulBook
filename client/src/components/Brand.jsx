import React from "react";

export function Brand() {
  return <div className="brand">
    <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true">
      <rect width="40" height="40" rx="11" fill="currentColor"/>
      <path d="M6 11h17v15H6zm19 5h5l5 7v3H25z" fill="var(--logo)"/>
      <path d="M27 18h2l3 4h-5z" fill="currentColor"/>
      <g fill="var(--logo)" stroke="currentColor" strokeWidth="2">
        <circle cx="13" cy="27" r="4"/><circle cx="29" cy="27" r="4"/>
      </g>
    </svg>HaulBook
  </div>;
}

export function Journey() {
  return <svg className="journey" viewBox="0 0 560 290" aria-hidden="true">
    <circle cx="394" cy="102" r="78" fill="#ffce7a"/>
    <path d="M0 126 107 55 236 139 308 97 424 147 560 79V290H0" fill="#5888ed"/>
    <path d="M0 91 173 162 275 123 381 173 560 108V290H0" fill="#386ada"/>
    <path d="M0 190Q160 155 270 194T560 175V290H0" fill="#163e9f"/>
    <path d="M0 230H560M48 255h86m60 0h86m60 0h86m60 0h86" stroke="#739bf3" strokeWidth="5"/>
    <g fill="#edf4ff">
      <rect x="104" y="96" width="216" height="102" rx="7"/>
      <path d="M328 124H386L426 170V205H328Z" fill="#ffb74d"/>
      <path d="M339 135H381L406 166H339Z" fill="#142d62"/>
      <path d="M98 197H430V209H98Z" fill="#102a5b"/>
      <path d="M126 111v71m18-71v71m18-71v71m18-71v71m18-71v71m18-71v71m18-71v71m18-71v71m18-71v71m18-71v71" stroke="#cedffa" strokeWidth="6"/>
      {[155, 207, 375].map(x => <circle key={x} cx={x} cy="207" r="16" stroke="#0c214c" strokeWidth="13"/>)}
      <path d="M412 179h14v9h-14z"/>
    </g>
  </svg>;
}
