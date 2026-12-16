import { AppError } from "./errors.js";

export const limits = Object.freeze({
  name: 80, email: 254, password: 128, customerName: 100, notes: 500,
  address: 250, area: 100, goods: 200, model: 100, registration: 24, mapLink: 2048,
});

export function invalid(fields) {
  throw new AppError(400, "VALIDATION_ERROR", "Check the input.", fields);
}

export function allowFields(body, allowed) {
  if (!body || typeof body !== "object" || Array.isArray(body) ||
      Object.keys(body).some(key => !allowed.includes(key))) invalid();
}

export function field(body, key, min = 1, trim = true) {
  const raw = body[key];
  if (typeof raw !== "string") invalid({ [key]: "Enter a text value." });
  const value = trim ? raw.trim() : raw;
  if (value.length < min || value.length > limits[key]) {
    invalid({ [key]: `Enter ${min} to ${limits[key]} characters.` });
  }
  return value;
}
