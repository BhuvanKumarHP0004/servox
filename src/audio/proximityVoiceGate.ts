export type NoiseProfileName = 'normal' | 'loud_venue' | 'extreme';

export const CALL_MODE_AUDIO_CONSTRAINTS: MediaTrackConstraints = {
  echoCancellation: true,
  autoGainControl: true,
  noiseSuppression: false,
};

export const WEB_VOICE_AUDIO_CONSTRAINTS: MediaTrackConstraints = {
  echoCancellation: true,
  autoGainControl: true,
  noiseSuppression: true,
};

export const PROXIMITY_GATE_DEFAULTS = {
  proximityThresholdDb: -38,
  preRollMs: 150,
  hangoverMs: 350,
  fftSize: 512,
  sampleIntervalMs: 25,
  failOpen: true,
} as const;

export interface ProximityGateOptions {
  proximityThresholdDb?: number;
  preRollMs?: number;
  hangoverMs?: number;
  fftSize?: number;
  sampleIntervalMs?: number;
  failOpen?: boolean;
  audioConstraints?: MediaTrackConstraints;
  onGateChange?: (open: boolean, dbFs: number) => void;
  onAudioLevel?: (normalizedLevel: number, dbFs: number, gateOpen: boolean) => void;
  onSpeechFrame?: (samples: Float32Array, dbFs: number, timestampMs: number) => void;
  onError?: (error: Error) => void;
}

export interface BufferedAudioFrame {
  samples: Float32Array;
  dbFs: number;
  timestampMs: number;
}

export interface CallAudioConfig {
  noise_profile: NoiseProfileName;
  krisp_level: number;
  vad_activation_threshold?: number;
  min_interruption_words?: number;
  browser_noise_suppression?: boolean;
}

export const DEFAULT_CALL_AUDIO_CONFIG: CallAudioConfig = {
  noise_profile: 'loud_venue',
  krisp_level: 95,
  vad_activation_threshold: 0.68,
  min_interruption_words: 2,
  browser_noise_suppression: false,
};

export interface HeyKoalaStartable {
  start: (options: { token: string } | { getToken: () => Promise<string> }) => Promise<void>;
}

export function resolveKrispLevelForProfile(profile: NoiseProfileName = 'loud_venue'): number {
  if (profile === 'extreme') return 100;
  if (profile === 'normal') return 75;
  return 95;
}

export function formatNoiseProfileLabel(profile: NoiseProfileName = 'loud_venue'): string {
  if (profile === 'extreme') return 'Extreme';
  if (profile === 'normal') return 'Normal';
  return 'Loud';
}

export function buildCallModeAudioConstraints(
  audioConfig?: Partial<CallAudioConfig> | null
): MediaTrackConstraints {
  return {
    echoCancellation: true,
    autoGainControl: true,
    noiseSuppression: Boolean(audioConfig?.browser_noise_suppression),
  };
}

export function resolveProximityThresholdDb(profile: NoiseProfileName = 'loud_venue'): number {
  if (profile === 'extreme') return -32;
  if (profile === 'normal') return -45;
  return -38;
}

export function calculateRmsAndDb(samples: Float32Array): { rms: number; dbFs: number } {
  if (!samples || samples.length === 0) {
    return { rms: 0, dbFs: -120 };
  }
  let sumSquares = 0;
  for (let i = 0; i < samples.length; i += 1) {
    const s = samples[i] ?? 0;
    sumSquares += s * s;
  }
  const rms = Math.sqrt(sumSquares / samples.length);
  const dbFs = 20 * Math.log10(Math.max(rms, 1e-6));
  return { rms, dbFs };
}

/**
 * Prevents browser DSP from double-filtering speech when HeyKoala Krisp Viva is active server-side.
 * Wraps getUserMedia during the call start lifecycle and always fails open on unsupported browsers.
 */
export async function withCallModeAudioConstraints<T>(
  operation: () => Promise<T>,
  audioConfigOrResolver?:
    | Partial<CallAudioConfig>
    | (() => Partial<CallAudioConfig> | null | undefined)
    | null
): Promise<T> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.mediaDevices ||
    typeof navigator.mediaDevices.getUserMedia !== 'function'
  ) {
    return operation();
  }

  const mediaDevices = navigator.mediaDevices;
  const originalGetUserMedia = mediaDevices.getUserMedia.bind(mediaDevices);

  mediaDevices.getUserMedia = async (constraints?: MediaStreamConstraints): Promise<MediaStream> => {
    try {
      const resolvedCfg =
        typeof audioConfigOrResolver === 'function'
          ? audioConfigOrResolver()
          : audioConfigOrResolver;
      const trackConstraints = buildCallModeAudioConstraints(resolvedCfg);
      const nextConstraints: MediaStreamConstraints = constraints ? { ...constraints } : { audio: true };
      if (nextConstraints.audio === true) {
        nextConstraints.audio = { ...trackConstraints };
      } else if (nextConstraints.audio && typeof nextConstraints.audio === 'object') {
        nextConstraints.audio = {
          ...nextConstraints.audio,
          ...trackConstraints,
        };
      }
      const stream = await originalGetUserMedia(nextConstraints);
      for (const track of stream.getAudioTracks()) {
        track.applyConstraints?.(trackConstraints).catch(() => undefined);
      }
      return stream;
    } catch {
      return originalGetUserMedia(constraints);
    }
  };

  try {
    return await operation();
  } finally {
    mediaDevices.getUserMedia = originalGetUserMedia;
  }
}

export async function startHeyKoalaCallWithNoiseGuard(
  callClient: HeyKoalaStartable,
  options: { token: string } | { getToken: () => Promise<string> },
  audioConfigOrResolver?:
    | Partial<CallAudioConfig>
    | (() => Partial<CallAudioConfig> | null | undefined)
    | null
): Promise<void> {
  return withCallModeAudioConstraints(() => callClient.start(options), audioConfigOrResolver);
}

export class ProximityVoiceGate {
  private readonly proximityThresholdDb: number;
  private readonly preRollMs: number;
  private readonly hangoverMs: number;
  private readonly fftSize: number;
  private readonly sampleIntervalMs: number;
  private readonly failOpen: boolean;
  private readonly audioConstraints: MediaTrackConstraints;
  private readonly onGateChange?: (open: boolean, dbFs: number) => void;
  private readonly onAudioLevel?: (normalizedLevel: number, dbFs: number, gateOpen: boolean) => void;
  private readonly onSpeechFrame?: (samples: Float32Array, dbFs: number, timestampMs: number) => void;
  private readonly onError?: (error: Error) => void;

  private audioContext: AudioContext | null = null;
  private mediaStream: MediaStream | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private analyserNode: AnalyserNode | null = null;
  private sampleBuffer: Float32Array<ArrayBuffer> | null = null;
  private preRollBuffer: BufferedAudioFrame[] = [];

  private timerId: number | null = null;
  private hangoverTimerId: number | null = null;
  private gateOpen = false;
  private destroyed = false;
  private currentDb = -120;

  constructor(options: ProximityGateOptions = {}) {
    this.proximityThresholdDb =
      options.proximityThresholdDb ?? PROXIMITY_GATE_DEFAULTS.proximityThresholdDb;
    this.preRollMs = options.preRollMs ?? PROXIMITY_GATE_DEFAULTS.preRollMs;
    this.hangoverMs = options.hangoverMs ?? PROXIMITY_GATE_DEFAULTS.hangoverMs;
    this.fftSize = options.fftSize ?? PROXIMITY_GATE_DEFAULTS.fftSize;
    this.sampleIntervalMs = options.sampleIntervalMs ?? PROXIMITY_GATE_DEFAULTS.sampleIntervalMs;
    this.failOpen = options.failOpen ?? PROXIMITY_GATE_DEFAULTS.failOpen;
    this.audioConstraints = options.audioConstraints ?? WEB_VOICE_AUDIO_CONSTRAINTS;
    this.onGateChange = options.onGateChange;
    this.onAudioLevel = options.onAudioLevel;
    this.onSpeechFrame = options.onSpeechFrame;
    this.onError = options.onError;
  }

  public isGateOpen(): boolean {
    return this.gateOpen;
  }

  public getCurrentDb(): number {
    return this.currentDb;
  }

  public async start(existingStream?: MediaStream): Promise<{ active: boolean; failOpenActive: boolean }> {
    if (this.destroyed) {
      throw new Error('ProximityVoiceGate has already been destroyed');
    }

    try {
      if (
        typeof window === 'undefined' ||
        typeof navigator === 'undefined' ||
        (!existingStream && !navigator.mediaDevices?.getUserMedia)
      ) {
        if (this.failOpen) {
          this.gateOpen = true;
          return { active: false, failOpenActive: true };
        }
        throw new Error('Web Audio / getUserMedia is unavailable');
      }

      const stream =
        existingStream ??
        (await navigator.mediaDevices.getUserMedia({
          audio: this.audioConstraints,
          video: false,
        }));
      this.mediaStream = stream;

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

      if (!AudioCtx) {
        if (this.failOpen) {
          this.gateOpen = true;
          return { active: true, failOpenActive: true };
        }
        throw new Error('AudioContext is not supported');
      }

      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') {
        await ctx.resume().catch(() => undefined);
      }

      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = this.fftSize;
      analyser.smoothingTimeConstant = 0.25;
      source.connect(analyser);

      this.audioContext = ctx;
      this.sourceNode = source;
      this.analyserNode = analyser;
      this.sampleBuffer = new Float32Array(new ArrayBuffer(analyser.fftSize * Float32Array.BYTES_PER_ELEMENT));

      this.timerId = window.setInterval(() => {
        this.processAudioTick();
      }, this.sampleIntervalMs);

      return { active: true, failOpenActive: false };
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      this.onError?.(error);
      if (this.failOpen) {
        this.gateOpen = true;
        return { active: false, failOpenActive: true };
      }
      throw error;
    }
  }

  private processAudioTick(): void {
    if (this.destroyed || !this.analyserNode || !this.sampleBuffer) return;

    this.analyserNode.getFloatTimeDomainData(this.sampleBuffer);
    const { dbFs } = calculateRmsAndDb(this.sampleBuffer);
    this.currentDb = dbFs;

    const now = Date.now();
    const frameCopy = new Float32Array(this.sampleBuffer);
    const frame: BufferedAudioFrame = { samples: frameCopy, dbFs, timestampMs: now };

    if (!this.gateOpen) {
      this.preRollBuffer.push(frame);
      const cutoff = now - this.preRollMs;
      while (this.preRollBuffer.length > 0 && (this.preRollBuffer[0]?.timestampMs ?? now) < cutoff) {
        this.preRollBuffer.shift();
      }
    }

    if (dbFs >= this.proximityThresholdDb) {
      if (this.hangoverTimerId !== null) {
        window.clearTimeout(this.hangoverTimerId);
        this.hangoverTimerId = null;
      }

      if (!this.gateOpen) {
        this.gateOpen = true;
        this.onGateChange?.(true, dbFs);
        for (const buffered of this.preRollBuffer) {
          this.onSpeechFrame?.(buffered.samples, buffered.dbFs, buffered.timestampMs);
        }
        this.preRollBuffer = [];
      }

      this.onSpeechFrame?.(frame.samples, frame.dbFs, frame.timestampMs);
    } else if (this.gateOpen) {
      this.onSpeechFrame?.(frame.samples, frame.dbFs, frame.timestampMs);
      if (this.hangoverTimerId === null) {
        this.hangoverTimerId = window.setTimeout(() => {
          this.hangoverTimerId = null;
          if (this.destroyed) return;
          this.gateOpen = false;
          this.onGateChange?.(false, this.currentDb);
        }, this.hangoverMs);
      }
    }

    // Normalized 0..1 visual meter bounded between -60 dBFS and -10 dBFS
    const normalized = Math.min(1, Math.max(0, (dbFs + 60) / 50));
    this.onAudioLevel?.(this.gateOpen ? normalized : normalized * 0.15, dbFs, this.gateOpen);
  }

  public destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;

    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    if (this.hangoverTimerId !== null) {
      window.clearTimeout(this.hangoverTimerId);
      this.hangoverTimerId = null;
    }

    try {
      this.sourceNode?.disconnect();
    } catch {
      // Ignore disconnect errors during teardown
    }
    try {
      this.analyserNode?.disconnect();
    } catch {
      // Ignore disconnect errors during teardown
    }

    if (this.mediaStream) {
      for (const track of this.mediaStream.getTracks()) {
        try {
          track.stop();
        } catch {
          // Ignore track stop errors
        }
      }
      this.mediaStream = null;
    }

    if (this.audioContext) {
      this.audioContext.close().catch(() => undefined);
      this.audioContext = null;
    }

    this.sourceNode = null;
    this.analyserNode = null;
    this.sampleBuffer = null;
    this.preRollBuffer = [];
    this.gateOpen = false;
  }
}

export function createProximityVoiceGate(options: ProximityGateOptions = {}): ProximityVoiceGate {
  return new ProximityVoiceGate(options);
}
