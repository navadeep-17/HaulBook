import { env } from "./config/env.js";
import { connectDB, closeDB } from "./config/db.js";
import { initializeIndexes } from "./config/indexes.js";
import { createApp } from "./app.js";

let server;
let shuttingDown = false;

async function startServer() {
  try {
    const db = await connectDB();

    await initializeIndexes(db);

    const app = createApp(db, env);

    server = app.listen(env.port, "127.0.0.1", () => {
      console.log(
        `HaulBook API running at http://127.0.0.1:${env.port}`
      );
    });

    server.on("error", async () => {
      console.error("HTTP server startup failed");
      await shutdown(1);
    });
  } catch {
    console.error(
      "Server startup failed. Check configuration and MongoDB."
    );

    await closeDB();
    process.exitCode = 1;
  }
}

async function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;

  console.log("Shutting down HaulBook...");

  const timeout = setTimeout(() => {
    process.exit(1);
  }, 10000);

  timeout.unref();

  try {
    if (server?.listening) {
      await new Promise((resolve, reject) => {
        server.close((error) => {
          if (error) reject(error);
          else resolve();
        });
      });
    }

    await closeDB();

    process.exitCode = exitCode;
  } catch {
    process.exitCode = 1;
  } finally {
    clearTimeout(timeout);
  }
}

process.on("SIGINT", () => shutdown());
process.on("SIGTERM", () => shutdown());

startServer();