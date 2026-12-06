const { HumanMessage, AIMessage } = require("@langchain/core/messages");
const { ChatOpenAI } = require("@langchain/openai");
const { createReactAgent } = require("@langchain/langgraph/prebuilt");
const config = require("../config/env");
const { listMenu } = require("../services/menuService");
const { getTableBill } = require("../services/orderService");
const { createWaiterTask } = require("../services/waiterService");
const { parseTranscript, selectCandidateMenu } = require("../orderParser");
const {
  CachedPostgresChatMessageHistory,
  getSessionState,
  updateSessionState,
} = require("./postgresMemory");
const {
  analyzeTurnSignals,
  getConversationalMemoryBlock,
  persistConversationalTurn,
} = require("./conversationalMemory");
const {
  assembleCallRoomContext,
  enhanceFallbackReplyWithRoom,
} = require("./callRoomManager");
const { buildServoxTools } = require("./tools");
const { evaluateTranscriptActionability } = require("../utils/semanticNoiseFilter.ts");

function resolveAgentSessionId({ sessionId = null, callRoomName = null, tableNumber = 7 }) {
  return sessionId || (callRoomName ? `call-${callRoomName}` : `table-${tableNumber}`);
}

async function loadTranscriptFilterContext({ sessionId, tableNumber = 7, callRoomName = null }) {
  const resolvedSessionId = resolveAgentSessionId({ sessionId, callRoomName, tableNumber });
  try {
    const memory = new CachedPostgresChatMessageHistory({
      sessionId: resolvedSessionId,
      tableNumber,
      callRoomName,
    });
    const [sessionState, messages] = await Promise.all([
      getSessionState(resolvedSessionId),
      memory.getMessages(),
    ]);
    const lastAiMsg = [...messages].reverse().find((m) => m._getType() === "ai");
    return {
      sessionState,
      lastAssistantMessage: lastAiMsg ? extractTextContent(lastAiMsg.content) : null,
    };
  } catch {
    return {};
  }
}

function extractTextContent(content) {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => (typeof part === "string" ? part : part?.text || ""))
      .join("")
      .trim();
  }
  return String(content || "");
}

async function detectFallbackServiceIntent({ text, tableNumber, callRoomName }) {
  const lower = text.toLowerCase();
  const actions = {};

  if (/\b(bill|check|invoice|receipt|pay|settle)\b/.test(lower)) {
    const bill = await getTableBill(tableNumber);
    actions.bill = bill;
    if (/\b(waiter|bring|settle|pay|come)\b/.test(lower)) {
      actions.waiter_task = await createWaiterTask({
        table_number: tableNumber,
        task_type: "BILL_REQUEST",
        call_room_name: callRoomName,
        priority: "HIGH",
        notes: text,
      });
    }
    return {
      actions,
      feedback:
        bill.items.length > 0
          ? `Your current bill for Table ${tableNumber} is INR ${bill.grand_total_inr} (including 5% GST).`
          : `There are currently no active unpaid orders on Table ${tableNumber}.`,
    };
  }

  if (/\b(waiter|server|assistance|help|water|refill|cutlery|napkin|spoon|fork)\b/.test(lower)) {
    const taskType = /\b(water|refill)\b/.test(lower) ? "WATER_REFILL" : "ASSISTANCE";
    const task = await createWaiterTask({
      table_number: tableNumber,
      task_type: taskType,
      call_room_name: callRoomName,
      priority: "NORMAL",
      notes: text,
    });
    actions.waiter_task = task;
    return {
      actions,
      feedback: `I have notified a waiter for Table ${tableNumber} (${taskType.replace("_", " ").toLowerCase()}).`,
    };
  }

  return null;
}

async function runServoxAgent({
  transcript,
  tableNumber = 7,
  sessionId = null,
  callRoomName = null,
  participantIdentity = null,
  channelMode = "web-voice",
  autoConfirm = false,
}) {
  const cleanTranscript = String(transcript || "").trim();
  const resolvedSessionId = resolveAgentSessionId({ sessionId, callRoomName, tableNumber });

  const filterContext = await loadTranscriptFilterContext({
    sessionId: resolvedSessionId,
    tableNumber,
    callRoomName,
  });
  const actionability = evaluateTranscriptActionability(cleanTranscript, filterContext);
  if (!actionability.actionable) {
    console.info(
      `[servox][noise-filter] Ignored ambient chatter on ${channelMode} session=${resolvedSessionId} table=${tableNumber} subreason=${actionability.subreason}`
    );
    return {
      ignored: true,
      reason: actionability.reason || "ambient_noise",
      subreason: actionability.subreason,
      session_id: resolvedSessionId,
      channel_mode: channelMode,
      table_number: tableNumber,
      transcript: cleanTranscript,
      items: [],
      spoken_feedback: "",
      engine: "noise-filter",
    };
  }

  const memory = new CachedPostgresChatMessageHistory({
    sessionId: resolvedSessionId,
    tableNumber,
    callRoomName,
  });

  const [fullMenu, historyMessages, sessionState, memoryBlock] = await Promise.all([
    listMenu({ onlyAvailable: false }),
    memory.getMessages(),
    getSessionState(resolvedSessionId),
    getConversationalMemoryBlock({
      sessionId: resolvedSessionId,
      tableNumber,
      participantIdentity,
    }),
  ]);

  const candidates = selectCandidateMenu(cleanTranscript, fullMenu);
  const deterministic = parseTranscript(cleanTranscript, tableNumber, fullMenu);
  const detectedSignals = analyzeTurnSignals(
    cleanTranscript,
    memoryBlock.signals || {},
    deterministic.items
  );

  const callRoom = await assembleCallRoomContext({
    sessionId: resolvedSessionId,
    tableNumber,
    participantIdentity,
    callRoomName,
    channelMode,
    transcript: cleanTranscript,
    fullMenu,
    candidates,
    parsedItems: deterministic.items,
    memoryBlock,
    sessionState,
    signals: detectedSignals,
    historyCount: historyMessages.length,
  });

  let aiReply = enhanceFallbackReplyWithRoom({
    baseReply: deterministic.spoken_feedback,
    roomContext: callRoom,
    signals: detectedSignals,
    parsedItems: deterministic.items,
  });
  let engine = "deterministic-fallback";
  let agentError = null;
  let serviceActions = {};

  if (config.openrouter.apiKey) {
    try {
      const llm = new ChatOpenAI({
        model: config.openrouter.model,
        temperature: config.openrouter.temperature,
        apiKey: config.openrouter.apiKey,
        configuration: {
          baseURL: config.openrouter.baseUrl,
        },
        timeout: 25000,
      });

      const tools = buildServoxTools({
        sessionId: resolvedSessionId,
        defaultTableNumber: tableNumber,
        callRoomName,
        participantIdentity,
      });

      const agent = createReactAgent({
        llm,
        tools,
        prompt: callRoom.roomSystemPrompt,
      });
      const result = await agent.invoke({
        messages: [
          ...historyMessages.slice(-10),
          new HumanMessage(
            autoConfirm
              ? `${cleanTranscript}\n(Guest requested immediate confirmation if items are in stock.)`
              : cleanTranscript
          ),
        ],
      });

      const lastMsg = result?.messages?.[result.messages.length - 1];
      const extracted = extractTextContent(lastMsg?.content);
      if (extracted) {
        aiReply = extracted;
        engine = "langchain-openrouter";
      }
    } catch (err) {
      agentError = err.message;
      engine = "deterministic-fallback";
    }
  }

  if (engine === "deterministic-fallback" && deterministic.items.length === 0) {
    const intentResult = await detectFallbackServiceIntent({
      text: cleanTranscript,
      tableNumber,
      callRoomName,
    });
    if (intentResult) {
      aiReply = intentResult.feedback;
      serviceActions = intentResult.actions;
    }
  }

  await memory.addMessages([
    new HumanMessage(cleanTranscript),
    new AIMessage(aiReply),
  ]);

  await updateSessionState(
    resolvedSessionId,
    {
      channel_mode: channelMode,
      last_transcript: cleanTranscript,
      last_engine: engine,
      ...(deterministic.items.length > 0 ? { draft_items: deterministic.items } : {}),
      ...(serviceActions.waiter_task ? { last_waiter_task_id: serviceActions.waiter_task.id } : {}),
    },
    { tableNumber, callRoomName }
  );

  const persistedMemory = await persistConversationalTurn({
    sessionId: resolvedSessionId,
    tableNumber,
    participantIdentity,
    callRoomName,
    userText: cleanTranscript,
    assistantText: aiReply,
    detectedSignals,
    mentionedItems: deterministic.items,
    pitchedOfferTitle: callRoom.recommended_offer?.title || null,
    roomStage: callRoom.stage,
  });

  const latestState = await getSessionState(resolvedSessionId);

  return {
    session_id: resolvedSessionId,
    channel_mode: channelMode,
    table_number: tableNumber,
    transcript: cleanTranscript,
    items: deterministic.items,
    notes: deterministic.notes,
    spoken_feedback: aiReply,
    engine,
    ...(Object.keys(serviceActions).length > 0 ? { actions: serviceActions } : {}),
    ...(agentError ? { fallback_reason: agentError } : {}),
    session_state: latestState?.state || {},
    memory_block: {
      rolling_summary: persistedMemory.rolling_summary,
      ...(persistedMemory.memory_block || {}),
    },
    call_room: {
      stage: callRoom.stage,
      time_slot: callRoom.time_slot,
      venue_name: callRoom.venue_profile.venue_name,
      cart_gaps: callRoom.cart_gaps,
      recommended_offer: callRoom.recommended_offer
        ? {
            id: callRoom.recommended_offer.id,
            title: callRoom.recommended_offer.title,
            offer_type: callRoom.recommended_offer.offer_type,
          }
        : null,
      playbook_tactics_used: callRoom.playbook_tactics_used,
      resource_budget: callRoom.resource_budget,
    },
    memory_turns: historyMessages.length + 2,
  };
}

module.exports = {
  runServoxAgent,
  loadTranscriptFilterContext,
  resolveAgentSessionId,
};
