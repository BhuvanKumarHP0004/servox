-- Volatile Operational Fields & Real-Time Alerts Schema
-- Keeps volatile availability, SLA timers, table state, and active operational alerts in PostgreSQL.

ALTER TABLE menu_items
  ADD COLUMN IF NOT EXISTS low_stock_threshold INTEGER NOT NULL DEFAULT 5,
  ADD COLUMN IF NOT EXISTS prep_time_minutes INTEGER NOT NULL DEFAULT 10,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

ALTER TABLE restaurant_tables
  ADD COLUMN IF NOT EXISTS occupied_since TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS last_activity_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS has_active_alert BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS confirmed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS preparing_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS ready_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS served_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS sla_minutes INTEGER NOT NULL DEFAULT 5,
  ADD COLUMN IF NOT EXISTS delay_alerted BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE waiter_tasks
  ADD COLUMN IF NOT EXISTS acknowledged_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS sla_seconds INTEGER NOT NULL DEFAULT 180,
  ADD COLUMN IF NOT EXISTS escalated BOOLEAN NOT NULL DEFAULT FALSE;

CREATE TABLE IF NOT EXISTS operational_alerts (
  id SERIAL PRIMARY KEY,
  alert_type VARCHAR(50) NOT NULL,
  target_role VARCHAR(30) NOT NULL DEFAULT 'ALL',
  severity VARCHAR(20) NOT NULL DEFAULT 'WARNING',
  status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
  dedupe_key VARCHAR(120) UNIQUE,
  table_number INTEGER,
  order_id INTEGER REFERENCES orders(id) ON DELETE CASCADE,
  menu_item_id INTEGER REFERENCES menu_items(id) ON DELETE CASCADE,
  waiter_task_id INTEGER REFERENCES waiter_tasks(id) ON DELETE CASCADE,
  title VARCHAR(200) NOT NULL,
  message TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  acknowledged_by VARCHAR(80),
  acknowledged_at TIMESTAMPTZ,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_operational_alerts_status_role ON operational_alerts (status, target_role, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_operational_alerts_table ON operational_alerts (table_number, status);
CREATE INDEX IF NOT EXISTS idx_orders_sla_watch ON orders (status, delay_alerted, confirmed_at);
CREATE INDEX IF NOT EXISTS idx_waiter_tasks_sla_watch ON waiter_tasks (status, escalated, created_at);
