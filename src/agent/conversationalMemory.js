const { pool } = require("../db/pool");
const { getSessionState, updateSessionState } = require("./postgresMemory");

function getTimeOfDaySlot(now = new Date()) {
  const istHour = (now.getUTCHours() + 5 + Math.floor((now.getUTCMinutes() + 30) / 60)) % 24;
  if (istHour < 12) return "MORNING";
  if (istHour < 17) return "AFTERNOON";
  return "EVENING";
}

function uniqPush(arr, values) {
  const set = new Set(Array.isArray(arr) ? arr : []);
  for (const v of values) {
    if (v) set.add(v);
  }
  return [...set];
}

function analyzeTurnSignals(text = "", prevSignals = {}, parsedItems = []) {
  const lower = String(text || "").toLowerCase();

  const groupCue =
    /\b(we|us|our|ours|for the table|everyone|friends|family|group|couple of us|sharing|split)\b/.test(lower) ||
    parsedItems.reduce((sum, i) => sum + Number(i.quantity || 1), 0) >= 3;

  const rushCue = /\b(in a rush|hurry|quick|fast|grab and go|takeaway|to go|late|asap)\b/.test(lower);
  const priceCue = /\b(expensive|costly|price|how much|cheap|budget|value|save|discount|deal|combo)\b/.test(lower);
  const indecisionCue = /\b(not sure|unsure|what'?s good|what is good|recommend|suggest|special|popular|anything good|idk|confused)\b/.test(lower);
  const closingCue = /\b(that'?s all|that is all|nothing else|confirm it|go ahead|place the order|send it|lock it|bill|check)\b/.test(lower);

  const dietaryFound = [];
  if (/\b(veg|vegetarian)\b/.test(lower)) dietaryFound.push("vegetarian");
  if (/\bvegan\b/.test(lower)) dietaryFound.push("vegan");
  if (/\b(gluten free|gluten-free)\b/.test(lower)) dietaryFound.push("gluten_free");
  if (/\b(less sugar|low sugar|no sugar|unsweetened|diet|calorie|calories|light)\b/.test(lower)) {
    dietaryFound.push("low_sugar");
  }
  if (/\b(oat milk|almond milk|soy milk)\b/.test(lower)) dietaryFound.push("plant_milk");
  if (/\b(extra spicy|spicy)\b/.test(lower)) dietaryFound.push("spicy");
  if (/\b(mild|less spicy|no spice)\b/.test(lower)) dietaryFound.push("mild");

  const objectionsFound = [];
  if (/\b(just coffee|only coffee|just a drink|only drink|just tea)\b/.test(lower)) {
    objectionsFound.push("OBJECTION_JUST_DRINK");
  }
  if (/\b(not hungry|not that hungry|full|no food)\b/.test(lower)) {
    objectionsFound.push("OBJECTION_NOT_HUNGRY");
  }
  if (/\b(too expensive|a bit expensive|pricey|over budget)\b/.test(lower)) {
    objectionsFound.push("OBJECTION_PRICE");
  }
  if (rushCue) objectionsFound.push("OBJECTION_RUSH");
  if (/\b(watching calories|on a diet|no sugar|too sweet)\b/.test(lower)) {
    objectionsFound.push("OBJECTION_DIETARY");
  }
  if (/\b(maybe later|no thanks|not right now|skip that|pass)\b/.test(lower)) {
    objectionsFound.push("OBJECTION_LATER");
  }

  return {
    time_of_day: getTimeOfDaySlot(),
    group_size: groupCue ? "GROUP" : prevSignals.group_size || "SOLO",
    urgency: rushCue ? "RUSH" : prevSignals.urgency || "RELAXED",
    price_sensitivity: priceCue ? "VALUE_FOCUSED" : prevSignals.price_sensitivity || "STANDARD",
    indecision: indecisionCue,
    closing_intent: closingCue,
    dietary_notes: uniqPush(prevSignals.dietary_notes, dietaryFound),
    objections: uniqPush(prevSignals.objections, objectionsFound),
    turn_signals_now: [
      groupCue ? "GROUP" : null,
      rushCue ? "RUSH" : null,
      priceCue ? "VALUE_FOCUSED" : null,
      indecisionCue ? "INDECISION" : null,
      closingCue ? "CLOSING_INTENT" : null,
      ...objectionsFound,
    ].filter(Boolean),
  };
}

function buildGuestMemoryKey({ tableNumber = null, participantIdentity = null }) {
  if (participantIdentity && !String(participantIdentity).startsWith("anon")) {
    return `participant:${participantIdentity}`;
  }
  if (tableNumber) {
    return `table:${tableNumber}`;
  }
  return null;
}

async function getConversationalMemoryBlock({
  sessionId,
  tableNumber = null,
  participantIdentity = null,
}) {
  const memoryKey = buildGuestMemoryKey({ tableNumber, participantIdentity });

  const [sessionState, guestRes, recentTurnsRes, tableOrdersRes] = await Promise.all([
    getSessionState(sessionId),
    memoryKey
      ? pool.query(`SELECT * FROM guest_memory_blocks WHERE memory_key = $1;`, [memoryKey])
      : Promise.resolve({ rows: [] }),
    pool.query(
      `SELECT message_type, message_data, created_at
       FROM agent_chat_messages
       WHERE session_id = $1
       ORDER BY id DESC
       LIMIT 10;`,
      [sessionId]
    ),
    tableNumber
      ? pool.query(
          `SELECT o.id, o.status, o.total_inr::float8 AS total_inr,
                  COALESCE(array_agg(m.name ORDER BY oi.id) FILTER (WHERE m.name IS NOT NULL), '{}') AS dish_names
           FROM orders o
           LEFT JOIN order_items oi ON oi.order_id = o.id
           LEFT JOIN menu_items m ON m.id = oi.menu_item_id
           WHERE o.table_number = $1 AND o.status != 'CANCELLED'
           GROUP BY o.id
           ORDER BY o.created_at DESC
           LIMIT 3;`,
          [tableNumber]
        )
      : Promise.resolve({ rows: [] }),
  ]);

  const sessionBlock = sessionState?.state?.memory_block || {};
  const guestRow = guestRes.rows[0] || null;
  const recentTurns = recentTurnsRes.rows
    .reverse()
    .map((r) => ({
      role: r.message_type,
      content:
        typeof r.message_data?.data?.content === "string"
          ? r.message_data.data.content
          : r.message_data?.content || "",
    }))
    .filter((t) => t.content);

  const mergedSignals = {
    ...(guestRow?.preferences || {}),
    ...(sessionBlock.signals || {}),
    time_of_day: getTimeOfDaySlot(),
  };

  const acceptedOffers = uniqPush(guestRow?.accepted_offers || [], sessionBlock.accepted_offers || []);
  const declinedOffers = uniqPush(guestRow?.declined_offers || [], sessionBlock.declined_offers || []);
  const favoriteItems = uniqPush(guestRow?.favorite_items || [], sessionBlock.favorite_items || []);
  const objections = uniqPush(guestRow?.objections_history || [], mergedSignals.objections || []);
  const pastOrdersSummary = tableOrdersRes.rows.map(
    (o) => `#${o.id} (${o.status}, INR ${o.total_inr}): ${(o.dish_names || []).join(", ")}`
  );

  const summaryParts = [];
  if (sessionState?.summary) summaryParts.push(`Session Summary: ${sessionState.summary}`);
  if (guestRow?.conversation_summary && guestRow.last_session_id !== sessionId) {
    summaryParts.push(`Prior Visit Memory: ${guestRow.conversation_summary}`);
  }
  if (favoriteItems.length > 0) summaryParts.push(`Favorite/Ordered Items: ${favoriteItems.join(", ")}`);
  if (mergedSignals.dietary_notes?.length > 0) {
    summaryParts.push(`Dietary/Taste Preferences: ${mergedSignals.dietary_notes.join(", ")}`);
  }
  if (acceptedOffers.length > 0) summaryParts.push(`Accepted Upsells: ${acceptedOffers.join(", ")}`);
  if (declinedOffers.length > 0) {
    summaryParts.push(`Declined Upsells (DO NOT repeat): ${declinedOffers.join(", ")}`);
  }
  if (pastOrdersSummary.length > 0) summaryParts.push(`Table Recent Orders: ${pastOrdersSummary.join(" | ")}`);

  return {
    memory_key: memoryKey,
    session_id: sessionId,
    table_number: tableNumber,
    interaction_count: Number(guestRow?.interaction_count || 0) + Math.floor(recentTurns.length / 2),
    is_repeat_guest: Boolean(guestRow && guestRow.last_session_id && guestRow.last_session_id !== sessionId),
    signals: mergedSignals,
    favorite_items: favoriteItems,
    accepted_offers: acceptedOffers,
    declined_offers: declinedOffers,
    objections_history: objections,
    recent_turns: recentTurns.slice(-6),
    past_orders: pastOrdersSummary,
    rolling_summary: summaryParts.join(" | ") || "Fresh conversation — no prior turns yet.",
  };
}

async function recordCustomerSignal({
  sessionId,
  tableNumber = null,
  participantIdentity = null,
  signalPatch = {},
}) {
  const existing = await getConversationalMemoryBlock({ sessionId, tableNumber, participantIdentity });
  const nextSignals = {
    ...existing.signals,
    ...(signalPatch.group_size ? { group_size: signalPatch.group_size } : {}),
    ...(signalPatch.urgency ? { urgency: signalPatch.urgency } : {}),
    ...(signalPatch.price_sensitivity ? { price_sensitivity: signalPatch.price_sensitivity } : {}),
    dietary_notes: uniqPush(existing.signals.dietary_notes, signalPatch.dietary_notes || []),
    objections: uniqPush(existing.signals.objections, signalPatch.objections || []),
  };
  const nextAccepted = uniqPush(existing.accepted_offers, signalPatch.accepted_offers || []);
  const nextDeclined = uniqPush(existing.declined_offers, signalPatch.declined_offers || []);
  const nextFavorites = uniqPush(existing.favorite_items, signalPatch.favorite_items || []);

  const memoryBlock = {
    signals: nextSignals,
    accepted_offers: nextAccepted,
    declined_offers: nextDeclined,
    favorite_items: nextFavorites,
    last_signal_note: signalPatch.note || null,
    updated_at: new Date().toISOString(),
  };

  await updateSessionState(
    sessionId,
    { memory_block: memoryBlock },
    { tableNumber }
  );

  const memoryKey = buildGuestMemoryKey({ tableNumber, participantIdentity });
  if (memoryKey) {
    await pool.query(
      `INSERT INTO guest_memory_blocks (
         memory_key, table_number, participant_identity, last_session_id,
         preferences, favorite_items, accepted_offers, declined_offers, objections_history,
         interaction_count, last_seen_at
       )
       VALUES ($1, $2, $3, $4, $5::jsonb, $6::jsonb, $7::jsonb, $8::jsonb, $9::jsonb, 1, NOW())
       ON CONFLICT (memory_key) DO UPDATE SET
         table_number = COALESCE(EXCLUDED.table_number, guest_memory_blocks.table_number),
         participant_identity = COALESCE(EXCLUDED.participant_identity, guest_memory_blocks.participant_identity),
         last_session_id = EXCLUDED.last_session_id,
         preferences = guest_memory_blocks.preferences || EXCLUDED.preferences,
         favorite_items = EXCLUDED.favorite_items,
         accepted_offers = EXCLUDED.accepted_offers,
         declined_offers = EXCLUDED.declined_offers,
         objections_history = EXCLUDED.objections_history,
         last_seen_at = NOW(),
         updated_at = NOW();`,
      [
        memoryKey,
        tableNumber,
        participantIdentity,
        sessionId,
        JSON.stringify(nextSignals),
        JSON.stringify(nextFavorites),
        JSON.stringify(nextAccepted),
        JSON.stringify(nextDeclined),
        JSON.stringify(nextSignals.objections || []),
      ]
    );
  }

  return memoryBlock;
}

async function persistConversationalTurn({
  sessionId,
  tableNumber = null,
  participantIdentity = null,
  callRoomName = null,
  userText,
  assistantText,
  detectedSignals = {},
  mentionedItems = [],
  pitchedOfferTitle = null,
  roomStage = "ORDERING",
}) {
  const existing = await getConversationalMemoryBlock({ sessionId, tableNumber, participantIdentity });
  const itemNames = mentionedItems.map((i) => i.name).filter(Boolean);
  const nextFavorites = uniqPush(existing.favorite_items, itemNames);

  // Detect simple implicit offer acceptance/decline if a pitch occurred previously
  const prevPitched = (await getSessionState(sessionId))?.state?.memory_block?.last_pitched_offer || null;
  const lowerUser = String(userText || "").toLowerCase();
  const acceptedList = [...existing.accepted_offers];
  const declinedList = [...existing.declined_offers];
  if (prevPitched) {
    if (/^\s*(yes|yeah|sure|ok|okay|add|please|sounds good|go ahead|include)\b/.test(lowerUser)) {
      if (!acceptedList.includes(prevPitched)) acceptedList.push(prevPitched);
    } else if (/^\s*(no|nope|nah|maybe later|not now|skip|pass)\b/.test(lowerUser)) {
      if (!declinedList.includes(prevPitched)) declinedList.push(prevPitched);
    }
  }

  const conciseUser = String(userText || "").slice(0, 120);
  const conciseAi = String(assistantText || "").slice(0, 120);
  const rollingSummary = [
    `Stage=${roomStage}`,
    `Profile=[group:${detectedSignals.group_size || "SOLO"}, pace:${detectedSignals.urgency || "RELAXED"}, price:${detectedSignals.price_sensitivity || "STANDARD"}]`,
    nextFavorites.length > 0 ? `Ordered/Discussed=[${nextFavorites.slice(-5).join(", ")}]` : null,
    detectedSignals.dietary_notes?.length > 0 ? `Diet=[${detectedSignals.dietary_notes.join(", ")}]` : null,
    `LastGuest="${conciseUser}"`,
    `LastAI="${conciseAi}"`,
  ]
    .filter(Boolean)
    .join("; ");

  const memoryBlock = {
    signals: detectedSignals,
    favorite_items: nextFavorites,
    accepted_offers: acceptedList,
    declined_offers: declinedList,
    last_pitched_offer: pitchedOfferTitle || prevPitched,
    last_stage: roomStage,
    updated_at: new Date().toISOString(),
  };

  await updateSessionState(
    sessionId,
    {
      memory_block: memoryBlock,
      room_context: { stage: roomStage, last_pitched_offer: memoryBlock.last_pitched_offer },
    },
    { tableNumber, callRoomName }
  );

  await pool.query(
    `UPDATE agent_sessions SET summary = $2, memory_block = $3::jsonb, updated_at = NOW() WHERE session_id = $1;`,
    [sessionId, rollingSummary, JSON.stringify(memoryBlock)]
  );

  const memoryKey = buildGuestMemoryKey({ tableNumber, participantIdentity });
  if (memoryKey) {
    await pool.query(
      `INSERT INTO guest_memory_blocks (
         memory_key, table_number, participant_identity, last_session_id,
         conversation_summary, preferences, favorite_items, accepted_offers,
         declined_offers, objections_history, interaction_count, last_seen_at
       )
       VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7::jsonb, $8::jsonb, $9::jsonb, $10::jsonb, 1, NOW())
       ON CONFLICT (memory_key) DO UPDATE SET
         table_number = COALESCE(EXCLUDED.table_number, guest_memory_blocks.table_number),
         participant_identity = COALESCE(EXCLUDED.participant_identity, guest_memory_blocks.participant_identity),
         last_session_id = EXCLUDED.last_session_id,
         conversation_summary = EXCLUDED.conversation_summary,
         preferences = guest_memory_blocks.preferences || EXCLUDED.preferences,
         favorite_items = EXCLUDED.favorite_items,
         accepted_offers = EXCLUDED.accepted_offers,
         declined_offers = EXCLUDED.declined_offers,
         objections_history = EXCLUDED.objections_history,
         interaction_count = guest_memory_blocks.interaction_count + 1,
         last_seen_at = NOW(),
         updated_at = NOW();`,
      [
        memoryKey,
        tableNumber,
        participantIdentity,
        sessionId,
        rollingSummary,
        JSON.stringify(detectedSignals),
        JSON.stringify(nextFavorites),
        JSON.stringify(acceptedList),
        JSON.stringify(declinedList),
        JSON.stringify(detectedSignals.objections || []),
      ]
    );
  }

  return { rolling_summary: rollingSummary, memory_block: memoryBlock };
}

async function listGuestMemoryBlocks({ limit = 30 } = {}) {
  const safeLimit = Math.min(Math.max(Number(limit) || 30, 1), 100);
  const { rows } = await pool.query(
    `SELECT id, memory_key, table_number, participant_identity, last_session_id,
            conversation_summary, preferences, favorite_items, accepted_offers,
            declined_offers, objections_history, interaction_count, last_seen_at, updated_at
     FROM guest_memory_blocks
     ORDER BY last_seen_at DESC
     LIMIT $1;`,
    [safeLimit]
  );
  return rows;
}

async function getTableMemoryBlock(tableNumber) {
  const { rows } = await pool.query(
    `SELECT * FROM guest_memory_blocks WHERE table_number = $1 ORDER BY last_seen_at DESC LIMIT 5;`,
    [tableNumber]
  );
  const sessions = await pool.query(
    `SELECT session_id, summary, memory_block, state, updated_at
     FROM agent_sessions
     WHERE table_number = $1
     ORDER BY updated_at DESC
     LIMIT 5;`,
    [tableNumber]
  );
  return {
    table_number: tableNumber,
    guest_memory_blocks: rows,
    recent_sessions: sessions.rows,
  };
}

module.exports = {
  getTimeOfDaySlot,
  analyzeTurnSignals,
  getConversationalMemoryBlock,
  recordCustomerSignal,
  persistConversationalTurn,
  listGuestMemoryBlocks,
  getTableMemoryBlock,
};
