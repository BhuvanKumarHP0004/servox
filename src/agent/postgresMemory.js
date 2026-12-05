const { BaseListChatMessageHistory } = require("@langchain/core/chat_history");
const {
  mapChatMessagesToStoredMessages,
  mapStoredMessagesToChatMessages,
} = require("@langchain/core/messages");
const { pool, withTransaction } = require("../db/pool");
const { CACHE_KEYS, cacheGet, cacheSet, cacheDel } = require("../cache/redisCache");

const MEMORY_CACHE_TTL_SEC = 900;
const STATE_CACHE_TTL_SEC = 900;

async function ensureSession(sessionId, { tableNumber = null, callRoomName = null } = {}) {
  await pool.query(
    `INSERT INTO agent_sessions (session_id, table_number, call_room_name)
     VALUES ($1, $2, $3)
     ON CONFLICT (session_id) DO UPDATE
     SET table_number = COALESCE(EXCLUDED.table_number, agent_sessions.table_number),
         call_room_name = COALESCE(EXCLUDED.call_room_name, agent_sessions.call_room_name),
         updated_at = NOW();`,
    [sessionId, tableNumber, callRoomName]
  );
}

async function getSessionState(sessionId) {
  const cached = await cacheGet(CACHE_KEYS.agentState(sessionId));
  if (cached) return cached;

  const { rows } = await pool.query(
    `SELECT session_id, table_number, call_room_name, summary, state, updated_at
     FROM agent_sessions
     WHERE session_id = $1;`,
    [sessionId]
  );
  if (rows.length === 0) return null;

  await cacheSet(CACHE_KEYS.agentState(sessionId), rows[0], STATE_CACHE_TTL_SEC);
  return rows[0];
}

async function updateSessionState(sessionId, patch = {}, meta = {}) {
  await ensureSession(sessionId, meta);
  const { rows } = await pool.query(
    `UPDATE agent_sessions
     SET state = agent_sessions.state || $2::jsonb,
         table_number = COALESCE($3, agent_sessions.table_number),
         call_room_name = COALESCE($4, agent_sessions.call_room_name),
         updated_at = NOW()
     WHERE session_id = $1
     RETURNING session_id, table_number, call_room_name, summary, state, updated_at;`,
    [sessionId, JSON.stringify(patch), meta.tableNumber || null, meta.callRoomName || null]
  );

  const updated = rows[0];
  await cacheSet(CACHE_KEYS.agentState(sessionId), updated, STATE_CACHE_TTL_SEC);
  return updated;
}

class CachedPostgresChatMessageHistory extends BaseListChatMessageHistory {
  constructor({ sessionId, tableNumber = null, callRoomName = null, maxMessages = 30 }) {
    super();
    this.lc_namespace = ["servox", "memory", "postgres"];
    this.sessionId = sessionId;
    this.tableNumber = tableNumber;
    this.callRoomName = callRoomName;
    this.maxMessages = maxMessages;
  }

  async getMessages() {
    const cached = await cacheGet(CACHE_KEYS.agentMemory(this.sessionId));
    if (Array.isArray(cached)) {
      return mapStoredMessagesToChatMessages(cached);
    }

    const { rows } = await pool.query(
      `SELECT message_data
       FROM agent_chat_messages
       WHERE session_id = $1
       ORDER BY id DESC
       LIMIT $2;`,
      [this.sessionId, this.maxMessages]
    );

    const stored = rows.reverse().map((r) => r.message_data);
    await cacheSet(CACHE_KEYS.agentMemory(this.sessionId), stored, MEMORY_CACHE_TTL_SEC);
    return mapStoredMessagesToChatMessages(stored);
  }

  async addMessage(message) {
    await this.addMessages([message]);
  }

  async addMessages(messages) {
    if (!Array.isArray(messages) || messages.length === 0) return;

    const storedToAdd = mapChatMessagesToStoredMessages(messages);

    await withTransaction(async (client) => {
      await client.query(
        `INSERT INTO agent_sessions (session_id, table_number, call_room_name)
         VALUES ($1, $2, $3)
         ON CONFLICT (session_id) DO UPDATE
         SET table_number = COALESCE(EXCLUDED.table_number, agent_sessions.table_number),
             call_room_name = COALESCE(EXCLUDED.call_room_name, agent_sessions.call_room_name),
             updated_at = NOW();`,
        [this.sessionId, this.tableNumber, this.callRoomName]
      );

      for (const storedMsg of storedToAdd) {
        await client.query(
          `INSERT INTO agent_chat_messages (session_id, message_type, message_data)
           VALUES ($1, $2, $3::jsonb);`,
          [this.sessionId, storedMsg.type || "unknown", JSON.stringify(storedMsg)]
        );
      }
    });

    const existing = await cacheGet(CACHE_KEYS.agentMemory(this.sessionId));
    if (Array.isArray(existing)) {
      const merged = [...existing, ...storedToAdd].slice(-this.maxMessages);
      await cacheSet(CACHE_KEYS.agentMemory(this.sessionId), merged, MEMORY_CACHE_TTL_SEC);
    } else {
      await cacheDel(CACHE_KEYS.agentMemory(this.sessionId));
    }
  }

  async clear() {
    await pool.query("DELETE FROM agent_chat_messages WHERE session_id = $1;", [this.sessionId]);
    await pool.query(
      "UPDATE agent_sessions SET state = '{}'::jsonb, summary = '', updated_at = NOW() WHERE session_id = $1;",
      [this.sessionId]
    );
    await cacheDel(CACHE_KEYS.agentMemory(this.sessionId), CACHE_KEYS.agentState(this.sessionId));
  }
}

module.exports = {
  CachedPostgresChatMessageHistory,
  ensureSession,
  getSessionState,
  updateSessionState,
};
