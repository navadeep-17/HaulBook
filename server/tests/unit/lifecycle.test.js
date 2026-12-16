import test from "node:test";
import assert from "node:assert/strict";
import {canTransition} from "../../src/services/trips.js";
test("only permitted transitions and payment-free cancellations",()=>{
 const allowed=["enquiry:confirmed","enquiry:cancelled","confirmed:in_progress","confirmed:cancelled","in_progress:completed"];
 for(const from of ["enquiry","confirmed","in_progress","completed","cancelled"])for(const to of ["enquiry","confirmed","in_progress","completed","cancelled"]){
 assert.equal(canTransition(from,to,0),allowed.includes(from+":"+to));if(to==="cancelled")assert.equal(canTransition(from,to,1),false);
 }
});
