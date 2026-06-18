import type { AppErrorCode, EnglishLevel, LevelOption } from "./types";

/** The five level cards shown on the landing screen. */
export const LEVEL_OPTIONS: LevelOption[] = [
  { level: "A1", label: "A1 Beginner", blurb: "I know basic words.", emoji: "🌱" },
  { level: "A2", label: "A2 Elementary", blurb: "I can make simple sentences.", emoji: "🌿" },
  { level: "B1", label: "B1 Intermediate", blurb: "I can talk about daily life.", emoji: "🌳" },
  {
    level: "B2",
    label: "B2 Upper Intermediate",
    blurb: "I can discuss opinions.",
    emoji: "🚀",
  },
  {
    level: "C1",
    label: "C1 Advanced",
    blurb: "I want fluent, natural conversations.",
    emoji: "⭐",
  },
];

/** Human-readable name for a level (e.g. "B1 Intermediate"). */
export function levelLabel(level: EnglishLevel): string {
  return LEVEL_OPTIONS.find((o) => o.level === level)?.label ?? level;
}

/** Friendly, user-facing error messages. Never leak raw API errors. */
export const ERROR_MESSAGES: Record<AppErrorCode, string> = {
  MISSING_KEY: "Gemini API key is missing. Add GEMINI_API_KEY to .env.local.",
  MIC_BLOCKED:
    "Microphone permission is blocked. Please enable it in your browser settings.",
  CONNECTION_FAILED:
    "Couldn't connect to the AI voice session. Please try again.",
  UNSUPPORTED_BROWSER:
    "Your browser may not support real-time audio. Try Chrome or Safari.",
  UNKNOWN: "Something went wrong. Please try again.",
};

/** Carries a stable error code so the UI can show a friendly message. */
export class AppError extends Error {
  code: AppErrorCode;
  constructor(code: AppErrorCode, message?: string) {
    super(message ?? code);
    this.name = "AppError";
    this.code = code;
  }
}

/** Map any thrown value to a friendly message for the user. */
export function friendlyError(err: unknown): string {
  if (err instanceof AppError) return ERROR_MESSAGES[err.code];
  if (err instanceof Error) {
    // getUserMedia rejections.
    if (err.name === "NotAllowedError" || err.name === "SecurityError") {
      return ERROR_MESSAGES.MIC_BLOCKED;
    }
    if (err.name === "NotFoundError" || err.name === "NotReadableError") {
      return "No microphone was found. Please connect one and try again.";
    }
  }
  return ERROR_MESSAGES.UNKNOWN;
}

/** Tiny unique id helper (no dependency needed). */
export function uid(prefix = "id"): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

/** Returns true if the current browser can run the realtime audio pipeline. */
export function isRealtimeAudioSupported(): boolean {
  if (typeof window === "undefined") return false;
  const hasMedia =
    typeof navigator !== "undefined" &&
    !!navigator.mediaDevices &&
    typeof navigator.mediaDevices.getUserMedia === "function";
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  return hasMedia && !!AudioCtx;
}
