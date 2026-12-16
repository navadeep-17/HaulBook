export async function enquiry(call){
 const customer=await call("customers","POST",{name:"Example",phone:"9000000000"});
 const body={customerId:customer.data._id,pickup:{area:"North"},drop:{area:"South"},scheduledAt:"2026-12-20T12:00:00+05:30",goods:"Goods",loadCategory:"retail",loadedKm:30,additionalKm:30};
 const trip=await call("trips","POST",body);
 return {body,path:"trips/"+trip.data._id};
}
