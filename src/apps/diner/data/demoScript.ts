import { Category } from './menu';

export type LanguageMode = 'auto' | 'en' | 'hinglish' | 'kn' | 'ta';

export type VoiceState = 'idle' | 'listening' | 'processing' | 'speaking';

export interface VoiceActionResult {
  addItems?: Array<{ dishId: string; qty: number }>;
  attachNote?: { dishId: string; note: string };
  openDrawer?: boolean;
  setCategory?: 'All' | Category;
  setAvailableOnly?: boolean;
  setVoiceFilter?: string[];
  highlightReady?: boolean;
  highlightDishId?: string;
  suggestionDishId?: string;
  replyText: string;
  medallionCaption?: string;
}

export interface DemoScenario {
  id: string;
  language: Exclude<LanguageMode, 'auto'>;
  detectedLabel: string;
  transcript: string;
  result: VoiceActionResult;
}

export interface PromptChip {
  label: string;
  scenarioId: string;
}

export interface LocalizedCopy {
  greetings: string[];
  listeningText: string;
  processingText: string;
  subtitlePlaceholder: string;
  chips: PromptChip[];
}

export const LANGUAGE_META: Record<
  LanguageMode,
  { short: string; label: string; scriptSample: string }
> = {
  auto: { short: 'Auto', label: 'Auto', scriptSample: 'EN / Hinglish / ಕನ್ನಡ / தமிழ்' },
  en: { short: 'EN', label: 'EN', scriptSample: 'English' },
  hinglish: { short: 'Hinglish', label: 'Hinglish', scriptSample: 'Hinglish' },
  kn: { short: 'ಕನ್ನಡ', label: 'ಕನ್ನಡ', scriptSample: 'ಕನ್ನಡ' },
  ta: { short: 'தமிழ்', label: 'தமிழ்', scriptSample: 'தமிழ்' },
};

export const LOCALIZED_COPY: Record<LanguageMode, LocalizedCopy> = {
  auto: {
    greetings: [
      'Namaste! What shall we bring you today?',
      'Aaj kya khana pasand karenge?',
      'ನಮಸ್ಕಾರ! ಇಂದು ಏನು ತರಲಿ?',
      'வணக்கம்! இன்று என்ன கொண்டு வரட்டும்?',
    ],
    listeningText: "I'm listening…",
    processingText: 'Writing that down…',
    subtitlePlaceholder: 'Tap the orb or a slip below to order in your voice…',
    chips: [
      { label: '"Suniye, ek paneer tikka aur do garlic naan…"', scenarioId: 'order-hinglish' },
      { label: '"Kuch spicy veg starters dikhao"', scenarioId: 'filter-hinglish' },
      { label: '"Make the paneer tikka less spicy"', scenarioId: 'modifier-en' },
    ],
  },
  en: {
    greetings: [
      'Namaste! What shall we bring you today?',
      'Craving tandoor smoke or a velvety curry?',
    ],
    listeningText: "I'm listening…",
    processingText: 'Writing that down…',
    subtitlePlaceholder: 'Say "What is ready right now?" or tap a slip below…',
    chips: [
      { label: '"What\'s ready right now?"', scenarioId: 'availability-en' },
      { label: '"Make the paneer tikka less spicy, please"', scenarioId: 'modifier-en' },
      { label: '"Add paneer tikka and two garlic naan"', scenarioId: 'order-hinglish' },
    ],
  },
  hinglish: {
    greetings: [
      'Namaste! Aaj kya khana pasand karenge?',
      'Tandoor garam hai — bataiye kya laayein?',
    ],
    listeningText: 'Sun raha hoon…',
    processingText: 'Likha ja raha hai…',
    subtitlePlaceholder: 'Boliye jaise "Ek paneer tikka aur do garlic naan"…',
    chips: [
      { label: '"Suniye, ek paneer tikka aur do garlic naan…"', scenarioId: 'order-hinglish' },
      { label: '"Kuch spicy veg starters dikhao"', scenarioId: 'filter-hinglish' },
      { label: '"Butter chicken available hai?"', scenarioId: 'soldout-hinglish' },
    ],
  },
  kn: {
    greetings: [
      'ನಮಸ್ಕಾರ! ಇಂದು ನಿಮಗೆ ಏನು ತರಲಿ?',
      'ಬಿಸಿ ದೋಸೆ ಅಥವಾ ಫಿಲ್ಟರ್ ಕಾಫಿ ಬೇಕಾ?',
    ],
    listeningText: 'ಕೇಳಿಸಿಕೊಳ್ಳುತ್ತಿದ್ದೇನೆ…',
    processingText: 'ಬರೆದುಕೊಳ್ಳುತ್ತಿದ್ದೇನೆ…',
    subtitlePlaceholder: 'ನಿಮ್ಮ ಧ್ವನಿಯಲ್ಲಿ ಆರ್ಡರ್ ಮಾಡಿ ಅಥವಾ ಕೆಳಗೆ ಟ್ಯಾಪ್ ಮಾಡಿ…',
    chips: [
      { label: '"ಒಂದು ಮಸಾಲೆ ದೋಸೆ ಮತ್ತು ಒಂದು ಫಿಲ್ಟರ್ ಕಾಫಿ ಕೊಡಿ"', scenarioId: 'order-kn' },
      { label: '"What\'s ready right now?"', scenarioId: 'availability-en' },
      { label: '"Kuch spicy veg starters dikhao"', scenarioId: 'filter-hinglish' },
    ],
  },
  ta: {
    greetings: [
      'வணக்கம்! இன்று என்ன கொண்டு வரட்டும்?',
      'சூடான தோசை அல்லது வடை வேண்டுமா?',
    ],
    listeningText: 'கேட்டுக்கொண்டிருக்கிறேன்…',
    processingText: 'குறித்துக்கொள்கிறேன்…',
    subtitlePlaceholder: 'உங்கள் குரலில் ஆர்டர் செய்யுங்கள் அல்லது கீழே தட்டவும்…',
    chips: [
      { label: '"ஒரு மசாலா தோசை மற்றும் இரண்டு சாம்பார் வடை வேண்டும்"', scenarioId: 'order-ta' },
      { label: '"What\'s ready right now?"', scenarioId: 'availability-en' },
      { label: '"Butter chicken available hai?"', scenarioId: 'soldout-hinglish' },
    ],
  },
};

// All 7 scripted voice scenarios in exact order
export const DEMO_SCENARIOS: DemoScenario[] = [
  {
    id: 'order-hinglish',
    language: 'hinglish',
    detectedLabel: 'Hinglish',
    transcript: 'Suniye, ek paneer tikka aur do garlic naan…',
    result: {
      addItems: [
        { dishId: 'paneer-tikka', qty: 1 },
        { dishId: 'garlic-naan', qty: 2 },
      ],
      replyText: 'Done! Ek paneer tikka aur do garlic naan. Kuch peene ko?',
      medallionCaption: 'Added Paneer Tikka & 2 Garlic Naan',
    },
  },
  {
    id: 'modifier-en',
    language: 'en',
    detectedLabel: 'EN',
    transcript: 'Make the paneer tikka less spicy, please',
    result: {
      addItems: [],
      attachNote: { dishId: 'paneer-tikka', note: 'LESS SPICY' },
      replyText: 'Noted, less spicy for the paneer tikka.',
      medallionCaption: 'Note: Less spicy paneer tikka',
    },
  },
  {
    id: 'filter-hinglish',
    language: 'hinglish',
    detectedLabel: 'Hinglish',
    transcript: 'Kuch spicy veg starters dikhao',
    result: {
      openDrawer: true,
      setCategory: 'Starters',
      setVoiceFilter: ['Veg only', 'Spicy'],
      replyText: 'Yeh rahe hamare spicy veg starters.',
      medallionCaption: 'Kuch spicy veg starters dikhao',
    },
  },
  {
    id: 'availability-en',
    language: 'en',
    detectedLabel: 'EN',
    transcript: "What's ready right now?",
    result: {
      openDrawer: true,
      setCategory: 'All',
      setAvailableOnly: true,
      setVoiceFilter: [],
      highlightReady: true,
      replyText: 'Showing everything piping hot and ready right now.',
      medallionCaption: 'Showing dishes ready now',
    },
  },
  {
    id: 'order-kn',
    language: 'kn',
    detectedLabel: 'ಕನ್ನಡ',
    transcript: 'ಒಂದು ಮಸಾಲೆ ದೋಸೆ ಮತ್ತು ಒಂದು ಫಿಲ್ಟರ್ ಕಾಫಿ ಕೊಡಿ',
    result: {
      addItems: [
        { dishId: 'masala-dosa', qty: 1 },
        { dishId: 'filter-coffee', qty: 1 },
      ],
      replyText: 'ಖಂಡಿತ! ಒಂದು ಮಸಾಲೆ ದೋಸೆ ಮತ್ತು ಬಿಸಿ ಫಿಲ್ಟರ್ ಕಾಫಿ ಸೇರಿಸಿದ್ದೇನೆ.',
      medallionCaption: 'ಮಸಾಲೆ ದೋಸೆ & ಫಿಲ್ಟರ್ ಕಾಫಿ ಸೇರಿಸಲಾಗಿದೆ',
    },
  },
  {
    id: 'order-ta',
    language: 'ta',
    detectedLabel: 'தமிழ்',
    transcript: 'ஒரு மசாலா தோசை மற்றும் இரண்டு சாம்பார் வடை வேண்டும்',
    result: {
      addItems: [
        { dishId: 'masala-dosa', qty: 1 },
        { dishId: 'sambar-vada', qty: 2 },
      ],
      replyText: 'சரி! ஒரு மசாலா தோசை மற்றும் இரண்டு சாம்பார் வடை சேர்த்துவிட்டேன்.',
      medallionCaption: 'மசாலா தோசை & 2 சாம்பார் வடை சேர்க்கப்பட்டது',
    },
  },
  {
    id: 'soldout-hinglish',
    language: 'hinglish',
    detectedLabel: 'Hinglish',
    transcript: 'Butter chicken available hai?',
    result: {
      suggestionDishId: 'paneer-butter-masala',
      highlightDishId: 'paneer-butter-masala',
      replyText: 'Butter chicken khatam ho gaya. Paneer Butter Masala try karein?',
      medallionCaption: 'Try Paneer Butter Masala instead',
    },
  },
];

/**
 * VoiceProvider SWAP POINT (Production Integration Guide):
 * ------------------------------------------------------------------
 * Currently `useDemoVoice` implements this contract using simulated
 * audio levels and scripted multilingual scenarios.
 * To connect a real backend (e.g., Web Speech API, Deepgram / Whisper STT,
 * plus an LLM intent parser returning `VoiceActionResult`):
 *   1. Implement `VoiceProvider` in `src/hooks/useLiveVoice.ts`
 *   2. Stream microphone RMS amplitude -> `onLevel(0..1)`
 *   3. Stream interim/final STT tokens -> `onTranscript(text, isFinal)`
 *   4. Resolve parsed JSON intents -> `onParsed(VoiceActionResult)`
 *   5. Swap the hook import inside `App.tsx` without modifying any UI component.
 */
export interface VoiceProvider {
  start: (scenarioId?: string) => void;
  stop: () => void;
  onTranscript?: (text: string, isFinal: boolean) => void;
  onLevel?: (level: number) => void;
  onParsed?: (result: VoiceActionResult) => void;
}
