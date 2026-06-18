// Shared types used across the SpeakBuddy AI app.

/** CEFR English levels the user can choose from. */
export type EnglishLevel = "A1" | "A2" | "B1" | "B2" | "C1";

/** Lifecycle of a live voice session, surfaced in the status pill. */
export type SessionStatus =
  | "idle"
  | "ready"
  | "connecting"
  | "listening"
  | "ai_speaking"
  | "paused"
  | "error"
  | "ended";

/** Metadata describing a selectable level card. */
export interface LevelOption {
  level: EnglishLevel;
  label: string;
  blurb: string;
  emoji: string;
}

/** A single line in the live transcript / captions feed. */
export interface TranscriptEntry {
  id: string;
  /** "user" = the learner speaking, "mia" = the AI coach. */
  role: "user" | "mia";
  text: string;
  /** false while the line is still being transcribed in real time. */
  final: boolean;
}

/** Response shape from POST /api/gemini/session. */
export interface SessionTokenResponse {
  token: string;
  model: string;
  expiresAt: string;
}

/** A single gentle correction in the feedback summary. */
export interface FeedbackMistake {
  original: string;
  better: string;
  explanation: string;
}

/** A single useful vocabulary item in the feedback summary. */
export interface FeedbackVocab {
  word: string;
  meaning: string;
  example: string;
}

/** Structured end-of-session feedback (POST /api/gemini/feedback). */
export interface Feedback {
  summary: string;
  wins: string[];
  mistakes: FeedbackMistake[];
  betterPhrases: string[];
  vocabulary: FeedbackVocab[];
}

/** Friendly, user-facing error codes mapped to messages in lib/utils.ts. */
export type AppErrorCode =
  | "MISSING_KEY"
  | "MIC_BLOCKED"
  | "CONNECTION_FAILED"
  | "UNSUPPORTED_BROWSER"
  | "UNKNOWN";
