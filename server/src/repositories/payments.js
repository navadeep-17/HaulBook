export const payableStates = ["confirmed", "in_progress", "completed"];

export function appendPayment(db, identity, entry) {
  return db.collection("trips").findOneAndUpdate({
    ...identity,
    status: { $in: payableStates },
    "payments.requestKey": { $ne: entry.requestKey },
    $expr: { $and: [
      { $lte: [{ $add: ["$paidPaise", entry.amountPaise] }, "$agreedPaise"] },
      { $lt: [{ $size: "$payments" }, 1000] },
    ] },
  }, {
    $push: { payments: entry },
    $inc: { paidPaise: entry.amountPaise, version: 1 },
    $set: { updatedAt: entry.createdAt },
  }, { returnDocument: "after" });
}

export async function outstanding(db, userId, page, limit) {
  const [result] = await db.collection("trips").aggregate([
    { $match: { userId, status: "completed", $expr: { $lt: ["$paidPaise", "$agreedPaise"] } } },
    { $sort: { completedAt: 1, _id: 1 } },
    { $project: { customerId:1, "pickup.area":1, "drop.area":1, agreedPaise:1, paidPaise:1,
      balancePaise:{ $subtract:["$agreedPaise","$paidPaise"] } } },
    { $group: { _id:"$customerId", balancePaise:{ $sum:"$balancePaise" }, trips:{ $push:"$$ROOT" } } },
    { $sort: { balancePaise:-1, _id:1 } },
    { $facet: {
      totals:[{ $group:{ _id:null, total:{ $sum:1 }, totalPaise:{ $sum:"$balancePaise" } } }],
      groups:[{ $skip:(page-1)*limit },{ $limit:limit },
        { $lookup:{ from:"customers", localField:"_id", foreignField:"_id",
          pipeline:[{ $match:{ userId } },{ $project:{ name:1 } }], as:"customer" } },
        { $set:{ customer:{ $first:"$customer" } } }],
    } },
  ]).toArray();
  const totals = result.totals[0];
  return { data: result.groups, totalPaise: totals?.totalPaise ?? 0, meta:{ page,limit,total:totals?.total ?? 0 } };
}
