import {spawn} from "node:child_process";
import {once} from "node:events";
import {mkdtemp} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {randomUUID} from "node:crypto";
import {createServer} from "node:net";
import {MongoClient} from "mongodb";
import assert from "node:assert/strict";

async function port(){
  const probe=createServer().listen(0,"127.0.0.1");await once(probe,"listening");
  const result=probe.address().port;await new Promise(resolve=>probe.close(resolve));return result;
}
function start(command,args,options={}){
  const process=spawn(command,args,{stdio:"ignore",...options});
  const exit=once(process,"exit");
  return {process,exit,async stop(){if(process.exitCode===null&&process.signalCode===null)process.kill("SIGTERM");return exit}};
}
const directory=await mkdtemp(join(tmpdir(),"haulbook-production-"));
const dbPort=await port(),uri="mongodb://127.0.0.1:"+dbPort;
const mongo=start("mongod",["--dbpath",directory,"--port",String(dbPort),"--bind_ip","127.0.0.1","--logpath",join(directory,"mongo.log")]);
const client=new MongoClient(uri,{serverSelectionTimeoutMS:15000});
let api;
try {
  await client.connect();
  const apiPort=await port(),origin="https://haulbook.example",base="http://127.0.0.1:"+apiPort;
  api=start(process.execPath,["src/server.js"],{cwd:new URL("../",import.meta.url),env:{...process.env,NODE_ENV:"production",HOST:"0.0.0.0",TRUST_PROXY:"127.0.0.1/32",APP_ORIGIN:origin,PORT:String(apiPort),MONGODB_URI:uri,MONGODB_DB:"haulbook_smoke"}});
  let ready=false;
  for(let i=0;i<60&&!ready;i++){try{ready=(await fetch(base+"/api/health")).ok}catch{}if(!ready)await new Promise(r=>setTimeout(r,100))}
  assert.ok(ready);const home=await fetch(base+"/");
  assert.equal(home.status,200);assert.ok(home.headers.get("content-security-policy").includes("frame-ancestors 'none'"));
  assert.ok(home.headers.has("strict-transport-security"));
  const asset=(await home.text()).match(/src="(\/assets\/[^"]+\.js)"/)[1];assert.equal((await fetch(base+asset)).status,200);
  assert.equal((await fetch(base+"/previews/quote-desktop.png")).headers.get("content-type"),"image/png");
  assert.equal((await fetch(base+"/#/reports")).status,200);
  assert.equal((await fetch(base+"/missing-asset.png")).status,404);
  const missing=await fetch(base+"/api/unknown");assert.equal(missing.status,404);assert.equal((await missing.json()).error.code,"NOT_FOUND");
  const payload={email:"smoke@example.org",password:randomUUID()};
  function post(path,data,more={}){return fetch(base+"/api/auth/"+path,{method:"POST",headers:{origin,"Content-Type":"application/json",...more},body:JSON.stringify(data)})}
  assert.equal((await post("register",{name:"Smoke",...payload})).status,201);
  const login=await post("login",payload),cookie=login.headers.get("set-cookie");
  assert.ok(/; Secure/i.test(cookie)&&/HttpOnly/i.test(cookie));
  const {data}=await login.json(),headers={cookie:cookie.split(";")[0],"X-CSRF-Token":data.csrfToken};
  assert.equal((await post("logout",{},{...headers,origin:"https://wrong.example"})).status,403);
  assert.equal((await post("logout",{},{...headers,"X-CSRF-Token":"bad"})).status,403);
  assert.equal((await post("logout",{},headers)).status,204);
  assert.equal((await api.stop())[0],0);console.log("PASS production wildcard host/assigned port, assets/previews, hash route entry, health, headers, origin, CSRF, cookie, logout, SIGTERM");
}finally{await api?.stop();await client.close();await mongo.stop()}
