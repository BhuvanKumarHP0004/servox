const express = require("express");
const { checkDbHealth } = require("../db/pool");
const { checkCacheHealth } = require("../cache/redisCache");

const router = express.Router();

router.get("/health", async (_req, res) => {
  let dbHealthy = false;
  try {
    dbHealthy = await checkDbHealth();
  } catch {
    dbHealthy = false;
  }

  const cache = await checkCacheHealth();
  const statusCode = dbHealthy ? 200 : 503;

  res.status(statusCode).json({
    status: dbHealthy ? "ok" : "degraded",
    service: "servox-api",
    dependencies: {
      postgresql: dbHealthy ? "healthy" : "unreachable",
      cache: cache.connected ? "redis-healthy" : cache.mode,
    },
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;
