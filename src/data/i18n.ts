/**
 * Localized strings, quick-tap chips, and conversational voice agent reply templates.
 * NOTE: Native-speaker review is recommended for Hinglish, Kannada, and Tamil copy
 * before production café rollout.
 */
export type LanguageOption = 'auto' | 'hinglish' | 'kn' | 'ta';
export type ResolvedLocale = 'en' | 'hinglish' | 'kn' | 'ta';

export const LANGUAGE_LABELS: Record<LanguageOption, { pill: string; menuLabel: string }> = {
  auto: { pill: 'Auto • EN', menuLabel: 'Auto • EN' },
  hinglish: { pill: 'Hinglish', menuLabel: 'Hinglish' },
  kn: { pill: 'ಕನ್ನಡ', menuLabel: 'ಕನ್ನಡ' },
  ta: { pill: 'தமிழ்', menuLabel: 'தமிழ்' },
};

export interface PromptChipDef {
  id: 'whatsGood' | 'addSpecial' | 'makeDavara' | 'sendFinalBill';
  label: string;
  spoken: string;
}

export const PROMPT_CHIPS: Record<ResolvedLocale, readonly PromptChipDef[]> = {
  en: [
    { id: 'whatsGood', label: "What's good today?", spoken: "What's good today?" },
    { id: 'addSpecial', label: "Add today's special", spoken: "Add today's special" },
    { id: 'makeDavara', label: 'Make my coffee a Davara set', spoken: 'Make my coffee a Davara set' },
    { id: 'sendFinalBill', label: 'Send final bill', spoken: 'Send final bill' },
  ],
  hinglish: [
    { id: 'whatsGood', label: 'Aaj kya accha hai?', spoken: 'Aaj kya accha hai?' },
    { id: 'addSpecial', label: "Aaj ka special add karo", spoken: 'Aaj ka special add karo' },
    { id: 'makeDavara', label: 'Coffee ko Davara set banao', spoken: 'Coffee ko Davara set banao' },
    { id: 'sendFinalBill', label: 'Final bill bhejo', spoken: 'Final bill bhejo' },
  ],
  kn: [
    { id: 'whatsGood', label: 'ಇಂದು ಏನು ಚೆನ್ನಾಗಿದೆ?', spoken: 'ಇಂದು ಏನು ಚೆನ್ನಾಗಿದೆ?' },
    { id: 'addSpecial', label: 'ಇಂದಿನ ಸ್ಪೆಷಲ್ ಸೇರಿಸಿ', spoken: 'ಇಂದಿನ ಸ್ಪೆಷಲ್ ಸೇರಿಸಿ' },
    { id: 'makeDavara', label: 'ಕಾಫಿಯನ್ನು ದವರ ಸೆಟ್ ಮಾಡಿ', spoken: 'ಕಾಫಿಯನ್ನು ದವರ ಸೆಟ್ ಮಾಡಿ' },
    { id: 'sendFinalBill', label: 'ಫೈನಲ್ ಬಿಲ್ ಕಳುಹಿಸಿ', spoken: 'ಫೈನಲ್ ಬಿಲ್ ಕಳುಹಿಸಿ' },
  ],
  ta: [
    { id: 'whatsGood', label: 'இன்று என்ன சிறப்பு?', spoken: 'இன்று என்ன சிறப்பு?' },
    { id: 'addSpecial', label: 'இன்றைய ஸ்பெஷல் சேர்க்கவும்', spoken: 'இன்றைய ஸ்பெஷல் சேர்க்கவும்' },
    { id: 'makeDavara', label: 'காபியை டவரா செட் ஆக்கு', spoken: 'காபியை டவரா செட் ஆக்கு' },
    { id: 'sendFinalBill', label: 'இறுதி பில் அனுப்பு', spoken: 'இறுதி பில் அனுப்பு' },
  ],
};

interface LocaleStrings {
  greeting: string;
  listening: string;
  thinking: string;
  browseMenu: string;
  plateAndBill: string;
  requestFinalBill: string;
  addShort: string;
  todaysSpecialLabel: string;
  houseLegendLabel: string;
  onlyLeftTemplate: string; // {n}
  whatsGoodReply: string; // {dish}, {tables}, {lowDish}, {stock}
  addSpecialReply: string; // {dish}, {stock}
  addItemReply: string; // {dish}
  soldOutReply: string; // {dish}
  davaraAppliedReply: string; // {dish}
  davaraOfferReply: string;
  removeItemReply: string; // {dish}
  filterVegReply: string;
  openMenuReply: string;
  showBillReply: string; // {total}
  sendFinalBillReply: string;
  fallbackReply: string;
  moreInPlate: string; // {n}
}

const COPY: Record<ResolvedLocale, LocaleStrings> = {
  en: {
    greeting: "Hi! I'm your Servox companion. Ask me what's good today.",
    listening: 'Listening to your table…',
    thinking: 'Checking the roast & pass…',
    browseMenu: 'Browse Visual Menu',
    plateAndBill: 'Your Plate & Bill',
    requestFinalBill: 'Request Final Bill',
    addShort: '+ Add',
    todaysSpecialLabel: "Today's Special",
    houseLegendLabel: 'House Legend',
    onlyLeftTemplate: 'Fast moving dish: only {n} left!',
    whatsGoodReply:
      '{tables} tables this hour ordered {dish}. Also {lowDish} has only {stock} left—want me to lock one down before they sell out?',
    addSpecialReply:
      'Done! Added {dish} to your plate—{stock} left on the pass. Pairs wonderfully with Filter Coffee.',
    addItemReply: 'Added {dish} to your plate. Anything else alongside?',
    soldOutReply: '{dish} is sold out for today. Can I suggest Masala Dosa instead?',
    davaraAppliedReply:
      'Upgraded your {dish} to a Brass Davara Set with warm Bun Maska (+₹65).',
    davaraOfferReply:
      'Added Filter Coffee in a Brass Davara Set with Bun Maska to your plate!',
    removeItemReply: 'Removed {dish} from your plate.',
    filterVegReply: 'Opened the visual ledger filtered to Pure Veg dishes.',
    openMenuReply: 'Here is our full tasting ledger—tap or keep speaking to add dishes.',
    showBillReply: 'Your plate is at {total}. Opening your tasting ledger now.',
    sendFinalBillReply:
      'Bill requested for Table 04! A server is on the way with your printed ledger.',
    fallbackReply: "I didn't catch that, try one of these below or tap the menu.",
    moreInPlate: '+{n} more in Your Plate',
  },
  hinglish: {
    greeting: 'Namaste! Main hoon aapka Servox saathi. Poochiye, aaj kya accha hai?',
    listening: 'Sun raha hoon, boliye…',
    thinking: 'Kitchen pass check kar raha hoon…',
    browseMenu: 'Visual Menu Dekhein',
    plateAndBill: 'Aapki Plate & Bill',
    requestFinalBill: 'Final Bill Bhejein',
    addShort: '+ Add',
    todaysSpecialLabel: 'Aaj Ka Special',
    houseLegendLabel: 'House Legend',
    onlyLeftTemplate: "Chef's Special • Sirf {n} bache",
    whatsGoodReply:
      'Is ghante {tables} tables ne {dish} liya hai. Aur {lowDish} ke sirf {stock} bache hain—lock kar doon?',
    addSpecialReply:
      'Ho gaya! {dish} plate mein add kar diya—pass par sirf {stock} bache hain.',
    addItemReply: '{dish} aapki plate mein add ho gaya. Aur kuch saath mein?',
    soldOutReply: '{dish} aaj khatam ho gaya hai. Masala Dosa try karenge?',
    davaraAppliedReply:
      'Aapki {dish} ko Brass Davara Set + Bun Maska (+₹65) mein upgrade kar diya!',
    davaraOfferReply:
      'Filter Coffee ko Brass Davara Set aur Bun Maska ke saath add kar diya!',
    removeItemReply: '{dish} aapki plate se hata diya gaya.',
    filterVegReply: 'Menu khol diya hai sirf Pure Veg dishes ke saath.',
    openMenuReply: 'Yeh raha poora tasting menu—tap karein ya bolkar add karein.',
    showBillReply: 'Abhi total {total} hai. Aapka bill ledger khol raha hoon.',
    sendFinalBillReply:
      'Table 04 ka final bill bhej diya hai! Server abhi aa rahe hain.',
    fallbackReply: 'Samajh nahi aaya, neeche wale chips try karein ya menu dekhein.',
    moreInPlate: '+{n} aur aapki plate mein',
  },
  kn: {
    greeting: 'ನಮಸ್ಕಾರ! ನಾನು ನಿಮ್ಮ ಸರ್ವೊಕ್ಸ್ ಸಂಗಾತಿ. ಇಂದು ಏನು ಚೆನ್ನಾಗಿದೆ ಎಂದು ಕೇಳಿ.',
    listening: 'ನಿಮ್ಮ ಮಾತು ಕೇಳಿಸಿಕೊಳ್ಳುತ್ತಿದ್ದೇನೆ…',
    thinking: 'ಅಡುಗೆಮನೆ ಪಾಸ್ ಪರಿಶೀಲಿಸುತ್ತಿದ್ದೇನೆ…',
    browseMenu: 'ಮೆನು ನೋಡಿ',
    plateAndBill: 'ನಿಮ್ಮ ಪ್ಲೇಟ್ & ಬಿಲ್',
    requestFinalBill: 'ಫೈನಲ್ ಬಿಲ್ ಕೇಳಿ',
    addShort: '+ ಸೇರಿಸಿ',
    todaysSpecialLabel: 'ಇಂದಿನ ಸ್ಪೆಷಲ್',
    houseLegendLabel: 'ಹೌಸ್ ಲೆಜೆಂಡ್',
    onlyLeftTemplate: 'ಚೆಫ್ ಸ್ಪೆಷಲ್ • ಕೇವಲ {n} ಬಾಕಿ',
    whatsGoodReply:
      'ಈ ಗಂಟೆಯಲ್ಲಿ {tables} ಟೇಬಲ್‌ಗಳು {dish} ಆರ್ಡರ್ ಮಾಡಿವೆ. {lowDish} ಕೇವಲ {stock} ಬಾಕಿ ಇದೆ—ಸೇರಿಸಲೇ?',
    addSpecialReply: 'ಸೇರಿಸಲಾಗಿದೆ! {dish} ನಿಮ್ಮ ಪ್ಲೇಟ್‌ನಲ್ಲಿದೆ—ಕೇವಲ {stock} ಬಾಕಿ ಇದೆ.',
    addItemReply: '{dish} ನಿಮ್ಮ ಪ್ಲೇಟ್‌ಗೆ ಸೇರಿಸಲಾಗಿದೆ. ಜೊತೆಗೆ ಬೇರೆ ಏನಾದರೂ ಬೇಕೇ?',
    soldOutReply: '{dish} ಇಂದು ಮುಗಿದಿದೆ. Masala Dosa ಪ್ರಯತ್ನಿಸುವಿರಾ?',
    davaraAppliedReply:
      'ನಿಮ್ಮ {dish} ಅನ್ನು ಬ್ರಾಸ್ ದವರ ಸೆಟ್ + ಬನ್ ಮಸ್ಕಾ (+₹65) ಗೆ ಅಪ್‌ಗ್ರೇಡ್ ಮಾಡಲಾಗಿದೆ.',
    davaraOfferReply:
      'ಬ್ರಾಸ್ ದವರ ಸೆಟ್ ಮತ್ತು ಬನ್ ಮಸ್ಕಾ ಜೊತೆ ಫಿಲ್ಟರ್ ಕಾಫಿ ಸೇರಿಸಲಾಗಿದೆ!',
    removeItemReply: '{dish} ನಿಮ್ಮ ಪ್ಲೇಟ್‌ನಿಂದ ತೆಗೆಯಲಾಗಿದೆ.',
    filterVegReply: 'ಶುದ್ಧ ಸಸ್ಯಾಹಾರಿ ಮೆನು ತೆರೆಯಲಾಗಿದೆ.',
    openMenuReply: 'ಪೂರ್ಣ ಮೆನು ಇಲ್ಲಿದೆ—ಟ್ಯಾಪ್ ಮಾಡಿ ಅಥವಾ ಮಾತಿನಿಂದ ಸೇರಿಸಿ.',
    showBillReply: 'ನಿಮ್ಮ ಒಟ್ಟು ಮೊತ್ತ {total}. ಬಿಲ್ ತೆರೆಯುತ್ತಿದ್ದೇನೆ.',
    sendFinalBillReply:
      'ಟೇಬಲ್ 04 ಕ್ಕೆ ಫೈನಲ್ ಬಿಲ್ ಕಳುಹಿಸಲಾಗಿದೆ! ಸರ್ವರ್ ಬರುತ್ತಿದ್ದಾರೆ.',
    fallbackReply: 'ಕ್ಷಮಿಸಿ, ಅರ್ಥವಾಗಲಿಲ್ಲ. ಕೆಳಗಿನ ಆಯ್ಕೆಗಳನ್ನು ಪ್ರಯತ್ನಿಸಿ.',
    moreInPlate: '+{n} ಇನ್ನಷ್ಟು ಪ್ಲೇಟ್‌ನಲ್ಲಿದೆ',
  },
  ta: {
    greeting: 'வணக்கம்! நான் உங்கள் சர்வொக்ஸ் துணை. இன்று என்ன சிறப்பு என்று கேளுங்கள்.',
    listening: 'உங்கள் குரலைக் கேட்கிறேன்…',
    thinking: 'சமையலறை தகவலைப் பார்க்கிறேன்…',
    browseMenu: 'மெனுவை பார்க்க',
    plateAndBill: 'உங்கள் தட்டு & பில்',
    requestFinalBill: 'இறுதி பில் கேட்க',
    addShort: '+ சேர்',
    todaysSpecialLabel: 'இன்றைய சிறப்பு',
    houseLegendLabel: 'ஹவுஸ் லெஜண்ட்',
    onlyLeftTemplate: 'செஃப் சிறப்பு • {n} மட்டுமே உள்ளது',
    whatsGoodReply:
      'இந்த மணி நேரத்தில் {tables} மேசைகள் {dish} ஆர்டர் செய்துள்ளன. {lowDish} {stock} மட்டுமே உள்ளது—சேர்க்கட்டுமா?',
    addSpecialReply: 'சேர்க்கப்பட்டது! {dish} உங்கள் தட்டில் உள்ளது—{stock} மட்டுமே உள்ளது.',
    addItemReply: '{dish} உங்கள் தட்டில் சேர்க்கப்பட்டது. வேறு ஏதாவது வேண்டுமா?',
    soldOutReply: '{dish} இன்று தீர்ந்துவிட்டது. Masala Dosa முயற்சிப்பீர்களா?',
    davaraAppliedReply:
      'உங்கள் {dish} பிராஸ் டவரா செட் + பன் மஸ்கா (+₹65) ஆக மாற்றப்பட்டது.',
    davaraOfferReply: 'பிராஸ் டவரா செட் & பன் மஸ்காவுடன் ஃபில்டர் காபி சேர்க்கப்பட்டது!',
    removeItemReply: '{dish} உங்கள் தட்டிலிருந்து நீக்கப்பட்டது.',
    filterVegReply: 'சைவ உணவுகள் மட்டும் மெனு திறக்கப்பட்டுள்ளது.',
    openMenuReply: 'முழு மெனு இதோ—தட்டவும் அல்லது பேசி சேர்க்கவும்.',
    showBillReply: 'தற்போதைய மொத்தம் {total}. உங்கள் பில் திறக்கப்படுகிறது.',
    sendFinalBillReply:
      'டேபிள் 04-க்கு இறுதி பில் அனுப்பப்பட்டது! பணியாளர் விரைவில் வருகிறார்.',
    fallbackReply: 'புரியவில்லை, கீழே உள்ள விருப்பங்களில் ஒன்றை முயற்சிக்கவும்.',
    moreInPlate: '+{n} மேலும் உங்கள் தட்டில்',
  },
};

export function resolveLocale(lang: LanguageOption, detected?: ResolvedLocale): ResolvedLocale {
  if (lang === 'auto') {
    return detected ?? 'en';
  }
  return lang;
}

export function t<K extends keyof LocaleStrings>(
  key: K,
  locale: ResolvedLocale,
  vars?: Record<string, string | number>
): string {
  let str = COPY[locale][key] ?? COPY.en[key];
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      str = str.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
    }
  }
  return str;
}
