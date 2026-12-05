-- Servox PostgreSQL 16 Schema
-- Combines TableFlow core restaurant operations with HeyKoala Voice Call & Event tracking.

CREATE TABLE IF NOT EXISTS menu_items (
  id SERIAL PRIMARY KEY,
  name VARCHAR(120) NOT NULL UNIQUE,
  category VARCHAR(60) NOT NULL,
  price_inr NUMERIC(8,2) NOT NULL,
  stock_qty INTEGER NOT NULL DEFAULT 20,
  is_available BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS regional_aliases (
  id SERIAL PRIMARY KEY,
  menu_item_id INTEGER NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
  alias_phrase VARCHAR(120) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS restaurant_tables (
  table_number INTEGER PRIMARY KEY CHECK (table_number BETWEEN 1 AND 30),
  status VARCHAR(30) NOT NULL DEFAULT 'VACANT',
  active_call_room VARCHAR(120),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  table_number INTEGER NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'DRAFT',
  total_inr NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  notes TEXT NOT NULL DEFAULT '',
  call_room_name VARCHAR(120),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS order_items (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  menu_item_id INTEGER NOT NULL REFERENCES menu_items(id),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price_inr NUMERIC(8,2) NOT NULL DEFAULT 0.00,
  modifiers TEXT NOT NULL DEFAULT ''
);

-- HeyKoala Web Call & Call Event Webhook persistence
CREATE TABLE IF NOT EXISTS voice_call_sessions (
  id SERIAL PRIMARY KEY,
  room_name VARCHAR(120) NOT NULL UNIQUE,
  agent_name VARCHAR(120),
  table_number INTEGER,
  participant_identity VARCHAR(120) NOT NULL,
  participant_name VARCHAR(120) NOT NULL,
  stt_provider VARCHAR(80),
  llm_model VARCHAR(120),
  tts_provider VARCHAR(80),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  status VARCHAR(40) NOT NULL DEFAULT 'CREATED',
  started_at TIMESTAMPTZ,
  ended_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS voice_call_events (
  id SERIAL PRIMARY KEY,
  room_name VARCHAR(120) NOT NULL,
  event_type VARCHAR(60) NOT NULL,
  participant_identity VARCHAR(120),
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  received_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_table_status ON orders (table_number, status);
CREATE INDEX IF NOT EXISTS idx_regional_aliases_item ON regional_aliases (menu_item_id);
CREATE INDEX IF NOT EXISTS idx_voice_call_events_room ON voice_call_events (room_name);
CREATE INDEX IF NOT EXISTS idx_voice_call_sessions_table ON voice_call_sessions (table_number);
