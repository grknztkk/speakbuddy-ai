"use client";

import { useEffect, useRef, useState } from "react";
import type { EnglishLevel, Feedback } from "@/lib/types";
import { levelLabel } from "@/lib/utils";
import { exampleFirstMessage } from "@/lib/prompts";
import { useGeminiLive } from "@/hooks/useGeminiLive";
import { AvatarOrb } from "./AvatarOrb";
import { StatusPill } from "./StatusPill";
import { ControlBar } from "./ControlBar";
import { FeedbackCard } from "./FeedbackCard";

interface VoiceCoachProps {
  level: EnglishLevel;
  onChangeLevel: () => void;
}

export function VoiceCoach({ level, onChangeLevel }: VoiceCoachProps) {
  const {
    status,
    error,
    isMuted,
    isCaptionsEnabled,
    transcript,
    startSession,
    stopSession,
    toggleMute,
    toggleCaptions,
  } = useGeminiLive({ level });

  // Feedback shown after the session ends.
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [feedbackLoading, setFeedbackLoading] = useState(false);
  const [feedbackUnavailable, setFeedbackUnavailable] = useState(false);
  const feedbackRequested = useRef(false);

  const captionsRef = useRef<HTMLDivElement | null>(null);

  const isActive =
    status === "connecting" ||
    status === "listening" ||
    status === "ai_speaking" ||
    status === "paused";

  // When the session ends, generate feedback if we captured a transcript.
  useEffect(() => {
    if (status !== "ended" || feedbackRequested.current) return;
    feedbackRequested.current = true;

    const userTurns = transcript.filter(
      (t) => t.role === "user" && t.text.trim(),
    );
    if (userTurns.length === 0) {
      setFeedbackUnavailable(true);
      return;
    }

    setFeedbackLoading(true);
    fetch("/api/gemini/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ level, transcript }),
    })
      .then(async (res) => {
        if (!res.ok) throw new Error("feedback failed");
        return (await res.json()) as Feedback;
      })
      .then(setFeedback)
      .catch(() => setFeedbackUnavailable(true))
      .finally(() => setFeedbackLoading(false));
  }, [status, transcript, level]);

  // Keep captions scrolled to the latest line.
  useEffect(() => {
    if (captionsRef.current) {
      captionsRef.current.scrollTop = captionsRef.current.scrollHeight;
    }
  }, [transcript]);

  const handleRestart = () => {
    setFeedback(null);
    setFeedbackLoading(false);
    setFeedbackUnavailable(false);
    feedbackRequested.current = false;
    void startSession();
  };

  const handleChangeLevel = () => {
    void stopSession();
    onChangeLevel();
  };

  // --- Ended: show the feedback screen ------------------------------------
  if (status === "ended") {
    return (
      <FeedbackCard
        loading={feedbackLoading}
        feedback={feedback}
        unavailable={feedbackUnavailable}
        onRestart={handleRestart}
        onChangeLevel={handleChangeLevel}
      />
    );
  }

  // --- Live / pre-start screen --------------------------------------------
  return (
    <div className="flex flex-1 flex-col">
      <header className="px-6 pt-8 text-center">
        <h1 className="text-2xl font-extrabold text-ink">SpeakBuddy</h1>
        <p className="text-[13px] font-semibold text-ink/50">
          Your AI English speaking coach
        </p>
      </header>

      <div className="flex flex-1 flex-col items-center justify-center px-6">
        <AvatarOrb status={status} />

        <div className="mt-5">
          <StatusPill status={status} />
        </div>

        <span className="mt-4 rounded-full bg-white/70 px-3 py-1 text-xs font-extrabold text-grape-deep shadow-pill">
          Level&nbsp;{levelLabel(level)}
        </span>

        {!isActive && (
          <div className="mt-5 max-w-[19rem] text-center">
            <p className="text-lg font-extrabold text-ink">Ready when you are.</p>
            <p className="mt-1 text-sm font-semibold text-ink/55">
              Your coach Mia will start the conversation and keep you speaking.
            </p>
            <p className="mt-3 rounded-2xl bg-white/60 px-3 py-2 text-xs font-semibold italic text-ink/50">
              Mia might open with: “{exampleFirstMessage(level)}”
            </p>
            <p className="mt-3 text-xs font-semibold text-ink/40">
              🎧 Use headphones for the best experience.
            </p>
          </div>
        )}

        {isActive && (
          <p className="mt-4 max-w-[18rem] text-center text-sm font-semibold text-ink/55">
            {activeTip(status, isMuted)}
          </p>
        )}

        {/* Captions / transcript */}
        {isActive && isCaptionsEnabled && (
          <div
            ref={captionsRef}
            className="scroll-soft mt-4 h-28 w-full overflow-y-auto rounded-3xl bg-white/70 p-3 shadow-pill"
            aria-live="polite"
            aria-label="Live captions"
          >
            {transcript.length === 0 ? (
              <p className="px-1 py-6 text-center text-xs font-semibold text-ink/40">
                Captions will appear here as you and Mia talk…
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {transcript.map((entry) => (
                  <li
                    key={entry.id}
                    className={`flex flex-col ${
                      entry.role === "user" ? "items-end" : "items-start"
                    }`}
                  >
                    <span
                      className={`max-w-[85%] rounded-2xl px-3 py-1.5 text-sm font-semibold ${
                        entry.role === "user"
                          ? "bg-brand/15 text-brand-deep"
                          : "bg-grape/15 text-grape-deep"
                      } ${entry.final ? "" : "opacity-60"}`}
                    >
                      {entry.text}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {isActive && !isCaptionsEnabled && (
          <p className="mt-4 text-xs font-semibold text-ink/40">
            Captions are hidden. Tap the captions button to show them.
          </p>
        )}

        {error && (
          <div
            role="alert"
            className="mt-5 w-full rounded-2xl bg-red-50 px-4 py-3 text-center text-sm font-bold text-red-600"
          >
            {error}
          </div>
        )}
      </div>

      {/* Primary Start / Stop button */}
      <div className="px-6 pb-4">
        {isActive ? (
          <button
            type="button"
            onClick={() => void stopSession()}
            disabled={status === "connecting"}
            className="w-full rounded-2xl bg-white text-ink/80 py-4 text-base font-extrabold shadow-pill transition-transform active:scale-[0.98] disabled:opacity-50"
          >
            {status === "connecting" ? "Connecting to Mia…" : "Stop session"}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void startSession()}
            className="w-full rounded-2xl bg-gradient-to-r from-grape to-brand py-5 text-lg font-extrabold text-white shadow-soft transition-transform active:scale-[0.98]"
          >
            {error ? "Try again" : "Start speaking"}
          </button>
        )}
      </div>

      <ControlBar
        status={status}
        isMuted={isMuted}
        isCaptionsEnabled={isCaptionsEnabled}
        onToggleMute={toggleMute}
        onToggleCaptions={toggleCaptions}
        onChangeLevel={handleChangeLevel}
        onEnd={() => void stopSession()}
      />
    </div>
  );
}

/** Short contextual tip shown while a session is live. */
function activeTip(status: string, isMuted: boolean): string {
  if (isMuted) return "Your mic is muted. Unmute to keep talking.";
  if (status === "ai_speaking") return "Listen to Mia, then reply out loud.";
  if (status === "connecting") return "Getting Mia ready…";
  return "Try to answer in full sentences. Don’t worry about mistakes.";
}
