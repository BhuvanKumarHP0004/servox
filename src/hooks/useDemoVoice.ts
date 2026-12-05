import { useCallback, useEffect, useRef, useState } from 'react';
import {
  DEMO_SCENARIOS,
  DemoScenario,
  VoiceProvider,
} from '../data/demoScript';
import { Dish } from '../data/menu';
import { useServox } from '../store/useServox';

export interface DemoVoiceControls extends VoiceProvider {
  audioLevel: number;
  toggleVoice: () => void;
  triggerSimilarViaVoice: (soldOutDish: Dish) => void;
}

export function useDemoVoice(): DemoVoiceControls {
  const { state, dispatch } = useServox();
  const [audioLevel, setAudioLevel] = useState(0);

  const timersRef = useRef<number[]>([]);
  const levelRafRef = useRef<number | null>(null);
  const activeRunIdRef = useRef(0);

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

  const stop = useCallback(() => {
    activeRunIdRef.current += 1;
    clearTimers();
    setAudioLevel(0);
    dispatch({ type: 'SET_VOICE_STATE', voiceState: 'idle' });
    dispatch({ type: 'SET_TRANSCRIPT', text: '' });
  }, [clearTimers, dispatch]);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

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
    start,
    stop,
    toggleVoice,
    triggerSimilarViaVoice,
  };
}
