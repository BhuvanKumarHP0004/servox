const dotenv = require("dotenv");
const { z } = require("zod");

dotenv.config({ quiet: true });

const noiseProfileSchema = z.enum(["normal", "loud_venue", "extreme"]);

const vadConfigSchema = z.object({
  min_silence_duration: z.number().min(0.1).max(3),
  activation_threshold: z.number().min(0.1).max(0.95),
  min_speech_duration: z.number().min(0.01).max(1),
  prefix_padding_duration: z.number().min(0).max(2),
  min_endpointing_delay: z.number().min(0.1).max(2),
  max_endpointing_delay: z.number().min(0.5).max(5),
  min_interruption_duration: z.number().min(0.1).max(3),
  min_interruption_words: z.number().int().min(0).max(10),
  resume_false_interruption: z.boolean(),
  false_interruption_timeout: z.number().min(0.1).max(5),
});

const audioConfigSchema = z.object({
  noise_profile: noiseProfileSchema,
  krisp_viva: z.object({
    enabled: z.boolean(),
    provider: z.literal("krisp_viva"),
    level: z.number().int().min(0).max(100),
  }),
  vad: vadConfigSchema,
  client_proximity_gate: z.object({
    threshold_db: z.number().min(-80).max(-5),
    pre_roll_ms: z.number().int().min(0).max(1000),
    hangover_ms: z.number().int().min(0).max(2000),
    call_mode_browser_noise_suppression: z.boolean(),
  }),
});

const NOISE_PROFILE_PRESETS = {
  normal: {
    krispLevel: 75,
    activationThreshold: 0.5,
    minSilenceDuration: 0.55,
    minEndpointingDelay: 0.4,
    maxEndpointingDelay: 1.5,
    minInterruptionWords: 1,
    proximityThresholdDb: -45,
  },
  loud_venue: {
    krispLevel: 95,
    activationThreshold: 0.68,
    minSilenceDuration: 0.6,
    minEndpointingDelay: 0.4,
    maxEndpointingDelay: 1.5,
    minInterruptionWords: 2,
    proximityThresholdDb: -38,
  },
  extreme: {
    krispLevel: 100,
    activationThreshold: 0.75,
    minSilenceDuration: 0.65,
    minEndpointingDelay: 0.45,
    maxEndpointingDelay: 1.5,
    minInterruptionWords: 2,
    proximityThresholdDb: -32,
  },
};

function resolveNoiseProfile(rawProfile = process.env.SERVOX_NOISE_PROFILE) {
  const normalized = String(rawProfile || "loud_venue").trim().toLowerCase();
  const parsed = noiseProfileSchema.safeParse(normalized);
  if (parsed.success) {
    return parsed.data;
  }
  if (rawProfile) {
    console.warn(`[servox] Invalid SERVOX_NOISE_PROFILE="${rawProfile}", failing open to "loud_venue"`);
  }
  return "loud_venue";
}

function getAudioConfig(profileOverride = null) {
  const profile = resolveNoiseProfile(profileOverride || process.env.SERVOX_NOISE_PROFILE);
  const preset = NOISE_PROFILE_PRESETS[profile];

  return audioConfigSchema.parse({
    noise_profile: profile,
    krisp_viva: {
      enabled: true,
      provider: "krisp_viva",
      level: preset.krispLevel,
    },
    vad: {
      min_silence_duration: preset.minSilenceDuration,
      activation_threshold: preset.activationThreshold,
      min_speech_duration: 0.08,
      prefix_padding_duration: 0.5,
      min_endpointing_delay: preset.minEndpointingDelay,
      max_endpointing_delay: preset.maxEndpointingDelay,
      min_interruption_duration: 0.55,
      min_interruption_words: preset.minInterruptionWords,
      resume_false_interruption: true,
      false_interruption_timeout: 0.9,
    },
    client_proximity_gate: {
      threshold_db: preset.proximityThresholdDb,
      pre_roll_ms: 150,
      hangover_ms: 350,
      call_mode_browser_noise_suppression: false,
    },
  });
}

function getAllAudioProfiles() {
  return {
    normal: getAudioConfig("normal"),
    loud_venue: getAudioConfig("loud_venue"),
    extreme: getAudioConfig("extreme"),
  };
}

const initialAudioConfig = getAudioConfig();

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
    noiseProfile: initialAudioConfig.noise_profile,
    noiseCancellation: initialAudioConfig.krisp_viva.enabled,
    noiseCancellationProvider: initialAudioConfig.krisp_viva.provider,
    noiseCancellationLevel: initialAudioConfig.krisp_viva.level,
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
    defaultVad: initialAudioConfig.vad,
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

  getAudioConfig,
  getAllAudioProfiles,
  noiseProfileSchema,
  audioConfigSchema,
};

module.exports = config;
