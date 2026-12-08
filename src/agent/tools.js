const { z } = require("zod");
const { tool } = require("@langchain/core/tools");
const { listMenu, getFrequentMenuItems } = require("../services/menuService");
const { confirmOrder, getOrderById, getTableBill } = require("../services/orderService");
const { createWaiterTask } = require("../services/waiterService");
const {
  getActiveVenueProfile,
  listVenueOffers,
  listPlaybookRules,
} = require("../services/customizationService");
const { selectCandidateMenu } = require("../orderParser");
const { getSessionState, updateSessionState } = require("./postgresMemory");
const {
  getTimeOfDaySlot,
  recordCustomerSignal,
  getConversationalMemoryBlock,
} = require("./conversationalMemory");
const { computeCartGaps } = require("./callRoomManager");

function buildServoxTools({
  sessionId,
  defaultTableNumber = null,
  callRoomName = null,
  participantIdentity = null,
}) {
  const searchMenuTool = tool(
    async ({ query, only_available = false }) => {
      const fullMenu = await listMenu({ onlyAvailable: only_available });
      const candidates = query ? selectCandidateMenu(query, fullMenu) : fullMenu.slice(0, 15);
      return JSON.stringify({
        matched_count: candidates.length,
        items: candidates.map((item) => ({
          id: item.id,
          name: item.name,
          category: item.category,
          price_inr: item.price_inr,
          stock_qty: item.stock_qty,
          in_stock: item.in_stock,
          aliases: item.aliases,
        })),
      });
    },
    {
      name: "search_menu",
      description:
        "Search the restaurant menu by dish name or regional alias (e.g. kaapi, masala dose) and check live stock and INR price.",
      schema: z.object({
        query: z.string().describe("Guest phrase or dish name to match against the menu"),
        only_available: z.boolean().optional().describe("Only include currently in-stock dishes"),
      }),
    }
  );

  const getTableContextTool = tool(
    async ({ table_number }) => {
      const tbl = table_number || defaultTableNumber || 7;
      const [bill, session] = await Promise.all([
        getTableBill(tbl),
        getSessionState(sessionId),
      ]);
      return JSON.stringify({
        table_number: tbl,
        active_bill: bill,
        session_state: session?.state || {},
      });
    },
    {
      name: "get_table_context",
      description:
        "Retrieve cached session draft items, active unpaid orders, and itemized 5% GST bill for a dining table.",
      schema: z.object({
        table_number: z.number().int().min(1).max(30).optional().describe("Dining table number 1..30"),
      }),
    }
  );

  const saveDraftItemsTool = tool(
    async ({ items, dietary_notes = "" }) => {
      const updated = await updateSessionState(
        sessionId,
        {
          draft_items: items,
          ...(dietary_notes ? { dietary_notes } : {}),
        },
        { tableNumber: defaultTableNumber, callRoomName }
      );
      return JSON.stringify({ saved: true, state: updated.state });
    },
    {
      name: "save_draft_items",
      description:
        "Save or update the guest's current draft order items and preparation notes in DB memory and Redis cache before final confirmation.",
      schema: z.object({
        items: z.array(
          z.object({
            menu_item_id: z.number().int(),
            name: z.string(),
            quantity: z.number().int().min(1),
            modifiers: z.string().optional().default(""),
          })
        ),
        dietary_notes: z.string().optional(),
      }),
    }
  );

  const confirmOrderTool = tool(
    async ({ table_number, items, notes = "" }) => {
      const tbl = table_number || defaultTableNumber || 7;
      const confirmed = await confirmOrder({
        table_number: tbl,
        items,
        notes,
        call_room_name: callRoomName,
      });
      await updateSessionState(
        sessionId,
        {
          last_order_id: confirmed.order_id,
          draft_items: [],
        },
        { tableNumber: tbl, callRoomName }
      );
      return JSON.stringify(confirmed);
    },
    {
      name: "confirm_order",
      description:
        "Place a confirmed order in PostgreSQL (atomic stock check + decrement) and dispatch it to the Kitchen Display System.",
      schema: z.object({
        table_number: z.number().int().min(1).max(30).optional().describe("Dining table number 1..30"),
        items: z.array(
          z.object({
            menu_item_id: z.number().int(),
            quantity: z.number().int().min(1),
            modifiers: z.string().optional().default(""),
          })
        ),
        notes: z.string().optional().default(""),
      }),
    }
  );

  const checkOrderStatusTool = tool(
    async ({ order_id }) => {
      const order = await getOrderById(order_id);
      return JSON.stringify(order);
    },
    {
      name: "check_order_status",
      description: "Check the kitchen preparation status and line items of an existing order by order ID.",
      schema: z.object({
        order_id: z.number().int().describe("Numeric order ID"),
      }),
    }
  );

  const callWaiterTool = tool(
    async ({ table_number, task_type = "ASSISTANCE", priority = "NORMAL", notes = "" }) => {
      const tbl = table_number || defaultTableNumber || 7;
      const task = await createWaiterTask({
        table_number: tbl,
        task_type,
        call_room_name: callRoomName,
        priority,
        notes,
      });
      await updateSessionState(
        sessionId,
        { last_waiter_task_id: task.id },
        { tableNumber: tbl, callRoomName }
      );
      return JSON.stringify({ dispatched_to_waiter: true, task });
    },
    {
      name: "call_waiter",
      description:
        "Dispatch a waiter to the table for assistance, water refill, cutlery, bill request, or special guest requests.",
      schema: z.object({
        table_number: z.number().int().min(1).max(30).optional().describe("Dining table number 1..30"),
        task_type: z
          .enum(["ASSISTANCE", "WATER_REFILL", "BILL_REQUEST", "CUSTOM"])
          .optional()
          .default("ASSISTANCE"),
        priority: z.enum(["LOW", "NORMAL", "HIGH", "URGENT"]).optional().default("NORMAL"),
        notes: z.string().optional().default(""),
      }),
    }
  );

  const getTableBillTool = tool(
    async ({ table_number }) => {
      const tbl = table_number || defaultTableNumber || 7;
      const bill = await getTableBill(tbl);
      return JSON.stringify(bill);
    },
    {
      name: "get_table_bill",
      description: "Fetch the live itemized bill with 5% GST calculation for the guest's table.",
      schema: z.object({
        table_number: z.number().int().min(1).max(30).optional().describe("Dining table number 1..30"),
      }),
    }
  );

  const getFrequentItemsTool = tool(
    async ({ limit = 5, only_available = true }) => {
      const items = await getFrequentMenuItems({ limit, onlyAvailable: only_available });
      return JSON.stringify({
        cache_key: "servox:menu:frequent",
        count: items.length,
        items,
      });
    },
    {
      name: "get_frequent_items",
      description:
        "Fetch the most frequently ordered dishes from the fast Redis-backed popular menu cache, with live stock and order_count.",
      schema: z.object({
        limit: z.number().int().min(1).max(25).optional().default(5),
        only_available: z.boolean().optional().default(true),
      }),
    }
  );

  const getUpsellOpportunitiesTool = tool(
    async ({ table_number }) => {
      const tbl = table_number || defaultTableNumber || 7;
      const [fullMenu, offers, sessionState, memBlock] = await Promise.all([
        listMenu({ onlyAvailable: true }),
        listVenueOffers({ activeOnly: true, timeWindow: getTimeOfDaySlot() }),
        getSessionState(sessionId),
        getConversationalMemoryBlock({
          sessionId,
          tableNumber: tbl,
          participantIdentity,
        }),
      ]);
      const draftItems = sessionState?.state?.draft_items || [];
      const gaps = computeCartGaps({ activeItems: draftItems, fullMenu });
      const declined = new Set((memBlock.declined_offers || []).map((s) => s.toLowerCase()));
      const eligibleOffers = offers
        .filter((o) => !declined.has(o.title.toLowerCase()))
        .slice(0, 4)
        .map((o) => ({
          id: o.id,
          title: o.title,
          offer_type: o.offer_type,
          promo_price_inr: o.promo_price_inr,
          discount_inr: o.discount_inr,
          pitch_script: o.pitch_script,
        }));
      return JSON.stringify({
        table_number: tbl,
        cart_gaps: gaps,
        eligible_offers: eligibleOffers,
        declined_offers_to_avoid: memBlock.declined_offers || [],
      });
    },
    {
      name: "get_upsell_opportunities",
      description:
        "Inspect active cart gaps, venue promo offers, and menu pairings to recommend high-value add-ons without repeating declined offers.",
      schema: z.object({
        table_number: z.number().int().min(1).max(30).optional().describe("Dining table number 1..30"),
      }),
    }
  );

  const recordCustomerSignalTool = tool(
    async ({
      table_number,
      group_size,
      urgency,
      price_sensitivity,
      dietary_notes = [],
      objections = [],
      accepted_offers = [],
      declined_offers = [],
      favorite_items = [],
      note = "",
    }) => {
      const tbl = table_number || defaultTableNumber || 7;
      const updated = await recordCustomerSignal({
        sessionId,
        tableNumber: tbl,
        participantIdentity,
        signalPatch: {
          group_size,
          urgency,
          price_sensitivity,
          dietary_notes,
          objections,
          accepted_offers,
          declined_offers,
          favorite_items,
          note,
        },
      });
      return JSON.stringify({ recorded: true, memory_block: updated });
    },
    {
      name: "record_customer_signal",
      description:
        "Persist guest preferences, dietary notes, price sensitivity, group cues, objections, or accepted/declined upsells into the Conversational Memory Block.",
      schema: z.object({
        table_number: z.number().int().min(1).max(30).optional(),
        group_size: z.enum(["SOLO", "GROUP"]).optional(),
        urgency: z.enum(["RELAXED", "RUSH"]).optional(),
        price_sensitivity: z.enum(["STANDARD", "VALUE_FOCUSED"]).optional(),
        dietary_notes: z.array(z.string()).optional().default([]),
        objections: z.array(z.string()).optional().default([]),
        accepted_offers: z.array(z.string()).optional().default([]),
        declined_offers: z.array(z.string()).optional().default([]),
        favorite_items: z.array(z.string()).optional().default([]),
        note: z.string().optional().default(""),
      }),
    }
  );

  const getPlaybookGuidanceTool = tool(
    async ({ section = null }) => {
      const [profile, rules] = await Promise.all([
        getActiveVenueProfile(),
        listPlaybookRules({ section, activeOnly: true }),
      ]);
      return JSON.stringify({
        venue_name: profile.venue_name,
        custom_questions: profile.custom_questions || [],
        rules: rules.slice(0, 10).map((r) => ({
          rule_number: r.rule_number,
          section: r.section,
          title: r.title,
          strategy: r.strategy,
          sample_script: r.sample_script,
        })),
      });
    },
    {
      name: "get_playbook_guidance",
      description:
        "Retrieve venue-specific custom questions and hospitality sales playbook scripts (DISCOVERY, UPSELL, CLARIFYING, OBJECTION, CLOSING).",
      schema: z.object({
        section: z
          .enum(["SIGNAL", "DISCOVERY", "UPSELL", "CLARIFYING", "OBJECTION", "CLOSING"])
          .nullable()
          .optional(),
      }),
    }
  );

  return [
    searchMenuTool,
    getFrequentItemsTool,
    getUpsellOpportunitiesTool,
    recordCustomerSignalTool,
    getPlaybookGuidanceTool,
    getTableContextTool,
    saveDraftItemsTool,
    confirmOrderTool,
    checkOrderStatusTool,
    callWaiterTool,
    getTableBillTool,
  ];
}

module.exports = {
  buildServoxTools,
};
