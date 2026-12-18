import { ObjectId } from "mongodb";
import { id, found } from "../repositories/operations.js";
import { appendPayment, payableStates } from "../repositories/payments.js";
import { number,date,string } from "../utils/operations.js";
import { allowFields,invalid } from "../utils/validate.js";
import { AppError } from "../utils/errors.js";

export function balances(trip) {
  const { agreedPaise=null, paidPaise } = trip;
  const balancePaise = agreedPaise === null ? null : agreedPaise-paidPaise;
  const paymentStatus = agreedPaise === null ? null : paidPaise===0 ? "unpaid" : balancePaise===0 ? "fully_paid" : "partially_paid";
  return { agreedPaise, paidPaise, balancePaise, paymentStatus };
}

export async function recordPayment(db,userId,key,requestKey,body) {
  allowFields(body,["amountPaise","mode","paidAt","reference","note"]);
  if(typeof requestKey!=="string" || !/^[\da-f]{8}-[\da-f]{4}-[1-8][\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i.test(requestKey)) invalid({requestKey:"Provide a UUID idempotency key."});
  const amountPaise=number(body.amountPaise,"amountPaise",1e8,1,true);
  const paidAt=date(body.paidAt,"paidAt");
  if(paidAt.getTime()>Date.now()) invalid({paidAt:"Receipt time cannot be in the future."});
  if(!["cash","upi","bank"].includes(body.mode)) invalid({mode:"Choose cash, UPI or bank transfer."});
  const entry={ id:new ObjectId(), requestKey:requestKey.toLowerCase(), amountPaise, paidAt, mode:body.mode, createdAt:new Date() };
  for(const [field,max] of [["reference",80],["note",500]]) {
    if(body[field]!==undefined) {
      const value=string(body[field],field,max);
      if(value) entry[field]=value;
    }
  }
  const identity={ _id:id(key), userId };
  const updated=await appendPayment(db,identity,entry);
  if(updated) return { status:201, data:{ payment:entry,...balances(updated) } };
  const trip=found(await db.collection("trips").findOne(identity));
  const previous=trip.payments.find(p=>p.requestKey===entry.requestKey);
  if(previous) {
    if(previous.paidAt.getTime()!==paidAt.getTime() || ["amountPaise","mode","reference","note"].some(k=>previous[k]!==entry[k]))
      throw new AppError(409,"IDEMPOTENCY_CONFLICT","This payment key already has a different receipt.");
    return { status:200,data:{ payment:previous,...balances(trip) } };
  }
  if(!payableStates.includes(trip.status)) throw new AppError(409,"INVALID_TRANSITION","This trip cannot receive payments.");
  if(trip.payments.length>=1000) throw new AppError(409,"PAYMENT_LIMIT","This trip has reached 1,000 receipts.");
  throw new AppError(409,"OVERPAYMENT","The payment exceeds the remaining balance.");
}
