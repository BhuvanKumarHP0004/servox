const {
  getActiveVenueProfile,
  listVenueOffers,
  listPlaybookRules,
} = require("../services/customizationService");
const { getFrequentMenuItems } = require("../services/menuService");
const { getTimeOfDaySlot } = require("./conversationalMemory");

function classifyCategoryGroup(category = "", name = "") {
  const hay = `${category} ${name}`.toLowerCase();
  if (/(beverage|drink|coffee|tea|kaapi|chai|juice|lassi|milk|cooler|shake|soda|tonic|latte|espresso|cappuccino|mocha)/.test(hay)) {
    return "BEVERAGE";
  }
  if (/(dessert|sweet|jamun|halwa|cake|brownie|tiramisu|cookie|pastry|ice cream|kulfi|payasam)/.test(hay)) {
    return "SWEET_DESSERT";
  }
  if (/(starter|snack|side|fast food|chaat|fries|vada|samosa|puff|bun|bread|naan|roti|kulcha|dip|appetizer|indo-chinese|manchurian)/.test(hay)) {
    return "SNACK_OR_SIDE";
  }
  return "FOOD_MAIN";
}

function computeCartGaps({ activeItems = [], fullMenu = [] }) {
  const presentGroups = new Set();
  const presentCategories = new Set();

  for (const item of activeItems) {
    const matched = fullMenu.find((m) => m.id === item.menu_item_id || m.name === item.name);
    const cat = matched?.category || item.category || "";
    const nm = matched?.name || item.name || "";
    if (cat) presentCategories.add(cat);
    presentGroups.add(classifyCategoryGroup(cat, nm));
  }

  const missingGroups = [];
  if (activeItems.length > 0) {
    if (!presentGroups.has("BEVERAGE")) missingGroups.push("BEVERAGE");
    if (!presentGroups.has("FOOD_MAIN") && !presentGroups.has("SNACK_OR_SIDE")) {
      missingGroups.push("FOOD_OR_SNACK");
    }
    if (!presentGroups.has("SWEET_DESSERT")) missingGroups.push("SWEET_DESSERT");
  } else {
    missingGroups.push("ANY_ANCHOR_ITEM");
  }

  // Suggest up to 3 cross-category pairing candidates directly from active venue menu
  const inCartIds = new Set(activeItems.map((i) => i.menu_item_id || i.id).filter(Boolean));
  const pairingSuggestions = [];
  for (const grp of missingGroups) {
    if (grp === "ANY_ANCHOR_ITEM") break;
    const match = fullMenu.find((m) => {
      if (!m.in_stock || inCartIds.has(m.id)) return false;
      const mGrp = classifyCategoryGroup(m.category, m.name);
      if (grp === "FOOD_OR_SNACK") return mGrp === "FOOD_MAIN" || mGrp === "SNACK_OR_SIDE";
      return mGrp === grp;
    });
    if (match) {
      pairingSuggestions.push({
        gap: grp,
        id: match.id,
        name: match.name,
        category: match.category,
        price_inr: match.price_inr,
      });
    }
  }

  return {
    present_categories: [...presentCategories],
    present_groups: [...presentGroups],
    missing_groups: missingGroups,
    pairing_suggestions: pairingSuggestions.slice(0, 3),
  };
}

function selectRelevantOffers({ offers = [], signals = {}, cartGaps, memoryBlock }) {
  const declined = new Set((memoryBlock?.declined_offers || []).map((s) => s.toLowerCase()));
  const groupNum = signals.group_size === "GROUP" ? 2 : 1;
  const presentCatsLower = new Set((cartGaps.present_categories || []).map((c) => c.toLowerCase()));

  const scored = offers
    .filter((o) => o.is_active && !declined.has(o.title.toLowerCase()))
    .filter((o) => (o.min_group_size || 1) <= groupNum)
    .map((o) => {
      let score = Math.max(20 - (o.priority || 10), 1);
      if (o.trigger_category && presentCatsLower.has(o.trigger_category.toLowerCase())) {
        score += 25;
      }
      if (signals.group_size === "GROUP" && (o.min_group_size || 1) >= 2) {
        score += 20;
      }
      if (signals.time_of_day && o.time_window === signals.time_of_day) {
        score += 12;
      }
      if (signals.closing_intent && (o.offer_type === "SCARCITY" || o.offer_type === "LOYALTY")) {
        score += 15;
      }
      if (signals.price_sensitivity === "VALUE_FOCUSED" && Number(o.discount_inr || 0) > 0) {
        score += 10;
      }
      return { offer: o, score };
    })
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, 3).map((s) => s.offer);
}

function determineRoomStage({ historyCount, activeItems, signals }) {
  if ((signals.objections || []).some((o) => (signals.turn_signals_now || []).includes(o))) {
    return "OBJECTION_RECOVERY";
  }
  if (signals.closing_intent) return "CLOSING_AND_LOYALTY";
  if (historyCount === 0 && activeItems.length === 0) {
    return signals.indecision ? "DISCOVERY" : "OPENING";
  }
  if (signals.indecision || activeItems.length === 0) return "DISCOVERY";
  return "UPSELL_AND_GAP_FILL";
}

function selectRelevantPlaybookRules({ rules = [], stage, signals, cartGaps }) {
  const wantedTriggers = new Set(["ALWAYS"]);
  if (stage === "OPENING") wantedTriggers.add("OPENING");
  if (stage === "DISCOVERY") wantedTriggers.add("DISCOVERY");
  if (stage === "CLOSING_AND_LOYALTY") {
    wantedTriggers.add("CLOSING_INTENT");
    wantedTriggers.add("PRE_CONFIRM");
    wantedTriggers.add("POST_MEAL");
    wantedTriggers.add("BILLING");
  }
  if (cartGaps.missing_groups.length > 0 && !cartGaps.missing_groups.includes("ANY_ANCHOR_ITEM")) {
    wantedTriggers.add("CART_GAP");
  }
  for (const sig of signals.turn_signals_now || []) {
    wantedTriggers.add(sig);
  }
  if (signals.group_size === "GROUP") wantedTriggers.add("GROUP");
  if (signals.urgency === "RUSH") wantedTriggers.add("RUSH");
  if (signals.price_sensitivity === "VALUE_FOCUSED") wantedTriggers.add("VALUE_FOCUSED");
  if ((signals.dietary_notes || []).length > 0) wantedTriggers.add("DIETARY");
  if (cartGaps.present_groups.includes("BEVERAGE")) wantedTriggers.add("BEVERAGE");
  if (cartGaps.present_groups.includes("FOOD_MAIN") || cartGaps.present_groups.includes("SNACK_OR_SIDE")) {
    wantedTriggers.add("FOOD");
  }

  const matched = rules.filter((r) => {
    if (stage === "OBJECTION_RECOVERY" && r.section === "OBJECTION") return true;
    if (wantedTriggers.has(r.trigger_condition)) return true;
    if (stage === "UPSELL_AND_GAP_FILL" && r.section === "UPSELL" && r.rule_number <= 29) return true;
    return false;
  });

  // Resource budget: cap at 5 highest-relevance rules so voice call prompts stay fast
  const prioritized = matched.sort((a, b) => {
    const aExact = (signals.turn_signals_now || []).includes(a.trigger_condition) ? 0 : 1;
    const bExact = (signals.turn_signals_now || []).includes(b.trigger_condition) ? 0 : 1;
    if (aExact !== bExact) return aExact - bExact;
    return a.rule_number - b.rule_number;
  });

  return prioritized.slice(0, 5);
}

async function assembleCallRoomContext({
  sessionId,
  tableNumber = 7,
  participantIdentity = null,
  callRoomName = null,
  channelMode = "web-voice",
  transcript = "",
  fullMenu = [],
  candidates = [],
  parsedItems = [],
  memoryBlock = {},
  sessionState = null,
  signals = {},
  historyCount = 0,
}) {
  const timeSlot = signals.time_of_day || getTimeOfDaySlot();
  const [venueProfile, activeOffers, playbookRules, frequentItems] = await Promise.all([
    getActiveVenueProfile(),
    listVenueOffers({ activeOnly: true, timeWindow: timeSlot }),
    listPlaybookRules({ activeOnly: true }),
    getFrequentMenuItems({ limit: 5, onlyAvailable: true }),
  ]);

  const activeCart = [
    ...((sessionState?.state?.draft_items || []).map((d) => ({
      menu_item_id: d.menu_item_id,
      name: d.name,
      quantity: d.quantity,
    }))),
    ...parsedItems,
  ];

  const cartGaps = computeCartGaps({ activeItems: activeCart, fullMenu });
  const stage = determineRoomStage({ historyCount, activeItems: activeCart, signals });
  const topOffers = selectRelevantOffers({
    offers: activeOffers,
    signals,
    cartGaps,
    memoryBlock,
  });
  const selectedPlaybook = selectRelevantPlaybookRules({
    rules: playbookRules,
    stage,
    signals,
    cartGaps,
  });

  const candidateLines = candidates
    .slice(0, 12)
    .map(
      (c) =>
        `ID ${c.id}: ${c.name} (${c.category}, INR ${c.price_inr}, stock=${c.stock_qty}, avail=${c.in_stock}, orders=${c.order_count || 0}) [${(c.aliases || []).slice(0, 4).join(", ")}]`
    )
    .join("\n");

  const frequentLines = frequentItems
    .slice(0, 4)
    .map((f) => `ID ${f.id}: ${f.name} (${f.category}, INR ${f.price_inr}, order_count=${f.order_count})`)
    .join(" | ");

  const offerLines = topOffers
    .map(
      (o) =>
        `- [${o.offer_type}] ${o.title}${o.promo_price_inr ? ` (Promo INR ${o.promo_price_inr})` : o.discount_inr > 0 ? ` (Save INR ${o.discount_inr})` : ""}: ${o.pitch_script}`
    )
    .join("\n");

  const playbookLines = selectedPlaybook
    .map((r) => `- #${r.rule_number} ${r.title}: ${r.strategy} Example: "${r.sample_script}"`)
    .join("\n");

  const customQList = Array.isArray(venueProfile.custom_questions)
    ? venueProfile.custom_questions.slice(0, 4)
    : [];

  const channelDesc =
    channelMode === "web-voice"
      ? "Channel: Web Voice Interface (HeyKoala STT). Reply crisply and persuasively in 2-4 natural spoken sentences."
      : "Channel: Live Voice Call (HeyKoala STT + TTS). Speak warmly, concisely, and naturally as a top hospitality host (2-3 crisp sentences, ending with ONE clear question or curated recommendation).";

  const roomSystemPrompt = [
    `You are the AI Concierge inside the Servox Call Room for **${venueProfile.venue_name}** (${venueProfile.venue_type}, Cuisine: ${venueProfile.cuisine_focus}), serving Table ${tableNumber}${callRoomName ? ` (Room: ${callRoomName})` : ""}.`,
    channelDesc,
    `Hospitality & Revenue Philosophy: ${venueProfile.brand_tone} ${venueProfile.greeting_style}`,
    "HOW TO HELP GUESTS ORDER MORE NATURALLY (WITHOUT EVER BEING PUSHY):",
    "- Increase Average Order Value through genuine helpfulness: clarify spice/sweetness/prep, use the Rule of Two when guests are undecided, bridge order gaps (drink with food, crispy bite or sweet with beverage, shareables for groups), and frame combo/value deals.",
    "- If a guest objects or declines an offer (e.g., in a rush, budget-conscious, watching sugar, just a drink), respect it immediately, call record_customer_signal, and pivot gently without repeating declined pitches.",
    "- If the guest is ready to confirm or says 'that's all', summarize clearly with customizations and pitch ONE low-friction add-on or dessert pivot before calling confirm_order unless auto_confirm was requested or they insist on immediate confirmation.",
    `CONVERSATIONAL MEMORY BLOCK (Previous Turns & Persistent Guest Memory):\n${memoryBlock.rolling_summary || "New session."}`,
    `LIVE ROOM STATE: Stage=${stage} | TimeSlot=${timeSlot} | Signals=${JSON.stringify(signals.turn_signals_now || [])} | Group=${signals.group_size || "SOLO"} | Pace=${signals.urgency || "RELAXED"} | Budget=${signals.price_sensitivity || "STANDARD"} | Diet=${JSON.stringify(signals.dietary_notes || [])}`,
    `CART GAPS & PAIRINGS FROM THIS VENUE MENU: Missing=${JSON.stringify(cartGaps.missing_groups)} | MenuPairingIdeas=${JSON.stringify(cartGaps.pairing_suggestions)}`,
    offerLines ? `ACTIVE VENUE OFFERS TO PITCH CONTEXTUALLY:\n${offerLines}` : "ACTIVE VENUE OFFERS: Pitch relevant high-margin pairings from MenuPairingIdeas.",
    customQList.length > 0 ? `VENUE CUSTOM QUESTIONS TO WEAVE IN NATURALLY:\n${customQList.map((q) => `- ${q}`).join("\n")}` : "",
    playbookLines ? `ACTIVE PLAYBOOK GUIDANCE (Top ${selectedPlaybook.length} tactics for this turn):\n${playbookLines}` : "",
    frequentLines ? `TOP POPULAR / HIGH-DEMAND DISHES: ${frequentLines}` : "",
    `LOYALTY HOOK: ${venueProfile.loyalty_hook}`,
    "TOOLS & SAFETY RULES: Always use tools (search_menu, get_frequent_items, get_upsell_opportunities, save_draft_items, confirm_order, call_waiter, get_table_bill, record_customer_signal) for live stock, prices, orders, waiter tasks, and 5% GST billing. Never invent dish IDs or prices outside the venue menu.",
    `CANDIDATE MENU ITEMS FOR THIS TURN:\n${candidateLines || "(Use search_menu to explore full menu.)"}`,
  ]
    .filter(Boolean)
    .join("\n\n");

  return {
    stage,
    time_slot: timeSlot,
    venue_profile: {
      venue_name: venueProfile.venue_name,
      venue_type: venueProfile.venue_type,
      cuisine_focus: venueProfile.cuisine_focus,
      custom_questions: customQList,
    },
    cart_gaps: cartGaps,
    recommended_offer: topOffers[0] || null,
    active_offers_considered: topOffers.map((o) => ({
      id: o.id,
      title: o.title,
      offer_type: o.offer_type,
      promo_price_inr: o.promo_price_inr,
      discount_inr: o.discount_inr,
    })),
    playbook_tactics_used: selectedPlaybook.map((r) => ({
      rule_number: r.rule_number,
      section: r.section,
      title: r.title,
    })),
    resource_budget: {
      candidates_injected: Math.min(candidates.length, 12),
      offers_injected: topOffers.length,
      playbook_rules_injected: selectedPlaybook.length,
      frequent_items_injected: Math.min(frequentItems.length, 4),
    },
    roomSystemPrompt,
  };
}

function enhanceFallbackReplyWithRoom({ baseReply, roomContext, signals, parsedItems }) {
  if (!roomContext) return baseReply;
  const parts = [baseReply];
  const offer = roomContext.recommended_offer;
  const pairing = roomContext.cart_gaps?.pairing_suggestions?.[0];

  if (signals?.indecision && roomContext.venue_profile?.custom_questions?.[0]) {
    parts.push(roomContext.venue_profile.custom_questions[0]);
  } else if (offer && !signals?.urgency?.includes("RUSH")) {
    parts.push(offer.pitch_script);
  } else if (pairing && parsedItems.length > 0) {
    parts.push(`Would you like to pair that with ${pairing.name} (INR ${pairing.price_inr}) to complete your order?`);
  }
  return parts.filter(Boolean).join(" ");
}

module.exports = {
  assembleCallRoomContext,
  computeCartGaps,
  enhanceFallbackReplyWithRoom,
};
