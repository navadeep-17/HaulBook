export const historyLimit = 100;
export function routeHistoryRecords(db, userId, routeKey, loadCategory) {
  return db.collection("trips").find({
    userId, routeKey, loadCategory, status: "completed",
    agreedPaise: { $type: "number", $gt: 0, $lte: 100000000 },
    $expr: { $eq: ["$agreedPaise", { $trunc: { $convert: { input: "$agreedPaise", to: "double", onError: null, onNull: null } } }] },
    completedAt: { $type: "date" },
  }, { projection: { agreedPaise: 1, completedAt: 1 } })
    .sort({ completedAt: -1, _id: 1 }).limit(historyLimit + 1).maxTimeMS(3000).toArray();
}
