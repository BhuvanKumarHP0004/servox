export interface AgentSessionStateLike {
  draft_items?: unknown[];
  memory_block?: {
    last_pitched_offer?: string | null;
    [key: string]: unknown;
  };
  room_context?: {
    last_pitched_offer?: string | null;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

export interface TranscriptFilterContext {
  sessionState?: {
    state?: AgentSessionStateLike;
    summary?: string;
  } | AgentSessionStateLike | null;
  lastAssistantMessage?: string | null;
  pendingConfirmation?: boolean;
}

export interface TranscriptActionabilityResult {
  actionable: boolean;
  ignored: boolean;
  reason?: 'ambient_noise';
  subreason?: string;
  normalized_text: string;
  context_override?: boolean;
  fail_open?: boolean;
}

const PURE_FILLER_TOKENS = new Set<string>([
  'um',
  'umm',
  'uh',
  'uhh',
  'hmm',
  'hm',
  'hmmm',
  'mhm',
  'ah',
  'ahh',
  'oh',
  'ohh',
  'er',
  'erm',
  'eh',
  'huh',
  'ha',
  'aha',
]);

const SHORT_CONTEXTUAL_REPLIES = new Set<string>([
  'ok',
  'okay',
  'k',
  'kk',
  'yes',
  'yeah',
  'yep',
  'yup',
  'sure',
  'fine',
  'alright',
  'haan',
  'hanji',
  'han',
  'ji',
  'no',
  'nope',
  'nah',
  'confirm',
  'go ahead',
  'please',
  'add it',
  'cancel',
  'hello',
  'hi',
  'hey',
  'accha',
  'achha',
  'theek hai',
  'thik hai',
  'thanks',
  'thank you',
]);

const STT_HALLUCINATION_EXACT = new Set<string>([
  'thank you',
  'thanks for watching',
  'thank you for watching',
  'subscribe',
  'please subscribe',
  'like and subscribe',
  'you',
  'bye',
  'bye bye',
  'subtitles by',
]);

const BRACKETED_NOISE_REGEX = /^[\s.,!?*~_-]*(?:\[[^\]]+\]|\([^)]+\)|\*[^*]+\*)[\s.,!?*~_-]*$/;
const REPEATED_SINGLE_WORD_REGEX = /^([a-z]{1,4})(?:\s+\1){2,}$/i;

function unwrapStateObject(sessionState: TranscriptFilterContext['sessionState']): AgentSessionStateLike {
  if (!sessionState || typeof sessionState !== 'object') return {};
  if ('state' in sessionState && sessionState.state && typeof sessionState.state === 'object') {
    return sessionState.state as AgentSessionStateLike;
  }
  return sessionState as AgentSessionStateLike;
}

export function hasPendingQuestionOrConfirmation(context: TranscriptFilterContext = {}): boolean {
  if (context.pendingConfirmation === true) return true;

  const state = unwrapStateObject(context.sessionState);
  if (Array.isArray(state.draft_items) && state.draft_items.length > 0) {
    return true;
  }
  if (state.memory_block?.last_pitched_offer || state.room_context?.last_pitched_offer) {
    return true;
  }

  const lastAi = String(context.lastAssistantMessage || '').trim().toLowerCase();
  if (!lastAi) return false;
  if (lastAi.endsWith('?')) return true;

  return /\b(would you like|shall i|want me to|should i|confirm|did i get|which one|everything right)\b/.test(
    lastAi
  );
}

export function evaluateTranscriptActionability(
  text: unknown,
  context: TranscriptFilterContext = {}
): TranscriptActionabilityResult {
  try {
    const raw = typeof text === 'string' ? text : String(text ?? '');
    const trimmed = raw.trim();

    if (!trimmed) {
      return {
        actionable: false,
        ignored: true,
        reason: 'ambient_noise',
        subreason: 'empty_transcript',
        normalized_text: '',
      };
    }

    if (BRACKETED_NOISE_REGEX.test(trimmed)) {
      return {
        actionable: false,
        ignored: true,
        reason: 'ambient_noise',
        subreason: 'stt_noise_tag',
        normalized_text: trimmed.toLowerCase(),
      };
    }

    const alnumMatches = trimmed.match(/[\p{L}\p{N}]/gu) || [];
    if (alnumMatches.length < 2) {
      return {
        actionable: false,
        ignored: true,
        reason: 'ambient_noise',
        subreason: 'below_min_alnum_chars',
        normalized_text: trimmed.toLowerCase(),
      };
    }

    const normalized = trimmed
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s']/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (!normalized || REPEATED_SINGLE_WORD_REGEX.test(normalized)) {
      return {
        actionable: false,
        ignored: true,
        reason: 'ambient_noise',
        subreason: 'stt_repetition_artifact',
        normalized_text: normalized,
      };
    }

    const pendingContext = hasPendingQuestionOrConfirmation(context);

    // Reject common Whisper/STT phantom phrases unless user answered an explicit prompt cleanly in context
    if (STT_HALLUCINATION_EXACT.has(normalized) && !(pendingContext && normalized === 'thank you')) {
      return {
        actionable: false,
        ignored: true,
        reason: 'ambient_noise',
        subreason: 'stt_hallucination_artifact',
        normalized_text: normalized,
      };
    }

    const tokens = normalized.split(' ').filter(Boolean);
    if (tokens.every((tok) => PURE_FILLER_TOKENS.has(tok))) {
      return {
        actionable: false,
        ignored: true,
        reason: 'ambient_noise',
        subreason: 'pure_filler_sound',
        normalized_text: normalized,
      };
    }

    if (SHORT_CONTEXTUAL_REPLIES.has(normalized)) {
      if (pendingContext) {
        return {
          actionable: true,
          ignored: false,
          normalized_text: normalized,
          context_override: true,
        };
      }
      return {
        actionable: false,
        ignored: true,
        reason: 'ambient_noise',
        subreason: 'unprompted_backchannel_noise',
        normalized_text: normalized,
      };
    }

    return {
      actionable: true,
      ignored: false,
      normalized_text: normalized,
    };
  } catch {
    // Zero-Crash Guardrail: fail open so real speech is never dropped on unexpected filter error
    return {
      actionable: true,
      ignored: false,
      normalized_text: typeof text === 'string' ? text.trim().toLowerCase() : '',
      fail_open: true,
    };
  }
}
