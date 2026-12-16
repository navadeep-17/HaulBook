export function sessions(db) {
  const collection = db.collection("sessions");
  return {
    create: record => collection.insertOne(record),
    active: tokenHash => collection.findOne({ tokenHash, expiresAt: { $gt: new Date() } }),
    revoke: tokenHash => collection.deleteOne({ tokenHash }),
  };
}
