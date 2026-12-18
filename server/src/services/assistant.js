import { allowFields, invalid, limits } from "../utils/validate.js";
import { number, string } from "../utils/operations.js";
import { conflict } from "../repositories/operations.js";
import { routeKey } from "../utils/route.js";
import { historyLimit, routeHistoryRecords } from "../repositories/route-history.js";
import { vehicleService } from "./vehicle.js";
import { calculateQuote } from "./pricing.js";

export function evaluateOffer(quote, offerPaise) {
  number(offerPaise, "offerPaise", 100000000, 1, true);
  const surplusPaise = offerPaise - quote.costPaise;
  const numerator = BigInt(surplusPaise) * 10000n;
  const magnitude = numerator < 0n ? -numerator : numerator;
  const marginBps = Number((magnitude * 2n + BigInt(offerPaise)) / (2n * BigInt(offerPaise))) * (numerator < 0n ? -1 : 1);
  if (!Number.isSafeInteger(marginBps)) invalid({ offerPaise: "Offer is too small for this estimate." });
  return { offerPaise, surplusPaise, marginBps, targetDifferencePaise: offerPaise - quote.targetPaise,
    classification: offerPaise < quote.costPaise ? "below_cost" : offerPaise < quote.targetPaise ? "below_target" : "meets_target" };
}

export async function evaluate(db, owner, body) {
  allowFields(body, ["inputs", "settingsVersion", "offerPaise"]);
  number(body.settingsVersion, "settingsVersion", Number.MAX_SAFE_INTEGER, 0, true);
  const quote = await vehicleService(db, owner).quote(body.inputs);
  if (quote.settingsVersion !== body.settingsVersion) conflict();
  return { quote, ...evaluateOffer(quote, body.offerPaise) };
}

export async function compare(db, owner, body) {
  allowFields(body, ["a", "b", "settingsVersion"]);
  number(body.settingsVersion, "settingsVersion", Number.MAX_SAFE_INTEGER, 0, true);
  const a = await vehicleService(db, owner).quote(body.a);
  if (a.settingsVersion !== body.settingsVersion) conflict();
  const b = { settingsVersion: a.settingsVersion, settings: a.settings, ...calculateQuote(a.settings, body.b) };
  const differences = Object.fromEntries(Object.keys(b).filter(k => k === "totalKm" || k.endsWith("Paise")).map(k => [k, b[k] - a[k]]));
  return { a, b, differences };
}

export async function history(db, owner, query) {
  allowFields(query, ["pickupArea", "dropArea", "loadCategory"]);
  const pickupArea = string(query.pickupArea, "pickupArea", limits.area, 1);
  const dropArea = string(query.dropArea, "dropArea", limits.area, 1);
  if (!["furniture", "retail", "construction", "household", "other"].includes(query.loadCategory)) invalid({ loadCategory: "Choose a load category." });
  const rows = await routeHistoryRecords(db, owner, routeKey(pickupArea, dropArea), query.loadCategory);
  const sample = rows.slice(0, historyLimit), prices = sample.map(t => t.agreedPaise).sort((a,b) => a-b);
  const count = prices.length, mid = Math.floor(count / 2);
  return { pickupArea, dropArea, loadCategory: query.loadCategory, count, limit: historyLimit,
    truncated: rows.length > historyLimit, smallSample: count < 3, asOf: new Date(),
    minPaise: count ? prices[0] : null, maxPaise: count ? prices[count-1] : null,
    medianPaise: count ? (count % 2 ? prices[mid] : Math.round((prices[mid-1]+prices[mid])/2)) : null,
    latestCompletedAt: sample[0]?.completedAt ?? null, recent: sample.slice(0,5) };
}
