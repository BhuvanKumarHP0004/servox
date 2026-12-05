const config = require("../config/env");
const { pool, withTransaction } = require("../db/pool");
const { invalidateMenuCache } = require("./menuService");
const { createWaiterTask, resolveWaiterTasksByTable } = require("./waiterService");
const {
  evaluateMenuItemAlerts,
  resolveAlertByKey,
  resolveAlertsByTable,
} = require("./alertService");

const sseSubscribers = new Set();

function httpError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function broadcastKitchenEvent(event, payload) {
  const frame = `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const res of sseSubscribers) {
    try {
      res.write(frame);
    } catch {
      sseSubscribers.delete(res);
    }
  }
}

function subscribeKitchenStream(req, res) {
  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
  });
  res.write(`event: connected\ndata: ${JSON.stringify({ status: "connected", timestamp: new Date().toISOString() })}\n\n`);
  sseSubscribers.add(res);

  const keepAlive = setInterval(() => {
    try {
      res.write(": ping\n\n");
    } catch {
      clearInterval(keepAlive);
      sseSubscribers.delete(res);
    }
  }, 25000);

  req.on("close", () => {
    clearInterval(keepAlive);
    sseSubscribers.delete(res);
  });
}

async function listOrders({ limit = 50, tableNumber = null, status = null } = {}) {
  const conditions = [];
  const params = [];

  if (tableNumber !== null) {
    params.push(tableNumber);
    conditions.push(`o.table_number = $${params.length}`);
  }
  if (status) {
    params.push(status.toUpperCase());
    conditions.push(`o.status = $${params.length}`);
  }

  params.push(limit);
  const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const { rows } = await pool.query(
    `SELECT o.id,
            o.table_number,
            o.status,
            o.total_inr::float8 AS total_inr,
            o.notes,
            o.call_room_name,
            o.created_at,
            o.updated_at,
            COALESCE(
              json_agg(
                json_build_object(
                  'menu_item_id', oi.menu_item_id,
                  'name', m.name,
                  'quantity', oi.quantity,
                  'modifiers', oi.modifiers,
                  'unit_price_inr', COALESCE(NULLIF(oi.unit_price_inr, 0), m.price_inr)::float8
                )
              ) FILTER (WHERE oi.id IS NOT NULL),
              '[]'::json
            ) AS items
     FROM orders o
     LEFT JOIN order_items oi ON oi.order_id = o.id
     LEFT JOIN menu_items m ON m.id = oi.menu_item_id
     ${whereSql}
     GROUP BY o.id
     ORDER BY o.created_at DESC
     LIMIT $${params.length};`,
    params
  );

  return rows;
}

async function getOrderById(orderId) {
  const { rows } = await pool.query(
    `SELECT o.id,
            o.table_number,
            o.status,
            o.total_inr::float8 AS total_inr,
            o.notes,
            o.call_room_name,
            o.created_at,
            o.updated_at,
            COALESCE(
              json_agg(
                json_build_object(
                  'menu_item_id', oi.menu_item_id,
                  'name', m.name,
                  'quantity', oi.quantity,
                  'modifiers', oi.modifiers,
                  'unit_price_inr', COALESCE(NULLIF(oi.unit_price_inr, 0), m.price_inr)::float8
                )
              ) FILTER (WHERE oi.id IS NOT NULL),
              '[]'::json
            ) AS items
     FROM orders o
     LEFT JOIN order_items oi ON oi.order_id = o.id
     LEFT JOIN menu_items m ON m.id = oi.menu_item_id
     WHERE o.id = $1
     GROUP BY o.id;`,
    [orderId]
  );

  if (rows.length === 0) {
    throw httpError(404, "Order not found");
  }
  return rows[0];
}

async function confirmOrder({ table_number, items, notes = "", call_room_name = null }) {
  if (!Array.isArray(items) || items.length === 0) {
    throw httpError(400, "Order must contain at least one item");
  }

  const touchedMenuItems = [];

  const result = await withTransaction(async (client) => {
    const orderRes = await client.query(
      `INSERT INTO orders (table_number, status, notes, call_room_name, confirmed_at, sla_minutes)
       VALUES ($1, 'CONFIRMED', $2, $3, NOW(), $4)
       RETURNING id, created_at, confirmed_at, sla_minutes;`,
      [table_number, notes, call_room_name, config.alerts.kitchenDelayMinutes]
    );
    const orderId = orderRes.rows[0].id;
    const createdAt = orderRes.rows[0].created_at;

    let totalInr = 0;
    const lines = [];

    for (const line of items) {
      const qty = Number(line.quantity || 1);
      if (qty <= 0) {
        throw httpError(400, `Invalid quantity for menu_item_id ${line.menu_item_id}`);
      }

      const itemRes = await client.query(
        `SELECT id, name, price_inr::float8 AS price_inr, stock_qty, is_available, low_stock_threshold
         FROM menu_items
         WHERE id = $1
         FOR UPDATE;`,
        [line.menu_item_id]
      );
      if (itemRes.rowCount === 0) {
        throw httpError(404, `Menu item ${line.menu_item_id} not found`);
      }

      const item = itemRes.rows[0];
      if (!item.is_available || item.stock_qty < qty) {
        throw httpError(409, `Insufficient stock for ${item.name} (available: ${item.stock_qty})`);
      }

      const updItemRes = await client.query(
        `UPDATE menu_items
         SET stock_qty = stock_qty - $1,
             is_available = ((stock_qty - $1) > 0),
             order_count = order_count + $1,
             last_ordered_at = NOW(),
             updated_at = NOW()
         WHERE id = $2
         RETURNING id, name, stock_qty, is_available, low_stock_threshold, order_count, last_ordered_at;`,
        [qty, item.id]
      );
      touchedMenuItems.push(updItemRes.rows[0]);

      await client.query(
        `INSERT INTO order_items (order_id, menu_item_id, quantity, unit_price_inr, modifiers)
         VALUES ($1, $2, $3, $4, $5);`,
        [orderId, item.id, qty, item.price_inr, line.modifiers || ""]
      );

      totalInr += item.price_inr * qty;
      lines.push({
        menu_item_id: item.id,
        item: item.name,
        qty,
        unit_price_inr: item.price_inr,
        modifiers: line.modifiers || "",
      });
    }

    await client.query(
      "UPDATE orders SET total_inr = $1, updated_at = NOW() WHERE id = $2;",
      [totalInr, orderId]
    );

    await client.query(
      `INSERT INTO restaurant_tables (table_number, status, active_call_room, occupied_since, last_activity_at, updated_at)
       VALUES ($1, 'ORDER_PLACED', $2, NOW(), NOW(), NOW())
       ON CONFLICT (table_number) DO UPDATE
       SET status = 'ORDER_PLACED',
           active_call_room = COALESCE(EXCLUDED.active_call_room, restaurant_tables.active_call_room),
           occupied_since = COALESCE(restaurant_tables.occupied_since, NOW()),
           last_activity_at = NOW(),
           updated_at = NOW();`,
      [table_number, call_room_name]
    );

    return {
      order_id: orderId,
      table_number,
      status: "CONFIRMED",
      total_inr: Number(totalInr.toFixed(2)),
      notes,
      call_room_name,
      sla_minutes: orderRes.rows[0].sla_minutes,
      confirmed_at: orderRes.rows[0].confirmed_at,
      created_at: createdAt,
      lines,
    };
  });

  await Promise.all([
    invalidateMenuCache(),
    ...touchedMenuItems.map((m) => evaluateMenuItemAlerts(m)),
  ]);

  broadcastKitchenEvent("order_confirmed", result);
  return result;
}

async function updateOrderStatus(orderId, status) {
  const normalized = status.toUpperCase();
  const validStatuses = new Set(["DRAFT", "CONFIRMED", "PREPARING", "READY", "SERVED", "SETTLED", "CANCELLED"]);
  if (!validStatuses.has(normalized)) {
    throw httpError(400, `Unsupported order status: ${status}`);
  }

  const { rows } = await pool.query(
    `UPDATE orders
     SET status = $1::varchar,
         preparing_at = CASE WHEN $1::varchar = 'PREPARING' THEN COALESCE(preparing_at, NOW()) ELSE preparing_at END,
         ready_at = CASE WHEN $1::varchar = 'READY' THEN COALESCE(ready_at, NOW()) ELSE ready_at END,
         served_at = CASE WHEN $1::varchar = 'SERVED' THEN COALESCE(served_at, NOW()) ELSE served_at END,
         updated_at = NOW()
     WHERE id = $2
     RETURNING id, table_number, status, confirmed_at, preparing_at, ready_at, served_at, updated_at;`,
    [normalized, orderId]
  );
  if (rows.length === 0) {
    throw httpError(404, "Order not found");
  }

  const updated = rows[0];
  await pool.query(
    "UPDATE restaurant_tables SET last_activity_at = NOW(), updated_at = NOW() WHERE table_number = $1;",
    [updated.table_number]
  );

  if (["READY", "SERVED", "SETTLED", "CANCELLED"].includes(normalized)) {
    await resolveAlertByKey(`kitchen-delay-order-${updated.id}`);
  }

  if (normalized === "READY") {
    await createWaiterTask({
      table_number: updated.table_number,
      task_type: "SERVE_ORDER",
      order_id: updated.id,
      priority: "HIGH",
      notes: `Order #${updated.id} is ready in the kitchen for Table ${updated.table_number}.`,
    });
  } else if (normalized === "SERVED") {
    await pool.query(
      "UPDATE restaurant_tables SET status = 'SERVED', last_activity_at = NOW(), updated_at = NOW() WHERE table_number = $1;",
      [updated.table_number]
    );
  }

  broadcastKitchenEvent("order_status_updated", updated);
  return updated;
}

async function getTableBill(tableNumber) {
  const { rows } = await pool.query(
    `SELECT o.id AS order_id,
            o.status,
            o.created_at,
            m.id AS menu_item_id,
            m.name,
            oi.quantity,
            COALESCE(NULLIF(oi.unit_price_inr, 0), m.price_inr)::float8 AS unit_price_inr,
            oi.modifiers
     FROM orders o
     JOIN order_items oi ON oi.order_id = o.id
     JOIN menu_items m ON m.id = oi.menu_item_id
     WHERE o.table_number = $1
       AND o.status NOT IN ('SETTLED', 'CANCELLED')
     ORDER BY o.created_at ASC, oi.id ASC;`,
    [tableNumber]
  );

  let subtotal = 0;
  const items = rows.map((r) => {
    const lineTotal = r.unit_price_inr * r.quantity;
    subtotal += lineTotal;
    return {
      order_id: r.order_id,
      menu_item_id: r.menu_item_id,
      name: r.name,
      quantity: r.quantity,
      unit_price_inr: r.unit_price_inr,
      line_total_inr: Number(lineTotal.toFixed(2)),
      modifiers: r.modifiers,
    };
  });

  const gstRate = 0.05;
  const gstInr = Number((subtotal * gstRate).toFixed(2));
  const grandTotalInr = Number((subtotal + gstInr).toFixed(2));

  return {
    table_number: tableNumber,
    active_orders: [...new Set(rows.map((r) => r.order_id))],
    items,
    subtotal_inr: Number(subtotal.toFixed(2)),
    gst_rate: gstRate,
    gst_inr: gstInr,
    grand_total_inr: grandTotalInr,
  };
}

async function settleTable(tableNumber) {
  const bill = await getTableBill(tableNumber);

  await withTransaction(async (client) => {
    await client.query(
      `UPDATE orders
       SET status = 'SETTLED', updated_at = NOW()
       WHERE table_number = $1 AND status NOT IN ('SETTLED', 'CANCELLED');`,
      [tableNumber]
    );
    await client.query(
      `UPDATE restaurant_tables
       SET status = 'VACANT',
           active_call_room = NULL,
           occupied_since = NULL,
           has_active_alert = FALSE,
           last_activity_at = NOW(),
           updated_at = NOW()
       WHERE table_number = $1;`,
      [tableNumber]
    );
  });

  await resolveWaiterTasksByTable(tableNumber, ["BILL_REQUEST", "SERVE_ORDER", "ASSISTANCE", "WATER_REFILL"]);
  await resolveAlertsByTable(tableNumber);
  broadcastKitchenEvent("table_settled", { table_number: tableNumber, settled_amount_inr: bill.grand_total_inr });

  return {
    status: "settled",
    ...bill,
  };
}

async function listTables() {
  const { rows } = await pool.query(`
    SELECT t.table_number,
           t.status,
           t.active_call_room,
           t.has_active_alert,
           t.occupied_since,
           t.last_activity_at,
           t.updated_at,
           COALESCE(COUNT(o.id) FILTER (WHERE o.status NOT IN ('SETTLED', 'CANCELLED')), 0)::int AS active_order_count,
           COALESCE(SUM(o.total_inr) FILTER (WHERE o.status NOT IN ('SETTLED', 'CANCELLED')), 0)::float8 AS active_subtotal_inr
    FROM restaurant_tables t
    LEFT JOIN orders o ON o.table_number = t.table_number
    GROUP BY t.table_number
    ORDER BY t.table_number ASC;
  `);

  return rows;
}

module.exports = {
  listOrders,
  getOrderById,
  confirmOrder,
  updateOrderStatus,
  getTableBill,
  settleTable,
  listTables,
  subscribeKitchenStream,
  broadcastKitchenEvent,
};
