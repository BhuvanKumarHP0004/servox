const { pool, withTransaction } = require("../db/pool");
const { CACHE_KEYS, cacheGet, cacheSet, cacheDel } = require("../cache/redisCache");
const { evaluateMenuItemAlerts } = require("./alertService");

const VOLATILE_MENU_CACHE_TTL_SEC = 30;
const FREQUENT_MENU_CACHE_TTL_SEC = 60;

function httpError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

async function invalidateMenuCache() {
  await Promise.all([cacheDel(CACHE_KEYS.menuAll), cacheDel(CACHE_KEYS.frequentItems)]);
}

async function listMenu({ onlyAvailable = false, category = null } = {}) {
  let items = await cacheGet(CACHE_KEYS.menuAll);

  if (!items) {
    const { rows } = await pool.query(`
      SELECT m.id,
             m.name,
             m.category,
             m.price_inr::float8 AS price_inr,
             m.stock_qty,
             m.is_available,
             m.low_stock_threshold,
             m.prep_time_minutes,
             m.order_count,
             m.last_ordered_at,
             m.updated_at,
             COALESCE(array_agg(r.alias_phrase ORDER BY r.alias_phrase) FILTER (WHERE r.alias_phrase IS NOT NULL), '{}') AS aliases
      FROM menu_items m
      LEFT JOIN regional_aliases r ON m.id = r.menu_item_id
      GROUP BY m.id
      ORDER BY m.category, m.name;
    `);
    items = rows.map((row) => ({
      id: row.id,
      name: row.name,
      category: row.category,
      price_inr: row.price_inr,
      stock_qty: row.stock_qty,
      is_available: row.is_available,
      in_stock: row.is_available && row.stock_qty > 0,
      low_stock_threshold: row.low_stock_threshold,
      prep_time_minutes: row.prep_time_minutes,
      order_count: row.order_count || 0,
      last_ordered_at: row.last_ordered_at || null,
      updated_at: row.updated_at,
      aliases: row.aliases,
    }));
    await cacheSet(CACHE_KEYS.menuAll, items, VOLATILE_MENU_CACHE_TTL_SEC);
  }

  let filtered = items;
  if (onlyAvailable) {
    filtered = filtered.filter((item) => item.is_available && item.stock_qty > 0);
  }
  if (category) {
    const normalized = category.trim().toLowerCase();
    filtered = filtered.filter((item) => item.category.toLowerCase() === normalized);
  }
  return filtered;
}

async function createMenuItem({
  name,
  category = "General",
  price_inr,
  stock_qty = 50,
  low_stock_threshold = 5,
  prep_time_minutes = 10,
  aliases = [],
}) {
  const created = await withTransaction(async (client) => {
    const { rows } = await client.query(
      `INSERT INTO menu_items (
         name, category, price_inr, stock_qty, is_available, low_stock_threshold, prep_time_minutes, updated_at
       )
       VALUES ($1, $2, $3, $4, ($4 > 0), $5, $6, NOW())
       RETURNING id, name, category, price_inr::float8 AS price_inr, stock_qty, is_available, low_stock_threshold, prep_time_minutes, updated_at;`,
      [name.trim(), category.trim(), price_inr, stock_qty, low_stock_threshold, prep_time_minutes]
    );
    const item = rows[0];
    for (const alias of aliases) {
      const cleanAlias = String(alias).toLowerCase().trim();
      if (!cleanAlias) continue;
      await client.query(
        `INSERT INTO regional_aliases (menu_item_id, alias_phrase)
         VALUES ($1, $2)
         ON CONFLICT (alias_phrase) DO UPDATE SET menu_item_id = EXCLUDED.menu_item_id;`,
        [item.id, cleanAlias]
      );
    }
    return item;
  });

  await invalidateMenuCache();
  await evaluateMenuItemAlerts(created);
  return created;
}

async function updateMenuItem(itemId, fields) {
  const updated = await withTransaction(async (client) => {
    const existing = await client.query("SELECT id FROM menu_items WHERE id = $1;", [itemId]);
    if (existing.rowCount === 0) {
      throw httpError(404, "Menu item not found");
    }

    const updates = ["updated_at = NOW()"];
    const values = [];
    const allowed = [
      "name",
      "category",
      "price_inr",
      "stock_qty",
      "is_available",
      "low_stock_threshold",
      "prep_time_minutes",
    ];
    for (const col of allowed) {
      if (fields[col] !== undefined) {
        values.push(fields[col]);
        updates.push(`${col} = $${values.length}`);
      }
    }

    values.push(itemId);
    await client.query(
      `UPDATE menu_items SET ${updates.join(", ")} WHERE id = $${values.length};`,
      values
    );

    if (Array.isArray(fields.aliases)) {
      await client.query("DELETE FROM regional_aliases WHERE menu_item_id = $1;", [itemId]);
      for (const alias of fields.aliases) {
        const cleanAlias = String(alias).toLowerCase().trim();
        if (!cleanAlias) continue;
        await client.query(
          `INSERT INTO regional_aliases (menu_item_id, alias_phrase)
           VALUES ($1, $2)
           ON CONFLICT (alias_phrase) DO UPDATE SET menu_item_id = EXCLUDED.menu_item_id;`,
          [itemId, cleanAlias]
        );
      }
    }

    const { rows } = await client.query(
      `SELECT id, name, category, price_inr::float8 AS price_inr, stock_qty, is_available,
              low_stock_threshold, prep_time_minutes, updated_at
       FROM menu_items WHERE id = $1;`,
      [itemId]
    );
    return rows[0];
  });

  await invalidateMenuCache();
  await evaluateMenuItemAlerts(updated);
  return updated;
}

async function toggleMenuAvailability(itemId) {
  const { rows } = await pool.query(
    `UPDATE menu_items
     SET is_available = NOT is_available, updated_at = NOW()
     WHERE id = $1
     RETURNING id, name, is_available, stock_qty, low_stock_threshold, updated_at;`,
    [itemId]
  );
  if (rows.length === 0) {
    throw httpError(404, "Menu item not found");
  }
  await invalidateMenuCache();
  await evaluateMenuItemAlerts(rows[0]);
  return rows[0];
}

async function updateMenuStock(itemId, stockQty) {
  const { rows } = await pool.query(
    `UPDATE menu_items
     SET stock_qty = $1, is_available = ($1 > 0), updated_at = NOW()
     WHERE id = $2
     RETURNING id, name, stock_qty, is_available, low_stock_threshold, updated_at;`,
    [stockQty, itemId]
  );
  if (rows.length === 0) {
    throw httpError(404, "Menu item not found");
  }
  await invalidateMenuCache();
  await evaluateMenuItemAlerts(rows[0]);
  return rows[0];
}

async function getFrequentMenuItems({ limit = 10, onlyAvailable = false } = {}) {
  const safeLimit = Math.min(Math.max(Number(limit) || 10, 1), 25);
  let frequent = await cacheGet(CACHE_KEYS.frequentItems);

  if (!frequent) {
    const { rows } = await pool.query(`
      SELECT id,
             name,
             category,
             price_inr::float8 AS price_inr,
             stock_qty,
             is_available,
             prep_time_minutes,
             order_count,
             last_ordered_at
      FROM menu_items
      ORDER BY order_count DESC, last_ordered_at DESC NULLS LAST, id ASC
      LIMIT 25;
    `);
    frequent = rows.map((row) => ({
      id: row.id,
      name: row.name,
      category: row.category,
      price_inr: row.price_inr,
      stock_qty: row.stock_qty,
      is_available: row.is_available,
      in_stock: row.is_available && row.stock_qty > 0,
      prep_time_minutes: row.prep_time_minutes,
      order_count: row.order_count || 0,
      last_ordered_at: row.last_ordered_at || null,
    }));
    await cacheSet(CACHE_KEYS.frequentItems, frequent, FREQUENT_MENU_CACHE_TTL_SEC);
  }

  const filtered = onlyAvailable
    ? frequent.filter((item) => item.is_available && item.stock_qty > 0)
    : frequent;
  return filtered.slice(0, safeLimit);
}

async function deleteMenuItem(itemId) {
  const { rows } = await pool.query(
    "DELETE FROM menu_items WHERE id = $1 RETURNING id, name;",
    [itemId]
  );
  if (rows.length === 0) {
    throw httpError(404, "Menu item not found");
  }
  await invalidateMenuCache();
  return rows[0];
}

module.exports = {
  listMenu,
  getFrequentMenuItems,
  createMenuItem,
  updateMenuItem,
  toggleMenuAvailability,
  updateMenuStock,
  deleteMenuItem,
  invalidateMenuCache,
};
