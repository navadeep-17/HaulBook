import { MongoClient } from "mongodb";
import {isIP} from "node:net";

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
  if(isProduction&&["haulbook_dev","haulbook_demo"].includes(mongodbDb))throw Error("Production requires a separate database.");
  const host=source.HOST??(isProduction?"0.0.0.0":"127.0.0.1");
  if(!["127.0.0.1","0.0.0.0","::"].includes(host))throw Error("Invalid HOST");
  const trustProxy=source.TRUST_PROXY?source.TRUST_PROXY.split(",").map(s=>s.trim()):[];
  for(const proxy of trustProxy){
    const [ip,prefix,...extra]=proxy.split("/"),family=isIP(ip);
    if(!family||extra.length||(prefix!==undefined&&(!/^\d+$/.test(prefix)||Number(prefix)<1||Number(prefix)>(family===4?32:128))))throw Error("Invalid TRUST_PROXY");
  }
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
    port: Number(PORT), host, trustProxy, appOrigin: origin.origin });
}
