"use client";

import type { ReactNode } from "react";
import type { SessionStatus } from "@/lib/types";

interface ControlBarProps {
  status: SessionStatus;
  isMuted: boolean;
  isCaptionsEnabled: boolean;
  onToggleMute: () => void;
  onToggleCaptions: () => void;
  onChangeLevel: () => void;
  onEnd: () => void;
}

const ACTIVE_STATES: SessionStatus[] = [
  "connecting",
  "listening",
  "ai_speaking",
  "paused",
];

export function ControlBar({
  status,
  isMuted,
  isCaptionsEnabled,
  onToggleMute,
  onToggleCaptions,
  onChangeLevel,
  onEnd,
}: ControlBarProps) {
  const isActive = ACTIVE_STATES.includes(status);

  return (
    <nav
      aria-label="Session controls"
      className="flex items-center justify-around gap-1 border-t border-white/70 bg-white/70 px-3 py-3 backdrop-blur-md"
    >
      <CircleButton
        label={isMuted ? "Unmute microphone" : "Mute microphone"}
        active={isMuted}
        disabled={!isActive}
        onClick={onToggleMute}
        tone="brand"
      >
        {isMuted ? <MicOffIcon /> : <MicIcon />}
      </CircleButton>

      <CircleButton
        label={isCaptionsEnabled ? "Hide captions" : "Show captions"}
        active={isCaptionsEnabled}
        disabled={false}
        onClick={onToggleCaptions}
        tone="grape"
      >
        <CaptionsIcon />
      </CircleButton>

      <CircleButton
        label="Change level"
        active={false}
        disabled={false}
        onClick={onChangeLevel}
        tone="grape"
      >
        <LevelIcon />
      </CircleButton>

      <CircleButton
        label="End session"
        active={false}
        disabled={!isActive}
        onClick={onEnd}
        tone="danger"
      >
        <StopIcon />
      </CircleButton>
    </nav>
  );
}

function CircleButton({
  label,
  active,
  disabled,
  onClick,
  tone,
  children,
}: {
  label: string;
  active: boolean;
  disabled: boolean;
  onClick: () => void;
  tone: "brand" | "grape" | "danger";
  children: ReactNode;
}) {
  const toneActive =
    tone === "danger"
      ? "bg-soft-red text-white"
      : tone === "grape"
        ? "bg-grape text-white"
        : "bg-brand text-white";
  const toneIdle =
    tone === "danger"
      ? "bg-red-50 text-soft-red"
      : "bg-white text-ink/70";

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      aria-pressed={active}
      title={label}
      className={`grid h-14 w-14 place-items-center rounded-2xl shadow-pill transition-all active:scale-90 disabled:opacity-35 ${
        active ? toneActive : toneIdle
      }`}
    >
      {children}
    </button>
  );
}

/* --- Inline icons (no icon library to keep deps minimal) ------------------ */

function MicIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" />
      <path
        d="M6 11a6 6 0 0 0 12 0M12 17v3"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function MicOffIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" />
      <path
        d="M6 11a6 6 0 0 0 12 0M12 17v3"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path d="M4 4l16 16" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

function CaptionsIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="3" stroke="currentColor" strokeWidth="2" />
      <path
        d="M8 11h2M14 11h2M8 14h4M14 14h2"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function LevelIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M5 19V9M12 19V5M19 19v-6"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

function StopIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="6" y="6" width="12" height="12" rx="3" fill="currentColor" />
    </svg>
  );
}
