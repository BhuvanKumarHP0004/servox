const fs = require("fs");
const path = require("path");

const DEFAULT_MENU_PATH = path.join(__dirname, "..", "data", "menu.json");

function loadDefaultMenu(menuPath = DEFAULT_MENU_PATH) {
  return JSON.parse(fs.readFileSync(menuPath, "utf8"));
}

const SKIP_TOKENS = new Set([
  "veg", "curry", "masala", "special", "roast", "rice", "plate",
  "hot", "cold", "sweet", "butter", "milk", "naan", "roti",
  "paratha", "dosa", "idli", "vada", "bhature", "kulcha",
]);

const MOD_PATTERNS = [
  "extra sambar", "no sambar", "less sambar",
  "extra chutney", "no chutney",
  "extra sugar", "less sugar", "no sugar",
  "extra spicy", "less spicy", "not spicy", "no spice",
  "extra butter", "no butter", "less butter",
  "extra crispy", "crispy",
  "extra onion", "without onion", "no onion",
  "extra cheese", "no cheese",
  "extra sauce", "no sauce",
  "without ice", "well done", "half done",
  "mild", "spicy",
];

const NUM_WORDS = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5,
  six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  a: 1, an: 1, single: 1, double: 2, couple: 2,
  "1": 1, "2": 2, "3": 3, "4": 4, "5": 5,
  "6": 6, "7": 7, "8": 8, "9": 9, "10": 10,
};

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Filter a full menu down to items likely referenced in the transcript
 * (~85% token reduction for downstream OpenRouter / HeyKoala LLM calls).
 */
function selectCandidateMenu(transcript, allItems) {
  const tLower = (transcript || "").toLowerCase();
  const words = new Set(tLower.match(/\b\w+\b/g) || []);
  const exactCandidates = [];
  const fuzzyCandidates = [];
  const seenIds = new Set();

  for (const item of allItems) {
    const itemName = item.name.toLowerCase();
    const aliases = (item.aliases || []).map((a) => a.toLowerCase());

    let matched = false;
    for (const alias of aliases) {
      const re = new RegExp(`\\b${escapeRegex(alias)}(?:s|es)?\\b`, "i");
      if (re.test(tLower) && !seenIds.has(item.id)) {
        exactCandidates.push(item);
        seenIds.add(item.id);
        matched = true;
        break;
      }
    }
    if (matched) continue;

    const nameRe = new RegExp(`\\b${escapeRegex(itemName)}(?:s|es)?\\b`, "i");
    if (nameRe.test(tLower) && !seenIds.has(item.id)) {
      exactCandidates.push(item);
      seenIds.add(item.id);
      continue;
    }

    if (itemName.includes("chicken") && !words.has("chicken") && !words.has("murgh")) {
      continue;
    }

    const nameTokens = itemName.match(/\b\w+\b/g) || [];
    const hasOverlap = nameTokens.some((tok) => !SKIP_TOKENS.has(tok) && words.has(tok));
    if (hasOverlap && !seenIds.has(item.id)) {
      fuzzyCandidates.push(item);
      seenIds.add(item.id);
    }
  }

  const candidates = [...exactCandidates, ...fuzzyCandidates];
  return candidates.length > 0 ? candidates : allItems.slice(0, 10);
}

/**
 * Deterministic regex fallback parser for transcripts (no Ollama / Whisper required).
 */
function parseTranscript(text, tableNum = 7, menuItems = loadDefaultMenu()) {
  const t = (text || "").toLowerCase();
  const detected = [];
  const sortedMenu = [...menuItems].sort((a, b) => b.name.length - a.name.length);

  for (const item of sortedMenu) {
    const allNames = [item.name.toLowerCase(), ...(item.aliases || []).map((a) => a.toLowerCase())];
    for (const alias of allNames) {
      if (alias.includes("chicken") && !t.includes("chicken") && !t.includes("murgh")) continue;

      const regex = new RegExp(`\\b${escapeRegex(alias)}(?:s|es)?\\b`, "ig");
      let match;
      while ((match = regex.exec(t)) !== null) {
        detected.push({ item, alias, index: match.index, length: match[0].length });
      }
    }
  }

  detected.sort((a, b) => a.index - b.index || b.length - a.length);
  const nonOverlapping = [];
  let lastEnd = -1;
  for (const entry of detected) {
    if (entry.index >= lastEnd) {
      nonOverlapping.push(entry);
      lastEnd = entry.index + entry.length;
    }
  }

  const matchedItems = [];
  for (let i = 0; i < nonOverlapping.length; i++) {
    const cur = nonOverlapping[i];
    const prevEnd = i > 0 ? nonOverlapping[i - 1].index + nonOverlapping[i - 1].length : 0;
    const nextStart = i < nonOverlapping.length - 1 ? nonOverlapping[i + 1].index : t.length;

    const preText = t.slice(prevEnd, cur.index);
    const postText = t.slice(cur.index + cur.length, nextStart);

    let qty = 1;
    const words = preText.trim().split(/\s+/);
    for (let w = words.length - 1; w >= 0; w--) {
      const cleanW = words[w].replace(/[^a-z0-9]/g, "");
      if (NUM_WORDS[cleanW] !== undefined) {
        qty = NUM_WORDS[cleanW];
        break;
      }
    }

    let modifier = "";
    for (const mod of MOD_PATTERNS) {
      if (postText.includes(mod)) {
        modifier = mod;
        break;
      }
    }
    if (!modifier) {
      for (const mod of MOD_PATTERNS) {
        if (preText.includes(mod) && !preText.includes("and")) {
          modifier = mod;
          break;
        }
      }
    }

    const isAvailable = cur.item.is_available !== false && cur.item.in_stock !== false && (cur.item.stock_qty ?? 50) > 0;
    matchedItems.push({
      menu_item_id: cur.item.id,
      name: cur.item.name,
      category: cur.item.category,
      unit_price_inr: cur.item.price_inr,
      quantity: qty > 0 ? qty : 1,
      modifiers: modifier,
      in_stock: isAvailable,
      stock_qty: cur.item.stock_qty ?? 50,
    });
  }

  const availItems = matchedItems.filter((i) => i.in_stock);
  const itemNames = availItems.map((i) => `${i.quantity} ${i.name}`);
  const feedback = itemNames.length > 0
    ? `Order received for Table ${tableNum}. Added ${itemNames.join(", ")}. Should I send this to the kitchen?`
    : "I could not find matching dishes in our menu. Please try ordering again.";

  return {
    table_number: tableNum,
    transcript: text,
    items: matchedItems,
    notes: matchedItems.length === 0 ? "No recognized items from menu" : "",
    spoken_feedback: feedback,
  };
}

module.exports = {
  loadDefaultMenu,
  selectCandidateMenu,
  parseTranscript,
};
