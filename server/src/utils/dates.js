import { invalid } from "./validate.js";

export function monthWindow(month) {
  if (typeof month !== "string" || !/^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(month)) invalid();
  const [year, number] = month.split("-").map(Number);
  const midnight = m => new Date(Date.UTC(year, m, 1, 0, -330));
  return { start: midnight(number - 1), end: midnight(number) };
}
