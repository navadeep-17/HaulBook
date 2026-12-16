import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { MongoClient } from "mongodb";
import { initializeIndexes } from "../../src/config/indexes.js";
import { createApp } from "../../src/app.js";

export const origin = "http://localhost:5173";

export function guard(name) {
  if (process.env.NODE_ENV !== "test" || !/^haulbook_[a-f0-9]{32}_test$/.test(name)) {
    throw Error("Unsafe test database");
  }
}

export async function fixture(t, options = {}) {
  const name = "haulbook_" + randomUUID().replaceAll("-", "") + "_test";
  guard(name);
  const client = new MongoClient("mongodb://127.0.0.1:27017", { serverSelectionTimeoutMS: 2500 });
  const db = client.db(name);
  let server;
  let created = false;
  t.after(async () => {
    try {
      if (server?.listening) await new Promise(resolve => server.close(resolve));
      guard(db.databaseName);
      if (created && db.databaseName === name) await db.dropDatabase();
    } finally {
      await client.close();
    }
  });
  await client.connect();
  await db.createCollection("users");
  created = true;
  await initializeIndexes(db);
  server = createApp(db, { appOrigin: origin, nodeEnv: "test", ...options }).listen(0, "127.0.0.1");
  await once(server, "listening");
  const request = (path, init) => fetch("http://127.0.0.1:" + server.address().port + "/api/" + path, init);
  return { db, request, client };
}
