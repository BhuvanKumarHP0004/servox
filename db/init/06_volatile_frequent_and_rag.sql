-- Volatile Demand Tracking & Agentic RAG Audit Corpus Schema

ALTER TABLE menu_items
  ADD COLUMN IF NOT EXISTS order_count INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_ordered_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_menu_items_frequent ON menu_items (order_count DESC, last_ordered_at DESC NULLS LAST);

CREATE TABLE IF NOT EXISTS audit_documents (
  id SERIAL PRIMARY KEY,
  doc_type VARCHAR(50) NOT NULL,
  source_table VARCHAR(60),
  source_id VARCHAR(120),
  table_number INTEGER,
  title VARCHAR(240) NOT NULL,
  content TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  search_vector TSVECTOR GENERATED ALWAYS AS (
    to_tsvector('english', COALESCE(title, '') || ' ' || COALESCE(content, ''))
  ) STORED,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_audit_documents_source_uniq
  ON audit_documents (source_table, source_id)
  WHERE source_table IS NOT NULL AND source_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_audit_documents_fts ON audit_documents USING GIN (search_vector);
CREATE INDEX IF NOT EXISTS idx_audit_documents_type_table ON audit_documents (doc_type, table_number, updated_at DESC);

-- Seed baseline Servox operational audit SOPs & SLA policies
INSERT INTO audit_documents (doc_type, source_table, source_id, title, content, metadata)
VALUES
  (
    'SYSTEM_POLICY',
    'policy',
    'kitchen-sla-5m',
    'Kitchen Preparation SLA & Delay Escalation Policy',
    'Standard kitchen preparation SLA is 5 minutes from order confirmation (orders.confirmed_at). Orders remaining in CONFIRMED or PREPARING beyond 5 minutes trigger a KITCHEN_DELAY operational alert (HIGH, or CRITICAL at 10+ minutes) and auto-create a HIGH-priority Waiter ASSISTANCE escalation task.',
    '{"sla_minutes": 5, "critical_minutes": 10}'::jsonb
  ),
  (
    'SYSTEM_POLICY',
    'policy',
    'waiter-sla-180s',
    'Waiter Response SLA & Escalation Policy',
    'Waiter tasks (SERVE_ORDER, ASSISTANCE, WATER_REFILL, BILL_REQUEST) must be acknowledged within 180 seconds (60 seconds for URGENT tasks). Pending tasks breaching SLA escalate to priority URGENT and trigger WAITER_SLA_BREACH alerts.',
    '{"default_sla_seconds": 180, "urgent_sla_seconds": 60}'::jsonb
  ),
  (
    'SYSTEM_POLICY',
    'policy',
    'inventory-and-gst-policy',
    'Inventory 86 Threshold & 5% GST Billing Policy',
    'Menu items track volatile stock_qty, is_available, low_stock_threshold (default 5), and order_count. Stock at or below low_stock_threshold triggers MENU_LOW_STOCK; stock 0 or toggled unavailable triggers MENU_OUT_OF_STOCK (86). Table billing applies 5% GST on active order subtotals and resets table status to VACANT on settlement.',
    '{"default_low_stock_threshold": 5, "gst_rate": 0.05}'::jsonb
  )
ON CONFLICT DO NOTHING;
