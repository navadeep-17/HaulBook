import { MongoClient, ObjectId } from "mongodb";
import { hashPassword } from "../src/utils/password.js";
import { initializeIndexes } from "../src/config/indexes.js";
import {demoTarget} from "../src/utils/demo-safety.js";
import {randomUUID} from "node:crypto";

const {databaseName,uri}=demoTarget(process.env);

const reset = process.argv.includes("--reset");
const client = new MongoClient(uri);
const now = new Date("2026-12-17T09:00:00+05:30");
const date = value => new Date(value);

try {
  await client.connect();
  const db = client.db(databaseName);
  if (reset) await db.dropDatabase();
  await initializeIndexes(db);

  const existing = await db.collection("users").findOne({ email: "demo.driver@example.org" });
  if (existing) throw new Error("Demo account already exists. Re-run with --reset to recreate haulbook_demo.");

  const userId = new ObjectId();
  const { passwordHash, passwordSalt } = await hashPassword("HaulBook-Demo-2026!");
  await db.collection("users").insertOne({ _id:userId, name:"Demo Driver", email:"demo.driver@example.org",
    passwordHash, passwordSalt, createdAt:now, updatedAt:now });
  const customerA = new ObjectId();
  const customerB = new ObjectId();
  await db.collection("customers").insertMany([
    {_id:customerA,userId,name:"Sunrise Furniture",phone:"9000000001",phoneNormalized:"+919000000001",notes:"Synthetic demo customer",createdAt:now,updatedAt:now},
    {_id:customerB,userId,name:"Metro Traders",phone:"9000000002",phoneNormalized:"+919000000002",notes:"Synthetic demo customer",createdAt:now,updatedAt:now},
  ]);
  await db.collection("vehicles").insertOne({_id:new ObjectId(),userId,model:"Demo Dost",registration:"DEMO-01",version:0,
    pricing:{mileageKmpl:12,dieselPaisePerL:9600,wearPaisePerKm:300,timePaisePerHour:10000,fixedPaise:0,marginBps:2000,bufferBps:1000},createdAt:now,updatedAt:now});

  const receipt = (amountPaise, paidAt) => ({id:new ObjectId(),requestKey:randomUUID(),amountPaise,mode:"upi",paidAt,createdAt:paidAt});
  const base = (customerId,pickup,drop,scheduledAt,status="enquiry") => ({_id:new ObjectId(),userId,customerId,
    pickup:{area:pickup,address:"Synthetic address",mapLink:""},drop:{area:drop,address:"Synthetic address",mapLink:""},
    routeKey:JSON.stringify([pickup.toLowerCase(),drop.toLowerCase()]),loadCategory:"retail",goods:"Synthetic goods",notes:"Demo record",
    loadedKm:30,additionalKm:30,scheduledAt,status,quotedPaise:240000,agreedPaise:240000,quoteSnapshot:null,payments:[],paidPaise:0,version:0,createdAt:now,updatedAt:now});
  const completedPartial=base(customerA,"Banjara Hills","Madhapur",date("2026-12-10T05:30:00Z"),"completed");
  completedPartial.completedAt=date("2026-12-11T06:30:00Z");
  completedPartial.payments=[receipt(150000,date("2026-12-12T05:30:00Z"))];
  completedPartial.paidPaise=150000;
  const completedFull=base(customerB,"Madhapur","Banjara Hills",date("2026-12-06T04:30:00Z"),"completed");
  completedFull.completedAt=date("2026-12-07T06:30:00Z");
  completedFull.payments=[receipt(240000,date("2026-12-08T05:30:00Z"))];
  completedFull.paidPaise=240000;
  const confirmed=base(customerA,"Secunderabad","Gachibowli",date("2026-12-20T06:30:00Z"),"confirmed");
  const active=base(customerB,"Kukatpally","Ameerpet",date("2026-12-18T05:30:00Z"),"in_progress");
  const cancelled=base(customerB,"Begumpet","Uppal",date("2026-12-05T05:30:00Z"),"cancelled");
  cancelled.cancelledAt=date("2026-12-05T04:30:00Z");cancelled.agreedPaise=null;cancelled.quotedPaise=null;
  await db.collection("trips").insertMany([completedPartial,completedFull,confirmed,active,cancelled]);
  await db.collection("expenses").insertMany([
    {_id:new ObjectId(),userId,tripId:completedPartial._id,category:"fuel",amountPaise:60000,expenseAt:date("2026-12-12T05:30:00Z"),note:"Synthetic fuel",createdAt:now,updatedAt:now},
    {_id:new ObjectId(),userId,tripId:completedPartial._id,category:"toll",amountPaise:15000,expenseAt:date("2026-12-12T06:30:00Z"),note:"Synthetic toll",createdAt:now,updatedAt:now},
    {_id:new ObjectId(),userId,tripId:null,category:"maintenance",amountPaise:25000,expenseAt:date("2026-12-13T05:30:00Z"),note:"General synthetic expense",createdAt:now,updatedAt:now},
  ]);
  console.log(JSON.stringify({database:databaseName,email:"demo.driver@example.org",password:"HaulBook-Demo-2026!",userId:userId.toHexString(),records:{customers:2,trips:5,expenses:3}},null,2));
} finally {
  await client.close();
}
