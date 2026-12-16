import { MongoClient } from "mongodb";

export function readSettings(source) {
  const { MONGODB_URI: mongodbUri, MONGODB_DB: mongodbDb, NODE_ENV: nodeEnv,
    PORT, APP_ORIGIN } = source;
  if (!["development", "test", "production"].includes(nodeEnv)) throw Error("Invalid NODE_ENV");
  if (!/^[1-9]\d{0,4}$/.test(PORT) || Number(PORT) > 65535) throw Error("Invalid PORT");
  if (!mongodbDb || !/^[\w-]{1,63}$/.test(mongodbDb) ||
      /^(admin|config|local)$/i.test(mongodbDb) ||
      ((nodeEnv === "test") !== mongodbDb.endsWith("_test"))) throw Error("Invalid MONGODB_DB");
  try {
    // Parse driver options without opening a connection.
    new MongoClient(mongodbUri);
  } catch {
    throw Error("Invalid MONGODB_URI");
  }
  const isProduction = nodeEnv === "production";
  let origin;
  try {
    origin = new URL(APP_ORIGIN);
  } catch {
    throw Error("Invalid APP_ORIGIN");
  }
  if (!["https:", "http:"].includes(origin.protocol) ||
      (isProduction && origin.protocol !== "https:") ||
      ![origin.origin, origin.origin + "/"].includes(APP_ORIGIN)) throw Error("Invalid APP_ORIGIN");
  return Object.freeze({ mongodbUri, mongodbDb, nodeEnv, isProduction,
    port: Number(PORT), appOrigin: origin.origin });
}
