const config = require("../config/env");
const { pool } = require("../db/pool");

const alertSubscribers = new Set();

function httpError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function broadcastAlertEvent(event, alert) {
  const frame = `event: ${event}\ndata: ${JSON.stringify(alert)}\n\n`;
  for (const sub of alertSubscribers) {
    if (
      sub.role &&
      sub.role !== "ALL" &&
      alert.target_role &&
      alert.target_role !== "ALL" &&
      alert.target_role !== sub.role
    ) {
      continue;
    }
    try {
      sub.res.write(frame);
    } catch {
      alertSubscribers.delete(sub);
    }
  }
}

function subscribeAlertStream(req, res) {
  const role = req.query.role ? String(req.query.role).toUpperCase() : "ALL";
  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
  });
  res.write(
    `event: connected\ndata: ${JSON.stringify({
      status: "connected",
      channel: "alerts",
      role,
      timestamp: new Date().toISOString(),
    })}\n\n`
  );

  const sub = { res, role };
  alertSubscribers.add(sub);

  const keepAlive = setInterval(() => {
    try {
      res.write(": ping\n\n");
    } catch {
      clearInterval(keepAlive);
      alertSubscribers.delete(sub);
    }
  }, 25000);

  req.on("close", () => {
    clearInterval(keepAlive);
    alertSubscribers.delete(sub);
  });
}

async function syncTableAlertFlag(tableNumber) {
  if (!tableNumber) return;
  await pool.query(
    `UPDATE restaurant_tables
     SET has_active_alert = EXISTS (
       SELECT 1 FROM operational_alerts
       WHERE table_number = $1 AND status IN ('ACTIVE', 'ACKNOWLEDGED')
     ),
     updated_at = NOW()
     WHERE table_number = $1;`,
    [tableNumber]
  );
}

async function raiseAlert({
  alert_type,
  target_role = "ALL",
  severity = "WARNING",
  dedupe_key = null,
  table_number = null,
  order_id = null,
  menu_item_id = null,
  waiter_task_id = null,
  title,
  message,
  metadata = {},
}) {
  let alertRow;
  let isNewOrReactivated = true;

  if (dedupe_key) {
    const existing = await pool.query(
      "SELECT id, status FROM operational_alerts WHERE dedupe_key = $1;",
      [dedupe_key]
    );
    if (existing.rowCount > 0 && existing.rows[0].status !== "RESOLVED") {
      isNewOrReactivated = false;
    }

    const { rows } = await pool.query(
      `INSERT INTO operational_alerts (
         alert_type, target_role, severity, status, dedupe_key,
         table_number, order_id, menu_item_id, waiter_task_id,
         title, message, metadata
       )
       VALUES ($1, $2, $3, 'ACTIVE', $4, $5, $6, $7, $8, $9, $10, $11::jsonb)
       ON CONFLICT (dedupe_key) DO UPDATE
       SET severity = EXCLUDED.severity,
           title = EXCLUDED.title,
           message = EXCLUDED.message,
           metadata = EXCLUDED.metadata,
           status = CASE WHEN operational_alerts.status = 'RESOLVED' THEN 'ACTIVE' ELSE operational_alerts.status END,
           resolved_at = CASE WHEN operational_alerts.status = 'RESOLVED' THEN NULL ELSE operational_alerts.resolved_at END,
           updated_at = NOW()
       RETURNING *;`,
      [
        alert_type,
        target_role,
        severity,
        dedupe_key,
        table_number,
        order_id,
        menu_item_id,
        waiter_task_id,
        title,
        message,
        JSON.stringify(metadata),
      ]
    );
    alertRow = rows[0];
  } else {
    const { rows } = await pool.query(
      `INSERT INTO operational_alerts (
         alert_type, target_role, severity, status,
         table_number, order_id, menu_item_id, waiter_task_id,
         title, message, metadata
       )
       VALUES ($1, $2, $3, 'ACTIVE', $4, $5, $6, $7, $8, $9, $10::jsonb)
       RETURNING *;`,
      [
        alert_type,
        target_role,
        severity,
        table_number,
        order_id,
        menu_item_id,
        waiter_task_id,
        title,
        message,
        JSON.stringify(metadata),
      ]
    );
    alertRow = rows[0];
  }

  if (table_number) {
    await syncTableAlertFlag(table_number);
  }
  if (isNewOrReactivated) {
    broadcastAlertEvent("alert_triggered", alertRow);
  }
  return { alert: alertRow, isNew: isNewOrReactivated };
}

async function resolveAlertByKey(dedupeKey) {
  const { rows } = await pool.query(
    `UPDATE operational_alerts
     SET status = 'RESOLVED', resolved_at = NOW(), updated_at = NOW()
     WHERE dedupe_key = $1 AND status IN ('ACTIVE', 'ACKNOWLEDGED')
     RETURNING *;`,
    [dedupeKey]
  );
  if (rows.length > 0) {
    for (const row of rows) {
      if (row.table_number) await syncTableAlertFlag(row.table_number);
      broadcastAlertEvent("alert_resolved", row);
    }
  }
  return rows;
}

async function resolveAlertsByTable(tableNumber) {
  const { rows } = await pool.query(
    `UPDATE operational_alerts
     SET status = 'RESOLVED', resolved_at = NOW(), updated_at = NOW()
     WHERE table_number = $1 AND status IN ('ACTIVE', 'ACKNOWLEDGED')
     RETURNING *;`,
    [tableNumber]
  );
  await syncTableAlertFlag(tableNumber);
  for (const row of rows) {
    broadcastAlertEvent("alert_resolved", row);
  }
  return rows;
}

async function listAlerts({
  status = "ACTIVE",
  targetRole = null,
  alertType = null,
  tableNumber = null,
  limit = 100,
} = {}) {
  const conditions = [];
  const params = [];

  if (status && status !== "ALL") {
    params.push(status.toUpperCase());
    conditions.push(`status = $${params.length}`);
  }
  if (targetRole && targetRole !== "ALL") {
    params.push(targetRole.toUpperCase());
    conditions.push(`(target_role = $${params.length} OR target_role = 'ALL')`);
  }
  if (alertType) {
    params.push(alertType.toUpperCase());
    conditions.push(`alert_type = $${params.length}`);
  }
  if (tableNumber !== null) {
    params.push(tableNumber);
    conditions.push(`table_number = $${params.length}`);
  }

  params.push(limit);
  const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const { rows } = await pool.query(
    `SELECT *
     FROM operational_alerts
     ${whereSql}
     ORDER BY CASE severity WHEN 'CRITICAL' THEN 1 WHEN 'HIGH' THEN 2 WHEN 'WARNING' THEN 3 ELSE 4 END,
              created_at DESC
     LIMIT $${params.length};`,
    params
  );

  return rows;
}

async function acknowledgeAlert(alertId, acknowledgedBy = "operator") {
  const { rows } = await pool.query(
    `UPDATE operational_alerts
     SET status = 'ACKNOWLEDGED',
         acknowledged_by = $1,
         acknowledged_at = COALESCE(acknowledged_at, NOW()),
         updated_at = NOW()
     WHERE id = $2
     RETURNING *;`,
    [acknowledgedBy, alertId]
  );
  if (rows.length === 0) {
    throw httpError(404, "Alert not found");
  }
  broadcastAlertEvent("alert_acknowledged", rows[0]);
  return rows[0];
}

async function resolveAlert(alertId) {
  const { rows } = await pool.query(
    `UPDATE operational_alerts
     SET status = 'RESOLVED',
         resolved_at = COALESCE(resolved_at, NOW()),
         updated_at = NOW()
     WHERE id = $1
     RETURNING *;`,
    [alertId]
  );
  if (rows.length === 0) {
    throw httpError(404, "Alert not found");
  }
  if (rows[0].table_number) {
    await syncTableAlertFlag(rows[0].table_number);
  }
  broadcastAlertEvent("alert_resolved", rows[0]);
  return rows[0];
}

async function evaluateMenuItemAlerts(item) {
  if (!item) return;
  const threshold = Number(item.low_stock_threshold ?? 5);

  if (!item.is_available || Number(item.stock_qty) <= 0) {
    await resolveAlertByKey(`menu-low-${item.id}`);
    await raiseAlert({
      alert_type: "MENU_OUT_OF_STOCK",
      target_role: "ALL",
      severity: "HIGH",
      dedupe_key: `menu-86-${item.id}`,
      menu_item_id: item.id,
      title: `86 Alert: ${item.name} is out of stock`,
      message: `${item.name} is unavailable (stock: ${item.stock_qty}). Voice concierge and KDS updated.`,
      metadata: { item_name: item.name, stock_qty: item.stock_qty, is_available: item.is_available },
    });
  } else if (Number(item.stock_qty) <= threshold) {
    await resolveAlertByKey(`menu-86-${item.id}`);
    await raiseAlert({
      alert_type: "MENU_LOW_STOCK",
      target_role: "KITCHEN",
      severity: "WARNING",
      dedupe_key: `menu-low-${item.id}`,
      menu_item_id: item.id,
      title: `Low Stock: ${item.name} (${item.stock_qty} left)`,
      message: `${item.name} dropped to ${item.stock_qty} portions (threshold: ${threshold}).`,
      metadata: { item_name: item.name, stock_qty: item.stock_qty, threshold },
    });
  } else {
    await resolveAlertByKey(`menu-86-${item.id}`);
    await resolveAlertByKey(`menu-low-${item.id}`);
  }
}

async function evaluateOperationalAlerts() {
  const kitchenSlaMins = config.alerts.kitchenDelayMinutes;
  const waiterSlaSecs = config.alerts.waiterDelaySeconds;

  // 1. Kitchen Delay Alerts (> 5 min default SLA)
  const delayedOrders = await pool.query(
    `SELECT id,
            table_number,
            status,
            delay_alerted,
            COALESCE(sla_minutes, $1) AS sla_minutes,
            (EXTRACT(EPOCH FROM (NOW() - COALESCE(confirmed_at, created_at))) / 60.0)::float8 AS elapsed_minutes
     FROM orders
     WHERE status IN ('CONFIRMED', 'PREPARING')
       AND NOW() - COALESCE(confirmed_at, created_at) > MAKE_INTERVAL(mins => COALESCE(sla_minutes, $1));`,
    [kitchenSlaMins]
  );

  let kitchenDelaysTriggered = 0;
  for (const ord of delayedOrders.rows) {
    const elapsedRounded = Number(Number(ord.elapsed_minutes).toFixed(1));
    const severity = elapsedRounded >= ord.sla_minutes * 2 ? "CRITICAL" : "HIGH";

    const { isNew } = await raiseAlert({
      alert_type: "KITCHEN_DELAY",
      target_role: "ALL",
      severity,
      dedupe_key: `kitchen-delay-order-${ord.id}`,
      table_number: ord.table_number,
      order_id: ord.id,
      title: `Kitchen Delay (> ${ord.sla_minutes}m): Order #${ord.id} (Table ${ord.table_number})`,
      message: `Order #${ord.id} for Table ${ord.table_number} has been in ${ord.status} for ${elapsedRounded} min.`,
      metadata: {
        order_status: ord.status,
        elapsed_minutes: elapsedRounded,
        sla_minutes: ord.sla_minutes,
      },
    });

    if (!ord.delay_alerted) {
      await pool.query("UPDATE orders SET delay_alerted = TRUE, updated_at = NOW() WHERE id = $1;", [ord.id]);
      const existingTask = await pool.query(
        `SELECT id FROM waiter_tasks
         WHERE order_id = $1 AND task_type = 'ASSISTANCE' AND status IN ('PENDING', 'ACKNOWLEDGED', 'IN_PROGRESS')
         LIMIT 1;`,
        [ord.id]
      );
      if (existingTask.rowCount === 0) {
        const { rows: wtRows } = await pool.query(
          `INSERT INTO waiter_tasks (table_number, task_type, order_id, priority, notes, status)
           VALUES ($1, 'ASSISTANCE', $2, 'HIGH', $3, 'PENDING')
           RETURNING *;`,
          [
            ord.table_number,
            ord.id,
            `Kitchen delay (${elapsedRounded}m > ${ord.sla_minutes}m) on Order #${ord.id}. Follow up with kitchen / guest.`,
          ]
        );
        if (wtRows[0]) {
          await raiseAlert({
            alert_type: "WAITER_ALERT",
            target_role: "WAITER",
            severity: "HIGH",
            dedupe_key: `waiter-task-${wtRows[0].id}`,
            table_number: ord.table_number,
            order_id: ord.id,
            waiter_task_id: wtRows[0].id,
            title: `Waiter Escalation: Kitchen delay on Table ${ord.table_number}`,
            message: wtRows[0].notes,
            metadata: { task_type: wtRows[0].task_type, priority: wtRows[0].priority },
          });
        }
      }
    }

    if (isNew) kitchenDelaysTriggered += 1;
  }

  // Auto-resolve kitchen delay alerts once orders leave CONFIRMED/PREPARING
  const clearedKitchenAlerts = await pool.query(
    `UPDATE operational_alerts a
     SET status = 'RESOLVED', resolved_at = NOW(), updated_at = NOW()
     FROM orders o
     WHERE a.order_id = o.id
       AND a.alert_type = 'KITCHEN_DELAY'
       AND a.status IN ('ACTIVE', 'ACKNOWLEDGED')
       AND o.status NOT IN ('CONFIRMED', 'PREPARING')
     RETURNING a.*;`
  );
  for (const row of clearedKitchenAlerts.rows) {
    if (row.table_number) await syncTableAlertFlag(row.table_number);
    broadcastAlertEvent("alert_resolved", row);
  }

  // 2. Waiter Pending Task SLA Breach Alerts
  const delayedTasks = await pool.query(
    `SELECT id, table_number, task_type, order_id, priority, notes, escalated,
            COALESCE(sla_seconds, $1) AS sla_seconds,
            EXTRACT(EPOCH FROM (NOW() - created_at))::float8 AS elapsed_seconds
     FROM waiter_tasks
     WHERE status = 'PENDING'
       AND NOW() - created_at > MAKE_INTERVAL(secs => COALESCE(sla_seconds, $1));`,
    [waiterSlaSecs]
  );

  let waiterBreachesTriggered = 0;
  for (const task of delayedTasks.rows) {
    if (!task.escalated) {
      await pool.query(
        "UPDATE waiter_tasks SET escalated = TRUE, priority = 'URGENT', updated_at = NOW() WHERE id = $1;",
        [task.id]
      );
    }

    const elapsedSecs = Math.round(Number(task.elapsed_seconds));
    const { isNew } = await raiseAlert({
      alert_type: "WAITER_SLA_BREACH",
      target_role: "WAITER",
      severity: "HIGH",
      dedupe_key: `waiter-sla-task-${task.id}`,
      table_number: task.table_number,
      order_id: task.order_id,
      waiter_task_id: task.id,
      title: `Waiter Task Overdue: Table ${task.table_number} (${task.task_type})`,
      message: `Waiter task #${task.id} (${task.task_type}) has been PENDING for ${elapsedSecs}s (SLA ${task.sla_seconds}s).`,
      metadata: { elapsed_seconds: elapsedSecs, sla_seconds: task.sla_seconds, task_type: task.task_type },
    });
    if (isNew) waiterBreachesTriggered += 1;
  }

  // 3. Volatile Menu Low-Stock / 86 Check
  const menuRows = await pool.query(
    "SELECT id, name, stock_qty, is_available, low_stock_threshold FROM menu_items;"
  );
  for (const item of menuRows.rows) {
    await evaluateMenuItemAlerts(item);
  }

  return {
    checked_at: new Date().toISOString(),
    kitchen_delay_sla_minutes: kitchenSlaMins,
    waiter_sla_seconds: waiterSlaSecs,
    delayed_orders_found: delayedOrders.rowCount,
    kitchen_delays_newly_triggered: kitchenDelaysTriggered,
    overdue_waiter_tasks_found: delayedTasks.rowCount,
    waiter_breaches_newly_triggered: waiterBreachesTriggered,
  };
}

module.exports = {
  subscribeAlertStream,
  broadcastAlertEvent,
  raiseAlert,
  resolveAlertByKey,
  resolveAlertsByTable,
  listAlerts,
  acknowledgeAlert,
  resolveAlert,
  evaluateMenuItemAlerts,
  evaluateOperationalAlerts,
};
