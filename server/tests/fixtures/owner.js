import { randomUUID } from "node:crypto";
import { origin } from "./application.js";
export async function owner(request){
  const login={email:randomUUID()+"@example.org",password:randomUUID()};
  const headers={origin,"Content-Type":"application/json"};
  async function call(path,method="GET",body,extra={}){
    const res=await request(path,{method,headers:{...headers,...extra},body:JSON.stringify(body)});
    return {status:res.status,...(res.status!==204 && await res.json()),cookie:res.headers.get("set-cookie")};
  }
  await call("auth/register","POST",{name:"Driver",...login});
  const session=await call("auth/login","POST",login);
  headers.cookie=session.cookie.split(";")[0];
  headers["X-CSRF-Token"]=session.data.csrfToken;
  return call;
}
