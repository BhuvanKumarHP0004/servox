const express = require("express");
const { z } = require("zod");
const {
  runServoxAgent,
  loadTranscriptFilterContext,
  resolveAgentSessionId,
} = require("../agent/servoxAgent");
const { evaluateTranscriptActionability } = require("../utils/semanticNoiseFilter.ts");
const {
  CachedPostgresChatMessageHistory,
  getSessionState,
} = require("../agent/postgresMemory");
const {
  getConversationalMemoryBlock,
  getTableMemoryBlock,
} = require("../agent/conversationalMemory");
const { createWebCall } = require("../services/heykoalaService");

const router = express.Router();

const sessionStartSchema = z.object({
  participant_name: z.string().min(1).default("guest"),
  participant_identity: z.string().min(1).optional(),
  table_number: z.number().int().min(1).max(30).optional(),
  noise_profile: z.enum(["normal", "loud_venue", "extreme"]).optional(),
  webhook_url: z.string().url().optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

const agentRequestSchema = z.object({
  table_number: z.number().int().min(1).max(30).default(7),
  transcript: z.string().optional(),
  message: z.string().optional(),
  session_id: z.string().min(1).max(120).optional(),
  call_room_name: z.string().min(1).max(120).optional().nullable(),
  participant_identity: z.string().min(1).max(120).optional().nullable(),
  channel_mode: z.enum(["call", "web-voice"]).optional().default("web-voice"),
  auto_confirm: z.boolean().optional().default(false),
});

// Channel 1: Voice Call (User <-> Call <-> HeyKoala STT + TTS <-> Agent)
router.post("/calls/start", async (req, res) => {
  const parsed = sessionStartSchema.parse(req.body || {});
  const result = await createWebCall({ ...parsed, channel_mode: "call" });
  res.status(200).json(result);
});

// Channel 2: Web Voice Interface (User <-> Web Voice Interface <-> HeyKoala STT <-> Agent)
router.post("/web-voice/session", async (req, res) => {
  const parsed = sessionStartSchema.parse(req.body || {});
  const result = await createWebCall({ ...parsed, channel_mode: "web-voice" });
  res.status(200).json(result);
});

router.post("/web-voice/input", async (req, res) => {
  const parsed = agentRequestSchema.parse(req.body || {});
  const text = parsed.transcript ?? parsed.message ?? "";
  const resolvedSessionId = resolveAgentSessionId({
    sessionId: parsed.session_id,
    callRoomName: parsed.call_room_name || null,
    tableNumber: parsed.table_number,
  });

  const filterContext = await loadTranscriptFilterContext({
    sessionId: resolvedSessionId,
    tableNumber: parsed.table_number,
    callRoomName: parsed.call_room_name || null,
  });
  const actionability = evaluateTranscriptActionability(text, filterContext);
  if (!actionability.actionable) {
    console.info(
      `[servox][web-voice][noise-filter] Ignored ambient chatter session=${resolvedSessionId} table=${parsed.table_number} subreason=${actionability.subreason}`
    );
    return res.status(200).json({
      ignored: true,
      reason: actionability.reason || "ambient_noise",
      subreason: actionability.subreason,
      session_id: resolvedSessionId,
      channel_mode: "web-voice",
      table_number: parsed.table_number,
      transcript: String(text).trim(),
    });
  }

  const result = await runServoxAgent({
    transcript: text,
    tableNumber: parsed.table_number,
    sessionId: parsed.session_id,
    callRoomName: parsed.call_room_name || null,
    participantIdentity: parsed.participant_identity || null,
    channelMode: "web-voice",
    autoConfirm: parsed.auto_confirm,
  });
  return res.json(result);
});

router.post("/voice/parse", async (req, res) => {
  const parsed = agentRequestSchema.parse(req.body || {});
  const text = parsed.transcript ?? parsed.message ?? "";
  const result = await runServoxAgent({
    transcript: text,
    tableNumber: parsed.table_number,
    sessionId: parsed.session_id,
    callRoomName: parsed.call_room_name || null,
    participantIdentity: parsed.participant_identity || null,
    channelMode: parsed.channel_mode,
    autoConfirm: parsed.auto_confirm,
  });
  res.json(result);
});

router.post("/agent/chat", async (req, res) => {
  const parsed = agentRequestSchema.parse(req.body || {});
  const text = parsed.message ?? parsed.transcript ?? "";
  const result = await runServoxAgent({
    transcript: text,
    tableNumber: parsed.table_number,
    sessionId: parsed.session_id,
    callRoomName: parsed.call_room_name || null,
    participantIdentity: parsed.participant_identity || null,
    channelMode: parsed.channel_mode,
    autoConfirm: parsed.auto_confirm,
  });
  res.json(result);
});

router.get("/agent/memory/table/:tableNumber", async (req, res) => {
  const tbl = Number(req.params.tableNumber);
  if (!Number.isInteger(tbl) || tbl < 1 || tbl > 30) {
    const err = new Error("Invalid tableNumber (must be 1..30)");
    err.statusCode = 400;
    throw err;
  }
  const block = await getTableMemoryBlock(tbl);
  res.json(block);
});

router.get("/agent/memory/:sessionId", async (req, res) => {
  const { sessionId } = req.params;
  const memory = new CachedPostgresChatMessageHistory({ sessionId });
  const [messages, session] = await Promise.all([
    memory.getMessages(),
    getSessionState(sessionId),
  ]);
  const memoryBlock = await getConversationalMemoryBlock({
    sessionId,
    tableNumber: session?.table_number || null,
  });

  res.json({
    session_id: sessionId,
    table_number: session?.table_number || null,
    call_room_name: session?.call_room_name || null,
    summary: session?.summary || memoryBlock.rolling_summary || "",
    memory_block: memoryBlock,
    state: session?.state || {},
    messages: messages.map((m) => ({
      role: m._getType(),
      content: m.content,
    })),
    count: messages.length,
  });
});

router.delete("/agent/memory/:sessionId", async (req, res) => {
  const { sessionId } = req.params;
  const memory = new CachedPostgresChatMessageHistory({ sessionId });
  await memory.clear();
  res.json({ status: "cleared", session_id: sessionId });
});

module.exports = router;
