const day = field => ({ $dateToString: { date: field, format: "%Y-%m-%d", timezone: "Asia/Kolkata" } });
const daily = (date, amount) => [{ $group: { _id: day(date), amount: { $sum: amount }, count: { $sum: 1 } } }];
const routeFields = { "pickup.area": 1, "drop.area": 1 };

export async function monthlyRecords(db, userId, window, detailed) {
  const range = { $gte: window.start, $lt: window.end };
  const trips = db.collection("trips");
  const revenue = { days: daily("$completedAt", "$agreedPaise") };
  const expenses = { days: daily("$expenseAt", "$amountPaise") };
  if (detailed) {
    revenue.customers = [
      { $group: { _id: "$customerId", amount: { $sum: "$agreedPaise" } } },
      { $lookup: { from: "customers", localField: "_id", foreignField: "_id",
        pipeline: [{ $match: { userId } }, { $project: { name: 1 } }], as: "customer" } },
      { $set: { name: { $first: "$customer.name" } } },
      { $set: { sortName: { $toLower: "$name" } } },
      { $sort: { amount: -1, sortName: 1, _id: 1 } }, { $limit: 5 },
      { $project: { name: 1, amount: 1 } },
    ];
    revenue.routes = [
      { $group: { _id: "$routeKey", amount: { $sum: "$agreedPaise" } } },
      { $sort: { amount: -1, _id: 1 } }, { $limit: 5 },
    ];
    expenses.categories = [
      { $group: { _id: "$category", amount: { $sum: "$amountPaise" } } },
      { $sort: { amount: -1, _id: 1 } },
    ];
  }
  const [[completed], receipts, [outflows]] = await Promise.all([
    trips.aggregate([{ $match: { userId, status: "completed", completedAt: range } }, { $facet: revenue }]).toArray(),
    trips.aggregate([
      { $match: { userId, "payments.paidAt": range } }, { $unwind: "$payments" },
      { $match: { "payments.paidAt": range } }, ...daily("$payments.paidAt", "$payments.amountPaise"),
    ]).toArray(),
    db.collection("expenses").aggregate([{ $match: { userId, expenseAt: range } }, { $facet: expenses }]).toArray(),
  ]);
  return { completed, receipts, outflows };
}

export async function currentBusiness(db, userId, now) {
  const trips = db.collection("trips");
  const limit = 8;
  const recent = (collection, stages, fields) => collection.aggregate([
    { $match: { userId } }, ...stages, { $project: fields },
    { $sort: { at: -1, _id: 1 } }, { $limit: limit },
  ]).toArray();
  const [dues, upcoming, updates, payments, expenses, vehicle] = await Promise.all([
    trips.aggregate([{ $match: { userId, status: "completed", $expr: { $lt: ["$paidPaise", "$agreedPaise"] } } },
      { $group: { _id: null, amount: { $sum: { $subtract: ["$agreedPaise", "$paidPaise"] } } } }]).toArray(),
    trips.find({ userId, status: "confirmed", scheduledAt: { $gte: now } }, { projection: { ...routeFields, scheduledAt: 1 } })
      .sort({ scheduledAt: 1, _id: 1 }).limit(limit).toArray(),
    recent(trips, [], { ...routeFields, type: { $literal: "trip" }, at: "$updatedAt", tripId: "$_id", status: 1 }),
    recent(trips, [{ $unwind: "$payments" }], { _id: "$payments.id", type: { $literal: "payment" },
      at: "$payments.createdAt", amount: "$payments.amountPaise", tripId: "$_id" }),
    recent(db.collection("expenses"), [], { type: { $literal: "expense" }, at: "$updatedAt", amount: "$amountPaise", category: 1 }),
    db.collection("vehicles").findOne({ userId }, { projection: { _id: 1 } }),
  ]);
  const activity = [...updates, ...payments, ...expenses].sort((a,b) =>
    b.at-a.at || a.type.localeCompare(b.type) || String(a._id).localeCompare(String(b._id))).slice(0,limit);
  return { currentDuesPaise: dues[0]?.amount ?? 0, upcoming, activity, hasVehicle: !!vehicle };
}
