import test from "node:test";
import assert from "node:assert/strict";
import {listing} from "../../src/utils/operations.js";
test("paging accepts scalar decimal strings and refuses coerced arrays or objects",()=>{
 assert.equal(listing({page:"2"}).page,2);
 for(const key of ["page","limit"])for(const value of [["1"],{},1])assert.throws(()=>listing({[key]:value}));
});
