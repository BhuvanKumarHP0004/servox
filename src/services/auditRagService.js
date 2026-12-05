const { pool, withTransaction } = require("../db/pool");

function httpError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

async function upsertAuditDocWithExecutor(executor, {
  doc_type = "ADMIN_AUDIT_NOTE",
  source_table = null,
  source_id = null,
  table_number = null,
  title,
  content,
  metadata = {},
}) {
  if (!title || !content) {
    throw httpError(400, "title and content are required for audit document ingestion");
  }

  if (source_table && source_id !== null && source_id !== undefined && String(source_id).length > 0) {
    const { rows } = await executor.query(
      `INSERT INTO audit_documents (doc_type, source_table, source_id, table_number, title, content, metadata)
       VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)
       ON CONFLICT (source_table, source_id)
       WHERE source_table IS NOT NULL AND source_id IS NOT NULL
       DO UPDATE SET
         doc_type = EXCLUDED.doc_type,
         table_number = EXCLUDED.table_number,
         title = EXCLUDED.title,
         content = EXCLUDED.content,
         metadata = EXCLUDED.metadata,
         updated_at = NOW()
       RETURNING id, doc_type, source_table, source_id, table_number, title, content, metadata, created_at, updated_at;`,
      [doc_type, source_table, String(source_id), table_number, title, content, JSON.stringify(metadata || {})]
    );
    return rows[0];
  }

  const { rows } = await executor.query(
    `INSERT INTO audit_documents (doc_type, source_table, source_id, table_number, title, content, metadata)
     VALUES ($1, NULL, NULL, $2, $3, $4, $5::jsonb)
     RETURNING id, doc_type, source_table, source_id, table_number, title, content, metadata, created_at, updated_at;`,
    [doc_type, table_number, title, content, JSON.stringify(metadata || {})]
  );
  return rows[0];
}

async function ingestAuditDocument(payload) {
  return upsertAuditDocWithExecutor(pool, payload);
}

async function syncOperationalAuditCorpus({ limitPerSource = 50 } = {}) {
  const limit = Math.min(Math.max(Number(limitPerSource) || 50, 1), 200);

  const [alertsRes, ordersRes, waiterRes, callsRes, menuRes] = await Promise.all([
    pool.query(
      `SELECT id, alert_type, target_role, severity, status, table_number, order_id, menu_item_id,
              waiter_task_id, title, message, metadata, acknowledged_by, acknowledged_at, resolved_at, created_at
       FROM operational_alerts
       ORDER BY updated_at DESC
       LIMIT $1;`,
      [limit]
    ),
    pool.query(
      `SELECT o.id, o.table_number, o.status, o.total_inr::float8 AS total_inr, o.notes,
              o.call_room_name, o.sla_minutes, o.delay_alerted, o.confirmed_at, o.ready_at, o.served_at,
              o.created_at,
              COALESCE(
                string_agg(oi.quantity || 'x ' || m.name || ' (INR ' || (oi.quantity * oi.unit_price_inr)::float8 || ')', ', ' ORDER BY oi.id),
                'no line items'
              ) AS items_summary
       FROM orders o
       LEFT JOIN order_items oi ON oi.order_id = o.id
       LEFT JOIN menu_items m ON m.id = oi.menu_item_id
       GROUP BY o.id
       ORDER BY o.updated_at DESC
       LIMIT $1;`,
      [limit]
    ),
    pool.query(
      `SELECT id, table_number, task_type, order_id, call_room_name, priority, notes,
              assigned_waiter, status, sla_seconds, escalated, acknowledged_at, completed_at, created_at
       FROM waiter_tasks
       ORDER BY updated_at DESC
       LIMIT $1;`,
      [limit]
    ),
    pool.query(
      `SELECT s.id, s.room_name, s.table_number, s.participant_identity, s.participant_name,
              s.stt_provider, s.llm_model, s.tts_provider, s.status, s.started_at, s.ended_at, s.created_at,
              COUNT(e.id)::int AS event_count
       FROM voice_call_sessions s
       LEFT JOIN voice_call_events e ON e.room_name = s.room_name
       GROUP BY s.id
       ORDER BY s.created_at DESC
       LIMIT $1;`,
      [limit]
    ),
    pool.query(
      `SELECT id, name, category, price_inr::float8 AS price_inr, stock_qty, is_available,
              low_stock_threshold, order_count, last_ordered_at, updated_at
       FROM menu_items
       WHERE order_count > 0 OR stock_qty <= low_stock_threshold OR is_available = FALSE
       ORDER BY order_count DESC, stock_qty ASC
       LIMIT $1;`,
      [limit]
    ),
  ]);

  return withTransaction(async (client) => {

    for (const a of alertsRes.rows) {
      await upsertAuditDocWithExecutor(client, {
        doc_type: "ALERT_AUDIT",
        source_table: "operational_alerts",
        source_id: a.id,
        table_number: a.table_number,
        title: `[${a.severity}] ${a.alert_type}: ${a.title}`,
        content: [
          `Alert #${a.id} (${a.alert_type}) status=${a.status}, severity=${a.severity}, target_role=${a.target_role}.`,
          a.table_number ? `Table ${a.table_number}.` : "Global/menu alert.",
          a.message,
          a.acknowledged_by ? `Acknowledged by ${a.acknowledged_by} at ${a.acknowledged_at}.` : "Unacknowledged.",
          a.resolved_at ? `Resolved at ${a.resolved_at}.` : "Still unresolved.",
        ].join(" "),
        metadata: {
          alert_id: a.id,
          alert_type: a.alert_type,
          severity: a.severity,
          status: a.status,
          target_role: a.target_role,
          order_id: a.order_id,
          menu_item_id: a.menu_item_id,
          waiter_task_id: a.waiter_task_id,
          created_at: a.created_at,
        },
      });
    }

    for (const o of ordersRes.rows) {
      await upsertAuditDocWithExecutor(client, {
        doc_type: "ORDER_AUDIT",
        source_table: "orders",
        source_id: o.id,
        table_number: o.table_number,
        title: `Order #${o.id} Table ${o.table_number} (${o.status}) INR ${o.total_inr}`,
        content: [
          `Order #${o.id} for Table ${o.table_number} has status=${o.status}, total=INR ${o.total_inr}.`,
          `Items: ${o.items_summary}.`,
          `SLA=${o.sla_minutes}m, delay_alerted=${o.delay_alerted}.`,
          o.call_room_name ? `Voice call room=${o.call_room_name}.` : "Manual/API order.",
          o.notes ? `Notes: ${o.notes}.` : "",
        ]
          .filter(Boolean)
          .join(" "),
        metadata: {
          order_id: o.id,
          status: o.status,
          total_inr: o.total_inr,
          delay_alerted: o.delay_alerted,
          confirmed_at: o.confirmed_at,
          ready_at: o.ready_at,
          served_at: o.served_at,
          call_room_name: o.call_room_name,
        },
      });
    }

    for (const w of waiterRes.rows) {
      await upsertAuditDocWithExecutor(client, {
        doc_type: "WAITER_AUDIT",
        source_table: "waiter_tasks",
        source_id: w.id,
        table_number: w.table_number,
        title: `Waiter Task #${w.id} (${w.task_type}) Table ${w.table_number} [${w.status}]`,
        content: [
          `Waiter task #${w.id} type=${w.task_type} for Table ${w.table_number}, priority=${w.priority}, status=${w.status}.`,
          `SLA=${w.sla_seconds}s, escalated=${w.escalated}.`,
          w.assigned_waiter ? `Assigned waiter: ${w.assigned_waiter}.` : "Unassigned.",
          w.notes ? `Notes: ${w.notes}.` : "",
        ]
          .filter(Boolean)
          .join(" "),
        metadata: {
          waiter_task_id: w.id,
          task_type: w.task_type,
          priority: w.priority,
          status: w.status,
          escalated: w.escalated,
          assigned_waiter: w.assigned_waiter,
          created_at: w.created_at,
        },
      });
    }

    for (const c of callsRes.rows) {
      await upsertAuditDocWithExecutor(client, {
        doc_type: "VOICE_CALL_AUDIT",
        source_table: "voice_call_sessions",
        source_id: c.room_name,
        table_number: c.table_number,
        title: `Voice Call ${c.room_name}${c.table_number ? ` (Table ${c.table_number})` : ""} [${c.status}]`,
        content: [
          `HeyKoala voice session ${c.room_name} participant=${c.participant_name} (${c.participant_identity}),`,
          `table=${c.table_number || "unassigned"}, status=${c.status}, events=${c.event_count}.`,
          `Pipeline: stt=${c.stt_provider}, llm=${c.llm_model}, tts=${c.tts_provider}.`,
        ].join(" "),
        metadata: {
          call_session_id: c.id,
          room_name: c.room_name,
          status: c.status,
          llm_model: c.llm_model,
          event_count: c.event_count,
          started_at: c.started_at,
          ended_at: c.ended_at,
        },
      });
    }

    for (const m of menuRes.rows) {
      const stockState = !m.is_available || m.stock_qty <= 0 ? "OUT_OF_STOCK_86" : m.stock_qty <= m.low_stock_threshold ? "LOW_STOCK" : "IN_STOCK";
      await upsertAuditDocWithExecutor(client, {
        doc_type: "INVENTORY_AUDIT",
        source_table: "menu_items",
        source_id: m.id,
        table_number: null,
        title: `Menu Audit: ${m.name} (${m.category}) [${stockState}]`,
        content: [
          `Dish ${m.name} (#${m.id}, ${m.category}, INR ${m.price_inr}) has stock_qty=${m.stock_qty},`,
          `is_available=${m.is_available}, low_stock_threshold=${m.low_stock_threshold},`,
          `order_count=${m.order_count}, last_ordered_at=${m.last_ordered_at || "never"}, state=${stockState}.`,
        ].join(" "),
        metadata: {
          menu_item_id: m.id,
          category: m.category,
          stock_qty: m.stock_qty,
          is_available: m.is_available,
          order_count: m.order_count,
          stock_state: stockState,
        },
      });
    }

    const totalUpserted =
      alertsRes.rows.length +
      ordersRes.rows.length +
      waiterRes.rows.length +
      callsRes.rows.length +
      menuRes.rows.length;

    return {
      synced_at: new Date().toISOString(),
      counts: {
        alerts: alertsRes.rows.length,
        orders: ordersRes.rows.length,
        waiter_tasks: waiterRes.rows.length,
        voice_calls: callsRes.rows.length,
        inventory: menuRes.rows.length,
        total_upserted: totalUpserted,
      },
    };
  });
}

async function retrieveAuditDocs({ query = "", docType = null, tableNumber = null, limit = 8 } = {}) {
  const safeLimit = Math.min(Math.max(Number(limit) || 8, 1), 30);
  const trimmed = String(query || "").trim();
  const normalizedType = docType ? String(docType).trim().toUpperCase() : null;
  const tbl = tableNumber !== null && tableNumber !== undefined && tableNumber !== "" ? Number(tableNumber) : null;

  if (trimmed) {
    const ftsRes = await pool.query(
      `SELECT id, doc_type, source_table, source_id, table_number, title, content, metadata,
              updated_at,
              ts_rank(search_vector, websearch_to_tsquery('english', $1::text))::float8 AS score
       FROM audit_documents
       WHERE search_vector @@ websearch_to_tsquery('english', $1::text)
         AND ($2::varchar IS NULL OR doc_type = $2::varchar)
         AND ($3::int IS NULL OR table_number = $3::int)
       ORDER BY score DESC, updated_at DESC
       LIMIT $4::int;`,
      [trimmed, normalizedType, tbl, safeLimit]
    );
    if (ftsRes.rows.length > 0) {
      return ftsRes.rows;
    }

    // Fallback substring match for room names, IDs, or multi-token terms that FTS misses
    const tokens = trimmed.split(/\s+/).filter((t) => t.length >= 2).slice(0, 5);
    const patterns = tokens.length > 0 ? tokens.map((t) => `%${t}%`) : [`%${trimmed}%`];
    const likeRes = await pool.query(
      `SELECT id, doc_type, source_table, source_id, table_number, title, content, metadata,
              updated_at, 0.25::float8 AS score
       FROM audit_documents
       WHERE ($2::varchar IS NULL OR doc_type = $2::varchar)
         AND ($3::int IS NULL OR table_number = $3::int)
         AND (
           title ILIKE ANY($1::text[])
           OR content ILIKE ANY($1::text[])
           OR COALESCE(source_id, '') ILIKE ANY($1::text[])
         )
       ORDER BY updated_at DESC
       LIMIT $4::int;`,
      [patterns, normalizedType, tbl, safeLimit]
    );
    return likeRes.rows;
  }

  const recentRes = await pool.query(
    `SELECT id, doc_type, source_table, source_id, table_number, title, content, metadata,
            updated_at, 1.0::float8 AS score
     FROM audit_documents
     WHERE ($1::varchar IS NULL OR doc_type = $1::varchar)
       AND ($2::int IS NULL OR table_number = $2::int)
     ORDER BY updated_at DESC
     LIMIT $3::int;`,
    [normalizedType, tbl, safeLimit]
  );
  return recentRes.rows;
}

async function listAuditDocuments({ docType = null, tableNumber = null, limit = 50 } = {}) {
  const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 200);
  const normalizedType = docType ? String(docType).trim().toUpperCase() : null;
  const tbl = tableNumber !== null && tableNumber !== undefined && tableNumber !== "" ? Number(tableNumber) : null;

  const [docsRes, countsRes] = await Promise.all([
    pool.query(
      `SELECT id, doc_type, source_table, source_id, table_number, title, content, metadata, created_at, updated_at
       FROM audit_documents
       WHERE ($1::varchar IS NULL OR doc_type = $1::varchar)
         AND ($2::int IS NULL OR table_number = $2::int)
       ORDER BY updated_at DESC, id DESC
       LIMIT $3::int;`,
      [normalizedType, tbl, safeLimit]
    ),
    pool.query(
      `SELECT doc_type, COUNT(*)::int AS count
       FROM audit_documents
       GROUP BY doc_type
       ORDER BY count DESC, doc_type ASC;`
    ),
  ]);

  return {
    documents: docsRes.rows,
    count: docsRes.rows.length,
    by_doc_type: countsRes.rows,
  };
}

module.exports = {
  ingestAuditDocument,
  syncOperationalAuditCorpus,
  retrieveAuditDocs,
  listAuditDocuments,
};
