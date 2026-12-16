import { allowFields,invalid } from "../utils/validate.js";
import { number } from "../utils/operations.js";
export const rates=["dieselPaisePerL","wearPaisePerKm","timePaisePerHour","fixedPaise"];
export function pricingSettings(p){
 allowFields(p,["mileageKmpl",...rates,"marginBps","bufferBps"]);
 number(p.mileageKmpl,"mileageKmpl",100,Number.MIN_VALUE);
 for(const key of rates)number(p[key],key,100000000,0,true);
 number(p.marginBps,"marginBps",9999,0,true);
 number(p.bufferBps,"bufferBps",10000,0,true);
 return p;
}
export function calculateQuote(settings,input){
 const p=pricingSettings(settings);
 allowFields(input,["loadedKm","additionalKm","hours","extraPaise"]);
 for(const key of ["loadedKm","additionalKm"])number(input[key],key,10000);
 number(input.hours,"hours",720);number(input.extraPaise,"extraPaise",100000000,0,true);
 const totalKm=input.loadedKm+input.additionalKm;
 const fuelPaise=Math.round(totalKm/p.mileageKmpl*p.dieselPaisePerL);
 const wearPaise=Math.round(totalKm*p.wearPaisePerKm);
 const timePaise=Math.round(input.hours*p.timePaisePerHour);
 const {fixedPaise}=p,{extraPaise}=input;
 const costPaise=fuelPaise+wearPaise+timePaise+fixedPaise+extraPaise;
 if(!Number.isSafeInteger(costPaise))invalid({mileageKmpl:"Quotation exceeds supported range."});
 const ceil=(a,b)=>(a+b-1n)/b;
 const target=ceil(BigInt(costPaise)*10000n,BigInt(10000-p.marginBps));
 const opening=ceil(target*BigInt(10000+p.bufferBps),50000000n)*5000n;
 if(opening>BigInt(Number.MAX_SAFE_INTEGER))invalid({marginBps:"Quotation exceeds supported range."});
 return {totalKm,fuelPaise,wearPaise,timePaise,fixedPaise,extraPaise,costPaise,targetPaise:Number(target),openingPaise:Number(opening)};
}
