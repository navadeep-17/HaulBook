import React from "react";
const actions=[["New trip","trips/new"],["Get a quote","pricing"],["Record payment","payments"],["Add expense","expenses/new"]];
export function LinkActions(){
 return <div><h2 className="sr-only">Quick actions</h2><div className="actions">{actions.map(([label,path])=><a key={path} href={"#/"+path}>{label}</a>)}</div></div>
}
