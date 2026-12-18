import {MongoClient} from "mongodb";
import {setTimeout as wait} from "node:timers/promises";

if(process.env.NODE_ENV!=="test")throw Error("This readiness check requires NODE_ENV=test.");
const client=new MongoClient("mongodb://127.0.0.1:27017",{serverSelectionTimeoutMS:1000});
try{
  let ready=false;
  for(let attempt=0;attempt<20;attempt++){
    try{await client.db("admin").command({ping:1});ready=true;break}catch{await wait(500)}
  }
  if(!ready)throw Error("Isolated local test MongoDB did not become ready.");
  console.log("Local test MongoDB is ready; fixtures will create guarded random test databases.");
}finally{await client.close()}
