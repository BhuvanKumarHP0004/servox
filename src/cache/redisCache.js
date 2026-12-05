const Redis = require("ioredis");
const config = require("../config/env");

const CACHE_KEYS = {
  menuAll: "servox:menu:all",
  frequentItems: "servox:menu:frequent",
  agentMemory: (sessionId) => `servox:agent:memory:${sessionId}`,
  agentState: (sessionId) => `servox:agent:state:${sessionId}`,
};

const fallbackStore = new Map();
let redisClient = null;
let redisReady = false;
let connectPromise = null;

function getRedisClient() {
  if (redisClient) return redisClient;

  redisClient = new Redis(config.redisUrl, {
    lazyConnect: true,
    maxRetriesPerRequest: 1,
    enableOfflineQueue: false,
    retryStrategy: (times) => Math.min(times * 250, 3000),
  });

  redisClient.on("ready", () => {
    redisReady = true;
  });
  redisClient.on("error", () => {
    redisReady = false;
  });
  redisClient.on("close", () => {
    redisReady = false;
    connectPromise = null;
  });

  return redisClient;
}

async function ensureRedisConnected() {
  const client = getRedisClient();
  if (redisReady || client.status === "ready") {
    redisReady = true;
    return true;
  }
  if (!connectPromise && (client.status === "wait" || client.status === "close")) {
    connectPromise = client
      .connect()
      .then(() => {
        redisReady = true;
        return true;
      })
      .catch(() => {
        redisReady = false;
        connectPromise = null;
        return false;
      });
  }
  if (connectPromise) {
    return connectPromise;
  }
  return false;
}

function getFallback(key) {
  const entry = fallbackStore.get(key);
  if (!entry) return null;
  if (entry.expiresAt && entry.expiresAt <= Date.now()) {
    fallbackStore.delete(key);
    return null;
  }
  return entry.value;
}

function setFallback(key, value, ttlSeconds) {
  fallbackStore.set(key, {
    value,
    expiresAt: ttlSeconds ? Date.now() + ttlSeconds * 1000 : null,
  });
}

async function cacheGet(key) {
  if (await ensureRedisConnected()) {
    try {
      const raw = await getRedisClient().get(key);
      if (raw !== null) return JSON.parse(raw);
      return null;
    } catch {
      // Fall back to in-memory cache if Redis read fails
    }
  }
  return getFallback(key);
}

async function cacheSet(key, value, ttlSeconds = 300) {
  setFallback(key, value, ttlSeconds);
  if (await ensureRedisConnected()) {
    try {
      const client = getRedisClient();
      const payload = JSON.stringify(value);
      if (ttlSeconds > 0) {
        await client.set(key, payload, "EX", ttlSeconds);
      } else {
        await client.set(key, payload);
      }
    } catch {
      // Fallback already populated
    }
  }
}

async function cacheDel(...keys) {
  for (const key of keys) {
    fallbackStore.delete(key);
  }
  if (keys.length > 0 && (await ensureRedisConnected())) {
    try {
      await getRedisClient().del(...keys);
    } catch {
      // Ignore Redis delete failure
    }
  }
}

async function checkCacheHealth() {
  try {
    if (await ensureRedisConnected()) {
      const pong = await getRedisClient().ping();
      return { connected: pong === "PONG", mode: pong === "PONG" ? "redis" : "memory-fallback" };
    }
  } catch {
    // Fall through to memory-fallback
  }
  return { connected: false, mode: "memory-fallback" };
}

async function listCacheKeys(pattern = "servox:*") {
  if (await ensureRedisConnected()) {
    try {
      const client = getRedisClient();
      const keys = [];
      let cursor = "0";
      do {
        const [nextCursor, batch] = await client.scan(cursor, "MATCH", pattern, "COUNT", 100);
        cursor = nextCursor;
        keys.push(...batch);
      } while (cursor !== "0");

      const entries = await Promise.all(
        keys.sort().map(async (key) => {
          const [ttlSeconds, bytes] = await Promise.all([
            client.ttl(key),
            client.strlen(key),
          ]);
          return { key, ttl_seconds: ttlSeconds, bytes };
        })
      );
      return { mode: "redis", count: entries.length, keys: entries };
    } catch {
      // Fall through to memory fallback
    }
  }

  const now = Date.now();
  const entries = [];
  for (const [key, entry] of fallbackStore.entries()) {
    if (entry.expiresAt && entry.expiresAt <= now) continue;
    entries.push({
      key,
      ttl_seconds: entry.expiresAt ? Math.round((entry.expiresAt - now) / 1000) : -1,
      bytes: JSON.stringify(entry.value).length,
    });
  }
  return { mode: "memory-fallback", count: entries.length, keys: entries };
}

async function closeCache() {
  if (redisClient) {
    try {
      await redisClient.quit();
    } catch {
      redisClient.disconnect();
    }
    redisClient = null;
    redisReady = false;
    connectPromise = null;
  }
}

module.exports = {
  CACHE_KEYS,
  cacheGet,
  cacheSet,
  cacheDel,
  checkCacheHealth,
  listCacheKeys,
  closeCache,
};
