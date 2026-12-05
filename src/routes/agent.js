const express = require("express");
const { z } = require("zod");
const { runServoxAgent } = require("../agent/servoxAgent");
const {
  CachedPostgresChatMessageHistory,
  getSessionState,
} = require("../agent/postgresMemory");
const { createWebCall } = require("../services/heykoalaService");

const router = express.Router();

const sessionStartSchema = z.object({
  participant_name: z.string().min(1).default("guest"),
  participant_identity: z.string().min(1).optional(),
  table_number: z.number().int().min(1).max(30).optional(),
  webhook_url: z.string().url().optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

const agentRequestSchema = z.object({
  table_number: z.number().int().min(1).max(30).default(7),
  transcript: z.string().optional(),
  message: z.string().optional(),
  session_id: z.string().min(1).max(120).optional(),
  call_room_name: z.string().min(1).max(120).optional().nullable(),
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
  const result = await runServoxAgent({
    transcript: text,
    tableNumber: parsed.table_number,
    sessionId: parsed.session_id,
    callRoomName: parsed.call_room_name || null,
    channelMode: "web-voice",
    autoConfirm: parsed.auto_confirm,
  });
  res.json(result);
});

router.post("/voice/parse", async (req, res) => {
  const parsed = agentRequestSchema.parse(req.body || {});
  const text = parsed.transcript ?? parsed.message ?? "";
  const result = await runServoxAgent({
    transcript: text,
    tableNumber: parsed.table_number,
    sessionId: parsed.session_id,
    callRoomName: parsed.call_room_name || null,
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
    channelMode: parsed.channel_mode,
    autoConfirm: parsed.auto_confirm,
  });
  res.json(result);
});

router.get("/agent/memory/:sessionId", async (req, res) => {
  const { sessionId } = req.params;
  const memory = new CachedPostgresChatMessageHistory({ sessionId });
  const [messages, session] = await Promise.all([
    memory.getMessages(),
    getSessionState(sessionId),
  ]);

  res.json({
    session_id: sessionId,
    table_number: session?.table_number || null,
    call_room_name: session?.call_room_name || null,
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
