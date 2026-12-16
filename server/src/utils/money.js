import { invalid } from "./validate.js";

export function toPaise(value) {
  if (typeof value !== "string" || !/^\d{1,7}(\.\d{1,2})?$/.test(value)) invalid();
  const [whole, fraction = ""] = value.split(".");
  const amount = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  if (amount > 100_000_000) invalid();
  return amount;
}
