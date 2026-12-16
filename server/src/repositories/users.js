export function users(db) {
  const collection = db.collection("users");
  return {
    async create(record) {
      const { insertedId } = await collection.insertOne(record);
      return { ...record, _id: insertedId };
    },
    byEmail: email => collection.findOne({ email }),
    byId: _id => collection.findOne({ _id }, { projection: { name: 1, email: 1 } }),
  };
}
