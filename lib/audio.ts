// Low-level Web Audio helpers for the Gemini Live pipeline.
//
// Gemini Live expects microphone input as raw 16-bit PCM, 16 kHz, mono,
// little-endian. It returns model audio as raw 16-bit PCM, 24 kHz, mono.
// This module converts between the browser's Float32 audio and that format,
// captures the microphone, and plays returned audio back gap-free.

export const INPUT_SAMPLE_RATE = 16000;
export const OUTPUT_SAMPLE_RATE = 24000;

/** Resolve the AudioContext constructor across browsers (Safari prefix). */
function getAudioContextCtor(): typeof AudioContext {
  const ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!ctor) throw new Error("Web Audio API is not supported in this browser.");
  return ctor;
}

/** Convert a base64 string to a Uint8Array (browser-safe, no Buffer). */
export function base64ToUint8(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

/** Convert raw bytes to a base64 string in chunks (avoids call-stack limits). */
export function uint8ToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

/** Float32 [-1, 1] samples -> Int16 PCM. */
function floatToInt16(input: Float32Array): Int16Array {
  const out = new Int16Array(input.length);
  for (let i = 0; i < input.length; i++) {
    const s = Math.max(-1, Math.min(1, input[i]));
    out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  return out;
}

/** Int16 PCM -> Float32 [-1, 1] samples. */
function int16ToFloat(input: Int16Array): Float32Array {
  const out = new Float32Array(input.length);
  for (let i = 0; i < input.length; i++) out[i] = input[i] / 0x8000;
  return out;
}

/**
 * Captures microphone audio and emits base64-encoded 16 kHz PCM chunks.
 *
 * The AudioContext is created at 16 kHz so the browser handles resampling.
 * A muted-gain node keeps the worklet graph "pulling" without echoing the
 * mic back to the speakers.
 */
export class MicCapture {
  private ctx: AudioContext | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private worklet: AudioWorkletNode | null = null;
  private sink: GainNode | null = null;
  private pending: Int16Array[] = [];
  private pendingSamples = 0;
  /** When muted (user tapped mute), frames are dropped. */
  muted = false;
  /**
   * Half-duplex gate: set while Mia is speaking so her own voice/echo isn't
   * captured and mis-transcribed (which would interrupt her with gibberish).
   */
  gated = false;

  // Flush roughly every ~100ms (1600 samples @ 16 kHz) to keep latency low
  // without spamming tiny WebSocket frames.
  private static readonly FLUSH_SAMPLES = 1600;

  constructor(private readonly onChunk: (base64Pcm: string) => void) {}

  async start(stream: MediaStream): Promise<void> {
    const Ctx = getAudioContextCtor();
    this.ctx = new Ctx({ sampleRate: INPUT_SAMPLE_RATE });
    if (this.ctx.state === "suspended") await this.ctx.resume();

    await this.ctx.audioWorklet.addModule("/worklets/pcm-recorder.js");

    this.source = this.ctx.createMediaStreamSource(stream);
    this.worklet = new AudioWorkletNode(this.ctx, "pcm-recorder");
    this.worklet.port.onmessage = (event: MessageEvent<Float32Array>) => {
      this.handleFrame(event.data);
    };

    // Silent sink: required so the worklet keeps processing audio.
    this.sink = this.ctx.createGain();
    this.sink.gain.value = 0;

    this.source.connect(this.worklet);
    this.worklet.connect(this.sink);
    this.sink.connect(this.ctx.destination);
  }

  private handleFrame(frame: Float32Array): void {
    if (this.muted || this.gated) return;
    const pcm = floatToInt16(frame);
    this.pending.push(pcm);
    this.pendingSamples += pcm.length;
    if (this.pendingSamples >= MicCapture.FLUSH_SAMPLES) this.flush();
  }

  private flush(): void {
    if (this.pendingSamples === 0) return;
    const merged = new Int16Array(this.pendingSamples);
    let offset = 0;
    for (const chunk of this.pending) {
      merged.set(chunk, offset);
      offset += chunk.length;
    }
    this.pending = [];
    this.pendingSamples = 0;
    const bytes = new Uint8Array(merged.buffer);
    this.onChunk(uint8ToBase64(bytes));
  }

  async stop(): Promise<void> {
    try {
      this.source?.disconnect();
      this.worklet?.disconnect();
      this.sink?.disconnect();
      if (this.worklet) this.worklet.port.onmessage = null;
      if (this.ctx && this.ctx.state !== "closed") await this.ctx.close();
    } catch {
      // Best-effort teardown.
    } finally {
      this.source = null;
      this.worklet = null;
      this.sink = null;
      this.ctx = null;
      this.pending = [];
      this.pendingSamples = 0;
    }
  }
}

/**
 * Plays a stream of base64 24 kHz PCM chunks gap-free by scheduling each
 * buffer to start exactly when the previous one ends. Supports barge-in:
 * `clear()` stops everything immediately when the user interrupts Mia.
 */
export class PcmStreamPlayer {
  private ctx: AudioContext | null = null;
  private gain: GainNode | null = null;
  private nextStartTime = 0;
  private active = new Set<AudioBufferSourceNode>();

  /** Called when playback transitions between busy and idle. */
  onPlayingChange?: (isPlaying: boolean) => void;

  async resume(): Promise<void> {
    if (!this.ctx) {
      const Ctx = getAudioContextCtor();
      this.ctx = new Ctx();
      this.gain = this.ctx.createGain();
      this.gain.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") await this.ctx.resume();
  }

  enqueue(base64Pcm: string): void {
    if (!this.ctx || !this.gain) return;
    const bytes = base64ToUint8(base64Pcm);
    // Reinterpret bytes as Int16 (handles odd offsets safely).
    const int16 = new Int16Array(bytes.length / 2);
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    for (let i = 0; i < int16.length; i++) int16[i] = view.getInt16(i * 2, true);

    const floats = int16ToFloat(int16);
    if (floats.length === 0) return;

    const buffer = this.ctx.createBuffer(1, floats.length, OUTPUT_SAMPLE_RATE);
    buffer.getChannelData(0).set(floats);

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.connect(this.gain);

    const now = this.ctx.currentTime;
    const startAt = Math.max(now, this.nextStartTime);
    const wasIdle = this.active.size === 0;
    src.start(startAt);
    this.nextStartTime = startAt + buffer.duration;

    this.active.add(src);
    src.onended = () => {
      this.active.delete(src);
      if (this.active.size === 0) this.onPlayingChange?.(false);
    };
    if (wasIdle) this.onPlayingChange?.(true);
  }

  /** Stop and drop all queued audio (used for interruptions / barge-in). */
  clear(): void {
    for (const src of this.active) {
      try {
        src.onended = null;
        src.stop();
      } catch {
        // already stopped
      }
    }
    this.active.clear();
    this.nextStartTime = 0;
    this.onPlayingChange?.(false);
  }

  get isPlaying(): boolean {
    return this.active.size > 0;
  }

  async close(): Promise<void> {
    this.clear();
    try {
      this.gain?.disconnect();
      if (this.ctx && this.ctx.state !== "closed") await this.ctx.close();
    } catch {
      // Best-effort teardown.
    } finally {
      this.ctx = null;
      this.gain = null;
    }
  }
}
