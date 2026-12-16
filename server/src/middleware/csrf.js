import { timingSafeEqual } from "node:crypto";
import { AppError } from "../utils/errors.js";

export function requireOrigin(expected) {
  return (req, res, next) => {
    if (req.get("Origin") !== expected) {
      throw new AppError(403, "ORIGIN_NOT_ALLOWED", "Session verification failed.");
    }
    next();
  };
}

export function requireCsrf(req, res, next) {
  const value = req.get("X-CSRF-Token");
  if (!/^[a-f0-9]{64}$/.test(value) ||
      !timingSafeEqual(Buffer.from(value), Buffer.from(req.auth.csrfToken))) {
    throw new AppError(403, "CSRF_INVALID", "Session verification failed.");
  }
  next();
}
