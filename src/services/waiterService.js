const config = require("../config/env");
const { pool, withTransaction } = require("../db/pool");
const { raiseAlert, resolveAlertByKey } = require("./alertService");

const waiterSubscribers = new Set();

function httpError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function broadcastWaiterEvent(event, payload) {
  const frame = `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const res of waiterSubscribers) {
    try {
      res.write(frame);
    } catch {
      waiterSubscribers.delete(res);
    }
  }
}

function subscribeWaiterStream(req, res) {
  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
  });
  res.write(
    `event: connected\ndata: ${JSON.stringify({
      status: "connected",
      channel: "waiter",
      timestamp: new Date().toISOString(),
    })}\n\n`
  );
  waiterSubscribers.add(res);

  const keepAlive = setInterval(() => {
    try {
      res.write(": ping\n\n");
    } catch {
      clearInterval(keepAlive);
      waiterSubscribers.delete(res);
    }
  }, 25000);

  req.on("close", () => {
    clearInterval(keepAlive);
    waiterSubscribers.delete(res);
  });
}

async function listWaiterTasks({ status = null, tableNumber = null, limit = 50 } = {}) {
  const conditions = [];
  const params = [];

  if (status) {
    params.push(status.toUpperCase());
    conditions.push(`status = $${params.length}`);
  }
  if (tableNumber !== null) {
    params.push(tableNumber);
    conditions.push(`table_number = $${params.length}`);
  }

  params.push(limit);
  const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const { rows } = await pool.query(
    `SELECT id, table_number, task_type, order_id, call_room_name, priority, notes,
            assigned_waiter, status, sla_seconds, escalated,
            acknowledged_at, completed_at, created_at, updated_at
     FROM waiter_tasks
     ${whereSql}
     ORDER BY CASE priority WHEN 'URGENT' THEN 1 WHEN 'HIGH' THEN 2 WHEN 'NORMAL' THEN 3 ELSE 4 END, created_at ASC
     LIMIT $${params.length};`,
    params
  );

  return rows;
}

async function createWaiterTask({
  table_number,
  task_type = "ASSISTANCE",
  order_id = null,
  call_room_name = null,
  priority = "NORMAL",
  notes = "",
  assigned_waiter = null,
  sla_seconds = null,
}) {
  const normalizedType = task_type.toUpperCase();
  const normalizedPriority = priority.toUpperCase();
  const resolvedSla =
    sla_seconds || (normalizedPriority === "URGENT" ? 60 : config.alerts.waiterDelaySeconds);

  const { rows } = await pool.query(
    `INSERT INTO waiter_tasks (
       table_number, task_type, order_id, call_room_name, priority, notes, assigned_waiter, status, sla_seconds
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, 'PENDING', $8)
     RETURNING *;`,
    [
      table_number,
      normalizedType,
      order_id,
      call_room_name,
      normalizedPriority,
      notes,
      assigned_waiter,
      resolvedSla,
    ]
  );

  const task = rows[0];
  await pool.query(
    "UPDATE restaurant_tables SET last_activity_at = NOW(), updated_at = NOW() WHERE table_number = $1;",
    [table_number]
  );
  broadcastWaiterEvent("waiter_task_created", task);

  let alertType = "WAITER_ALERT";
  if (normalizedType === "BILL_REQUEST") alertType = "BILL_REQUEST_ALERT";
  else if (normalizedType === "SERVE_ORDER") alertType = "ORDER_READY_ALERT";

  await raiseAlert({
    alert_type: alertType,
    target_role: normalizedType === "BILL_REQUEST" ? "ALL" : "WAITER",
    severity: normalizedPriority === "URGENT" ? "CRITICAL" : normalizedPriority === "HIGH" ? "HIGH" : "WARNING",
    dedupe_key: `waiter-task-${task.id}`,
    table_number,
    order_id,
    waiter_task_id: task.id,
    title: `Waiter Alert (${normalizedType}): Table ${table_number}`,
    message: notes || `${normalizedType} requested at Table ${table_number}.`,
    metadata: { task_type: normalizedType, priority: normalizedPriority, sla_seconds: resolvedSla },
  });

  return task;
}

async function updateWaiterTaskStatus(taskId, { status, assigned_waiter = undefined }) {
  const normalized = status.toUpperCase();
  const valid = new Set(["PENDING", "ACKNOWLEDGED", "IN_PROGRESS", "COMPLETED", "CANCELLED"]);
  if (!valid.has(normalized)) {
    throw httpError(400, `Unsupported waiter task status: ${status}`);
  }

  const updated = await withTransaction(async (client) => {
    const existing = await client.query(
      "SELECT id, table_number, task_type, order_id FROM waiter_tasks WHERE id = $1 FOR UPDATE;",
      [taskId]
    );
    if (existing.rowCount === 0) {
      throw httpError(404, "Waiter task not found");
    }

    const row = existing.rows[0];
    const { rows } = await client.query(
      `UPDATE waiter_tasks
       SET status = $1::varchar,
           assigned_waiter = COALESCE($2, assigned_waiter),
           acknowledged_at = CASE WHEN $1::varchar IN ('ACKNOWLEDGED', 'IN_PROGRESS') THEN COALESCE(acknowledged_at, NOW()) ELSE acknowledged_at END,
           completed_at = CASE WHEN $1::varchar IN ('COMPLETED', 'CANCELLED') THEN NOW() ELSE completed_at END,
           updated_at = NOW()
       WHERE id = $3
       RETURNING *;`,
      [normalized, assigned_waiter ?? null, taskId]
    );

    if (normalized === "COMPLETED" && row.task_type === "SERVE_ORDER" && row.order_id) {
      await client.query(
        "UPDATE orders SET status = 'SERVED', served_at = NOW(), updated_at = NOW() WHERE id = $1 AND status = 'READY';",
        [row.order_id]
      );
      await client.query(
        "UPDATE restaurant_tables SET status = 'SERVED', last_activity_at = NOW(), updated_at = NOW() WHERE table_number = $1;",
        [row.table_number]
      );
    }

    return rows[0];
  });

  if (normalized !== "PENDING") {
    await Promise.all([
      resolveAlertByKey(`waiter-task-${taskId}`),
      resolveAlertByKey(`waiter-sla-task-${taskId}`),
    ]);
  }

  broadcastWaiterEvent("waiter_task_updated", updated);
  return updated;
}

async function resolveWaiterTasksByTable(tableNumber, taskTypes = ["BILL_REQUEST"]) {
  const { rows } = await pool.query(
    `UPDATE waiter_tasks
     SET status = 'COMPLETED', completed_at = NOW(), updated_at = NOW()
     WHERE table_number = $1
       AND task_type = ANY($2::text[])
       AND status IN ('PENDING', 'ACKNOWLEDGED', 'IN_PROGRESS')
     RETURNING id;`,
    [tableNumber, taskTypes]
  );
  for (const r of rows) {
    await Promise.all([
      resolveAlertByKey(`waiter-task-${r.id}`),
      resolveAlertByKey(`waiter-sla-task-${r.id}`),
    ]);
  }
}

async function getWaiterFloorView() {
  const { rows } = await pool.query(`
    SELECT t.table_number,
           t.status AS table_status,
           t.active_call_room,
           t.has_active_alert,
           t.occupied_since,
           t.last_activity_at,
           t.updated_at,
           COALESCE(
             json_agg(
               DISTINCT jsonb_build_object(
                 'id', wt.id,
                 'task_type', wt.task_type,
                 'priority', wt.priority,
                 'status', wt.status,
                 'escalated', wt.escalated,
                 'notes', wt.notes,
                 'order_id', wt.order_id
               )
             ) FILTER (WHERE wt.id IS NOT NULL AND wt.status IN ('PENDING', 'ACKNOWLEDGED', 'IN_PROGRESS')),
             '[]'::json
           ) AS open_tasks
    FROM restaurant_tables t
    LEFT JOIN waiter_tasks wt ON wt.table_number = t.table_number
    GROUP BY t.table_number
    ORDER BY t.table_number ASC;
  `);
  return rows;
}

module.exports = {
  subscribeWaiterStream,
  broadcastWaiterEvent,
  listWaiterTasks,
  createWaiterTask,
  updateWaiterTaskStatus,
  resolveWaiterTasksByTable,
  getWaiterFloorView,
};
