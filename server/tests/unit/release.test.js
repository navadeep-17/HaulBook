import test from "node:test";
import assert from "node:assert/strict";
import {readSettings} from "../../src/config/settings.js";
import {demoTarget} from "../../src/utils/demo-safety.js";
const production={NODE_ENV:"production",PORT:"12345",APP_ORIGIN:"https://haulbook.example",MONGODB_URI:"mongodb://127.0.0.1:27017",MONGODB_DB:"haulbook_prod"};
test("host port and explicit trusted proxy configuration, with safe defaults",()=>{
 assert.equal(readSettings(production).host,"0.0.0.0");assert.equal(readSettings(production).port,12345);
 assert.deepEqual(readSettings(production).trustProxy,[]);
 assert.deepEqual(readSettings({...production,TRUST_PROXY:"127.0.0.1,10.0.0.0/24,::1/128"}).trustProxy,["127.0.0.1","10.0.0.0/24","::1/128"]);
 for(const value of ["true","1","0.0.0.0/0","10.0.0.0/999","example.org","127.0.0.1/32/x"])assert.throws(()=>readSettings({...production,TRUST_PROXY:value}));
 assert.throws(()=>readSettings({...production,HOST:"example.org"}));
 for(const MONGODB_DB of ["haulbook_demo","haulbook_dev","haulbook_test"])assert.throws(()=>readSettings({...production,MONGODB_DB}));
});
test("demo reset refuses production, hosted URIs and every non-demo database",()=>{
 assert.deepEqual(demoTarget({}),{databaseName:"haulbook_demo",uri:"mongodb://127.0.0.1:27017"});
 assert.equal(demoTarget({MONGODB_URI:"mongodb://localhost:27018"}).databaseName,"haulbook_demo");
 for(const source of [{NODE_ENV:"production"},{DEMO_MONGODB_DB:"haulbook_prod"},{MONGODB_URI:"mongodb+srv://host.example"},{MONGODB_URI:"mongodb://127.0.0.1,host.example"},{MONGODB_URI:"mongodb://user:password@127.0.0.1"},{MONGODB_URI:"mongodb://127.0.0.1:65536"},{MONGODB_URI:"mongodb://127.0.0.1/haulbook_prod"}])assert.throws(()=>demoTarget(source));
});
