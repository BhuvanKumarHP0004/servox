import { useCallback, useEffect, useRef } from 'react';
import { useStore } from '../../store/useStore';

interface BrowserSpeechRecognition extends EventTarget {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

declare global {
  interface Window {
    SpeechRecognition?: new () => BrowserSpeechRecognition;
    webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
  }
}

/**
 * Manages mic audio amplitude (real AnalyserNode when allowed, smooth simulation fallback),
 * optional Web Speech API recognition, tap-to-toggle and push-to-talk.
 */
export function useVoiceMic() {
  const voiceState = useStore((s) => s.voiceState);
  const language = useStore((s) => s.language);
  const setVoiceState = useStore((s) => s.setVoiceState);
  const setVoiceAmplitude = useStore((s) => s.setVoiceAmplitude);
  const setUserTranscript = useStore((s) => s.setUserTranscript);
  const processVoiceTranscript = useStore((s) => s.processVoiceTranscript);

  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const simFallbackTimerRef = useRef<number | null>(null);

  const stopAudio = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (simFallbackTimerRef.current !== null) {
      window.clearTimeout(simFallbackTimerRef.current);
      simFallbackTimerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
  }, []);

  useEffect(() => () => stopAudio(), [stopAudio]);

  const startSimulatedAmplitude = useCallback(() => {
    const start = performance.now();
    const loop = (now: number) => {
      if (useStore.getState().voiceState !== 'listening') return;
      const t = (now - start) / 1000;
      const amp = 0.35 + Math.abs(Math.sin(t * 4.2)) * 0.42 + Math.sin(t * 9.1) * 0.12;
      setVoiceAmplitude(Math.min(1, Math.max(0.15, amp)));
      rafRef.current = window.requestAnimationFrame(loop);
    };
    rafRef.current = window.requestAnimationFrame(loop);
  }, [setVoiceAmplitude]);

  const startListening = useCallback(async () => {
    stopAudio();
    setVoiceState('listening');
    setUserTranscript('');

    // Try real microphone AnalyserNode (permission may be denied in headless/sandbox)
    let gotMic = false;
    if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = stream;
        const ctx = new AudioContext();
        audioCtxRef.current = ctx;
        const src = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        src.connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);
        gotMic = true;

        const updateAmp = () => {
          if (useStore.getState().voiceState !== 'listening') return;
          analyser.getByteFrequencyData(data);
          let sum = 0;
          for (let i = 0; i < data.length; i++) sum += data[i];
          const avg = sum / (data.length * 255);
          setVoiceAmplitude(Math.min(1, Math.max(0.18, avg * 2.4)));
          rafRef.current = window.requestAnimationFrame(updateAmp);
        };
        rafRef.current = window.requestAnimationFrame(updateAmp);
      } catch {
        gotMic = false;
      }
    }

    if (!gotMic) {
      startSimulatedAmplitude();
    }

    const SpeechRec = window.SpeechRecognition ?? window.webkitSpeechRecognition;
    let handledBySpeech = false;

    if (SpeechRec && gotMic) {
      try {
        const rec = new SpeechRec();
        recognitionRef.current = rec;
        rec.lang =
          language === 'kn' ? 'kn-IN' : language === 'ta' ? 'ta-IN' : 'en-IN';
        rec.interimResults = true;
        rec.maxAlternatives = 1;
        rec.continuous = false;

        rec.onresult = (ev) => {
          const last = ev.results[ev.results.length - 1];
          const text = last?.[0]?.transcript ?? '';
          if (text) {
            setUserTranscript(text);
          }
          // @ts-expect-error isFinal exists on SpeechRecognitionResult
          if (last?.isFinal && text) {
            handledBySpeech = true;
            stopAudio();
            processVoiceTranscript(text, true);
          }
        };

        rec.onerror = () => {
          if (!handledBySpeech && useStore.getState().voiceState === 'listening') {
            stopAudio();
            processVoiceTranscript("What's good today?");
          }
        };

        rec.onend = () => {
          if (!handledBySpeech && useStore.getState().voiceState === 'listening') {
            const currentTranscript = useStore.getState().userTranscript;
            stopAudio();
            processVoiceTranscript(currentTranscript || "What's good today?");
          }
        };

        rec.start();
        return;
      } catch {
        // fall through to timed simulation
      }
    }

    // Simulator fallback when mic/SpeechRecognition is unavailable
    simFallbackTimerRef.current = window.setTimeout(() => {
      if (useStore.getState().voiceState === 'listening') {
        stopAudio();
        processVoiceTranscript("What's good today?");
      }
    }, 2200);
  }, [
    language,
    processVoiceTranscript,
    setUserTranscript,
    setVoiceAmplitude,
    setVoiceState,
    startSimulatedAmplitude,
    stopAudio,
  ]);

  const stopListening = useCallback(() => {
    if (useStore.getState().voiceState !== 'listening') return;
    const currentTranscript = useStore.getState().userTranscript;
    stopAudio();
    if (currentTranscript.trim()) {
      processVoiceTranscript(currentTranscript);
    } else {
      setVoiceState('idle');
      setVoiceAmplitude(0.15);
    }
  }, [processVoiceTranscript, setVoiceAmplitude, setVoiceState, stopAudio]);

  const toggleListening = useCallback(() => {
    if (voiceState === 'listening') {
      stopListening();
    } else {
      void startListening();
    }
  }, [startListening, stopListening, voiceState]);

  return {
    voiceState,
    startListening,
    stopListening,
    toggleListening,
  };
}
