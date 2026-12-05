const express = require("express");
const { z } = require("zod");
const {
  buildWebhookResponse,
  createWebCall,
  recordCallEvent,
} = require("../services/heykoalaService");

const router = express.Router();

const webCallSchema = z.object({
  participant_name: z.string().min(1).default("guest"),
  participant_identity: z.string().min(1).optional(),
  table_number: z.number().int().min(1).max(30).optional(),
  channel_mode: z.enum(["call", "web-voice"]).optional().default("call"),
  webhook_url: z.string().url().optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

const webhookQuerySchema = z.object({
  table_number: z.coerce.number().int().min(1).max(30).optional(),
  mode: z.enum(["call", "web-voice"]).optional(),
  stt: z.enum(["sarvam", "sarvam-multi", "deepgram"]).optional(),
  llm: z.enum(["gpt-5.4-mini", "gemini-flash-lite"]).optional(),
  tts: z.enum(["cartesia", "sarvam"]).optional(),
});

router.post("/web-call", async (req, res) => {
  const parsed = webCallSchema.parse(req.body || {});
  const result = await createWebCall(parsed);
  res.status(200).json(result);
});

router.post("/webhook", async (req, res) => {
  const query = webhookQuerySchema.parse(req.query || {});
  const body = req.body || {};
  const metadataTable = body?.metadata?.table_number;
  const tableNumber = query.table_number || (metadataTable ? Number(metadataTable) : null);
  const channelMode = query.mode || body?.metadata?.channel_mode || "call";

  const host = req.get("host");
  const baseUrl = host ? `${req.protocol}://${host}` : undefined;

  const payload = buildWebhookResponse({
    baseUrl,
    tableNumber,
    channelMode,
    sttPreset: query.stt || body.stt_preset || "sarvam",
    llmPreset: query.llm || body.llm_preset || "gpt-5.4-mini",
    ttsPreset: query.tts || body.tts_preset || "cartesia",
    systemPrompt: body.system_prompt || null,
    firstMessage: body.first_message || "",
    uninterruptibleGreeting: body.uninterruptible_greeting || false,
    mcpServers: body.mcp_servers || "",
  });

  res.status(200).json(payload);
});

router.post("/events", async (req, res) => {
  const result = await recordCallEvent(req.body || {});
  res.status(200).json(result);
});

module.exports = router;
