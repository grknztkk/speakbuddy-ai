import {
  EndSensitivity,
  Modality,
  StartSensitivity,
  type LiveConnectConfig,
} from "@google/genai";
import type { EnglishLevel } from "./types";
import { buildCoachPrompt } from "./prompts";

// Mia's voice. Swap for another prebuilt voice (e.g. "Leda", "Kore").
export const MIA_VOICE = "Aoede";

/**
 * The full Live API config for a session. This is baked into the ephemeral
 * token on the server (see app/api/gemini/session/route.ts) so the browser
 * connects with only a minimal config — the system prompt, voice and
 * transcription settings are enforced server-side and can't be tampered with.
 *
 * NOTE: this module is SERVER-ONLY (it embeds the full coaching prompt). Do
 * not import it from client components.
 */
export function buildLiveConfig(level: EnglishLevel): LiveConnectConfig {
  return {
    responseModalities: [Modality.AUDIO],
    systemInstruction: buildCoachPrompt(level),
    speechConfig: {
      voiceConfig: { prebuiltVoiceConfig: { voiceName: MIA_VOICE } },
    },
    // Realtime captions for both sides; also powers the feedback summary.
    inputAudioTranscription: {},
    outputAudioTranscription: {},
    // Less twitchy turn-taking: don't trigger on faint noise, and don't cut
    // the learner off the moment they pause to think. Together with the
    // client-side half-duplex gating, this kills most phantom/echo inputs.
    realtimeInputConfig: {
      automaticActivityDetection: {
        startOfSpeechSensitivity: StartSensitivity.START_SENSITIVITY_LOW,
        endOfSpeechSensitivity: EndSensitivity.END_SENSITIVITY_LOW,
        prefixPaddingMs: 300,
        silenceDurationMs: 700,
      },
    },
  };
}
