import { invalid } from "./validate.js";
export function string(value,key,max,min=0) {
  if(typeof value!=="string" || value.trim().length<min || value.trim().length>max) invalid({[key]:"Check the length and value."});
  return value.trim();
}
export function number(value,key,max,min=0,integer=false) {
  if(!Number.isFinite(value)||value<min||value>max||(integer&&!Number.isSafeInteger(value))) invalid({[key]:"Enter a valid number within the allowed range."});
  return value;
}
export function listing(query) {
  function positive(key,fallback,max) {
    if(query[key]===undefined)return fallback;
    if(typeof query[key]!=="string" || !/^[1-9]\d*$/.test(query[key]) || Number(query[key])>max)invalid({[key]:"Invalid page or limit."});
    return Number(query[key]);
  }
  const search=string(query.search??"","search",100);
  const regex=new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"),"i");
  return { regex,page:positive("page",1,1e6),limit:positive("limit",20,100) };
}

export function date(value,key){
 if(typeof value!=="string"||!/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d{1,3})?)?(Z|[+-]\d\d:\d\d)$/.test(value)||!Number.isFinite(Date.parse(value))||
 new Date(value.slice(0,10)+"T00:00Z").toISOString().slice(0,10)!==value.slice(0,10))invalid({[key]:"Enter a valid date and time with an offset."});
 return new Date(value);
}
