const dotenv = require("dotenv");

dotenv.config({ quiet: true });

const config = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT || 3000),
  publicBaseUrl: process.env.PUBLIC_BASE_URL || `http://localhost:${process.env.PORT || 3000}`,

  databaseUrl:
    process.env.DATABASE_URL ||
    "postgresql://servox:servox_local_pass@localhost:5432/servox",
  redisUrl: process.env.REDIS_URL || "redis://localhost:6379",

  heykoala: {
    apiKey: process.env.HEYKOALA_API_KEY || "",
    webCallUrl: process.env.HEYKOALA_WEBCALL_URL || "https://worker.heykoala.ai/webCall",
    noiseCancellation: true,
    noiseCancellationProvider: "krisp_viva",
    noiseCancellationLevel: 75,
    defaultStt: {
      provider: "sarvam",
      config: { model: "saaras:v3", language: "en-IN" },
    },
    defaultLlm: {
      provider: "inference",
      config: { model: "openai/gpt-5.4-mini", temperature: 0.4 },
    },
    defaultTts: {
      provider: "inference",
      config: {
        model: "cartesia/sonic-3",
        voice: "95d51f79-c397-46f9-b49a-23763d3eaa2d",
        language: "en",
      },
    },
    defaultVad: {
      min_silence_duration: 0.55,
      activation_threshold: 0.5,
      min_speech_duration: 0.05,
      prefix_padding_duration: 0.5,
      min_endpointing_delay: 0.3,
      max_endpointing_delay: 1.5,
      min_interruption_duration: 0.5,
      min_interruption_words: 0,
      resume_false_interruption: true,
      false_interruption_timeout: 0.9,
    },
  },

  openrouter: {
    apiKey: process.env.OPENROUTER_API_KEY || "",
    baseUrl: process.env.OPENROUTER_BASE_URL || "https://openrouter.ai/api/v1",
    model: process.env.OPENROUTER_MODEL || "anthropic/claude-sonnet-5.5",
    temperature: Number(process.env.OPENROUTER_TEMPERATURE || 0.2),
  },

  alerts: {
    monitorEnabled: process.env.ALERT_MONITOR_ENABLED !== "false",
    pollIntervalMs: Number(process.env.ALERT_POLL_INTERVAL_MS || 15000),
    kitchenDelayMinutes: Number(process.env.KITCHEN_DELAY_MINUTES || 5),
    waiterDelaySeconds: Number(process.env.WAITER_DELAY_SECONDS || 180),
  },
};

module.exports = config;
