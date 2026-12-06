import { ResolvedLocale } from '../data/i18n';
import { MenuItem } from '../data/menu';

export type VoiceIntentType =
  | 'whatsGood'
  | 'addSpecial'
  | 'makeDavara'
  | 'sendFinalBill'
  | 'showBill'
  | 'filterVeg'
  | 'filterUnder99'
  | 'openMenu'
  | 'removeItem'
  | 'addItemByName'
  | 'greet'
  | 'fallback';

export interface VoiceIntentResult {
  intent: VoiceIntentType;
  detectedLocale: ResolvedLocale;
  matchedItemId?: string;
}

const HINGLISH_KEYWORDS = [
  'kya',
  'accha',
  'acha',
  'karo',
  'bhejo',
  'banao',
  'chahiye',
  'dikhao',
  'hatao',
  'aaj',
  'sirf',
  'namaste',
  'aur',
  'ek',
  'do',
  'mera',
  'meri',
  'ko',
];

export function detectTranscriptLocale(text: string): ResolvedLocale {
  if (/[\u0C80-\u0CFF]/.test(text)) return 'kn';
  if (/[\u0B80-\u0BFF]/.test(text)) return 'ta';

  const lower = text.toLowerCase();
  const words = lower.split(/\s+/);
  if (words.some((w) => HINGLISH_KEYWORDS.includes(w.replace(/[^\w]/g, '')))) {
    return 'hinglish';
  }
  return 'en';
}

const ITEM_ALIASES: Record<string, string[]> = {
  'filter-coffee': ['kaapi', 'filter coffee', 'madras coffee', 'hot coffee', 'coffee'],
  'masala-chai': ['chai', 'tea', 'masala tea', 'cutting chai', 'ginger tea', 'chaha'],
  'badam-milk': ['badam drink', 'almond milk', 'hot badam milk', 'badam paal', 'badam milk'],
  'cold-coffee': ['iced kaapi', 'iced coffee', 'cold coffee', 'frappe', 'kaapi shake'],
  cappuccino: ['cappuccino coffee', 'cappuccino', 'latte', 'espresso', 'flat white'],
  'mango-lassi': ['lassi', 'mango lassi', 'sweet lassi', 'punjabi lassi'],
  'masala-dosa': ['masala dose', 'dose', 'dosa', 'crispy masala dosa'],
  'plain-dosa': ['plain dose', 'sada dosa', 'normal dosa', 'plain dosa'],
  'benne-onion-dosa': ['onion dosa', 'onion dose', 'benne dosa', 'davanagere benne dosa'],
  'ghee-roast-dosa': ['ghee roast', 'ghee dosa', 'nei roast', 'tuppa dose'],
  'rava-dosa': ['rava dose', 'onion rava dosa', 'crispy rava dosa', 'rava dosa'],
  'idli-sambar': ['idli', 'idli sambar', 'steamed idli', 'thatte idli'],
  'medu-vada': ['vada', 'medu vada', 'uddina vada', 'sambar vada'],
  'idli-vada-combo': ['idli vada', 'idly vada', 'idli vada combo', 'breakfast combo'],
  'poori-sagu': ['poori', 'puri', 'poori bhaji', 'puri sagu'],
  'khara-bath': ['upma', 'khara bath', 'masala upma', 'rava bath'],
  'kesari-bath': ['sheera', 'kesari bath', 'sweet bath', 'chow chow bath'],
  'bisi-bele-bath': ['bisi bele bath', 'bisibele', 'karnataka rice bowl'],
  'irani-bun-maska': ['bun maska', 'irani bun', 'maska bun', 'jam bun'],
  'bombay-masala-sandwich': ['bombay sandwich', 'grilled sandwich', 'veg sandwich', 'cheese sandwich'],
  'cheese-chilli-toast': ['chilli cheese toast', 'garlic toast', 'cheese toast'],
  'vada-pav': ['vada pav', 'mumbai vada pav', 'batata vada'],
  'punjabi-samosa-duo': ['samosa', 'punjabi samosa', 'chai samosa', 'aloo samosa'],
  'paneer-tikka-panini': ['paneer sandwich', 'paneer panini', 'tandoori paneer sandwich'],
  'butter-croissant': ['croissant', 'flaky croissant', 'truffle croissant'],
  'kheema-pav': ['keema pav', 'mutton kheema pav', 'masala pav'],
  'masala-omelette-toast': ['omelette', 'egg toast', 'bun omelette'],
  'pani-puri-platter': ['pani puri', 'golgappa', 'puchka'],
  'dahi-papdi-chaat': ['papdi chaat', 'dahi puri', 'chaat'],
  'aloo-tikki-chaat': ['aloo tikki', 'ragda pattice', 'tikki chaat'],
  'tadka-masala-maggi': ['maggi', 'masala maggi', 'cheese maggi', 'cafe maggi'],
  'peri-peri-masala-fries': ['fries', 'french fries', 'masala fries', 'peri peri fries'],
  'onion-pakoda-platter': ['pakoda', 'kanda bhajiya', 'onion bhaji', 'pakora'],
  'gobi-manchurian': ['gobi', 'gobi manchurian', 'crispy gobi'],
  'paneer-chilli': ['chilli paneer', 'paneer chilli', 'dry chilli paneer'],
  'poha-sev-platter': ['poha', 'kanda poha', 'indori poha'],
  'paneer-kathi-roll': ['paneer roll', 'kathi roll', 'frankie', 'veg wrap'],
  'chicken-tikka-wrap': ['chicken roll', 'chicken wrap', 'chicken kathi roll'],
  'margherita-cafe-pizza': ['pizza', 'margherita', 'cheese pizza', 'veg pizza'],
  'tandoori-paneer-pizza': ['paneer pizza', 'tandoori pizza'],
  'pesto-penne-bowl': ['pasta', 'pesto pasta', 'white sauce pasta'],
  'gulab-jamun-cheesecake': ['cheesecake', 'gulab jamun', 'jamun cheesecake'],
  'warm-walnut-brownie': ['brownie', 'chocolate brownie', 'sizzling brownie'],
  'rasmalai-tres-leches': ['rasmalai', 'tres leches', 'milk cake'],
  'dark-chocolate-mousse': ['chocolate mousse', 'mousse', 'dessert'],
};

function findMenuItemInTranscript(
  lowerText: string,
  menu: readonly MenuItem[]
): MenuItem | undefined {
  const sortedByNameLen = [...menu].sort((a, b) => b.name.length - a.name.length);
  for (const item of sortedByNameLen) {
    if (lowerText.includes(item.name.toLowerCase())) {
      return item;
    }
  }
  // Match longest alias phrase first so "masala dosa" beats "dosa"
  const aliasPairs: Array<{ itemId: string; alias: string }> = [];
  for (const [itemId, aliases] of Object.entries(ITEM_ALIASES)) {
    for (const alias of aliases) {
      aliasPairs.push({ itemId, alias });
    }
  }
  aliasPairs.sort((a, b) => b.alias.length - a.alias.length);

  for (const { itemId, alias } of aliasPairs) {
    if (lowerText.includes(alias)) {
      const found = menu.find((m) => m.id === itemId);
      if (found) return found;
    }
  }
  return undefined;
}

export function matchVoiceIntent(
  transcript: string,
  menu: readonly MenuItem[]
): VoiceIntentResult {
  const clean = transcript.trim();
  const lower = clean.toLowerCase();
  const detectedLocale = detectTranscriptLocale(clean);

  // 1. Send final bill
  if (
    lower.includes('final bill') ||
    lower.includes('send bill') ||
    lower.includes('bill bhejo') ||
    lower.includes('ಫೈನಲ್ ಬಿಲ್') ||
    lower.includes('ಇறுதி பில்') ||
    lower.includes('பில் அனுப்பு') ||
    lower.includes('checkout')
  ) {
    return { intent: 'sendFinalBill', detectedLocale };
  }

  // 2. Make Davara set
  if (
    lower.includes('davara') ||
    lower.includes('ದವರ') ||
    lower.includes('டவரா')
  ) {
    return { intent: 'makeDavara', detectedLocale };
  }

  // 3. Add today's special
  if (
    lower.includes("today's special") ||
    lower.includes('todays special') ||
    lower.includes('aaj ka special') ||
    lower.includes('ಇಂದಿನ ಸ್ಪೆಷಲ್') ||
    lower.includes('இன்றைய ஸ்பெஷல்') ||
    lower.includes('add special')
  ) {
    return {
      intent: 'addSpecial',
      detectedLocale,
      matchedItemId: 'tandoori-paneer-pizza',
    };
  }

  // 4. What's good today?
  if (
    lower.includes("what's good") ||
    lower.includes('whats good') ||
    lower.includes('recommend') ||
    lower.includes('popular') ||
    lower.includes('best') ||
    lower.includes('kya accha') ||
    lower.includes('kya acha') ||
    lower.includes('ಏನು ಚೆನ್ನಾಗಿದೆ') ||
    lower.includes('என்ன சிறப்பு')
  ) {
    return { intent: 'whatsGood', detectedLocale };
  }

  // 5. Filter pure veg
  if (
    lower.includes('only veg') ||
    lower.includes('pure veg') ||
    lower.includes('veg only') ||
    lower.includes('vegetarian') ||
    lower.includes('sirf veg') ||
    lower.includes('ಸಸ್ಯಾಹಾರಿ') ||
    lower.includes('சைவ')
  ) {
    return { intent: 'filterVeg', detectedLocale };
  }

  // 5b. Filter under ₹99
  if (
    lower.includes('under 99') ||
    lower.includes('under ₹99') ||
    lower.includes('below 99') ||
    lower.includes('99 rupees') ||
    lower.includes('99rs')
  ) {
    return { intent: 'filterUnder99', detectedLocale };
  }

  // 6. Show bill / plate
  if (
    lower.includes('bill') ||
    lower.includes('plate') ||
    lower.includes('cart') ||
    lower.includes('total') ||
    lower.includes('ಬಿಲ್') ||
    lower.includes('பில்')
  ) {
    return { intent: 'showBill', detectedLocale };
  }

  // 7. Open menu
  if (
    lower.includes('menu') ||
    lower.includes('browse') ||
    lower.includes('ledger') ||
    lower.includes('ಮೆನು') ||
    lower.includes('மெனு')
  ) {
    return { intent: 'openMenu', detectedLocale };
  }

  // 8. Remove item
  if (
    lower.includes('remove') ||
    lower.includes('cancel') ||
    lower.includes('delete') ||
    lower.includes('hatao') ||
    lower.includes('ತೆಗೆಯಿರಿ') ||
    lower.includes('நீக்கு')
  ) {
    const matched = findMenuItemInTranscript(lower, menu);
    if (matched) {
      return { intent: 'removeItem', detectedLocale, matchedItemId: matched.id };
    }
  }

  // 9. Add item by name
  const matchedItem = findMenuItemInTranscript(lower, menu);
  if (matchedItem) {
    return {
      intent: 'addItemByName',
      detectedLocale,
      matchedItemId: matchedItem.id,
    };
  }

  // 10. Greeting
  if (
    /^(hi|hello|hey|namaste|namaskara|vanakkam|ನಮಸ್ಕಾರ|வணக்கம்)\b/i.test(clean)
  ) {
    return { intent: 'greet', detectedLocale };
  }

  return { intent: 'fallback', detectedLocale };
}

/**
 * Optional browser SpeechSynthesis helper (fails silently if unsupported or muted).
 */
export function speakReply(text: string, locale: ResolvedLocale): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang =
      locale === 'kn'
        ? 'kn-IN'
        : locale === 'ta'
          ? 'ta-IN'
          : 'en-IN';
    utter.rate = 1.02;
    utter.pitch = 1.0;
    window.speechSynthesis.speak(utter);
  } catch {
    // Simulator remains primary
  }
}
