const express = require("express");
const { z } = require("zod");
const config = require("../config/env");
const { checkDbHealth } = require("../db/pool");
const { checkCacheHealth } = require("../cache/redisCache");

const router = express.Router();

const audioQuerySchema = z.object({
  noise_profile: z.enum(["normal", "loud_venue", "extreme"]).optional(),
});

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

router.get("/api/v1/health/audio-config", (req, res) => {
  const query = audioQuerySchema.parse(req.query || {});
  const audioConfig = config.getAudioConfig(query.noise_profile || null);
  const profiles = config.getAllAudioProfiles();
  res.json({
    status: "ok",
    default_noise_profile: audioConfig.noise_profile,
    servox_noise_profile: audioConfig.noise_profile,
    profiles,
    ...audioConfig,
    zero_crash_fallback: "fail-open",
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;
