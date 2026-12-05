const { z } = require("zod");
const { tool } = require("@langchain/core/tools");
const { ChatOpenAI } = require("@langchain/openai");
const { createReactAgent } = require("@langchain/langgraph/prebuilt");
const { HumanMessage, AIMessage } = require("@langchain/core/messages");
const config = require("../config/env");
const { CachedPostgresChatMessageHistory } = require("./postgresMemory");
const {
  retrieveAuditDocs,
  syncOperationalAuditCorpus,
  ingestAuditDocument,
} = require("../services/auditRagService");
const {
  getAdminOverview,
  getDbConnectionsReport,
  listCallSessions,
} = require("../services/adminService");
const { getFrequentMenuItems } = require("../services/menuService");

const ADMIN_AUDIT_SYSTEM_PROMPT = `You are Servox Admin Audit AI — an autonomous backend operations auditor for the Servox restaurant platform.
You have tools to search the PostgreSQL Full-Text RAG corpus (audit_documents), inspect live volatile PostgreSQL metrics (alerts, orders, kitchen delays, waiter SLA breaches, Redis frequent menu cache, DB pool health), review HeyKoala voice call logs, and persist admin audit findings back into the RAG corpus.
Always ground every answer in tool outputs, cite exact IDs/tables/counts, and never fabricate metrics or policy rules.`;

function buildAdminAuditTools() {
  const ragSearchTool = tool(
    async ({ query, doc_type = null, table_number = null, limit = 8 }) => {
      const docs = await retrieveAuditDocs({
        query,
        docType: doc_type,
        tableNumber: table_number,
        limit,
      });
      return JSON.stringify({
        retrieved_count: docs.length,
        documents: docs.map((d) => ({
          id: d.id,
          doc_type: d.doc_type,
          source_table: d.source_table,
          source_id: d.source_id,
          table_number: d.table_number,
          title: d.title,
          content: d.content,
          score: d.score,
          updated_at: d.updated_at,
        })),
      });
    },
    {
      name: "rag_search_audits",
      description:
        "Retrieve operational audit records, SLA policies, order/waiter/alert/voice-call audit logs, and admin audit notes from PostgreSQL RAG index.",
      schema: z.object({
        query: z.string().describe("Search query terms, policy topic, table number, alert type, or dish name"),
        doc_type: z
          .enum([
            "SYSTEM_POLICY",
            "ALERT_AUDIT",
            "ORDER_AUDIT",
            "WAITER_AUDIT",
            "VOICE_CALL_AUDIT",
            "INVENTORY_AUDIT",
            "ADMIN_AUDIT_NOTE",
          ])
          .nullable()
          .optional(),
        table_number: z.number().int().min(1).max(30).nullable().optional(),
        limit: z.number().int().min(1).max(20).optional().default(8),
      }),
    }
  );

  const queryLiveMetricsTool = tool(
    async () => {
      const [overview, dbHealth] = await Promise.all([
        getAdminOverview(),
        getDbConnectionsReport(),
      ]);
      return JSON.stringify({
        overview,
        db_health_summary: {
          postgresql_connected: dbHealth.postgresql.connected,
          postgresql_latency_ms: dbHealth.postgresql.latency_ms,
          table_count: dbHealth.postgresql.table_count,
          tables: dbHealth.postgresql.tables,
          redis_connected: dbHealth.redis.connection.connected,
          redis_keys: dbHealth.redis.keys,
        },
      });
    },
    {
      name: "query_live_audit_metrics",
      description:
        "Fetch real-time operational counts (tables, orders, waiter tasks, active alerts, low stock items) and PostgreSQL/Redis health.",
      schema: z.object({}),
    }
  );

  const queryVoiceCallsTool = tool(
    async ({ limit = 15 }) => {
      const calls = await listCallSessions({ limit });
      return JSON.stringify({ count: calls.length, calls });
    },
    {
      name: "query_voice_call_audits",
      description: "Fetch recent HeyKoala voice call sessions, mapped table numbers, and webhook events.",
      schema: z.object({
        limit: z.number().int().min(1).max(50).optional().default(15),
      }),
    }
  );

  const queryFrequentItemsTool = tool(
    async ({ limit = 10 }) => {
      const items = await getFrequentMenuItems({ limit, onlyAvailable: false });
      return JSON.stringify({
        cache_key: "servox:menu:frequent",
        count: items.length,
        items,
      });
    },
    {
      name: "query_frequent_items",
      description: "Inspect top frequently ordered menu items from Redis cache + volatile order_count metrics.",
      schema: z.object({
        limit: z.number().int().min(1).max(25).optional().default(10),
      }),
    }
  );

  const recordAuditFindingTool = tool(
    async ({ title, content, table_number = null, source_id = null, metadata = {} }) => {
      const saved = await ingestAuditDocument({
        doc_type: "ADMIN_AUDIT_NOTE",
        source_table: source_id ? "admin_notes" : null,
        source_id,
        table_number,
        title,
        content,
        metadata,
      });
      return JSON.stringify({ saved: true, document: saved });
    },
    {
      name: "record_audit_finding",
      description: "Persist an admin audit finding or operational incident note into the RAG knowledge base.",
      schema: z.object({
        title: z.string().min(3).max(200),
        content: z.string().min(5),
        table_number: z.number().int().min(1).max(30).nullable().optional(),
        source_id: z.string().nullable().optional(),
        metadata: z.record(z.unknown()).optional().default({}),
      }),
    }
  );

  return [
    ragSearchTool,
    queryLiveMetricsTool,
    queryVoiceCallsTool,
    queryFrequentItemsTool,
    recordAuditFindingTool,
  ];
}

function buildDeterministicAuditFallback({ question, docs, overview, frequentItems }) {
  const citations = docs.slice(0, 5).map((d) => `- [${d.doc_type}] ${d.title}: ${d.content}`);
  const activeAlerts = (overview.alerts && overview.alerts.active_count) || 0;
  const topDishes = frequentItems
    .slice(0, 3)
    .map((m) => `${m.name} (orders: ${m.order_count}, stock: ${m.stock_qty})`)
    .join("; ");

  return [
    `Servox Audit Summary for: "${question}"`,
    `Live state: ${activeAlerts} active operational alerts; low/out-of-stock menu items=${(overview.low_or_out_stock_items || []).length}.`,
    topDishes ? `Top frequent items: ${topDishes}.` : "",
    citations.length > 0 ? `Retrieved RAG Evidence:\n${citations.join("\n")}` : "No matching audit documents found.",
  ]
    .filter(Boolean)
    .join("\n\n");
}

async function runAdminAuditRag({
  question,
  sessionId = "admin-default",
  autoSync = true,
  docType = null,
  tableNumber = null,
}) {
  const normalizedSession = `admin-audit:${sessionId}`;
  const corpusSync = autoSync ? await syncOperationalAuditCorpus({ limitPerSource: 40 }) : null;

  const [citations, overview, frequentItems] = await Promise.all([
    retrieveAuditDocs({ query: question, docType, tableNumber, limit: 8 }),
    getAdminOverview(),
    getFrequentMenuItems({ limit: 5, onlyAvailable: false }),
  ]);

  const memory = new CachedPostgresChatMessageHistory({
    sessionId: normalizedSession,
    tableNumber: null,
  });

  const history = await memory.getMessages();
  let answer = "";
  let usedLlm = false;

  if (config.openrouter.apiKey) {
    try {
      const llm = new ChatOpenAI({
        model: config.openrouter.model,
        temperature: 0.1,
        apiKey: config.openrouter.apiKey,
        configuration: {
          baseURL: config.openrouter.baseUrl,
        },
        timeout: 25000,
      });

      const agent = createReactAgent({
        llm,
        tools: buildAdminAuditTools(),
        prompt: ADMIN_AUDIT_SYSTEM_PROMPT,
      });

      const contextHint =
        tableNumber || docType
          ? `[Filter hints: doc_type=${docType || "ANY"}, table_number=${tableNumber || "ANY"}] `
          : "";

      const result = await agent.invoke(
        {
          messages: [...history.slice(-8), new HumanMessage(`${contextHint}${question}`)],
        },
        { recursionLimit: 10 }
      );

      const finalMsg = result.messages[result.messages.length - 1];
      answer = typeof finalMsg.content === "string" ? finalMsg.content : JSON.stringify(finalMsg.content);
      usedLlm = Boolean(answer && answer.trim());
    } catch (err) {
      console.warn("[servox] Admin Audit Agent LLM failed, using deterministic RAG fallback:", err.message);
    }
  }

  if (!answer) {
    answer = buildDeterministicAuditFallback({ question, docs: citations, overview, frequentItems });
  }

  await memory.addMessages([new HumanMessage(question), new AIMessage(answer)]);

  return {
    session_id: normalizedSession,
    question,
    used_llm: usedLlm,
    model: usedLlm ? config.openrouter.model : "deterministic-rag-fallback",
    answer,
    citations: citations.map((d) => ({
      id: d.id,
      doc_type: d.doc_type,
      source_table: d.source_table,
      source_id: d.source_id,
      table_number: d.table_number,
      title: d.title,
      score: d.score,
      updated_at: d.updated_at,
    })),
    corpus_sync: corpusSync,
  };
}

module.exports = {
  runAdminAuditRag,
};
