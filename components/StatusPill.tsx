import type { SessionStatus } from "@/lib/types";

interface StatusMeta {
  label: string;
  dot: string;
  text: string;
  bg: string;
  pulse?: boolean;
}

const STATUS_META: Record<SessionStatus, StatusMeta> = {
  idle: { label: "Ready", dot: "bg-brand", text: "text-brand-deep", bg: "bg-brand/10" },
  ready: { label: "Ready", dot: "bg-brand", text: "text-brand-deep", bg: "bg-brand/10" },
  connecting: {
    label: "Connecting to Mia…",
    dot: "bg-grape",
    text: "text-grape-deep",
    bg: "bg-grape/10",
    pulse: true,
  },
  listening: {
    label: "Listening…",
    dot: "bg-brand",
    text: "text-brand-deep",
    bg: "bg-brand/10",
    pulse: true,
  },
  ai_speaking: {
    label: "Mia is speaking…",
    dot: "bg-grape",
    text: "text-grape-deep",
    bg: "bg-grape/10",
    pulse: true,
  },
  paused: { label: "Paused", dot: "bg-amber-400", text: "text-amber-600", bg: "bg-amber-100" },
  error: { label: "Error", dot: "bg-soft-red", text: "text-red-600", bg: "bg-red-100" },
  ended: { label: "Session ended", dot: "bg-ink/40", text: "text-ink/60", bg: "bg-ink/5" },
};

export function StatusPill({ status }: { status: SessionStatus }) {
  const meta = STATUS_META[status];
  return (
    <div
      role="status"
      aria-live="polite"
      className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-bold ${meta.bg} ${meta.text}`}
    >
      <span
        className={`h-2.5 w-2.5 rounded-full ${meta.dot} ${meta.pulse ? "animate-pulse" : ""}`}
      />
      {meta.label}
    </div>
  );
}
