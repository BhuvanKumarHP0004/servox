const { pool } = require("../db/pool");
const { listAlerts } = require("./alertService");

async function getAdminOverview() {
  const [tableStats, orderStats, waiterStats, callStats, stockAlerts, activeAlerts] =
    await Promise.all([
      pool.query(`
        SELECT status, COUNT(*)::int AS count
        FROM restaurant_tables
        GROUP BY status;
      `),
      pool.query(`
        SELECT COUNT(*) FILTER (WHERE status IN ('CONFIRMED', 'PREPARING', 'READY'))::int AS active_kitchen_orders,
               COUNT(*) FILTER (WHERE status IN ('CONFIRMED', 'PREPARING') AND delay_alerted = TRUE)::int AS delayed_kitchen_orders,
               COUNT(*) FILTER (WHERE status = 'SETTLED' AND created_at >= CURRENT_DATE)::int AS settled_today,
               COALESCE(SUM(total_inr) FILTER (WHERE status = 'SETTLED' AND created_at >= CURRENT_DATE), 0)::float8 AS settled_subtotal_today_inr,
               COALESCE(SUM(total_inr) FILTER (WHERE status NOT IN ('SETTLED', 'CANCELLED')), 0)::float8 AS open_subtotal_inr
        FROM orders;
      `),
      pool.query(`
        SELECT COUNT(*) FILTER (WHERE status IN ('PENDING', 'ACKNOWLEDGED', 'IN_PROGRESS'))::int AS open_waiter_tasks,
               COUNT(*) FILTER (WHERE status = 'PENDING' AND escalated = TRUE)::int AS escalated_waiter_tasks
        FROM waiter_tasks;
      `),
      pool.query(`
        SELECT COUNT(*) FILTER (WHERE status IN ('CREATED', 'STARTED'))::int AS active_voice_sessions,
               COUNT(*)::int AS total_voice_sessions
        FROM voice_call_sessions;
      `),
      pool.query(`
        SELECT id, name, category, stock_qty, low_stock_threshold, is_available, updated_at
        FROM menu_items
        WHERE is_available = FALSE OR stock_qty <= low_stock_threshold
        ORDER BY stock_qty ASC, name ASC;
      `),
      listAlerts({ status: "ACTIVE", limit: 25 }),
    ]);

  const subtotalToday = orderStats.rows[0]?.settled_subtotal_today_inr || 0;
  return {
    tables_by_status: tableStats.rows.reduce((acc, row) => {
      acc[row.status] = row.count;
      return acc;
    }, {}),
    orders: {
      active_kitchen_orders: orderStats.rows[0]?.active_kitchen_orders || 0,
      delayed_kitchen_orders: orderStats.rows[0]?.delayed_kitchen_orders || 0,
      settled_today: orderStats.rows[0]?.settled_today || 0,
      settled_subtotal_today_inr: subtotalToday,
      settled_total_with_gst_today_inr: Number((subtotalToday * 1.05).toFixed(2)),
      open_subtotal_inr: orderStats.rows[0]?.open_subtotal_inr || 0,
    },
    waiter: {
      open_tasks: waiterStats.rows[0]?.open_waiter_tasks || 0,
      escalated_tasks: waiterStats.rows[0]?.escalated_waiter_tasks || 0,
    },
    voice_calls: {
      active_sessions: callStats.rows[0]?.active_voice_sessions || 0,
      total_sessions: callStats.rows[0]?.total_voice_sessions || 0,
    },
    alerts: {
      active_count: activeAlerts.length,
      items: activeAlerts,
    },
    low_stock_or_86_items: stockAlerts.rows,
    generated_at: new Date().toISOString(),
  };
}

async function listCallSessions({ limit = 30 } = {}) {
  const { rows } = await pool.query(
    `SELECT s.id,
            s.room_name,
            s.agent_name,
            s.table_number,
            s.participant_identity,
            s.participant_name,
            s.stt_provider,
            s.llm_model,
            s.tts_provider,
            s.metadata,
            s.status,
            s.started_at,
            s.ended_at,
            s.created_at,
            COALESCE(
              json_agg(
                json_build_object(
                  'event_type', e.event_type,
                  'participant_identity', e.participant_identity,
                  'received_at', e.received_at
                )
                ORDER BY e.received_at ASC
              ) FILTER (WHERE e.id IS NOT NULL),
              '[]'::json
            ) AS events
     FROM voice_call_sessions s
     LEFT JOIN voice_call_events e ON e.room_name = s.room_name
     GROUP BY s.id
     ORDER BY s.created_at DESC
     LIMIT $1;`,
    [limit]
  );
  return rows;
}

async function getDbConnectionsReport() {
  const { checkDbHealth } = require("../db/pool");
  const { CACHE_KEYS, checkCacheHealth, listCacheKeys } = require("../cache/redisCache");

  const pgStart = Date.now();
  const [pgConnected, pgActivityRes, pgTablesRes, redisHealth, cacheSnapshot] = await Promise.all([
    checkDbHealth(),
    pool.query(`
      SELECT current_database() AS database,
             current_user AS user,
             version() AS server_version,
             COUNT(*)::int AS active_connections,
             COUNT(*) FILTER (WHERE state = 'active')::int AS running_queries
      FROM pg_stat_activity
      WHERE datname = current_database();
    `),
    pool.query(`
      SELECT table_name,
             (xpath(
               '/row/cnt/text()',
               query_to_xml(format('SELECT count(*) AS cnt FROM %I.%I', table_schema, table_name), false, true, '')
             ))[1]::text::int AS row_count,
             pg_size_pretty(pg_total_relation_size(quote_ident(table_schema) || '.' || quote_ident(table_name))) AS total_size
      FROM information_schema.tables
      WHERE table_schema = 'public'
      ORDER BY table_name;
    `),
    checkCacheHealth(),
    listCacheKeys("servox:*"),
  ]);
  const pgLatencyMs = Date.now() - pgStart;

  return {
    checked_at: new Date().toISOString(),
    postgresql: {
      connected: Boolean(pgConnected),
      latency_ms: pgLatencyMs,
      ...(pgActivityRes.rows[0] || {}),
      pool: {
        total_count: pool.totalCount,
        idle_count: pool.idleCount,
        waiting_count: pool.waitingCount,
      },
      table_count: pgTablesRes.rows.length,
      tables: pgTablesRes.rows,
    },
    redis: {
      auth_required: false,
      connection: redisHealth,
      cached_key_patterns: Object.keys(CACHE_KEYS),
      ...cacheSnapshot,
    },
    volatile_fields_policy: {
      source_of_truth: "postgresql",
      always_live_in_db: [
        "menu_items.stock_qty",
        "menu_items.is_available",
        "menu_items.order_count",
        "menu_items.last_ordered_at",
        "restaurant_tables.status",
        "restaurant_tables.has_active_alert",
        "orders.status",
        "orders.delay_alerted",
        "waiter_tasks.status",
        "waiter_tasks.escalated",
        "operational_alerts.status",
      ],
      cached_in_redis_with_ttl: [
        "servox:menu:all (30s TTL)",
        "servox:menu:frequent (60s TTL, top ordered dishes)",
        "servox:agent:memory:{sessionId} (3600s TTL)",
        "servox:agent:state:{sessionId} (3600s TTL)",
      ],
    },
  };
}

module.exports = {
  getAdminOverview,
  listCallSessions,
  getDbConnectionsReport,
};
