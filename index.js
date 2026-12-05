const config = require("./src/config/env");
const app = require("./src/app");
const { pool } = require("./src/db/pool");
const { closeCache } = require("./src/cache/redisCache");
const { startAlertMonitor, stopAlertMonitor } = require("./src/services/alertMonitor");

const server = app.listen(config.port, () => {
  console.log(`Servox API listening on port ${config.port}`);
  startAlertMonitor();
});

async function shutdown(signal) {
  console.log(`Received ${signal}, shutting down gracefully...`);
  stopAlertMonitor();
  server.close(async () => {
    await Promise.allSettled([pool.end(), closeCache()]);
    process.exit(0);
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
