import { limits,allowFields,invalid } from "../utils/validate.js";
import { string,listing } from "../utils/operations.js";
import { found,id,scoped } from "../repositories/operations.js";
export function customerService(db,owner) {
  const records=scoped(db,"customers",owner);
  function fields(body,create) {
    allowFields(body,["name","phone","notes"]);
    const data={};
    if(create || "name" in body)data.name=string(body.name,"name",limits.customerName,1);
    if(create || "phone" in body){
      data.phone=string(body.phone,"phone",30,1);
      const phone=data.phone.replace(/[ ()-]/g,"");
      if(!/^(?:\+91)?[6-9]\d{9}$/.test(phone))invalid({phone:"Enter a 10-digit Indian mobile number."});
      data.phoneNormalized="+91"+phone.slice(-10);
    }
    if("notes" in body)data.notes=string(body.notes,"notes",limits.notes);
    return data;
  }
  return {
    add:b=>records.add(fields(b,true)),
    edit:async(key,b)=>found(await records.update({_id:id(key)},fields(b,false))),
    async detail(key){
      const customer=found(await records.one({_id:id(key)}));
      const [summary]=await db.collection("trips").aggregate([
        {$match:{userId:owner,customerId:customer._id}},
        {$group:{_id:null,tripCount:{$sum:1}, collectionsPaise:{$sum:"$paidPaise"},
          duesPaise:{$sum:{$cond:[{$eq:["$status","completed"]},{$subtract:["$agreedPaise","$paidPaise"]},0]}},
          revenuePaise:{$sum:{$cond:[{$eq:["$status","completed"]},"$agreedPaise",0]}}}}
      ]).toArray();
      return {...customer,collectionsPaise:summary?.collectionsPaise??0,duesPaise:summary?.duesPaise??0,tripCount:summary?.tripCount??0,revenuePaise:summary?.revenuePaise??0};
    },
    list(q){
      allowFields(q,["page","limit","search"]);
      const {regex,page,limit}=listing(q);
      return records.list({$or:[{name:regex},{phoneNormalized:regex},{phone:regex}]},{name:1},page,limit);
    }
  };
}
