import test from "node:test";
import assert from "node:assert/strict";
import {sharingMessage,whatsappNumber,formatFare} from "../../src/services/quotation-sharing.js";
const trip={status:"enquiry",pickup:{area:"North & Co"},drop:{area:"South #1"},goods:"Boxes + chairs 🪑",scheduledAt:"2026-12-20T05:30:00Z",quoteSnapshot:{breakdown:{openingPaise:150000,costPaise:106000,targetPaise:132500},settings:{marginBps:2000}},_id:"private-id",notes:"SECRET",payments:[{requestKey:"secret-key"}]};
const customer={name:"A & B\nFurniture",phoneNormalized:"+919000000000"};
test("share uses saved quotation and a strict public message, correctly URL encoded",()=>{
 const s=sharingMessage(trip,customer,"Driver <One>");
 assert.equal(s.amountPaise,150000);assert.equal(s.amountLabel,"Estimated quotation");
 assert.equal(new URL(s.whatsappUrl).searchParams.get("text"),s.message);
 assert.match(s.message,/Customer: A & B Furniture/);assert.match(s.message,/Boxes \+ chairs 🪑/);
 assert.match(s.message,/11:00/);assert.match(s.message,/IST/);
 for(const secret of ["1,060","1,325","margin","buffer","private-id","SECRET","secret-key"])assert.ok(!s.message.includes(secret));
 assert.equal(new URL(s.whatsappUrl).pathname,"/919000000000");
});
test("actual quoted fare wins in enquiry; confirmed and completed use agreed fare",()=>{
 assert.equal(sharingMessage({...trip,quotedPaise:170000},customer,"Driver").amountPaise,170000);
 for(const status of ["confirmed","in_progress","completed"]){
  const s=sharingMessage({...trip,status,quotedPaise:170000,agreedPaise:240000},customer,"Driver");
  assert.equal(s.amountPaise,240000);assert.equal(s.amountLabel,"Agreed fare");
  assert.ok(!s.message.includes("1,700"));assert.match(s.message,/not an earlier estimate/);
 }
});
test("missing, zero, unsafe or cancelled quote cannot generate a sharing message",()=>{
 for(const t of [{...trip,quoteSnapshot:null},{...trip,status:"cancelled"},{...trip,status:"confirmed",agreedPaise:0},{...trip,status:"confirmed",agreedPaise:1.5},{...trip,status:"confirmed",agreedPaise:Number.MAX_SAFE_INTEGER+1}])assert.throws(()=>sharingMessage(t,customer,"Driver"));
});
test("international phone formats require explicit prefix and reject malformed recipients",()=>{
 for(const [raw,result] of [["+91 (90000) 00000","919000000000"],["0044 7700 900123","447700900123"],["+1-202-555-0123","12025550123"]])assert.equal(whatsappNumber(raw),result);
 for(const raw of [undefined,null,"9000000000","+0123456789","+12","+1234567890123456","+91<script>","https://evil.example","+919000000000?text=x","+919000000000 ext 1"]){
  assert.equal(whatsappNumber(raw),null);
  assert.equal(new URL(sharingMessage(trip,{...customer,phoneNormalized:raw,phone:raw},"Driver").whatsappUrl).pathname,"/");
 }
});
test("customer currency uses integer paise including large and fractional INR",()=>{
 assert.equal(formatFare(1),"₹0.01");assert.equal(formatFare(240000),"₹2,400.00");assert.equal(formatFare(100000000),"₹10,00,000.00");
});
