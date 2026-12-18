import { operations } from "./routes/operations.js";
import { authRoutes } from "./routes/auth.js";
import {fileURLToPath} from "node:url";
import express from "express";
import { randomUUID } from "node:crypto";

import {
  notFound,
  errorHandler,
} from "./middleware/errors.js";

import { AppError } from "./utils/errors.js";

export function createApp(db, settings) {
  const app = express();

  app.disable("x-powered-by");
  // Never trust arbitrary forwarded headers; only explicitly configured proxy networks.
  if(settings.trustProxy?.length)app.set("trust proxy",settings.trustProxy);

  // Request tracing and basic security headers
  app.use((req, res, next) => {
    const startedAt = Date.now();

    req.requestId = randomUUID();

    res.setHeader("X-Request-ID", req.requestId);
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "no-referrer");

    if (settings.isProduction) {
      res.setHeader("Strict-Transport-Security", "max-age=31536000");
      res.setHeader("Content-Security-Policy", "default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
    }

    res.on("finish", () => {
      if (settings.nodeEnv === "test") return;
      console.log({
        requestId: req.requestId,
        method: req.method,
        route: req.route?.path ?? "unmatched",
        status: res.statusCode,
        durationMs: Date.now() - startedAt,
        errorCode: res.locals.errorCode,
      });
    });

    next();
  });

  app.use(express.json({ limit: "64kb" }));

  // Public health endpoint
  app.get("/api/health", async (req, res, next) => {
    try {
      await db.command(
        { ping: 1 },
        { timeoutMS: 2000 }
      );

      res.status(200).json({
        data: {
          status: "ready",
        },
      });
    } catch {
      next(
        new AppError(
          503,
          "DATABASE_UNAVAILABLE",
          "Service temporarily unavailable"
        )
      );
    }
  });

  app.use("/api/auth", authRoutes(db, settings));
  app.use("/api",operations(db,settings));
  app.use("/api", notFound);
  if (settings.isProduction) {
    app.use(express.static(fileURLToPath(new URL("../../client/dist/", import.meta.url))));
  }
  app.use(notFound);
  app.use(errorHandler);

  return app;
}
