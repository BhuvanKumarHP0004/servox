-- LangChain Agentic DB Memory Tables
-- Stores durable conversation sessions, structured state, and serialized LangChain BaseMessage history.

CREATE TABLE IF NOT EXISTS agent_sessions (
  session_id VARCHAR(120) PRIMARY KEY,
  table_number INTEGER,
  call_room_name VARCHAR(120),
  summary TEXT NOT NULL DEFAULT '',
  state JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS agent_chat_messages (
  id BIGSERIAL PRIMARY KEY,
  session_id VARCHAR(120) NOT NULL REFERENCES agent_sessions(session_id) ON DELETE CASCADE,
  message_type VARCHAR(30) NOT NULL,
  message_data JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_agent_chat_messages_session ON agent_chat_messages (session_id, id);
CREATE INDEX IF NOT EXISTS idx_agent_sessions_table ON agent_sessions (table_number);
