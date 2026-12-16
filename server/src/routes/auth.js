import { Router } from "express";
import { authController } from "../controllers/auth.js";
import { authService } from "../services/auth.js";
import { requireAuth } from "../middleware/auth.js";
import { requireOrigin, requireCsrf } from "../middleware/csrf.js";
import { credentials } from "../middleware/validate.js";
import { rateLimit } from "../middleware/rateLimit.js";

export function authRoutes(db, settings) {
  const router = Router();
  const service = authService(db);
  const controller = authController(service, settings.isProduction);
  const origin = requireOrigin(settings.appOrigin);
  const session = requireAuth(service);
  const ip = rateLimit(req => req.ip, 50);
  const email = rateLimit(req => req.credentials.email, 10);
  router.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });
  router.post("/register", origin, ip, credentials(true), email, controller.register);
  router.post("/login", origin, ip, credentials(false), email, controller.login);
  router.get("/me", session, controller.me);
  router.post("/logout", origin, session, requireCsrf, controller.logout);
  return router;
}
