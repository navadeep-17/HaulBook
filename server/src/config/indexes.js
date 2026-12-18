export async function initializeIndexes(db) {
  await db.collection("users").createIndex(
    { email: 1 },
    { unique: true }
  );

  await db.collection("sessions").createIndexes([
    {
      key: { tokenHash: 1 },
      unique: true,
    },
    {
      key: { expiresAt: 1 },
      expireAfterSeconds: 0,
    },
  ]);

  await db.collection("vehicles").createIndex(
    { userId: 1 },
    { unique: true }
  );

  await db.collection("customers").createIndexes([
    {
      key: { userId: 1, phoneNormalized: 1 },
      unique: true,
    },
    {
      key: { userId: 1, name: 1 },
    },
  ]);

  await db.collection("trips").createIndexes([
    {
      key: { userId: 1, routeKey: 1, loadCategory: 1, status: 1, completedAt: -1, _id: 1 },
    },
    {
      key: { userId: 1, scheduledAt: -1 },
    },
    {
      key: { userId: 1, status: 1, scheduledAt: 1 },
    },
    {
      key: { userId: 1, customerId: 1, scheduledAt: -1 },
    },
    {
      key: { userId: 1, status: 1, completedAt: 1 },
    },
    {
      key: { userId: 1, "payments.paidAt": 1 },
    },
  ]);

  await db.collection("expenses").createIndexes([
    {
      key: { userId: 1, expenseAt: 1 },
    },
    {
      key: { userId: 1, tripId: 1 },
    },
  ]);

  console.log("Database indexes initialized");
}
