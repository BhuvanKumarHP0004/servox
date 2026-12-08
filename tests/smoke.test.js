const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const http = require("http");

const app = require("../src/app");
const { pool } = require("../src/db/pool");
const { closeCache } = require("../src/cache/redisCache");
const { parseTranscript, selectCandidateMenu, loadDefaultMenu } = require("../src/orderParser");

let server;
let baseUrl;

async function reqJson(path, options = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const body = await res.json();
  return { status: res.status, body };
}

before(async () => {
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await Promise.allSettled([pool.end(), closeCache()]);
});

describe("Servox Core & API Smoke Suite", () => {
  it("parses menu candidates and deterministic order fallback", () => {
    const menu = loadDefaultMenu();
    assert.equal(menu.length, 45);
    const candidates = selectCandidateMenu("two masala dosas and one kaapi less sugar", menu);
    assert.ok(candidates.length >= 2 && candidates.length <= 5);
    const parsed = parseTranscript("two masala dosas and one kaapi less sugar", 4, menu);
    assert.equal(parsed.items.length, 2);
    assert.equal(parsed.items[0].name, "Masala Dosa");
    assert.equal(parsed.items[0].quantity, 2);
    assert.equal(parsed.items[1].name, "Filter Coffee");
    assert.equal(parsed.items[1].modifiers, "less sugar");
  });

  it("reports healthy PostgreSQL and Redis dependencies on /health", async () => {
    const res = await reqJson("/health");
    assert.equal(res.status, 200);
    assert.equal(res.body.status, "ok");
    assert.equal(res.body.dependencies.postgresql, "healthy");
    assert.equal(res.body.dependencies.cache, "redis-healthy");
  });

  it("exposes formatted endpoint directory and 45 seeded menu items", async () => {
    const idx = await reqJson("/api/v1");
    assert.equal(idx.status, 200);
    assert.ok(idx.body.architecture.channels);
    assert.ok(idx.body.architecture.kitchen);
    assert.ok(idx.body.architecture.waiter);
    assert.ok(idx.body.architecture.alerts);

    const menu = await reqJson("/api/v1/menu");
    assert.equal(menu.status, 200);
    assert.equal(menu.body.count, 45);
  });

  it("builds valid HeyKoala Call and Web-Voice webhook payloads and records call events", async () => {
    const callHook = await reqJson("/api/v1/heykoala/webhook?mode=call&table_number=6", {
      method: "POST",
      body: "{}",
    });
    assert.equal(callHook.status, 200);
    assert.equal(callHook.body.model_type, "standard");
    assert.ok(callHook.body.tools.some((t) => t.name === "ask_servox_agent"));
    assert.ok(callHook.body.tools.some((t) => t.name === "call_waiter"));

    const webHook = await reqJson("/api/v1/heykoala/webhook?mode=web-voice&table_number=6", {
      method: "POST",
      body: "{}",
    });
    assert.equal(webHook.status, 200);
    assert.ok(webHook.body.system_prompt.includes("Web Voice Interface (STT input)"));

    const testRoom = `test-room-${Date.now()}`;
    try {
      const evt = await reqJson("/api/v1/heykoala/events", {
        method: "POST",
        body: JSON.stringify({ event: "call_error", room_name: testRoom, message: "Test disconnect" }),
      });
      assert.equal(evt.status, 200);
      assert.equal(evt.body.recorded, true);

      const alerts = await reqJson("/api/v1/alerts?status=ACTIVE&alert_type=VOICE_CALL_ALERT");
      assert.ok(alerts.body.alerts.some((a) => a.dedupe_key === `voice-call-err-${testRoom}-call_error`));
    } finally {
      await pool.query("DELETE FROM operational_alerts WHERE dedupe_key = $1", [`voice-call-err-${testRoom}-call_error`]);
      await pool.query("DELETE FROM voice_call_events WHERE room_name = $1", [testRoom]);
    }
  });

  it("handles Web Voice -> LangChain Agent + DB memory + Redis cache", async () => {
    const sid = `test-agent-${Date.now()}`;
    try {
      const res = await reqJson("/api/v1/web-voice/input", {
        method: "POST",
        body: JSON.stringify({
          table_number: 6,
          session_id: sid,
          transcript: "two masala dosas and one kaapi less sugar",
        }),
      });
      assert.equal(res.status, 200);
      assert.equal(res.body.channel_mode, "web-voice");
      assert.ok(["langchain-openrouter", "deterministic-fallback"].includes(res.body.engine));
      assert.equal(res.body.items.length, 2);
      assert.equal(res.body.memory_turns, 2);

      const mem = await reqJson(`/api/v1/agent/memory/${sid}`);
      assert.equal(mem.status, 200);
      assert.equal(mem.body.count, 2);
      assert.equal(mem.body.state.draft_items.length, 2);
    } finally {
      await reqJson(`/api/v1/agent/memory/${sid}`, { method: "DELETE" });
      await pool.query("DELETE FROM agent_sessions WHERE session_id = $1", [sid]);
    }
  });

  it("triggers and auto-resolves Kitchen (>5m), Waiter SLA, and volatile Menu 86/Low-Stock alerts", async () => {
    const conf = await reqJson("/api/v1/orders/confirm", {
      method: "POST",
      body: JSON.stringify({
        table_number: 6,
        items: [{ menu_item_id: 7, quantity: 1, modifiers: "extra crispy" }],
        notes: "test suite",
      }),
    });
    assert.equal(conf.status, 201);
    const orderId = conf.body.order_id;

    const wt = await reqJson("/api/v1/waiter/call", {
      method: "POST",
      body: JSON.stringify({ table_number: 10, task_type: "WATER_REFILL", notes: "test SLA" }),
    });
    assert.equal(wt.status, 201);
    const waiterTaskId = wt.body.task.id;

    try {
      await pool.query("UPDATE orders SET confirmed_at = NOW() - INTERVAL '6 minutes' WHERE id = $1", [orderId]);
      await pool.query("UPDATE waiter_tasks SET created_at = NOW() - INTERVAL '4 minutes' WHERE id = $1", [waiterTaskId]);

      const evalRes = await reqJson("/api/v1/alerts/evaluate", { method: "POST" });
      assert.equal(evalRes.status, 200);
      assert.ok(evalRes.body.delayed_orders_found >= 1);
      assert.ok(evalRes.body.overdue_waiter_tasks_found >= 1);

      // Volatile Menu 86 -> MENU_OUT_OF_STOCK, then Low Stock -> MENU_LOW_STOCK
      await reqJson("/api/v1/kitchen/menu/7/86", { method: "PATCH" });
      let outAlerts = await reqJson("/api/v1/alerts?status=ACTIVE&alert_type=MENU_OUT_OF_STOCK");
      assert.ok(outAlerts.body.alerts.some((a) => a.menu_item_id === 7));

      await reqJson("/api/v1/kitchen/menu/7/86", { method: "PATCH" });
      await reqJson("/api/v1/menu/items/7/stock", { method: "PATCH", body: JSON.stringify({ stock_qty: 3 }) });
      let lowAlerts = await reqJson("/api/v1/alerts?status=ACTIVE&alert_type=MENU_LOW_STOCK");
      assert.ok(lowAlerts.body.alerts.some((a) => a.menu_item_id === 7));

      // Kitchen READY resolves KITCHEN_DELAY and dispatches Waiter SERVE_ORDER
      const ready = await reqJson(`/api/v1/kitchen/orders/${orderId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: "READY" }),
      });
      assert.equal(ready.status, 200);
      assert.equal(ready.body.order.status, "READY");

      const delayLeft = await reqJson(`/api/v1/alerts?status=ACTIVE&alert_type=KITCHEN_DELAY&table_number=6`);
      assert.equal(delayLeft.body.count, 0);

      const tasks = await reqJson("/api/v1/waiter/tasks?table_number=6");
      const serveTask = tasks.body.tasks.find((t) => t.task_type === "SERVE_ORDER");
      assert.ok(serveTask);

      // Waiter completes SERVE_ORDER -> marks order SERVED and resolves task alert
      const served = await reqJson(`/api/v1/waiter/tasks/${serveTask.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: "COMPLETED", assigned_waiter: "TestWaiter" }),
      });
      assert.equal(served.status, 200);
      assert.equal(served.body.task.status, "COMPLETED");

      // Complete Table 10 waiter task -> resolves WAITER_SLA_BREACH
      await reqJson(`/api/v1/waiter/tasks/${waiterTaskId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: "COMPLETED" }),
      });

      const bill = await reqJson("/api/v1/billing/tables/6");
      assert.equal(bill.status, 200);
      assert.equal(bill.body.subtotal_inr, 110);
      assert.equal(bill.body.gst_inr, 5.5);
      assert.equal(bill.body.grand_total_inr, 115.5);

      const overview = await reqJson("/api/v1/admin/overview");
      assert.equal(overview.status, 200);
      assert.ok(overview.body.alerts);

      const freq = await reqJson("/api/v1/menu/frequent?limit=5");
      assert.equal(freq.status, 200);
      assert.equal(freq.body.cache_key, "servox:menu:frequent");
      const orderedItem = freq.body.frequent_items.find((i) => i.id === 7);
      assert.ok(orderedItem && orderedItem.order_count >= 1);

      const settled = await reqJson("/api/v1/billing/tables/6/settle", { method: "POST" });
      assert.equal(settled.status, 200);
      assert.equal(settled.body.status, "settled");
    } finally {
      await reqJson("/api/v1/menu/items/7/stock", { method: "PATCH", body: JSON.stringify({ stock_qty: 45 }) });
      await pool.query("UPDATE menu_items SET order_count = GREATEST(order_count - 1, 0), last_ordered_at = NULL WHERE id = 7");
      await pool.query("DELETE FROM operational_alerts WHERE table_number IN (6, 10) OR menu_item_id = 7");
      await pool.query("DELETE FROM waiter_tasks WHERE table_number IN (6, 10)");
      await pool.query("DELETE FROM orders WHERE id = $1", [orderId]);
      await pool.query("UPDATE restaurant_tables SET status = 'VACANT', has_active_alert = FALSE, occupied_since = NULL WHERE table_number IN (6, 10)");
    }
  });

  it("DB health diagnostics, frequent menu cache key, and Agentic RAG audit endpoints work", async () => {
    const dbHealth = await reqJson("/api/v1/admin/db-health");
    assert.equal(dbHealth.status, 200);
    assert.equal(dbHealth.body.postgresql.connected, true);
    assert.ok(dbHealth.body.postgresql.table_count >= 12);
    assert.ok(dbHealth.body.volatile_fields_policy.always_live_in_db.includes("menu_items.order_count"));

    const freq = await reqJson("/api/v1/menu/frequent?limit=5&only_available=true");
    assert.equal(freq.status, 200);
    assert.ok(freq.body.count >= 1);

    const cacheSnap = await reqJson("/api/v1/admin/cache");
    assert.equal(cacheSnap.status, 200);
    assert.ok(cacheSnap.body.cached_key_patterns.includes("frequentItems"));
    if (cacheSnap.body.connection.connected) {
      assert.ok(cacheSnap.body.keys.some((k) => k.key === "servox:menu:frequent"));
    }

    const testSourceId = "smoke-test-audit-note";
    try {
      const ingest = await reqJson("/api/v1/admin/rag/ingest", {
        method: "POST",
        body: JSON.stringify({
          doc_type: "ADMIN_AUDIT_NOTE",
          source_table: "admin_notes",
          source_id: testSourceId,
          table_number: 12,
          title: "Table 12 Filter Coffee Audit Check",
          content: "Smoke test audit verified Table 12 espresso/kaapi grinder inspection passed.",
        }),
      });
      assert.equal(ingest.status, 201);
      assert.equal(ingest.body.document.doc_type, "ADMIN_AUDIT_NOTE");

      const sync = await reqJson("/api/v1/admin/rag/sync", { method: "POST", body: JSON.stringify({}) });
      assert.equal(sync.status, 200);
      assert.equal(sync.body.status, "synced");

      const docs = await reqJson("/api/v1/admin/rag/documents?doc_type=ADMIN_AUDIT_NOTE&table_number=12");
      assert.equal(docs.status, 200);
      assert.ok(docs.body.documents.some((d) => d.source_id === testSourceId));

      const ragQuery = await reqJson("/api/v1/admin/rag/query", {
        method: "POST",
        body: JSON.stringify({
          question: "What is the kitchen SLA and Table 12 grinder inspection status?",
          session_id: "smoke-rag-session",
          auto_sync: false,
        }),
      });
      assert.equal(ragQuery.status, 200);
      assert.ok(ragQuery.body.answer && ragQuery.body.answer.length > 20);
      assert.ok(Array.isArray(ragQuery.body.citations) && ragQuery.body.citations.length >= 1);
    } finally {
      await reqJson("/api/v1/agent/memory/admin-audit:smoke-rag-session", { method: "DELETE" });
      await pool.query("DELETE FROM audit_documents WHERE source_table = 'admin_notes' AND source_id = $1", [testSourceId]);
      await pool.query("DELETE FROM agent_sessions WHERE session_id = 'admin-audit:smoke-rag-session'");
    }
  });

  it("wraps the AI agent in a Call Room with Conversational Memory Block and persists cross-turn signals", async () => {
    const sid = `smoke-room-${Date.now()}`;
    const pid = "smoke-guest-11";
    try {
      const turn1 = await reqJson("/api/v1/agent/chat", {
        method: "POST",
        body: JSON.stringify({
          table_number: 11,
          session_id: sid,
          participant_identity: pid,
          channel_mode: "call",
          message: "Hi, we are unsure what's good, maybe low sugar options?",
        }),
      });
      assert.equal(turn1.status, 200);
      assert.ok(turn1.body.call_room);
      assert.ok(turn1.body.call_room.playbook_tactics_used.length >= 1);
      assert.equal(turn1.body.memory_block.signals.group_size, "GROUP");
      assert.ok(turn1.body.memory_block.signals.dietary_notes.includes("low_sugar"));

      const turn2 = await reqJson("/api/v1/agent/chat", {
        method: "POST",
        body: JSON.stringify({
          table_number: 11,
          session_id: sid,
          participant_identity: pid,
          channel_mode: "call",
          message: "Okay give me one filter coffee",
        }),
      });
      assert.equal(turn2.status, 200);
      assert.ok(turn2.body.spoken_feedback.length > 10);
      assert.ok(turn2.body.memory_block.rolling_summary.includes("GROUP"));
      assert.ok(Array.isArray(turn2.body.call_room.cart_gaps.missing_groups));

      const memBySess = await reqJson(`/api/v1/agent/memory/${sid}`);
      assert.equal(memBySess.status, 200);
      assert.ok(memBySess.body.summary.length > 10);
      assert.ok(memBySess.body.memory_block.signals.dietary_notes.includes("low_sugar"));

      const memByTable = await reqJson("/api/v1/agent/memory/table/11");
      assert.equal(memByTable.status, 200);
      assert.ok(memByTable.body.guest_memory_blocks.length >= 1);

      const adminBlocks = await reqJson("/api/v1/admin/memory-blocks?limit=10");
      assert.equal(adminBlocks.status, 200);
      assert.ok(adminBlocks.body.memory_blocks.some((b) => b.participant_identity === pid));

      const webhook = await reqJson("/api/v1/heykoala/webhook?table_number=11&mode=call", {
        method: "POST",
        body: JSON.stringify({ participant_identity: pid }),
      });
      assert.equal(webhook.status, 200);
      assert.ok(webhook.body.system_prompt.includes("Featured Venue Offers"));
      assert.ok(webhook.body.system_prompt.includes("Guest Conversational Memory Block"));
    } finally {
      await reqJson(`/api/v1/agent/memory/${sid}`, { method: "DELETE" });
      await pool.query("DELETE FROM agent_sessions WHERE session_id = $1", [sid]);
      await pool.query("DELETE FROM guest_memory_blocks WHERE participant_identity = $1", [pid]);
    }
  });

  it("supports admin venue customization, playbook editing, offers CRUD, and custom menu upload", async () => {
    const profileBefore = await reqJson("/api/v1/admin/customization/profile");
    assert.equal(profileBefore.status, 200);
    assert.equal(profileBefore.body.playbook_rules_count >= 50, true);

    const playbookList = await reqJson("/api/v1/admin/customization/playbook?section=UPSELL");
    assert.equal(playbookList.status, 200);
    assert.equal(playbookList.body.count, 12);

    const testDishName = "Smoke Truffle Croissant";
    const testOfferTitle = "Smoke Hotel Croissant Combo";
    const origVenue = profileBefore.body.profile;
    try {
      const upload = await reqJson("/api/v1/admin/customization/menu-upload", {
        method: "POST",
        body: JSON.stringify({
          mode: "upsert",
          venue_name: "Smoke Test Grand Hotel",
          cuisine_focus: "Bakery & Artisanal Coffee",
          custom_questions: ["Would you prefer a freshly baked croissant with your brew?"],
          items: [
            {
              name: testDishName,
              category: "Bakery",
              price_inr: 180,
              stock_qty: 20,
              aliases: ["smoke croissant"],
            },
          ],
          offers: [
            {
              title: testOfferTitle,
              offer_type: "COMBO",
              trigger_category: "Bakery",
              discount_inr: 30,
              pitch_script: "Pair our Smoke Truffle Croissant with Filter Coffee to save INR 30!",
            },
          ],
        }),
      });
      assert.equal(upload.status, 201);
      assert.equal(upload.body.items_imported, 1);
      assert.equal(upload.body.offers_generated, 1);
      assert.equal(upload.body.profile.venue_name, "Smoke Test Grand Hotel");

      const offers = await reqJson("/api/v1/admin/customization/offers?active_only=true");
      assert.equal(offers.status, 200);
      assert.ok(offers.body.offers.some((o) => o.title === testOfferTitle));
    } finally {
      await reqJson("/api/v1/admin/customization/profile", {
        method: "PUT",
        body: JSON.stringify({
          venue_name: origVenue.venue_name,
          venue_type: origVenue.venue_type,
          cuisine_focus: origVenue.cuisine_focus,
          custom_questions: origVenue.custom_questions,
        }),
      });
      await pool.query("DELETE FROM venue_offers WHERE title = $1", [testOfferTitle]);
      await pool.query("DELETE FROM menu_items WHERE name = $1", [testDishName]);
      await pool.query("DELETE FROM menu_uploads WHERE venue_name = 'Smoke Test Grand Hotel'");
      await pool.query("DELETE FROM audit_documents WHERE title LIKE '%Smoke Truffle Croissant%'");
    }
  });

  it("hardens HeyKoala noise/VAD profiles, exposes /api/v1/health/audio-config, and enforces Proximity & Semantic Chatter filtering", async () => {
    const audioHealth = await reqJson("/api/v1/health/audio-config");
    assert.equal(audioHealth.status, 200);
    assert.equal(audioHealth.body.default_noise_profile, "loud_venue");
    assert.equal(audioHealth.body.servox_noise_profile, "loud_venue");
    assert.equal(audioHealth.body.profiles.normal.vad.min_interruption_words, 1);
    assert.equal(audioHealth.body.profiles.loud_venue.krisp_viva.level, 95);
    assert.equal(audioHealth.body.profiles.extreme.vad.activation_threshold, 0.75);
    assert.equal(audioHealth.body.krisp_viva.level, 95);
    assert.equal(audioHealth.body.vad.activation_threshold, 0.68);
    assert.equal(audioHealth.body.vad.min_interruption_words, 2);

    const extremeHealth = await reqJson("/api/v1/health/audio-config?noise_profile=extreme");
    assert.equal(extremeHealth.status, 200);
    assert.equal(extremeHealth.body.krisp_viva.level, 100);
    assert.equal(extremeHealth.body.vad.activation_threshold, 0.75);

    const hook = await reqJson("/api/v1/heykoala/webhook?mode=call&table_number=9&noise_profile=loud_venue", {
      method: "POST",
      body: "{}",
    });
    assert.equal(hook.status, 200);
    assert.equal(hook.body.vad_config.activation_threshold, 0.68);
    assert.equal(hook.body.vad_config.min_interruption_words, 2);
    assert.ok(hook.body.system_prompt.includes("NOISE & PROACTIVE AUDIO GUARDRAIL"));

    const roomName = `smoke-room-prof-${Date.now()}`;
    try {
      await pool.query(
        `INSERT INTO voice_call_sessions (room_name, table_number, participant_identity, participant_name, metadata, status)
         VALUES ($1, 9, 'smoke-prof', 'Guest', '{"noise_profile":"extreme"}'::jsonb, 'CREATED');`,
        [roomName]
      );
      const roomHook = await reqJson("/api/v1/heykoala/webhook?mode=call", {
        method: "POST",
        body: JSON.stringify({ room_name: roomName }),
      });
      assert.equal(roomHook.status, 200);
      assert.equal(roomHook.body.vad_config.activation_threshold, 0.75);
      assert.equal(roomHook.body.vad_config.min_interruption_words, 2);
    } finally {
      await pool.query("DELETE FROM voice_call_sessions WHERE room_name = $1", [roomName]);
    }

    const gateMod = require("../src/audio/proximityVoiceGate.ts");
    assert.equal(gateMod.CALL_MODE_AUDIO_CONSTRAINTS.noiseSuppression, false);
    assert.equal(gateMod.DEFAULT_CALL_AUDIO_CONFIG.noise_profile, "loud_venue");
    assert.equal(gateMod.DEFAULT_CALL_AUDIO_CONFIG.browser_noise_suppression, false);
    assert.deepEqual(gateMod.buildCallModeAudioConstraints(undefined), {
      echoCancellation: true,
      autoGainControl: true,
      noiseSuppression: false,
    });
    assert.deepEqual(gateMod.buildCallModeAudioConstraints({ browser_noise_suppression: true }), {
      echoCancellation: true,
      autoGainControl: true,
      noiseSuppression: true,
    });
    assert.equal(gateMod.resolveKrispLevelForProfile("extreme"), 100);
    assert.equal(gateMod.formatNoiseProfileLabel("loud_venue"), "Loud");
    assert.equal(gateMod.PROXIMITY_GATE_DEFAULTS.proximityThresholdDb, -38);
    const loudFrame = gateMod.calculateRmsAndDb(new Float32Array([0.1, -0.1, 0.1, -0.1]));
    const quietFrame = gateMod.calculateRmsAndDb(new Float32Array([0.0005, -0.0005, 0.0005, -0.0005]));
    assert.ok(loudFrame.dbFs > -38);
    assert.ok(quietFrame.dbFs < -38);

    const gate = new gateMod.ProximityVoiceGate({ proximityThresholdDb: -38, failOpen: true });
    gate.destroy();

    const sid = `smoke-noise-${Date.now()}`;
    try {
      for (const chatter of ["um", "...", "[inaudible]", "thank you.", "yes", "hello"]) {
        const res = await reqJson("/api/v1/web-voice/input", {
          method: "POST",
          body: JSON.stringify({ table_number: 9, session_id: sid, transcript: chatter }),
        });
        assert.equal(res.status, 200);
        assert.equal(res.body.ignored, true);
        assert.equal(res.body.reason, "ambient_noise");
      }

      const agentChatter = await reqJson("/api/v1/agent/chat", {
        method: "POST",
        body: JSON.stringify({ table_number: 9, session_id: sid, message: "hmm" }),
      });
      assert.equal(agentChatter.status, 200);
      assert.equal(agentChatter.body.ignored, true);
      assert.equal(agentChatter.body.reason, "ambient_noise");

      // Confirm zero DB pollution for ignored ambient noise
      const msgCountRes = await pool.query(
        "SELECT COUNT(*)::int AS cnt FROM agent_chat_messages WHERE session_id = $1",
        [sid]
      );
      assert.equal(msgCountRes.rows[0].cnt, 0);

      // Context-aware exception: create a pending order draft, then short "haan" / "yes" is allowed
      const realTurn = await reqJson("/api/v1/web-voice/input", {
        method: "POST",
        body: JSON.stringify({
          table_number: 9,
          session_id: sid,
          transcript: "one masala dosa",
        }),
      });
      assert.equal(realTurn.status, 200);
      assert.ok(!realTurn.body.ignored);

      const confirmShort = await reqJson("/api/v1/web-voice/input", {
        method: "POST",
        body: JSON.stringify({ table_number: 9, session_id: sid, transcript: "haan" }),
      });
      assert.equal(confirmShort.status, 200);
      assert.ok(!confirmShort.body.ignored);
    } finally {
      await reqJson(`/api/v1/agent/memory/${sid}`, { method: "DELETE" });
      await pool.query("DELETE FROM agent_sessions WHERE session_id = $1", [sid]);
      await pool.query("DELETE FROM guest_memory_blocks WHERE table_number = 9 AND last_session_id = $1", [sid]);
    }
  });

  it("serves unified SPA routes (/, /diner, /kitchen, /waiter, /billing) while keeping 404 JSON on unknown /api routes", async () => {
    for (const route of ["/", "/diner", "/kitchen", "/waiter", "/billing"]) {
      const res = await fetch(`${baseUrl}${route}`);
      assert.equal(res.status, 200);
      const html = await res.text();
      assert.ok(html.includes('<div id="root"></div>'), `Expected SPA HTML on ${route}`);
    }

    const apiMissing = await reqJson("/api/v1/does-not-exist");
    assert.equal(apiMissing.status, 404);
    assert.equal(apiMissing.body.error, "Endpoint not found");
  });
});

