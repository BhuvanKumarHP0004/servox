import { useCallback, useEffect, useRef, useState } from 'react';
import { HeyKoalaCall } from '@heykoalaai/client';
import {
  DEMO_SCENARIOS,
  DemoScenario,
  VoiceProvider,
} from '../data/demoScript';
import { Dish } from '../data/menu';
import { useServox } from '../store/useServox';
import {
  CallAudioConfig,
  DEFAULT_CALL_AUDIO_CONFIG,
  NoiseProfileName,
  ProximityVoiceGate,
  resolveKrispLevelForProfile,
  resolveProximityThresholdDb,
  startHeyKoalaCallWithNoiseGuard,
} from '../../../audio/proximityVoiceGate';

export interface DemoVoiceControls extends VoiceProvider {
  audioLevel: number;
  gateOpen: boolean;
  startLiveCall: (
    tokenOrOptions?:
      | string
      | {
          token?: string;
          tableNumber?: number;
          participantName?: string;
          noiseProfile?: NoiseProfileName;
          audioConfig?: Partial<CallAudioConfig> | null;
        }
  ) => Promise<void>;
  startLiveWebVoice: (options?: {
    tableNumber?: number;
    sessionId?: string;
    proximityThresholdDb?: number;
    initSession?: boolean;
  }) => Promise<void>;
  submitWebVoiceTranscript: (
    transcript: string,
    options?: { tableNumber?: number; sessionId?: string; bypassGate?: boolean }
  ) => Promise<{ ignored?: boolean; spoken_feedback?: string } | null>;
  toggleVoice: () => void;
  triggerSimilarViaVoice: (soldOutDish: Dish) => void;
}

export function useDemoVoice(): DemoVoiceControls {
  const { state, dispatch } = useServox();
  const [audioLevel, setAudioLevel] = useState(0);
  const [gateOpen, setGateOpen] = useState(false);

  const timersRef = useRef<number[]>([]);
  const levelRafRef = useRef<number | null>(null);
  const activeRunIdRef = useRef(0);
  const proximityGateRef = useRef<ProximityVoiceGate | null>(null);
  const heykoalaCallRef = useRef<HeyKoalaCall | null>(null);
  const resolvedAudioConfigRef = useRef<CallAudioConfig | null>(null);
  const liveSessionRef = useRef<{ tableNumber: number; sessionId?: string }>({
    tableNumber: state.tableNumber,
  });
  liveSessionRef.current.tableNumber = state.tableNumber;

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
    if (levelRafRef.current !== null) {
      cancelAnimationFrame(levelRafRef.current);
      levelRafRef.current = null;
    }
  }, []);

  const teardownAudioPipelines = useCallback(() => {
    if (proximityGateRef.current) {
      proximityGateRef.current.destroy();
      proximityGateRef.current = null;
    }
    if (heykoalaCallRef.current) {
      heykoalaCallRef.current.end().catch(() => undefined);
      heykoalaCallRef.current = null;
    }
    resolvedAudioConfigRef.current = null;
    dispatch({ type: 'SET_CALL_AUDIO_CONFIG', audioConfig: null, active: false });
    setGateOpen(false);
  }, [dispatch]);

  const stop = useCallback(() => {
    activeRunIdRef.current += 1;
    clearTimers();
    teardownAudioPipelines();
    setAudioLevel(0);
    dispatch({ type: 'SET_VOICE_STATE', voiceState: 'idle' });
    dispatch({ type: 'SET_TRANSCRIPT', text: '' });
  }, [clearTimers, dispatch, teardownAudioPipelines]);

  useEffect(() => {
    return () => {
      clearTimers();
      teardownAudioPipelines();
    };
  }, [clearTimers, teardownAudioPipelines]);

  const startLiveCall = useCallback(
    async (
      tokenOrOptions?:
        | string
        | {
            token?: string;
            tableNumber?: number;
            participantName?: string;
            noiseProfile?: NoiseProfileName;
            audioConfig?: Partial<CallAudioConfig> | null;
          }
    ) => {
      clearTimers();
      teardownAudioPipelines();

      const opts =
        typeof tokenOrOptions === 'string'
          ? { token: tokenOrOptions }
          : (tokenOrOptions ?? {});
      const chosenProfile: NoiseProfileName =
        opts.noiseProfile ?? state.noiseProfile ?? DEFAULT_CALL_AUDIO_CONFIG.noise_profile;

      const normalizeAudioConfig = (
        raw?: Partial<CallAudioConfig> | null
      ): CallAudioConfig => {
        const profile = raw?.noise_profile ?? chosenProfile ?? 'loud_venue';
        return {
          noise_profile: profile,
          krisp_level: raw?.krisp_level ?? resolveKrispLevelForProfile(profile),
          vad_activation_threshold: raw?.vad_activation_threshold,
          min_interruption_words: raw?.min_interruption_words,
          browser_noise_suppression: Boolean(raw?.browser_noise_suppression ?? false),
        };
      };

      const initialConfig = normalizeAudioConfig(opts.audioConfig);
      resolvedAudioConfigRef.current = initialConfig;
      dispatch({ type: 'SET_CALL_AUDIO_CONFIG', audioConfig: initialConfig, active: true });

      const call = new HeyKoalaCall();
      heykoalaCallRef.current = call;

      call.on('status', (status) => {
        if (status === 'listening' || status === 'connecting') {
          dispatch({ type: 'SET_VOICE_STATE', voiceState: 'listening' });
        } else if (status === 'thinking') {
          dispatch({ type: 'SET_VOICE_STATE', voiceState: 'processing' });
        } else if (status === 'speaking') {
          dispatch({ type: 'SET_VOICE_STATE', voiceState: 'speaking' });
        } else if (status === 'ended' || status === 'idle') {
          dispatch({ type: 'SET_CALL_AUDIO_CONFIG', audioConfig: null, active: false });
          dispatch({ type: 'SET_VOICE_STATE', voiceState: 'idle' });
        }
      });

      call.on('transcript', (seg) => {
        if (seg.speaker === 'user') {
          dispatch({ type: 'SET_TRANSCRIPT', text: seg.text });
        } else {
          dispatch({ type: 'SET_REPLY', text: seg.text });
        }
      });

      call.on('error', () => {
        setGateOpen(false);
        setAudioLevel(0);
        dispatch({ type: 'SET_CALL_AUDIO_CONFIG', audioConfig: null, active: false });
        dispatch({ type: 'SET_VOICE_STATE', voiceState: 'idle' });
      });

      call.on('ended', () => {
        setGateOpen(false);
        setAudioLevel(0);
        dispatch({ type: 'SET_CALL_AUDIO_CONFIG', audioConfig: null, active: false });
        dispatch({ type: 'SET_VOICE_STATE', voiceState: 'idle' });
      });

      try {
        if (opts.token) {
          await startHeyKoalaCallWithNoiseGuard(
            call,
            { token: opts.token },
            () => resolvedAudioConfigRef.current
          );
        } else {
          await startHeyKoalaCallWithNoiseGuard(
            call,
            {
              getToken: async () => {
                const res = await fetch('/api/v1/calls/start', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    table_number: opts.tableNumber ?? state.tableNumber,
                    participant_name: opts.participantName ?? 'guest',
                    noise_profile: chosenProfile,
                  }),
                });
                const data = (await res.json()) as {
                  token?: string;
                  audio_config?: Partial<CallAudioConfig> | null;
                };
                if (!res.ok || !data.token) {
                  throw new Error('Failed to fetch HeyKoala call token');
                }
                const serverConfig = normalizeAudioConfig(data.audio_config);
                resolvedAudioConfigRef.current = serverConfig;
                dispatch({
                  type: 'SET_CALL_AUDIO_CONFIG',
                  audioConfig: serverConfig,
                  active: true,
                });
                return data.token;
              },
            },
            () => resolvedAudioConfigRef.current
          );
        }
        setGateOpen(true);
      } catch {
        // Zero-crash fail-open recovery
        setGateOpen(false);
        dispatch({ type: 'SET_CALL_AUDIO_CONFIG', audioConfig: null, active: false });
        dispatch({ type: 'SET_VOICE_STATE', voiceState: 'idle' });
      }
    },
    [clearTimers, dispatch, state.noiseProfile, state.tableNumber, teardownAudioPipelines]
  );

  const startLiveWebVoice = useCallback(
    async (options?: {
      tableNumber?: number;
      sessionId?: string;
      proximityThresholdDb?: number;
      initSession?: boolean;
    }) => {
      clearTimers();
      teardownAudioPipelines();
      liveSessionRef.current = {
        tableNumber: options?.tableNumber ?? state.tableNumber,
        sessionId: options?.sessionId,
      };
      dispatch({ type: 'SET_VOICE_STATE', voiceState: 'listening' });

      let thresholdDb =
        options?.proximityThresholdDb ?? resolveProximityThresholdDb(state.noiseProfile);
      try {
        const cfgRes = await fetch('/api/v1/health/audio-config');
        if (cfgRes.ok) {
          const cfg = (await cfgRes.json()) as {
            client_proximity_gate?: { threshold_db?: number };
          };
          if (
            options?.proximityThresholdDb === undefined &&
            typeof cfg.client_proximity_gate?.threshold_db === 'number'
          ) {
            thresholdDb = cfg.client_proximity_gate.threshold_db;
          }
        }
      } catch {
        // Fail open to default threshold -38 dBFS
      }

      if (options?.initSession) {
        fetch('/api/v1/web-voice/session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ table_number: liveSessionRef.current.tableNumber }),
        }).catch(() => undefined);
      }

      const gate = new ProximityVoiceGate({
        proximityThresholdDb: thresholdDb,
        preRollMs: 150,
        hangoverMs: 350,
        failOpen: true,
        onGateChange: (open) => {
          setGateOpen(open);
        },
        onAudioLevel: (normalized, _dbFs, open) => {
          setAudioLevel(normalized);
          setGateOpen(open);
        },
        onError: () => {
          // Zero-crash fail-open: preserve capture UI state cleanly
          setGateOpen(true);
        },
      });
      proximityGateRef.current = gate;
      await gate.start();
    },
    [clearTimers, dispatch, teardownAudioPipelines]
  );

  const submitWebVoiceTranscript = useCallback(
    async (
      transcript: string,
      options?: { tableNumber?: number; sessionId?: string; bypassGate?: boolean }
    ) => {
      const gateAllows =
        options?.bypassGate === true || (proximityGateRef.current?.isGateOpen() ?? true);
      if (!gateAllows) {
        return { ignored: true };
      }

      try {
        const res = await fetch('/api/v1/web-voice/input', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            table_number: options?.tableNumber ?? state.tableNumber,
            session_id: options?.sessionId ?? liveSessionRef.current.sessionId,
            transcript,
          }),
        });
        if (!res.ok) return null;
        const data = (await res.json()) as {
          ignored?: boolean;
          spoken_feedback?: string;
          items?: Array<{
            menu_item_id: number;
            name: string;
            quantity: number;
            modifiers?: string;
            in_stock?: boolean;
          }>;
        };
        if (data.ignored) {
          return data;
        }
        if (Array.isArray(data.items) && data.items.length > 0) {
          const addedSummary: string[] = [];
          for (const item of data.items) {
            if (item.in_stock === false) continue;
            const matched =
              state.menuItems.find((d) => d.menuItemId === item.menu_item_id) ??
              state.menuItems.find(
                (d) => d.name.trim().toLowerCase() === item.name.trim().toLowerCase()
              ) ??
              state.menuItems.find((d) => d.id === `db-${item.menu_item_id}`);
            if (!matched) continue;
            const qty = Math.max(1, Number(item.quantity || 1));
            dispatch({ type: 'UPDATE_CART', dishId: matched.id, delta: qty });
            if (item.modifiers) {
              dispatch({
                type: 'ADD_NOTE',
                dishId: matched.id,
                note: item.modifiers.toUpperCase(),
              });
            }
            addedSummary.push(`${qty} ${matched.name}`);
          }
          if (addedSummary.length > 0) {
            dispatch({
              type: 'SET_MEDALLION_CAPTION',
              caption: `Added ${addedSummary.join(' & ')}`,
            });
          }
        }
        if (data.spoken_feedback) {
          dispatch({ type: 'SET_REPLY', text: data.spoken_feedback });
        }
        return data;
      } catch {
        return null;
      }
    },
    [dispatch, state.menuItems, state.tableNumber]
  );

  // Pick next scenario according to selected language mode
  const pickScenario = useCallback(
    (scenarioId?: string): DemoScenario => {
      if (scenarioId) {
        const found = DEMO_SCENARIOS.find((s) => s.id === scenarioId);
        if (found) return found;
      }

      if (state.language === 'auto') {
        const scenario = DEMO_SCENARIOS[state.activeScenarioIdx % DEMO_SCENARIOS.length];
        dispatch({
          type: 'ADVANCE_SCENARIO',
          nextIdx: (state.activeScenarioIdx + 1) % DEMO_SCENARIOS.length,
        });
        return scenario;
      }

      const matching = DEMO_SCENARIOS.filter((s) => s.language === state.language);
      const pool = matching.length > 0 ? matching : DEMO_SCENARIOS;
      const scenario = pool[state.activeScenarioIdx % pool.length];
      dispatch({
        type: 'ADVANCE_SCENARIO',
        nextIdx: (state.activeScenarioIdx + 1) % pool.length,
      });
      return scenario;
    },
    [dispatch, state.activeScenarioIdx, state.language]
  );

  const start = useCallback(
    (scenarioId?: string) => {
      clearTimers();
      const runId = ++activeRunIdRef.current;
      const scenario = pickScenario(scenarioId);

      dispatch({ type: 'SET_REPLY', text: null });
      dispatch({ type: 'SET_TRANSCRIPT', text: '' });
      dispatch({ type: 'SET_DETECTED_LANG', label: scenario.detectedLabel });
      dispatch({ type: 'SET_VOICE_STATE', voiceState: 'listening' });

      // Smooth simulated RMS audio level during listening phase
      let smoothLevel = 0.25;
      const tickLevel = () => {
        if (activeRunIdRef.current !== runId) return;
        const target = 0.22 + Math.random() * 0.72;
        smoothLevel = smoothLevel * 0.82 + target * 0.18;
        setAudioLevel(smoothLevel);
        levelRafRef.current = requestAnimationFrame(tickLevel);
      };
      levelRafRef.current = requestAnimationFrame(tickLevel);

      // Phase 1: ~600ms ripple build before streaming transcript word by word
      const words = scenario.transcript.split(/\s+/);
      let elapsed = 600;

      words.forEach((_, idx) => {
        const jitter = 90 + Math.floor(Math.random() * 50);
        elapsed += jitter;
        const tId = window.setTimeout(() => {
          if (activeRunIdRef.current !== runId) return;
          dispatch({
            type: 'SET_TRANSCRIPT',
            text: words.slice(0, idx + 1).join(' '),
          });
        }, elapsed);
        timersRef.current.push(tId);
      });

      // Phase 2: Processing (~800ms)
      const processTimer = window.setTimeout(() => {
        if (activeRunIdRef.current !== runId) return;
        if (levelRafRef.current !== null) {
          cancelAnimationFrame(levelRafRef.current);
          levelRafRef.current = null;
        }
        setAudioLevel(0.18);
        dispatch({ type: 'SET_VOICE_STATE', voiceState: 'processing' });
      }, elapsed + 160);
      timersRef.current.push(processTimer);

      // Phase 3: Apply parsed intents & Speaking reply
      const speakTimer = window.setTimeout(() => {
        if (activeRunIdRef.current !== runId) return;
        dispatch({ type: 'APPLY_VOICE_RESULT', result: scenario.result });
        dispatch({ type: 'SET_VOICE_STATE', voiceState: 'speaking' });
        setAudioLevel(0.45);
      }, elapsed + 960);
      timersRef.current.push(speakTimer);

      // Phase 4: Return to idle cleanly
      const idleTimer = window.setTimeout(() => {
        if (activeRunIdRef.current !== runId) return;
        setAudioLevel(0);
        dispatch({ type: 'SET_VOICE_STATE', voiceState: 'idle' });
      }, elapsed + 3600);
      timersRef.current.push(idleTimer);
    },
    [clearTimers, dispatch, pickScenario]
  );

  const toggleVoice = useCallback(() => {
    if (state.voiceState === 'listening' || state.voiceState === 'processing') {
      stop();
    } else {
      start();
    }
  }, [start, state.voiceState, stop]);

  const triggerSimilarViaVoice = useCallback(
    (soldOutDish: Dish) => {
      clearTimers();
      const runId = ++activeRunIdRef.current;

      const candidateId = soldOutDish.similarTo?.[0] ?? 'paneer-butter-masala';
      const candidateDish =
        state.menuItems.find(
          (d) => d.id === candidateId && d.availability.status !== 'soldout'
        ) ??
        state.menuItems.find(
          (d) => d.id !== soldOutDish.id && d.availability.status !== 'soldout'
        );

      const suggestionName = candidateDish?.name ?? 'Paneer Butter Masala';
      const caption = `Try ${suggestionName}, similar and ready now`;

      dispatch({ type: 'SET_VOICE_STATE', voiceState: 'listening' });
      dispatch({ type: 'SET_TRANSCRIPT', text: `Something like ${soldOutDish.name}?` });
      dispatch({ type: 'SET_MEDALLION_CAPTION', caption: 'Finding a similar dish…' });

      const t1 = window.setTimeout(() => {
        if (activeRunIdRef.current !== runId) return;
        dispatch({ type: 'SET_VOICE_STATE', voiceState: 'speaking' });
        dispatch({ type: 'SET_MEDALLION_CAPTION', caption });
        dispatch({ type: 'SET_REPLY', text: caption });
        if (candidateDish) {
          dispatch({ type: 'SET_HIGHLIGHTED_DISH', dishId: candidateDish.id });
          const el = document.getElementById(`dish-card-${candidateDish.id}`);
          el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 650);

      const t2 = window.setTimeout(() => {
        if (activeRunIdRef.current !== runId) return;
        dispatch({ type: 'SET_VOICE_STATE', voiceState: 'idle' });
      }, 3200);

      timersRef.current.push(t1, t2);
    },
    [clearTimers, dispatch, state.menuItems]
  );

  return {
    audioLevel,
    gateOpen,
    start,
    stop,
    startLiveCall,
    startLiveWebVoice,
    submitWebVoiceTranscript,
    toggleVoice,
    triggerSimilarViaVoice,
  };
}
