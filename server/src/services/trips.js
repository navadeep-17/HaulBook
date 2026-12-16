import {scoped,id,found,conflict} from "../repositories/operations.js";
import {string,number,listing} from "../utils/operations.js";
import {limits,allowFields,invalid} from "../utils/validate.js";
const transitions={enquiry:["confirmed","cancelled"],confirmed:["in_progress","cancelled"],in_progress:["completed"],completed:[],cancelled:[]};
export function canTransition(from,to,paid){return transitions[from]?.includes(to)&&(to!=="cancelled"||paid===0)}
function date(value,key){
 if(typeof value!=="string"||!/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d{1,3})?)?(Z|[+-]\d\d:\d\d)$/.test(value)||!Number.isFinite(Date.parse(value))||
 new Date(value.slice(0,10)+"T00:00Z").toISOString().slice(0,10)!==value.slice(0,10))invalid({[key]:"Enter a valid date and time with an offset."});
 return new Date(value);
}
function endpoint(raw,key){
 allowFields(raw,["area","address","mapLink"]);
 const area=string(raw.area,key,limits.area,1),address=string(raw.address??"",key,limits.address),mapLink=string(raw.mapLink??"",key,limits.mapLink);
 if(mapLink&&(!URL.canParse(mapLink)||!["http:","https:"].includes(new URL(mapLink).protocol)))invalid({[key]:"Use an HTTP or HTTPS link."});
 return {area,address,mapLink};
}
export function tripService(db,owner){
 const records=scoped(db,"trips",owner),customers=scoped(db,"customers",owner);
 const detail=async key=>found(await records.one({_id:id(key)}));
 const allowed=["customerId","pickup","drop","scheduledAt","loadCategory","goods","loadedKm","additionalKm","notes","quotedPaise","agreedPaise"];
 async function fields(raw,old={}){
  const b={...old,...raw};
  const data={};
  if(raw.customerId!==undefined||!old.customerId){
   data.customerId=id(b.customerId);found(await customers.one({_id:data.customerId}));
  }
  data.pickup=endpoint(b.pickup,"pickup");data.drop=endpoint(b.drop,"drop");
  data.routeKey=JSON.stringify([data.pickup,data.drop].map(v=>v.area.toLowerCase().replace(/\s+/g," ")));
  data.scheduledAt=raw.scheduledAt!==undefined||!old.scheduledAt?date(raw.scheduledAt,"scheduledAt"):old.scheduledAt;
  data.goods=string(b.goods,"goods",limits.goods,1);data.notes=string(b.notes??"","notes",limits.notes);
  if(!["furniture","retail","construction","household","other"].includes(b.loadCategory))invalid({loadCategory:"Choose a load category."});
  data.loadCategory=b.loadCategory;
  for(const k of ["loadedKm","additionalKm"])data[k]=number(b[k],k,10000);
  for(const k of ["quotedPaise","agreedPaise"])if(k in raw)data[k]=number(raw[k],k,1e8,1,true);
  if(old.quoteSnapshot&&(old.loadedKm!==data.loadedKm||old.additionalKm!==data.additionalKm))data.quoteSnapshot=null;
  return data;
 }
 function version(v){return number(v,"version",Number.MAX_SAFE_INTEGER,0,true)}
 async function change(old,v,data,extra={}){
  return await records.update({_id:old._id,version:version(v),status:old.status,...extra},data,true)??conflict();
 }
 return {
 detail,change,
 async add(b){allowFields(b,allowed);return records.add({...await fields(b),status:"enquiry",payments:[],paidPaise:0,version:0})},
 async edit(key,b){
  const old=await detail(key);allowFields(b,[...allowed,"version"]);
  if(old.status==="enquiry")return change(old,b.version,await fields(b,old));
  if(!["confirmed","in_progress"].includes(old.status)||Object.keys(b).some(k=>!["version","notes"].includes(k)))conflict("INVALID_TRANSITION");
  return change(old,b.version,{notes:string(b.notes,"notes",limits.notes)});
 },
 async status(key,b){
  allowFields(b,["version","status","agreedPaise"]);const old=await detail(key);
  if(!canTransition(old.status,b.status,old.paidPaise))conflict("INVALID_TRANSITION");
  const data={status:b.status},guard={};
  if(b.status==="confirmed")data.agreedPaise=number(b.agreedPaise,"agreedPaise",1e8,1,true);
  else if("agreedPaise" in b)invalid({agreedPaise:"Price is locked."});
  if(b.status==="cancelled"){data.cancelledAt=new Date();guard.paidPaise=0;guard.payments={$size:0}}
  if(b.status==="completed")data.completedAt=new Date();
  return change(old,b.version,data,guard);
 },
 async remove(key,match){
  const old=await detail(key);
  if(!/^"(0|[1-9]\d*)"$/.test(match))invalid({version:"Supply a quoted If-Match version."});
  const result=await records.remove({_id:old._id,version:version(Number(match.slice(1,-1))),status:"enquiry",paidPaise:0,payments:{$size:0}});
  if(!result.deletedCount)conflict();
 },
 list(q){
  allowFields(q,["status","customerId","from","to","search","page","limit"]);
  const {regex,page,limit}=listing(q),filter={$or:[{"pickup.area":regex},{"drop.area":regex}]};
  if(q.status){if(!Object.hasOwn(transitions,q.status))invalid({status:"Invalid status."});filter.status=q.status}
  if(q.customerId)filter.customerId=id(q.customerId);
  if(q.from||q.to){
   const range={};if(q.from)range.$gte=date(q.from,"from");if(q.to)range.$lt=date(q.to,"to");
   if(range.$gte>=range.$lt)invalid({to:"End must follow start."});filter.scheduledAt=range;
  }
  return records.list(filter,{scheduledAt:-1},page,limit,{quoteSnapshot:0,payments:0});
 }
 };
}
