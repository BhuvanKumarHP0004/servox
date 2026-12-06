const { HumanMessage } = require("@langchain/core/messages");
const { ChatOpenAI } = require("@langchain/openai");
const config = require("../config/env");
const { pool, withTransaction } = require("../db/pool");
const { invalidateMenuCache, listMenu } = require("./menuService");
const { syncOperationalAuditCorpus } = require("./auditRagService");

function httpError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

async function getActiveVenueProfile() {
  const { rows } = await pool.query(
    `SELECT id, profile_key, venue_name, venue_type, cuisine_focus, brand_tone,
            greeting_style, loyalty_hook, custom_questions, menu_metadata, is_active, updated_at
     FROM venue_profiles
     WHERE is_active = TRUE
     ORDER BY CASE WHEN profile_key = 'default' THEN 0 ELSE 1 END, id ASC
     LIMIT 1;`
  );
  if (rows.length > 0) return rows[0];
  return {
    profile_key: "default",
    venue_name: "Servox Dining & Cafe",
    venue_type: "RESTAURANT",
    cuisine_focus: "Multi-cuisine",
    brand_tone: "Warm, consultative hospitality concierge.",
    greeting_style: "Greet warmly and ask a helpful discovery question.",
    loyalty_hook: "Mention repeat-guest loyalty perks.",
    custom_questions: [],
    menu_metadata: {},
  };
}

async function updateVenueProfile(patch = {}) {
  const current = await getActiveVenueProfile();
  const next = {
    venue_name: patch.venue_name ?? current.venue_name,
    venue_type: patch.venue_type ?? current.venue_type,
    cuisine_focus: patch.cuisine_focus ?? current.cuisine_focus,
    brand_tone: patch.brand_tone ?? current.brand_tone,
    greeting_style: patch.greeting_style ?? current.greeting_style,
    loyalty_hook: patch.loyalty_hook ?? current.loyalty_hook,
    custom_questions: patch.custom_questions ?? current.custom_questions ?? [],
    menu_metadata: patch.menu_metadata
      ? { ...(current.menu_metadata || {}), ...patch.menu_metadata }
      : current.menu_metadata || {},
  };

  const { rows } = await pool.query(
    `INSERT INTO venue_profiles (
       profile_key, venue_name, venue_type, cuisine_focus, brand_tone,
       greeting_style, loyalty_hook, custom_questions, menu_metadata
     )
     VALUES ('default', $1, $2, $3, $4, $5, $6, $7::jsonb, $8::jsonb)
     ON CONFLICT (profile_key) DO UPDATE SET
       venue_name = EXCLUDED.venue_name,
       venue_type = EXCLUDED.venue_type,
       cuisine_focus = EXCLUDED.cuisine_focus,
       brand_tone = EXCLUDED.brand_tone,
       greeting_style = EXCLUDED.greeting_style,
       loyalty_hook = EXCLUDED.loyalty_hook,
       custom_questions = EXCLUDED.custom_questions,
       menu_metadata = EXCLUDED.menu_metadata,
       is_active = TRUE,
       updated_at = NOW()
     RETURNING id, profile_key, venue_name, venue_type, cuisine_focus, brand_tone,
               greeting_style, loyalty_hook, custom_questions, menu_metadata, is_active, updated_at;`,
    [
      next.venue_name,
      next.venue_type,
      next.cuisine_focus,
      next.brand_tone,
      next.greeting_style,
      next.loyalty_hook,
      JSON.stringify(next.custom_questions),
      JSON.stringify(next.menu_metadata),
    ]
  );
  return rows[0];
}

async function listVenueOffers({ activeOnly = false, timeWindow = null } = {}) {
  const { rows } = await pool.query(
    `SELECT o.*,
            tm.name AS trigger_item_name,
            um.name AS upsell_item_name,
            um.price_inr::float8 AS upsell_item_price_inr
     FROM venue_offers o
     LEFT JOIN menu_items tm ON tm.id = o.trigger_item_id
     LEFT JOIN menu_items um ON um.id = o.upsell_item_id
     WHERE ($1::boolean = FALSE OR o.is_active = TRUE)
       AND ($2::varchar IS NULL OR o.time_window IN ('ALL_DAY', $2::varchar))
     ORDER BY o.priority ASC, o.id ASC;`,
    [Boolean(activeOnly), timeWindow ? String(timeWindow).toUpperCase() : null]
  );
  return rows;
}

async function createVenueOffer(data) {
  const { rows } = await pool.query(
    `INSERT INTO venue_offers (
       title, offer_type, trigger_category, trigger_item_id, upsell_item_id,
       combo_items, promo_price_inr, discount_inr, pitch_script, time_window,
       min_group_size, priority, is_active
     )
     VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8, $9, $10, $11, $12, $13)
     ON CONFLICT (LOWER(title)) DO UPDATE SET
       offer_type = EXCLUDED.offer_type,
       trigger_category = EXCLUDED.trigger_category,
       trigger_item_id = EXCLUDED.trigger_item_id,
       upsell_item_id = EXCLUDED.upsell_item_id,
       combo_items = EXCLUDED.combo_items,
       promo_price_inr = EXCLUDED.promo_price_inr,
       discount_inr = EXCLUDED.discount_inr,
       pitch_script = EXCLUDED.pitch_script,
       time_window = EXCLUDED.time_window,
       min_group_size = EXCLUDED.min_group_size,
       priority = EXCLUDED.priority,
       is_active = EXCLUDED.is_active,
       updated_at = NOW()
     RETURNING *;`,
    [
      data.title,
      data.offer_type || "PAIRING",
      data.trigger_category || null,
      data.trigger_item_id || null,
      data.upsell_item_id || null,
      JSON.stringify(data.combo_items || []),
      data.promo_price_inr ?? null,
      data.discount_inr ?? 0,
      data.pitch_script,
      (data.time_window || "ALL_DAY").toUpperCase(),
      data.min_group_size ?? 1,
      data.priority ?? 10,
      data.is_active ?? true,
    ]
  );
  return rows[0];
}

async function updateVenueOffer(offerId, patch = {}) {
  const { rows } = await pool.query("SELECT * FROM venue_offers WHERE id = $1;", [offerId]);
  if (rows.length === 0) throw httpError(404, "Offer not found");
  const cur = rows[0];

  const { rows: updated } = await pool.query(
    `UPDATE venue_offers
     SET title = $1,
         offer_type = $2,
         trigger_category = $3,
         trigger_item_id = $4,
         upsell_item_id = $5,
         combo_items = $6::jsonb,
         promo_price_inr = $7,
         discount_inr = $8,
         pitch_script = $9,
         time_window = $10,
         min_group_size = $11,
         priority = $12,
         is_active = $13,
         updated_at = NOW()
     WHERE id = $14
     RETURNING *;`,
    [
      patch.title ?? cur.title,
      patch.offer_type ?? cur.offer_type,
      patch.trigger_category !== undefined ? patch.trigger_category : cur.trigger_category,
      patch.trigger_item_id !== undefined ? patch.trigger_item_id : cur.trigger_item_id,
      patch.upsell_item_id !== undefined ? patch.upsell_item_id : cur.upsell_item_id,
      JSON.stringify(patch.combo_items ?? cur.combo_items ?? []),
      patch.promo_price_inr !== undefined ? patch.promo_price_inr : cur.promo_price_inr,
      patch.discount_inr ?? cur.discount_inr,
      patch.pitch_script ?? cur.pitch_script,
      (patch.time_window ?? cur.time_window).toUpperCase(),
      patch.min_group_size ?? cur.min_group_size,
      patch.priority ?? cur.priority,
      patch.is_active ?? cur.is_active,
      offerId,
    ]
  );
  return updated[0];
}

async function deleteVenueOffer(offerId) {
  const { rows } = await pool.query("DELETE FROM venue_offers WHERE id = $1 RETURNING id, title;", [offerId]);
  if (rows.length === 0) throw httpError(404, "Offer not found");
  return rows[0];
}

async function listPlaybookRules({ section = null, activeOnly = false } = {}) {
  const { rows } = await pool.query(
    `SELECT id, rule_number, section, title, trigger_condition, strategy, sample_script,
            is_active, venue_customized, updated_at
     FROM sales_playbook_rules
     WHERE ($1::varchar IS NULL OR section = $1::varchar)
       AND ($2::boolean = FALSE OR is_active = TRUE)
     ORDER BY rule_number ASC;`,
    [section ? String(section).toUpperCase() : null, Boolean(activeOnly)]
  );
  return rows;
}

async function upsertPlaybookRule(ruleNumber, patch = {}) {
  const num = Number(ruleNumber);
  if (!Number.isInteger(num) || num < 1) {
    throw httpError(400, "Invalid rule_number");
  }
  const existing = await pool.query("SELECT * FROM sales_playbook_rules WHERE rule_number = $1;", [num]);
  const cur = existing.rows[0] || {};
  const title = patch.title ?? cur.title;
  const section = (patch.section ?? cur.section ?? "DISCOVERY").toUpperCase();
  const strategy = patch.strategy ?? cur.strategy;
  const sampleScript = patch.sample_script ?? cur.sample_script;
  if (!title || !strategy || !sampleScript) {
    throw httpError(400, "title, strategy, and sample_script are required when creating a new playbook rule");
  }

  const { rows } = await pool.query(
    `INSERT INTO sales_playbook_rules (
       rule_number, section, title, trigger_condition, strategy, sample_script, is_active, venue_customized
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, TRUE)
     ON CONFLICT (rule_number) DO UPDATE SET
       section = EXCLUDED.section,
       title = EXCLUDED.title,
       trigger_condition = EXCLUDED.trigger_condition,
       strategy = EXCLUDED.strategy,
       sample_script = EXCLUDED.sample_script,
       is_active = EXCLUDED.is_active,
       venue_customized = TRUE,
       updated_at = NOW()
     RETURNING *;`,
    [
      num,
      section,
      title,
      (patch.trigger_condition ?? cur.trigger_condition ?? "GENERAL").toUpperCase(),
      strategy,
      sampleScript,
      patch.is_active ?? cur.is_active ?? true,
    ]
  );
  return rows[0];
}

function extractJsonObject(raw) {
  const str = String(raw || "").trim();
  const fenced = str.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : str;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) {
    throw new Error("Could not locate JSON object in vision response");
  }
  return JSON.parse(candidate.slice(start, end + 1));
}

async function extractMenuFromPhoto({ imageBase64 = null, imageMimeType = "image/jpeg", imageUrl = null }) {
  if (!config.openrouter.apiKey) {
    throw httpError(400, "OPENROUTER_API_KEY is required to extract menu items from a photo; provide structured items JSON instead.");
  }
  const resolvedUrl = imageUrl || (imageBase64 ? `data:${imageMimeType || "image/jpeg"};base64,${imageBase64}` : null);
  if (!resolvedUrl) {
    throw httpError(400, "Provide image_base64, uploaded file, or image_url for menu photo extraction.");
  }

  const llm = new ChatOpenAI({
    model: config.openrouter.model,
    temperature: 0.1,
    apiKey: config.openrouter.apiKey,
    configuration: { baseURL: config.openrouter.baseUrl },
    timeout: 45000,
  });

  const msg = new HumanMessage({
    content: [
      {
        type: "text",
        text: [
          "You are extracting a hotel/restaurant menu card photo into clean structured JSON for an AI voice waiter.",
          "Return ONLY valid JSON with this exact shape:",
          "{",
          '  "venue_name": "optional detected hotel/restaurant name",',
          '  "cuisine_focus": "comma separated cuisine types",',
          '  "custom_questions": ["2-3 tailored discovery or pairing questions for this menu"],',
          '  "items": [',
          '    { "name": "Dish Name", "category": "Category", "price_inr": 120, "prep_time_minutes": 10, "stock_qty": 40, "aliases": ["common phonetic alias"] }',
          "  ],",
          '  "suggested_offers": [',
          '    { "title": "Combo/Pairing Title", "offer_type": "COMBO", "trigger_category": "Category", "pitch_script": "Natural conversational upsell sentence", "discount_inr": 20 }',
          "  ]",
          "}",
          "Extract every clearly readable dish and numeric price (if price missing, estimate conservatively or use 0). Do not invent unavailable sections.",
        ].join("\n"),
      },
      {
        type: "image_url",
        image_url: { url: resolvedUrl },
      },
    ],
  });

  const resp = await llm.invoke([msg]);
  const text = typeof resp.content === "string" ? resp.content : JSON.stringify(resp.content);
  return extractJsonObject(text);
}

function buildAutoGeneratedOffers(importedItems = [], venueName = "our kitchen") {
  if (!Array.isArray(importedItems) || importedItems.length < 2) return [];
  const categories = [...new Set(importedItems.map((i) => i.category).filter(Boolean))];
  const drinks = importedItems.filter((i) => /drink|bev|coffee|tea|juice|shake|mocktail|cooler/i.test(`${i.category} ${i.name}`));
  const foods = importedItems.filter((i) => !drinks.includes(i));
  const sweets = importedItems.filter((i) => /dessert|sweet|cake|pastry|gulab|brownie|ice cream/i.test(`${i.category} ${i.name}`));

  const generated = [];
  if (drinks.length > 0 && foods.length > 0) {
    const topFood = foods[0];
    const topDrink = drinks[0];
    generated.push({
      title: `${venueName} Chef Pairing: ${topFood.name} & ${topDrink.name}`,
      offer_type: "PAIRING",
      trigger_category: topFood.category,
      discount_inr: 20,
      pitch_script: `Guests ordering from ${topFood.category} love pairing ${topFood.name} with our ${topDrink.name}—would you like me to add ${topDrink.name} to complete it?`,
      time_window: "ALL_DAY",
      min_group_size: 1,
      priority: 1,
    });
    generated.push({
      title: `${venueName} Drink & Bite Bridge`,
      offer_type: "COMBO",
      trigger_category: topDrink.category,
      discount_inr: 15,
      pitch_script: `With your ${topDrink.name}, we can pair ${topFood.name} straight from ${venueName}'s kitchen—shall I add one for you?`,
      time_window: "ALL_DAY",
      min_group_size: 1,
      priority: 2,
    });
  }
  if (sweets.length > 0) {
    generated.push({
      title: `${venueName} Sweet Finale Pivot`,
      offer_type: "CHEF_SPECIAL",
      trigger_category: categories[0] || null,
      discount_inr: 10,
      pitch_script: `Before we wrap up, ${sweets[0].name} is freshly prepared today—would you like to add one to finish the meal?`,
      time_window: "ALL_DAY",
      min_group_size: 1,
      priority: 3,
    });
  }
  return generated;
}

async function uploadCustomMenu({
  mode = "upsert",
  sourceType = null,
  venueName = null,
  venueType = null,
  cuisineFocus = null,
  items = null,
  offers = null,
  customQuestions = null,
  imageBase64 = null,
  imageMimeType = "image/jpeg",
  imageUrl = null,
  autoGenerateOffers = true,
}) {
  let extracted = null;
  let resolvedSource = sourceType;

  if ((!Array.isArray(items) || items.length === 0) && (imageBase64 || imageUrl)) {
    extracted = await extractMenuFromPhoto({ imageBase64, imageMimeType, imageUrl });
    resolvedSource = "PHOTO_VISION";
  } else {
    resolvedSource = resolvedSource || "JSON_IMPORT";
  }

  const finalItems = Array.isArray(items) && items.length > 0 ? items : extracted?.items || [];
  if (!Array.isArray(finalItems) || finalItems.length === 0) {
    throw httpError(400, "No menu items provided or extracted from photo.");
  }

  const normalizedMode = String(mode || "upsert").toLowerCase() === "replace" ? "replace" : "upsert";
  const resolvedVenueName = venueName || extracted?.venue_name || null;
  const resolvedCuisine = cuisineFocus || extracted?.cuisine_focus || null;
  const resolvedQuestions = Array.isArray(customQuestions)
    ? customQuestions
    : Array.isArray(extracted?.custom_questions)
      ? extracted.custom_questions
      : null;

  const summary = await withTransaction(async (client) => {
    if (normalizedMode === "replace") {
      await client.query(
        `UPDATE menu_items SET is_available = FALSE, stock_qty = 0, updated_at = NOW();`
      );
    }

    const upsertedItems = [];
    for (const raw of finalItems) {
      const name = String(raw.name || "").trim();
      if (!name) continue;
      const category = String(raw.category || "General").trim();
      const priceInr = Math.max(Number(raw.price_inr ?? raw.price ?? 0) || 0, 0);
      const stockQty = Math.max(Number(raw.stock_qty ?? 40) || 0, 0);
      const lowStockThreshold = Math.max(Number(raw.low_stock_threshold ?? 5) || 5, 1);
      const prepTime = Math.max(Number(raw.prep_time_minutes ?? 10) || 10, 1);
      const isAvailable = raw.is_available !== undefined ? Boolean(raw.is_available) : stockQty > 0;

      const existing = await client.query(
        `SELECT id FROM menu_items WHERE LOWER(name) = LOWER($1) LIMIT 1;`,
        [name]
      );

      let itemRow;
      if (existing.rows.length > 0) {
        const res = await client.query(
          `UPDATE menu_items
           SET category = $1,
               price_inr = $2,
               stock_qty = $3,
               is_available = $4,
               low_stock_threshold = $5,
               prep_time_minutes = $6,
               updated_at = NOW()
           WHERE id = $7
           RETURNING id, name, category, price_inr::float8 AS price_inr, stock_qty, is_available, prep_time_minutes;`,
          [category, priceInr, stockQty, isAvailable, lowStockThreshold, prepTime, existing.rows[0].id]
        );
        itemRow = res.rows[0];
      } else {
        const res = await client.query(
          `INSERT INTO menu_items (name, category, price_inr, stock_qty, is_available, low_stock_threshold, prep_time_minutes)
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           RETURNING id, name, category, price_inr::float8 AS price_inr, stock_qty, is_available, prep_time_minutes;`,
          [name, category, priceInr, stockQty, isAvailable, lowStockThreshold, prepTime]
        );
        itemRow = res.rows[0];
      }

      if (Array.isArray(raw.aliases)) {
        for (const alias of raw.aliases) {
          const phrase = String(alias || "").trim().toLowerCase();
          if (!phrase) continue;
          const dup = await client.query(
            `SELECT 1 FROM regional_aliases WHERE menu_item_id = $1 AND LOWER(alias_phrase) = $2 LIMIT 1;`,
            [itemRow.id, phrase]
          );
          if (dup.rows.length === 0) {
            await client.query(
              `INSERT INTO regional_aliases (menu_item_id, alias_phrase) VALUES ($1, $2);`,
              [itemRow.id, phrase]
            );
          }
        }
      }

      upsertedItems.push(itemRow);
    }

    const offersToSave =
      Array.isArray(offers) && offers.length > 0
        ? offers
        : Array.isArray(extracted?.suggested_offers) && extracted.suggested_offers.length > 0
          ? extracted.suggested_offers
          : autoGenerateOffers
            ? buildAutoGeneratedOffers(upsertedItems, resolvedVenueName || "this hotel")
            : [];

    if (normalizedMode === "replace" && offersToSave.length > 0) {
      await client.query(`UPDATE venue_offers SET is_active = FALSE, updated_at = NOW();`);
    }

    let offersCount = 0;
    for (const off of offersToSave) {
      if (!off?.title || !off?.pitch_script) continue;
      await client.query(
        `INSERT INTO venue_offers (
           title, offer_type, trigger_category, promo_price_inr, discount_inr,
           pitch_script, time_window, min_group_size, priority, is_active
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, TRUE)
         ON CONFLICT (LOWER(title)) DO UPDATE SET
           offer_type = EXCLUDED.offer_type,
           trigger_category = EXCLUDED.trigger_category,
           promo_price_inr = EXCLUDED.promo_price_inr,
           discount_inr = EXCLUDED.discount_inr,
           pitch_script = EXCLUDED.pitch_script,
           time_window = EXCLUDED.time_window,
           is_active = TRUE,
           updated_at = NOW();`,
        [
          off.title,
          off.offer_type || "PAIRING",
          off.trigger_category || null,
          off.promo_price_inr ?? null,
          off.discount_inr ?? 0,
          off.pitch_script,
          (off.time_window || "ALL_DAY").toUpperCase(),
          off.min_group_size ?? 1,
          off.priority ?? 5,
        ]
      );
      offersCount += 1;
    }

    await client.query(
      `INSERT INTO menu_uploads (source_type, mode, venue_name, items_imported, offers_generated, extracted_payload)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb);`,
      [
        resolvedSource,
        normalizedMode.toUpperCase(),
        resolvedVenueName,
        upsertedItems.length,
        offersCount,
        JSON.stringify({
          venue_name: resolvedVenueName,
          cuisine_focus: resolvedCuisine,
          item_names: upsertedItems.map((i) => i.name),
        }),
      ]
    );

    return { items: upsertedItems, offers_generated: offersCount };
  });

  if (resolvedVenueName || venueType || resolvedCuisine || resolvedQuestions) {
    await updateVenueProfile({
      ...(resolvedVenueName ? { venue_name: resolvedVenueName } : {}),
      ...(venueType ? { venue_type: venueType } : {}),
      ...(resolvedCuisine ? { cuisine_focus: resolvedCuisine } : {}),
      ...(resolvedQuestions ? { custom_questions: resolvedQuestions } : {}),
      menu_metadata: {
        last_upload_source: resolvedSource,
        last_upload_mode: normalizedMode,
        last_upload_at: new Date().toISOString(),
        last_upload_items: summary.items.length,
      },
    });
  }

  await invalidateMenuCache();
  await syncOperationalAuditCorpus({ limitPerSource: 40 }).catch(() => null);
  const fullMenu = await listMenu({ onlyAvailable: normalizedMode === "replace" });

  return {
    status: "uploaded",
    source_type: resolvedSource,
    mode: normalizedMode,
    items_imported: summary.items.length,
    offers_generated: summary.offers_generated,
    imported_items: summary.items,
    active_menu_count: fullMenu.length,
    profile: await getActiveVenueProfile(),
  };
}

module.exports = {
  getActiveVenueProfile,
  updateVenueProfile,
  listVenueOffers,
  createVenueOffer,
  updateVenueOffer,
  deleteVenueOffer,
  listPlaybookRules,
  upsertPlaybookRule,
  uploadCustomMenu,
};
