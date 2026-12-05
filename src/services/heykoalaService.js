const config = require("../config/env");
const { pool } = require("../db/pool");
const { raiseAlert } = require("./alertService");

function httpError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

const STT_PRESETS = {
  sarvam: { provider: "sarvam", config: { model: "saaras:v3", language: "en-IN" } },
  "sarvam-multi": { provider: "sarvam", config: { model: "saaras:v3", language: "unknown" } },
  deepgram: { provider: "inference", config: { model: "deepgram/nova-3", language: "en" } },
};

const LLM_PRESETS = {
  "gpt-5.4-mini": { provider: "inference", config: { model: "openai/gpt-5.4-mini", temperature: 0.4 } },
  "gemini-flash-lite": { provider: "inference", config: { model: "gemini-3.1-flash-lite", temperature: 0.4 } },
};

const TTS_PRESETS = {
  cartesia: {
    provider: "inference",
    config: {
      model: "cartesia/sonic-3",
      voice: "95d51f79-c397-46f9-b49a-23763d3eaa2d",
      language: "en",
    },
  },
  sarvam: {
    provider: "sarvam",
    config: { model: "bulbul:v3", target_language_code: "en-IN", speaker: "shubh" },
  },
};

function buildDefaultSystemPrompt(tableNumber, channelMode = "call") {
  const tableLabel = tableNumber ? `Table ${tableNumber}` : "the guest's table";
  const channelInstruction =
    channelMode === "web-voice"
      ? "You are connected via the Web Voice Interface (STT input). Keep replies concise and structured for on-screen display."
      : "You are connected via a live voice call (STT + TTS). Keep replies warm, natural, and concise for spoken audio.";

  return (
    `You are Servox, a restaurant concierge assisting ${tableLabel}. ${channelInstruction} ` +
    "Use tools to verify live menu stock, route complex requests through the Servox Agent (with DB memory & cache), " +
    "confirm orders to the Kitchen, dispatch Waiter assistance when requested, and check table bills."
  );
}

function buildHeyKoalaTools(baseUrl) {
  const root = baseUrl.replace(/\/$/, "");
  return [
    {
      name: "get_menu",
      description: "Fetch available dishes, categories, prices in INR, stock quantities, and regional aliases.",
      method: "GET",
      url: `${root}/api/v1/menu`,
      parameters: [
        {
          name: "only_available",
          type: "boolean",
          description: "Set true to return only dishes currently in stock and available.",
          location: "query",
        },
        {
          name: "category",
          type: "string",
          description: "Optional category filter (Beverages, South Indian, Main Course, Breads, Rice, Fast Food, Indo-Chinese).",
          location: "query",
        },
      ],
    },
    {
      name: "ask_servox_agent",
      description: "Send the guest's spoken order or question to the Servox LangChain Agent backed by DB memory and Redis cache.",
      method: "POST",
      url: `${root}/api/v1/agent/chat`,
      parameters: [
        {
          name: "table_number",
          type: "integer",
          description: "Dining table number between 1 and 30.",
          required: true,
        },
        {
          name: "message",
          type: "string",
          description: "Exact spoken text from the diner.",
          required: true,
        },
        {
          name: "session_id",
          type: "string",
          description: "Optional session identifier for memory continuity.",
        },
      ],
    },
    {
      name: "confirm_order",
      description: "Confirm and dispatch a finalized restaurant order to the Kitchen Display System.",
      method: "POST",
      url: `${root}/api/v1/orders/confirm`,
      parameters: [
        {
          name: "table_number",
          type: "integer",
          description: "Dining table number between 1 and 30.",
          required: true,
        },
        {
          name: "items",
          type: "array",
          description: "Array of { menu_item_id, quantity, modifiers } objects.",
          required: true,
        },
        {
          name: "notes",
          type: "string",
          description: "Optional preparation instructions from the diner.",
        },
      ],
    },
    {
      name: "call_waiter",
      description: "Dispatch a Waiter to the table for assistance, water refill, or bill settlement.",
      method: "POST",
      url: `${root}/api/v1/waiter/tasks`,
      parameters: [
        {
          name: "table_number",
          type: "integer",
          description: "Dining table number between 1 and 30.",
          required: true,
        },
        {
          name: "task_type",
          type: "string",
          description: "Type of waiter request.",
          enum: ["ASSISTANCE", "WATER_REFILL", "BILL_REQUEST", "CUSTOM"],
        },
        {
          name: "notes",
          type: "string",
          description: "Details of what the guest needs.",
        },
      ],
    },
    {
      name: "get_table_bill",
      description: "Fetch the live itemized bill with 5% GST calculation for a table.",
      method: "GET",
      url: `${root}/api/v1/billing/tables/{table_number}`,
      parameters: [
        {
          name: "table_number",
          type: "integer",
          description: "Dining table number between 1 and 30.",
          required: true,
          location: "path",
        },
      ],
    },
    {
      name: "get_order_status",
      description: "Look up the current preparation status and items of a placed order.",
      method: "GET",
      url: `${root}/api/v1/orders/{order_id}`,
      parameters: [
        {
          name: "order_id",
          type: "integer",
          description: "Numeric order ID returned when the order was confirmed.",
          required: true,
          location: "path",
        },
      ],
    },
  ];
}

function buildWebhookResponse({
  baseUrl = config.publicBaseUrl,
  tableNumber = null,
  channelMode = "call",
  sttPreset = "sarvam",
  llmPreset = "gpt-5.4-mini",
  ttsPreset = "cartesia",
  systemPrompt = null,
  firstMessage = "",
  uninterruptibleGreeting = false,
  mcpServers = "",
  vadOverrides = {},
} = {}) {
  const root = baseUrl.replace(/\/$/, "");
  const stt_config = STT_PRESETS[sttPreset] || config.heykoala.defaultStt;
  const llm_config = LLM_PRESETS[llmPreset] || config.heykoala.defaultLlm;
  const tts_config = TTS_PRESETS[ttsPreset] || config.heykoala.defaultTts;

  return {
    system_prompt: systemPrompt || buildDefaultSystemPrompt(tableNumber, channelMode),
    model_type: "standard",
    first_message:
      firstMessage ||
      (tableNumber
        ? `Welcome to Servox at Table ${tableNumber}. What can I get started for you today?`
        : "Welcome to Servox. What would you like to order today?"),
    uninterruptible_greeting: Boolean(uninterruptibleGreeting),
    stt_config,
    llm_config,
    tts_config,
    tools: buildHeyKoalaTools(root),
    mcp_servers: mcpServers,
    vad_config: {
      ...config.heykoala.defaultVad,
      ...vadOverrides,
    },
    call_event_webhook: {
      webhook_url: `${root}/api/v1/heykoala/events`,
      call_events: ["room_started", "room_finished", "participant_joined", "participant_left"],
    },
  };
}

async function createWebCall({
  participant_name = "guest",
  participant_identity,
  table_number = null,
  channel_mode = "call",
  webhook_url,
  metadata = {},
}) {
  if (!config.heykoala.apiKey) {
    throw httpError(500, "HEYKOALA_API_KEY is not configured on the server");
  }

  const root = config.publicBaseUrl.replace(/\/$/, "");
  const identity =
    participant_identity ||
    (table_number ? `table-${table_number}-${Date.now()}` : `guest-${Date.now()}`);
  const modeParam = channel_mode === "web-voice" ? "web-voice" : "call";
  const resolvedWebhook =
    webhook_url ||
    `${root}/api/v1/heykoala/webhook?mode=${modeParam}${table_number ? `&table_number=${table_number}` : ""}`;
  const mergedMetadata = {
    channel_mode: modeParam,
    ...(table_number ? { table_number } : {}),
    ...metadata,
  };

  const payload = {
    participant_name,
    participant_identity: identity,
    webhook_url: resolvedWebhook,
    metadata: mergedMetadata,
    noise_cancellation: config.heykoala.noiseCancellation,
    noise_cancellation_provider: config.heykoala.noiseCancellationProvider,
    noise_cancellation_level: config.heykoala.noiseCancellationLevel,
  };

  const response = await fetch(config.heykoala.webCallUrl, {
    method: "POST",
    headers: {
      accept: "*/*",
      "X-API-Key": config.heykoala.apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw httpError(502, `HeyKoala /webCall failed (${response.status}): ${text.slice(0, 250)}`);
  }

  const data = await response.json();

  await pool.query(
    `INSERT INTO voice_call_sessions (
       room_name, agent_name, table_number, participant_identity, participant_name,
       stt_provider, llm_model, tts_provider, metadata, status
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, 'CREATED')
     ON CONFLICT (room_name) DO UPDATE
     SET agent_name = EXCLUDED.agent_name,
         metadata = EXCLUDED.metadata;`,
    [
      data.room_name,
      data.agent_name || null,
      table_number,
      data.participant_identity || identity,
      data.participant_name || participant_name,
      config.heykoala.defaultStt.config.model,
      config.heykoala.defaultLlm.config.model,
      modeParam === "call" ? config.heykoala.defaultTts.config.model : "stt-only-web-voice",
      JSON.stringify(mergedMetadata),
    ]
  );

  if (table_number) {
    await pool.query(
      `INSERT INTO restaurant_tables (table_number, status, active_call_room, occupied_since, last_activity_at, updated_at)
       VALUES ($1, 'SEATED', $2, NOW(), NOW(), NOW())
       ON CONFLICT (table_number) DO UPDATE
       SET status = CASE WHEN restaurant_tables.status = 'VACANT' THEN 'SEATED' ELSE restaurant_tables.status END,
           active_call_room = EXCLUDED.active_call_room,
           occupied_since = COALESCE(restaurant_tables.occupied_since, NOW()),
           last_activity_at = NOW(),
           updated_at = NOW();`,
      [table_number, data.room_name]
    );
  }

  return {
    ...data,
    channel_mode: modeParam,
  };
}

async function recordCallEvent(eventPayload) {
  const eventType = eventPayload.event || eventPayload.event_type || "unknown";
  const roomName = eventPayload.room_name || eventPayload.room?.name || "unknown";
  const participantIdentity =
    eventPayload.participant_identity || eventPayload.participant?.identity || null;

  await pool.query(
    `INSERT INTO voice_call_events (room_name, event_type, participant_identity, payload)
     VALUES ($1, $2, $3, $4::jsonb);`,
    [roomName, eventType, participantIdentity, JSON.stringify(eventPayload)]
  );

  if (eventType === "room_started") {
    const { rows } = await pool.query(
      `UPDATE voice_call_sessions
       SET status = 'STARTED', started_at = COALESCE(started_at, NOW())
       WHERE room_name = $1
       RETURNING table_number;`,
      [roomName]
    );
    const tbl = rows[0]?.table_number;
    if (tbl) {
      await pool.query(
        "UPDATE restaurant_tables SET occupied_since = COALESCE(occupied_since, NOW()), last_activity_at = NOW(), updated_at = NOW() WHERE table_number = $1;",
        [tbl]
      );
    }
  } else if (eventType === "room_finished") {
    const { rows } = await pool.query(
      `UPDATE voice_call_sessions
       SET status = 'FINISHED', ended_at = NOW()
       WHERE room_name = $1
       RETURNING table_number;`,
      [roomName]
    );
    const tbl = rows[0]?.table_number;
    if (tbl) {
      await pool.query(
        "UPDATE restaurant_tables SET active_call_room = NULL, last_activity_at = NOW(), updated_at = NOW() WHERE table_number = $1 AND active_call_room = $2;",
        [tbl, roomName]
      );
    }
  } else if (/error|fail/i.test(eventType)) {
    await raiseAlert({
      alert_type: "VOICE_CALL_ALERT",
      target_role: "ADMIN",
      severity: "HIGH",
      dedupe_key: `voice-call-err-${roomName}-${eventType}`,
      title: `Voice Call Alert (${eventType}): ${roomName}`,
      message: eventPayload.message || `Voice call event ${eventType} reported for room ${roomName}.`,
      metadata: eventPayload,
    });
  }

  return { recorded: true, room_name: roomName, event_type: eventType };
}

module.exports = {
  buildWebhookResponse,
  createWebCall,
  recordCallEvent,
};
