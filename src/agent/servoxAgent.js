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
const { buildServoxTools } = require("./tools");

function buildSystemPrompt({ tableNumber, channelMode, candidates, sessionState }) {
  const candidateLines = candidates
    .map(
      (c) =>
        `ID ${c.id}: ${c.name} (${c.category}, INR ${c.price_inr}, stock=${c.stock_qty}, available=${c.in_stock}) - Aliases: [${(c.aliases || []).join(", ")}]`
    )
    .join("\n");

  const stateJson = sessionState?.state ? JSON.stringify(sessionState.state) : "{}";
  const channelDesc =
    channelMode === "web-voice"
      ? "Channel: Web Voice Interface (HeyKoala STT input -> visual/structured UI response)."
      : "Channel: Live Voice Call (HeyKoala STT + TTS audio response).";

  return [
    `You are Servox, an autonomous AI restaurant concierge for Table ${tableNumber}.`,
    channelDesc,
    "Use the provided tools to orchestrate all three restaurant workflows:",
    "1. Kitchen: verify live menu stock, manage draft items in memory/cache, confirm orders, and check order status.",
    "2. Waiter: dispatch a waiter via call_waiter for water refills, cutlery, table assistance, or bill requests.",
    "3. Bill/Admin: fetch itemized 5% GST table bills via get_table_bill.",
    "Never invent menu IDs or prices outside the catalog. Resolve regional aliases accurately.",
    `Current cached session state: ${stateJson}`,
    "Candidate menu items pre-filtered for this turn:",
    candidateLines,
  ].join("\n\n");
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
  channelMode = "web-voice",
  autoConfirm = false,
}) {
  const cleanTranscript = String(transcript || "").trim();
  const resolvedSessionId =
    sessionId || (callRoomName ? `call-${callRoomName}` : `table-${tableNumber}`);

  const memory = new CachedPostgresChatMessageHistory({
    sessionId: resolvedSessionId,
    tableNumber,
    callRoomName,
  });

  if (!cleanTranscript) {
    return {
      session_id: resolvedSessionId,
      channel_mode: channelMode,
      table_number: tableNumber,
      transcript: "",
      items: [],
      notes: "No order received.",
      spoken_feedback: "Please let me know what you would like to order.",
      engine: "none",
    };
  }

  const [fullMenu, historyMessages, sessionState] = await Promise.all([
    listMenu({ onlyAvailable: false }),
    memory.getMessages(),
    getSessionState(resolvedSessionId),
  ]);

  const candidates = selectCandidateMenu(cleanTranscript, fullMenu);
  const deterministic = parseTranscript(cleanTranscript, tableNumber, fullMenu);

  let aiReply = deterministic.spoken_feedback;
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
      });

      const prompt = buildSystemPrompt({
        tableNumber,
        channelMode,
        candidates,
        sessionState,
      });

      const agent = createReactAgent({ llm, tools, prompt });
      const result = await agent.invoke({
        messages: [
          ...historyMessages.slice(-12),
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
    memory_turns: historyMessages.length + 2,
  };
}

module.exports = {
  runServoxAgent,
};
