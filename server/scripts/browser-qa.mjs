import {spawn} from "node:child_process";
import {mkdtempSync,mkdirSync,writeFileSync} from "node:fs";
import {once} from "node:events";
import {randomUUID} from "node:crypto";
import {setTimeout as wait} from "node:timers/promises";
import assert from "node:assert/strict";
const root=process.cwd(),{fixture}=await import(root+"/server/tests/fixtures/application.js");
const {createApp}=await import(root+"/server/src/app.js"),{createServer}=await import(root+"/client/node_modules/vite/dist/node/index.js");
let cleanup,server,vite,chrome;
try{
 const {db}=await fixture({after:fn=>cleanup=fn});
 server=createApp(db,{appOrigin:"http://localhost:5173"}).listen(4000,"127.0.0.1");await once(server,"listening");
 vite=await createServer({root:root+"/client"});await vite.listen();
 chrome=spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",["--headless","--disable-background-networking","--no-first-run","--user-data-dir="+mkdtempSync("/private/tmp/haulbook-m10-"),"--remote-debugging-pipe"],{stdio:["ignore","ignore","ignore","pipe","pipe"]});
 let id=0,sessionId,buffer="";const queue=new Map();
 chrome.stdio[4].setEncoding("utf8").on("data",chunk=>{buffer+=chunk;while(buffer.includes("\0")){const end=buffer.indexOf("\0"),r=JSON.parse(buffer.slice(0,end));buffer=buffer.slice(end+1);queue.get(r.id)?.(r);queue.delete(r.id)}});
 function send(method,params={}){return new Promise((resolve,reject)=>{queue.set(++id,x=>x.error?reject(Error(method)):resolve(x.result));chrome.stdio[3].write(JSON.stringify({id,method,params,sessionId})+"\0")})}
 const {targetId}=await send("Target.createTarget",{url:"about:blank"});sessionId=(await send("Target.attachToTarget",{targetId,flatten:true})).sessionId;
 const run=async expression=>{const r=await send("Runtime.evaluate",{expression,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception.description);return r.result.value};
 async function check(expr,label){for(let i=0;i<50;i++){if(await run(expr))return;await wait(100)}throw Error("Check failed: "+label)}
 const el=name=>"document.getElementsByName("+JSON.stringify(name)+")[0]";
 const reveal=async selector=>run("(()=>{const el="+selector+";for(let p=el.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS'&&!p.open)p.querySelector(':scope > summary').click()})()");
 const field=async name=>{await check("!!"+el(name),name);await reveal(el(name))};
 const fill=async obj=>{for(const [k,v] of Object.entries(obj)){await field(k);await run(el(k)+".value="+JSON.stringify(v))}};
 const click=async label=>{const b="Array.from(document.querySelectorAll('button')).find(b=>b.textContent==="+JSON.stringify(label)+")";await check("!!"+b,label);await reveal(b);await run(b+".click()");await wait(180)};
 const go=async path=>{await run("location.hash="+JSON.stringify(path));await wait(220)};
 const size=async width=>{await send("Emulation.setDeviceMetricsOverride",{width,height:800,deviceScaleFactor:1,mobile:width<768});assert.equal(await run("document.documentElement.scrollWidth"),width)};
 async function pageCapture(name){
   if(!process.env.BATCH8_PHASE&&!process.env.BATCH9)return;
   const dir=root+"/docs/screenshots/"+(process.env.BATCH9?"batch-9":"batch-8/"+process.env.BATCH8_PHASE);mkdirSync(dir,{recursive:true});
   for(const width of [390,1280]){
     await size(width);await run("window.scrollTo(0,0)");
     const shot=await send("Page.captureScreenshot",{format:"png"});
     writeFileSync(dir+"/"+name+"-"+width+".png",Buffer.from(shot.data,"base64"));
   }
 }
 async function capture(name,heading,width){
   await reveal("Array.from(document.querySelectorAll('h2')).find(e=>e.textContent==="+JSON.stringify(heading)+")");
   await size(width);await run("window.scrollTo(0,0)");
   const bounds=await run("(()=>{const el=Array.from(document.querySelectorAll('h2')).find(e=>e.textContent==="+JSON.stringify(heading)+").closest('section');const b=el.getBoundingClientRect();return {x:Math.floor(b.x),y:Math.floor(b.y),width:Math.ceil(b.width),height:Math.ceil(b.height),scale:1}})()");
   // Extend the viewport below the captured card so fixed navigation cannot obscure it.
   await send("Emulation.setDeviceMetricsOverride",{width,height:Math.ceil(bounds.y+bounds.height+100),deviceScaleFactor:1,mobile:width<768});
   const screenshot=await send("Page.captureScreenshot",{format:"png",captureBeyondViewport:true,clip:bounds});
   mkdirSync(root+"/docs/screenshots",{recursive:true});writeFileSync(root+"/docs/screenshots/"+name+".png",Buffer.from(screenshot.data,"base64"));
 }
 if(process.env.BATCH9){
   await send("Page.navigate",{url:"http://localhost:5173/"});
   await check("document.querySelector('h1')?.textContent==='Your transport business, in one place.'","public landing");
   for(const index of [0,1,2]){
     await run("document.querySelectorAll('.landing img')["+index+"].scrollIntoView()");
     await check("document.querySelectorAll('.landing img')["+index+"].naturalWidth>0","authentic preview asset "+index);
   }
   for(const width of [320,360,390,430,768,1024,1280,1440])await size(width);
   await pageCapture("landing");
   await run("Array.from(document.querySelectorAll('.landing-header a')).find(a=>a.textContent==='Features').click()");
   assert.equal(await run("document.activeElement.id"),"features");
   assert.equal(await run("location.hash"),"");
   await run("document.querySelector('.landing-hero a[href=\"#/register\"]').click()");
 }else await send("Page.navigate",{url:"http://localhost:5173/#/register"});
 await field("email");await pageCapture("register");
 const widths=[320,360,390,430,768,1024,1280,1440];
 for(const w of widths)await size(w);
 const password=randomUUID();await fill({name:"Synthetic Driver",email:"m10@example.org",password});await click("Create account");await check("!!document.querySelector('.success')","registered");for(const w of widths)await size(w);await fill({email:"m10@example.org",password});await click("Sign in");
 await check("!!document.querySelector('.metrics')","dashboard");await size(360);
 if(process.env.BATCH9){
   await go("/");await check("document.querySelector('.landing-header a[href=\"#/dashboard\"]')?.textContent==='Open dashboard'","signed-in landing shortcut");
   await run("document.querySelector('.landing-header a[href=\"#/dashboard\"]').click()");await check("!!document.querySelector('.metrics')","dashboard from landing");
 }
 await go("/vehicle");await fill({model:"Demo",mileageKmpl:12,dieselPaisePerL:96,wearPaisePerKm:3,timePaisePerHour:100,fixedPaise:0,marginBps:20,bufferBps:10});await click("Save settings");
 await go("/trips/new");await click("Add customer");await fill({name:"Synthetic customer ".repeat(5).trim(),phone:"9000000000"});await click("Save customer");
 await fill({pickup:"North Market",drop:"South Depot",goods:"Goods",loadedKm:30,additionalKm:30,schedule:"2026-12-20T11:00"});await click("Save and get quote");
 await check("document.body.textContent.includes('No completed trips match yet')","empty route history");
 await fill({hours:3,extra:100});await click("Calculate quote");
 await fill({offerPaise:1200});await click("Evaluate offer");
 await check("document.body.textContent.includes('11.67%')&&document.body.textContent.includes('₹140.00')","reference offer");
 await pageCapture("quote");
 await capture("assistant-offer-desktop","Is the customer's offer enough?",1280);
 await capture("assistant-offer-mobile","Is the customer's offer enough?",390);
 await fill({bAdditionalKm:0});await click("Compare scenarios");
 await check("document.querySelector('.scenario-results')?.textContent.includes('₹730.00')","comparison cost");
 for(const w of widths)await size(w);
 await capture("assistant-scenarios-desktop","Compare travel scenarios",1280);
 await capture("assistant-scenarios-mobile","Compare travel scenarios",390);
 await click("Select B and save quote");
 await check("document.querySelector('h1')?.textContent.includes('North')","scenario saved");
 const selectedTrip=await db.collection("trips").findOne({});
 assert.equal(selectedTrip.additionalKm,0);assert.equal(selectedTrip.quoteSnapshot.breakdown.costPaise,73000);
 await go("/trips/"+selectedTrip._id+"/quote");await fill({hours:3,extra:100});await click("Calculate quote");
 await fill({bAdditionalKm:30});await click("Compare scenarios");await click("Select B and save quote");
 const restoredTrip=await db.collection("trips").findOne({_id:selectedTrip._id});
 assert.equal(restoredTrip.additionalKm,30);assert.equal(restoredTrip.quoteSnapshot.breakdown.costPaise,106000);
 // Repeat the original quotation save as a regression check.
 await go("/trips/"+selectedTrip._id+"/quote");await fill({hours:3,extra:100});await click("Calculate quote");await click("Save quote to enquiry");
 if(process.env.BATCH9){
   await click("Preview sharing message");await check("document.querySelector('.sharing-preview textarea')?.value.includes('₹1,500.00')","persisted quote preview");
   const shared=await run("document.querySelector('.sharing-preview textarea').value");
   for(const forbidden of ["₹1,060","₹1,325","margin","buffer"])assert.ok(!shared.includes(forbidden));
   const sharingHref=await run("document.querySelector('.sharing-preview a').href");assert.equal(new URL(sharingHref).searchParams.get("text"),shared);
   await send("Browser.grantPermissions",{origin:"http://localhost:5173",permissions:["clipboardReadWrite","clipboardSanitizedWrite"]});
   await click("Copy quotation");await check("document.body.textContent.includes('Quotation copied.')","clipboard success");
   const copied=await send("Runtime.evaluate",{expression:"navigator.clipboard.readText()",awaitPromise:true,returnByValue:true});assert.equal(copied.result.value,shared);
   await capture("sharing-preview","Share quotation",1280);await pageCapture("sharing-trip");
   // Clipboard failure must preserve a selectable manual-copy fallback.
   await run("const originalWrite=navigator.clipboard.writeText.bind(navigator.clipboard);navigator.clipboard.writeText=async()=>{throw Error('Denied')}");
   await click("Copy quotation");await check("document.body.textContent.includes('Automatic copy is unavailable')","manual copy fallback");
   assert.equal(await run("document.activeElement.tagName"),"TEXTAREA");await run("navigator.clipboard.writeText=originalWrite");
   await run("window.sharingReloadMarker=true");await send("Page.reload");
   await check("window.sharingReloadMarker===undefined&&document.readyState==='complete'","sharing reload finished");
   await click("Preview sharing message");await check("document.querySelector('.sharing-preview textarea')?.value.includes('₹1,500.00')","persisted preview after refresh");
 }
 await run("const nativeConfirm=window.confirm;window.confirm=message=>{window.confirmationMessage=message;return false}");
 await fill({agreed:1000});await click("Confirm trip");
 assert.equal(await run("document.querySelector('.badge').textContent"),"enquiry");
 assert.match(await run("window.confirmationMessage"),/below break-even/);
 await run("window.confirm=nativeConfirm");
 await fill({agreed:2400});await click("Confirm trip");const tripRoute=await run("location.hash.slice(1)");
 if(process.env.BATCH9){
   await click("Preview sharing message");await check("document.querySelector('.sharing-preview textarea')?.value.includes('Agreed fare: ₹2,400.00')","agreed fare sharing");
   await capture("sharing-agreed","Share quotation",390);
 }
 const pay=async amount=>{await fill({amount});await click("Record payment")};
 await run("window.storageSet=Storage.prototype.setItem;Storage.prototype.setItem=function(){throw Error('Unavailable')}");
 await pay(500);await check("document.body.textContent.includes('Payment was not submitted')","storage denial blocks payment");
 assert.equal((await db.collection('trips').findOne({_id:selectedTrip._id})).payments.length,0);
 await run("Storage.prototype.setItem=window.storageSet;window.nativeFetch=window.fetch;window.fetch=async(...args)=>args[0].endsWith('/payments')&&args[1]?.method==='POST'?new Response('{}',{status:503,headers:{'Content-Type':'application/json'}}):window.nativeFetch(...args)");
 await pay(500);await check("Array.from(document.querySelectorAll('button')).some(b=>b.textContent==='Retry same receipt')&&!document.querySelector('fieldset[disabled]')","5xx retry available");
 await run("window.fetch=async(...args)=>{const res=await window.nativeFetch(...args);if(args[0].endsWith('/payments')&&args[1]?.method==='POST'&&res.ok){window.fetch=window.nativeFetch;throw TypeError('Interrupted')}return res}");
 await check("document.querySelector('fieldset legend')?.textContent==='Payment receipt details'","payment fieldset legend");
 await click("Retry same receipt");await check("!document.querySelector('fieldset[disabled]')&&Array.from(document.querySelectorAll('button')).some(b=>b.textContent==='Retry same receipt')","same-key retry remains available");
 await click("Retry same receipt");await check("document.body.textContent.includes('Payment recorded.')","same-key retry succeeds");
 await click("Start trip");
 async function expense(amount,cat){await click("Add expense");await fill({expenseAmount:amount,category:cat});await click("Save expense")}
 await expense(600,"fuel");await expense(150,"toll");await expense(100,"loading");await click("Complete trip");
 await run("window.reloadFetch=window.fetch;window.fetch=async(...args)=>{const res=await window.reloadFetch(...args);if(args[0].endsWith('/payments')&&args[1]?.method==='POST'&&res.ok){window.fetch=window.reloadFetch;throw TypeError('Interrupted')}return res}");
 await pay(1000);await check("document.querySelector('button.primary')?.textContent==='Retry same receipt'","refresh recovery pending");
 await run("window.paymentReloadMarker=true");await send("Page.reload");await check("window.paymentReloadMarker===undefined&&document.readyState==='complete'","payment reload finished");
 await click("Acknowledge receipt");
 const recovered=await db.collection('trips').findOne({_id:selectedTrip._id});assert.equal(recovered.payments.length,2);assert.equal(recovered.paidPaise,150000);
 await check("document.querySelector('[aria-label=\"Trip performance\"]')?.textContent.includes('₹1,550.00')","recorded expense surplus");
 await capture("assistant-performance-desktop","Trip performance",1280);
 await capture("assistant-performance-mobile","Trip performance",390);
 await pageCapture("completed-trip");
 await go("/pricing");
 await fill({pickupArea:restoredTrip.pickup.area,dropArea:restoredTrip.drop.area});
 await click("Find route history");await check("document.body.textContent.includes('Small sample')","route small sample");
 await capture("assistant-history-desktop","Your route pricing history",1280);
 await capture("assistant-history-mobile","Your route pricing history",390);
 await run("const historyFetch=window.fetch;window.fetch=(path,options)=>path.includes('/pricing/history')?Promise.reject(TypeError('Interrupted')):historyFetch(path,options)");
 await click("Refresh history");await check("!!document.querySelector('[role=alert]')","history network error");
 await run("window.fetch=historyFetch");await click("Retry");await check("document.body.textContent.includes('Small sample')","history retry");
 await fill({loadedKm:30,additionalKm:30,hours:3,extra:100});await click("Calculate quote");
 await run("const offerFetch=window.fetch;window.fetch=(path,options)=>path.includes('/pricing/evaluate')?Promise.reject(TypeError('Interrupted')):offerFetch(path,options)");
 await fill({offerPaise:1200});await click("Evaluate offer");await check("!!document.querySelector('[role=alert]')","offer network error");
 assert.equal(await run(el("offerPaise")+".value"),"1200");
 await run("window.fetch=offerFetch");await click("Evaluate offer");await check("document.body.textContent.includes('11.67%')","offer retry");
 await fill({offerPaise:1000000});await click("Evaluate offer");
 await check("document.body.textContent.includes('10,00,000')","large currency");for(const w of widths)await size(w);
 // An input change must invalidate the evaluation and comparison, including in-flight results.
 await run("(()=>{const el=document.getElementsByName('loadedKm')[0];Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,'31');el.dispatchEvent(new Event('input',{bubbles:true}))})()");
 await check("!document.querySelector('[aria-label=\"Counteroffer evaluator\"]')","stale results hidden");
 async function values(path,expected){await go(path);await check("!!document.querySelector('.metrics dd')","totals");const actual=await run("Array.from(document.querySelectorAll('.metrics dd'),n=>Number(n.textContent.replace(/[^0-9.-]/g,'')))");assert.deepEqual(actual,expected);for(const w of widths)await size(w)}
 await values("/dashboard",[2400,1500,850,1550,650,1]);await values("/reports",[2400,1500,850,1550,650,1]);
 const month=await run("document.querySelector('input[type=month]').value");
 async function changeMonth(value){await run("(()=>{const el=document.querySelector('input[type=month]');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,"+JSON.stringify(value)+");el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))})()");await wait(250)}
 await changeMonth("2024-02");await check("document.querySelectorAll('tbody tr').length===29","February");await changeMonth(month);
 await go("/payments");await check("document.querySelector('details.card summary')?.textContent.includes('900')","partial dues");
 await go(tripRoute);await pay(900);await values("/dashboard",[2400,2400,850,1550,1550,1]);
 await go("/expenses");await click("Edit expense");await field("expenseAmount");const original=Number(await run(el("expenseAmount")+".value"));await fill({expenseAmount:original+10});await click("Save expense");await values("/reports",[2400,2400,860,1540,1540,1]);
 await go("/expenses");await run("const defaultConfirm=window.confirm;window.confirm=()=>true");await click("Delete expense");
 const rows=await db.collection("expenses").find().toArray(),total=rows.reduce((s,e)=>s+e.amountPaise,0)/100;
 assert.equal(rows.length,2);assert.equal(total,850-original);await values("/dashboard",[2400,2400,total,2400-total,2400-total,1]);await values("/reports",[2400,2400,total,2400-total,2400-total,1]);
 const customer=await db.collection("customers").findOne({});
 for(const path of ["/dashboard","/reports","/customers","/customers/new","/customers/"+customer._id,"/trips","/trips/new",tripRoute,"/pricing","/vehicle","/payments","/expenses","/expenses/new","/missing"]){
   await go(path);for(const width of widths)await size(width);
   await pageCapture(path===tripRoute?"trip-detail":path.includes(customer._id)?"customer-detail":path.slice(1).replaceAll("/","-"));
   if(process.env.BATCH8_PHASE==="after"){
     await run("document.querySelectorAll('main details').forEach(el=>el.open=true)");
     for(const width of widths)await size(width);
     const unlabeled=await run("Array.from(document.querySelectorAll('main input,main select')).filter(el=>!el.labels?.length&&!el.getAttribute('aria-label')).map(el=>el.name)");assert.deepEqual(unlabeled,[],path+" labels");
     const short=await run("Array.from(document.querySelectorAll('button,a,input,select,summary')).filter(el=>el.getClientRects().length&&el.getBoundingClientRect().height<43.5).map(el=>el.textContent)");assert.deepEqual(short,[],path+" touch targets");
     await size(320);await run("document.documentElement.style.fontSize='200%'");
     assert.equal(await run("document.documentElement.scrollWidth"),320,path+" text zoom");
     await run("document.documentElement.style.fontSize=''");
   }
 }
 if(process.env.BATCH8_PHASE==="after"){
   await send("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"reduce"}]});
   assert.equal(await run("matchMedia('(prefers-reduced-motion: reduce)').matches"),true);
   await go("/trips");await size(320);
   await run("document.querySelector('.trip-table td a').textContent='Very long pickup area '.repeat(8)+' → '+'Very long destination '.repeat(8)");
   assert.equal(await run("document.documentElement.scrollWidth"),320,"long route");
   // Chrome's real default browser zoom in this disposable profile, not CSS scaling.
   await size(1280);const appSession=sessionId;
   const settingsTarget=await send("Target.createTarget",{url:"chrome://settings/appearance"});
   sessionId=(await send("Target.attachToTarget",{targetId:settingsTarget.targetId,flatten:true})).sessionId;
   await check("typeof chrome.settingsPrivate?.setDefaultZoom==='function'","Chrome zoom API");
   await send("Runtime.evaluate",{expression:"new Promise(resolve=>chrome.settingsPrivate.setDefaultZoom(2,resolve))",awaitPromise:true});
   sessionId=appSession;await go("/dashboard");await wait(250);
   const zoomWidth=await run("innerWidth");assert.equal(zoomWidth,640,"actual 200% browser zoom");
   for(const p of ["/dashboard","/trips/new","/pricing","/reports","/payments","/expenses/new"]){await go(p);assert.equal(await run("document.documentElement.scrollWidth"),zoomWidth,p+" browser zoom")}
   sessionId=(await send("Target.attachToTarget",{targetId:settingsTarget.targetId,flatten:true})).sessionId;
   await send("Runtime.evaluate",{expression:"new Promise(resolve=>chrome.settingsPrivate.setDefaultZoom(1,resolve))",awaitPromise:true});
   sessionId=appSession;await send("Target.closeTarget",{targetId:settingsTarget.targetId});
   console.log("PASS expanded sections, labels, 44px targets, long routes, 200% text and real browser zoom, reduced-motion emulation");
 }
 await go("/dashboard");await size(320);await run("document.querySelector('.metrics dd').textContent='₹99,99,99,999.99';document.documentElement.style.fontSize='200%'");
 assert.equal(await run("document.documentElement.scrollWidth"),320);
 await run("document.documentElement.style.fontSize=''");
 await run("const realFetch=window.fetch;window.fetch=(path,options)=>path.includes('/reports/monthly')?Promise.resolve(new Response(JSON.stringify({error:{message:'Temporarily unavailable'}}),{status:503})):realFetch(path,options)");
 await go("/reports");await check("!!document.querySelector('[role=alert]')&&!document.querySelector('.metrics')","report error");
 await run("window.fetch=realFetch");await click("Retry");await check("!!document.querySelector('.metrics')","retry");
 await go("/customers/new");await fill({name:"Unsaved draft"});
 if(process.env.BATCH8_PHASE==="after"){
   await fill({phone:"123"});await click("Save customer");
   await check("document.getElementsByName('phone')[0].getAttribute('aria-invalid')==='true'","inline server validation");
   assert.ok(await run("document.getElementById(document.getElementsByName('phone')[0].getAttribute('aria-describedby')).textContent.length>0"));
   assert.equal(await run(el("name")+".value"),"Unsaved draft");
   await run("const draftFetch=window.fetch;window.draftRequests=0;window.fetch=(path,options)=>path==='/api/customers'&&options?.method==='POST'?(window.draftRequests++,new Promise(resolve=>setTimeout(()=>resolve(new Response(JSON.stringify({error:{message:'Try again'}}),{status:503})),500))):draftFetch(path,options)");
   await run("const form=document.getElementsByName('phone')[0].form;form.requestSubmit();form.requestSubmit()");await wait(650);
   assert.equal(await run("window.draftRequests"),1);assert.equal(await run(el("name")+".value"),"Unsaved draft");
   await run("window.fetch=draftFetch");
 }
 await run("document.dispatchEvent(new Event('visibilitychange'))");await wait(300);assert.equal(await run(el("name")+".value"),"Unsaved draft");
 await go("/payments");await check("document.body.textContent.includes('No outstanding')","dues after final receipt");
 await size(360);await run("document.querySelector('.mobile-nav summary').focus()");
 await send("Input.dispatchKeyEvent",{type:"keyDown",key:"Enter",code:"Enter",text:"\r",windowsVirtualKeyCode:13});await send("Input.dispatchKeyEvent",{type:"keyUp",key:"Enter",code:"Enter",windowsVirtualKeyCode:13});
 await check("document.querySelector('.mobile-nav details').open","keyboard menu opens");
 await send("Input.dispatchKeyEvent",{type:"keyDown",key:"Tab",windowsVirtualKeyCode:9});
 assert.ok(await run("document.activeElement.matches('.mobile-nav a:focus-visible')"));
 await size(1280);await click("Sign out");await fill({email:"m10@example.org",password});await click("Sign in");
 await values("/dashboard",[2400,2400,total,2400-total,2400-total,1]);
 await go("/trips/new");
 await check("document.querySelector('select')?.options.length>1","customer selection");
 await run("const picker=document.querySelector('select');picker.selectedIndex=1;picker.dispatchEvent(new Event('change',{bubbles:true}))");
 await fill({pickup:"East",drop:"West",goods:"Goods",loadedKm:20,additionalKm:0,schedule:"2026-12-27T10:00"});await click("Save enquiry");
 if(process.env.BATCH8_PHASE==="after"){
   await send("Page.enable");await run("window.confirm=defaultConfirm");
   const cancel="Array.from(document.querySelectorAll('button')).find(b=>b.textContent==='Cancel trip')";
   await check("!!"+cancel,"cancel action");await run(cancel+".focus()");
   const dialog=run(cancel+".click()");await wait(250);await send("Page.handleJavaScriptDialog",{accept:false});await dialog;
   assert.equal(await run("document.querySelector('.badge').textContent"),"enquiry");
   assert.equal(await run("document.activeElement.textContent"),"Cancel trip");
   await run("window.confirm=()=>true");console.log("PASS native confirmation dismissal restores action focus and leaves trip unchanged");
 }
 await click("Cancel trip");
 await check("document.querySelector('.badge')?.textContent==='cancelled'","cancelled");
 await click("Sign out");await go("/register");await fill({name:"Second Driver",email:"second@example.org",password});await click("Create account");await check("!!document.querySelector('.success')","second registration");await fill({email:"second@example.org",password});await click("Sign in");
 await values("/dashboard",[0,0,0,0,0,0]);await go(tripRoute);await check("document.body.textContent.includes('Record not found')","foreign trip");
 console.log("PASS assistant offer, scenarios and explicit selection, route history/retry, performance, large currency, stale results; original quote/payment recovery, draft retention, cancellation, two owners, keyboard More menu, eight widths; eight assistant screenshots");
}finally{chrome?.kill();await vite?.close();if(server?.listening)await new Promise(r=>server.close(r));await cleanup?.()}
