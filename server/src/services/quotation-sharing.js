import {tripService} from "./trips.js";
import {scoped,found} from "../repositories/operations.js";
import {AppError} from "../utils/errors.js";

const clean = value => typeof value === "string" ? value.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g," ").replace(/\s+/g," ").trim() : "";
export function whatsappNumber(value) {
  if(typeof value!=="string" || value.length>40)return null;
  const normalized=value.replace(/[ ()-]/g,"").replace(/^00/,"+");
  // Require an explicit international prefix; never guess a foreign country code.
  return /^\+[1-9]\d{7,14}$/.test(normalized)?normalized.slice(1):null;
}
export const formatFare = amount => new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",minimumFractionDigits:2}).format(amount/100);
export function sharingMessage(trip,customer,driverName) {
  const agreed=["confirmed","in_progress","completed"].includes(trip.status);
  if(!agreed&&trip.status!=="enquiry")throw new AppError(409,"SHARING_UNAVAILABLE","Cancelled trips cannot be shared as quotations.");
  const actualQuote=Number.isSafeInteger(trip.quotedPaise)&&trip.quotedPaise>0;
  const amountPaise=agreed?trip.agreedPaise:actualQuote?trip.quotedPaise:trip.quoteSnapshot?.breakdown.openingPaise;
  if(!Number.isSafeInteger(amountPaise)||amountPaise<=0)throw new AppError(409,"QUOTE_REQUIRED","Save a positive quotation or record an actual quoted price before sharing.");
  const amountLabel=agreed?"Agreed fare":actualQuote?"Quoted fare":"Estimated quotation";
  const schedule=new Intl.DateTimeFormat("en-IN",{timeZone:"Asia/Kolkata",dateStyle:"medium",timeStyle:"short"}).format(new Date(trip.scheduledAt));
  const message=["HaulBook · Transport quotation",`Customer: ${clean(customer.name)}`,`Pickup: ${clean(trip.pickup.area)}`,
    `Drop: ${clean(trip.drop.area)}`,`Goods: ${clean(trip.goods)}`,`Scheduled: ${schedule} IST`,
    `${amountLabel}: ${formatFare(amountPaise)}`,agreed?"This is your agreed fare, not an earlier estimate.":"Please confirm the booking and fare with me.",
    `Driver: ${clean(driverName)}`].join("\n");
  const number=whatsappNumber(customer.phoneNormalized??customer.phone);
  return {message,amountPaise,amountLabel,hasRecipient:!!number,
    whatsappUrl:`https://wa.me/${number??""}?text=${encodeURIComponent(message)}`};
}
export async function quotationSharing(db,owner,key,driverName){
  const trip=await tripService(db,owner).detail(key);
  const customer=found(await scoped(db,"customers",owner).one({_id:trip.customerId}));
  return sharingMessage(trip,customer,driverName);
}
