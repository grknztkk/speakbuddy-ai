// Client-side controller for a Gemini Live realtime voice session.
//
// Security model: the long-lived GEMINI_API_KEY never reaches the browser.
// Instead, the browser asks our own /api/gemini/session route for a SHORT-LIVED
// ephemeral token (single use, expires in minutes) and uses that to open the
// Live API WebSocket directly. This keeps latency low (no audio is proxied
// through our server) while keeping the real key on the server only.

import type { Session, LiveServerMessage } from "@google/genai";
import type {
  EnglishLevel,
  SessionStatus,
  SessionTokenResponse,
  TranscriptEntry,
} from "./types";
import { buildKickoffMessage } from "./prompts";
import { INPUT_SAMPLE_RATE, MicCapture, PcmStreamPlayer } from "./audio";
import { AppError, ERROR_MESSAGES, uid } from "./utils";

export interface GeminiLiveCallbacks {
  onStatus: (status: SessionStatus) => void;
  onError: (message: string) => void;
  onTranscript: (entries: TranscriptEntry[]) => void;
}

export class GeminiLiveClient {
  private session: Session | null = null;
  private mic: MicCapture | null = null;
  private readonly player = new PcmStreamPlayer();
  private stream: MediaStream | null = null;
  private stopped = false;
  // Timer that re-opens the mic a moment after Mia stops (half-duplex).
  private ungateTimer: ReturnType<typeof setTimeout> | null = null;

  // Transcript state. Finalised lines plus the in-progress partial for each side.
  private finals: TranscriptEntry[] = [];
  private userPartial = "";
  private miaPartial = "";
  private muted = false;

  constructor(
    private readonly level: EnglishLevel,
    private readonly cb: GeminiLiveCallbacks,
  ) {}

  async start(stream: MediaStream): Promise<void> {
    this.stream = stream;
    this.cb.onStatus("connecting");

    const { token, model } = await this.fetchToken();

    // SDK is imported lazily so it never runs during SSR.
    const { GoogleGenAI, Modality } = await import("@google/genai");
    const ai = new GoogleGenAI({
      apiKey: token,
      httpOptions: { apiVersion: "v1alpha" },
    });

    await this.player.resume();
    this.player.onPlayingChange = (playing) => {
      if (this.stopped) return;
      this.setPlaybackGate(playing);
      if (playing) this.cb.onStatus("ai_speaking");
      else this.emitBaseStatus();
    };

    try {
      this.session = await ai.live.connect({
        model,
        // Minimal config — the full config (prompt, voice, transcription) is
        // baked into the ephemeral token by /api/gemini/session.
        config: { responseModalities: [Modality.AUDIO] },
        callbacks: {
          onopen: () => {
            /* connection established */
          },
          onmessage: (message: LiveServerMessage) => this.handleMessage(message),
          onerror: () => {
            if (this.stopped) return;
            this.cb.onError(ERROR_MESSAGES.CONNECTION_FAILED);
            this.cb.onStatus("error");
          },
          onclose: () => {
            if (this.stopped) return;
            // The server closed the socket unexpectedly.
            this.cb.onStatus("ended");
          },
        },
      });
    } catch {
      throw new AppError("CONNECTION_FAILED");
    }

    // Stream microphone audio to Gemini as 16 kHz PCM chunks.
    this.mic = new MicCapture((base64Pcm) => {
      this.session?.sendRealtimeInput({
        audio: {
          data: base64Pcm,
          mimeType: `audio/pcm;rate=${INPUT_SAMPLE_RATE}`,
        },
      });
    });
    this.mic.muted = this.muted;
    await this.mic.start(stream);

    // Kick things off: Mia greets the user and speaks first.
    this.session.sendClientContent({
      turns: buildKickoffMessage(this.level),
      turnComplete: true,
    });

    this.emitBaseStatus();
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.mic) this.mic.muted = muted;
    if (!this.player.isPlaying) this.emitBaseStatus();
  }

  getTranscript(): TranscriptEntry[] {
    this.finalizeUser();
    this.finalizeMia();
    return [...this.finals];
  }

  async stop(): Promise<void> {
    this.stopped = true;
    if (this.ungateTimer) {
      clearTimeout(this.ungateTimer);
      this.ungateTimer = null;
    }
    this.finalizeUser();
    this.finalizeMia();
    try {
      this.session?.close();
    } catch {
      // ignore
    }
    this.session = null;
    await this.mic?.stop();
    this.mic = null;
    await this.player.close();
    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = null;
    this.cb.onStatus("ended");
  }

  // --- internals -----------------------------------------------------------

  private async fetchToken(): Promise<{ token: string; model: string }> {
    let res: Response;
    try {
      res = await fetch("/api/gemini/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ level: this.level }),
      });
    } catch {
      throw new AppError("CONNECTION_FAILED");
    }
    if (!res.ok) {
      let code = "";
      try {
        code = ((await res.json()) as { error?: string }).error ?? "";
      } catch {
        /* ignore */
      }
      if (code === "MISSING_KEY") throw new AppError("MISSING_KEY");
      throw new AppError("CONNECTION_FAILED");
    }
    const data = (await res.json()) as SessionTokenResponse;
    if (!data.token) throw new AppError("CONNECTION_FAILED");
    return { token: data.token, model: data.model };
  }

  private handleMessage(message: LiveServerMessage): void {
    if (this.stopped) return;
    const content = message.serverContent;
    if (!content) return;

    // Mia's audio output.
    for (const part of content.modelTurn?.parts ?? []) {
      const data = part.inlineData?.data;
      const mime = part.inlineData?.mimeType ?? "";
      if (data && mime.startsWith("audio/")) this.player.enqueue(data);
    }

    // Live captions for both sides.
    if (content.inputTranscription?.text) {
      this.appendUser(content.inputTranscription.text);
    }
    if (content.outputTranscription?.text) {
      this.appendMia(content.outputTranscription.text);
    }

    // Barge-in: the user interrupted Mia — drop her queued audio.
    if (content.interrupted) {
      this.player.clear();
      this.finalizeMia();
    }

    // End of Mia's turn — finalise both partials.
    if (content.turnComplete) {
      this.finalizeUser();
      this.finalizeMia();
    }
  }

  private appendUser(text: string): void {
    if (this.miaPartial) this.finalizeMia();
    this.userPartial += text;
    this.emitTranscript();
  }

  private appendMia(text: string): void {
    if (this.userPartial) this.finalizeUser();
    this.miaPartial += text;
    this.emitTranscript();
  }

  private finalizeUser(): void {
    const text = this.userPartial.trim();
    this.userPartial = "";
    if (text) {
      this.finals.push({ id: uid("u"), role: "user", text, final: true });
      this.emitTranscript();
    }
  }

  private finalizeMia(): void {
    const text = this.miaPartial.trim();
    this.miaPartial = "";
    if (text) {
      this.finals.push({ id: uid("m"), role: "mia", text, final: true });
      this.emitTranscript();
    }
  }

  private emitTranscript(): void {
    const list = [...this.finals];
    if (this.userPartial.trim()) {
      list.push({ id: "u-partial", role: "user", text: this.userPartial, final: false });
    }
    if (this.miaPartial.trim()) {
      list.push({ id: "m-partial", role: "mia", text: this.miaPartial, final: false });
    }
    this.cb.onTranscript(list);
  }

  /**
   * Half-duplex control: close the mic while Mia is speaking, and re-open it
   * shortly after she stops. The small delay lets the tail of her audio (and
   * any room echo) die down before we listen again, and it bridges the tiny
   * gaps between audio chunks so we don't flap open mid-sentence.
   */
  private setPlaybackGate(playing: boolean): void {
    if (!this.mic) return;
    if (playing) {
      if (this.ungateTimer) {
        clearTimeout(this.ungateTimer);
        this.ungateTimer = null;
      }
      this.mic.gated = true;
    } else {
      if (this.ungateTimer) clearTimeout(this.ungateTimer);
      this.ungateTimer = setTimeout(() => {
        if (this.mic) this.mic.gated = false;
        this.ungateTimer = null;
      }, 350);
    }
  }

  private emitBaseStatus(): void {
    if (this.stopped) return;
    this.cb.onStatus(this.muted ? "paused" : "listening");
  }
}
