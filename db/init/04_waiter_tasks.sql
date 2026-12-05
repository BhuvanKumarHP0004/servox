-- Waiter Operations & Floor Service Tasks
-- Supports Kitchen -> Waiter pickup dispatch, Guest/Agent assistance calls, and Bill requests.

CREATE TABLE IF NOT EXISTS waiter_tasks (
  id SERIAL PRIMARY KEY,
  table_number INTEGER NOT NULL CHECK (table_number BETWEEN 1 AND 30),
  task_type VARCHAR(40) NOT NULL DEFAULT 'ASSISTANCE',
  order_id INTEGER REFERENCES orders(id) ON DELETE SET NULL,
  call_room_name VARCHAR(120),
  priority VARCHAR(20) NOT NULL DEFAULT 'NORMAL',
  notes TEXT NOT NULL DEFAULT '',
  assigned_waiter VARCHAR(80),
  status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_waiter_tasks_status_table ON waiter_tasks (status, table_number);
CREATE INDEX IF NOT EXISTS idx_waiter_tasks_order ON waiter_tasks (order_id);
