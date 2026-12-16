import { MongoClient } from "mongodb";
import { env } from "./env.js";

const client = new MongoClient(env.mongodbUri, {
  serverSelectionTimeoutMS: 5000,
});

let database;

export async function connectDB() {
  if (database) {
    return database;
  }

  await client.connect();

  const db = client.db(env.mongodbDb);

  await db.command({ ping: 1 });

  database = db;

  console.log("MongoDB connected successfully");

  return database;
}

export function getDB() {
  if (!database) {
    throw new Error("Database is not initialized");
  }

  return database;
}

export async function closeDB() {
  await client.close();
  database = undefined;
}