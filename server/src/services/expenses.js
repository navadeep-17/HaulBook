import {scoped,id,found} from "../repositories/operations.js";
import {payableStates} from "../repositories/payments.js";
import {allowFields,invalid,limits} from "../utils/validate.js";
import {number,date,string,listing} from "../utils/operations.js";

const categories=["fuel","toll","loading","parking","maintenance","insurance","other"];
function category(value){
  if(!categories.includes(value)) invalid({category:"Choose a supported expense category."});
  return value;
}
export function expenseService(db,userId){
  const expenses=scoped(db,"expenses",userId);
  const trips=scoped(db,"trips",userId);
  async function fields(body,previous){
    allowFields(body,["category","amountPaise","expenseAt","tripId","note"]);
    const result={};
    if(!previous || "category" in body) result.category=category(body.category);
    if(!previous || "expenseAt" in body) result.expenseAt=date(body.expenseAt,"expenseAt");
    if(!previous || "amountPaise" in body) result.amountPaise=number(body.amountPaise,"amountPaise",1e8,1,true);
    if("note" in body) result.note=string(body.note,"note",limits.notes);
    if(!previous || "tripId" in body){
      result.tripId=body.tripId==null?null:id(body.tripId);
      if(result.tripId && !result.tripId.equals(previous?.tripId)){
        const trip=found(await trips.one({_id:result.tripId}));
        if(!payableStates.includes(trip.status)) invalid({tripId:"Select a confirmed, active or completed trip."});
      }
    }
    return result;
  }
  return {
    async add(body){return expenses.add(await fields(body));},
    async edit(key,body){
      const identity={_id:id(key)};
      const previous=found(await expenses.one(identity));
      return found(await expenses.update(identity,await fields(body,previous)));
    },
    async remove(key){found((await expenses.remove({_id:id(key)})).deletedCount);},
    list(query){
      allowFields(query,["category","from","to","tripId","page","limit"]);
      const {page,limit}=listing(query),filter={};
      if(query.category!==undefined) filter.category=category(query.category);
      if(query.tripId!==undefined) filter.tripId=id(query.tripId);
      if(query.from!==undefined || query.to!==undefined){
        const range={};
        if(query.from!==undefined) range.$gte=date(query.from,"from");
        if(query.to!==undefined) range.$lt=date(query.to,"to");
        if(range.$gte>=range.$lt) invalid({to:"End must follow start."});
        filter.expenseAt=range;
      }
      return expenses.list(filter,{expenseAt:-1},page,limit);
    },
    async total(tripId){
      const [summary]=await db.collection("expenses").aggregate([
        {$match:{userId,tripId}},{$group:{_id:null,total:{$sum:"$amountPaise"}}}
      ]).toArray();
      return summary?.total??0;
    }
  };
}
