import type { SessionStatus } from "@/lib/types";

/**
 * The friendly avatar at the center of the screen. Its animation reflects the
 * session state:
 *   idle/ready  -> slow pulse
 *   connecting  -> rotating glow
 *   listening   -> expanding rings
 *   ai_speaking -> bouncy sound wave
 */
export function AvatarOrb({ status }: { status: SessionStatus }) {
  const speaking = status === "ai_speaking";
  const listening = status === "listening";
  const connecting = status === "connecting";

  return (
    <div className="relative flex h-44 w-44 items-center justify-center">
      {/* Rotating glow while connecting. */}
      {connecting && (
        <div className="absolute inset-0 animate-orb-spin rounded-full bg-[conic-gradient(from_0deg,#7C5CFC,#22C55E,#A3E635,#7C5CFC)] opacity-70 blur-md" />
      )}

      {/* Expanding rings while listening to the user. */}
      {listening && (
        <>
          <span className="absolute inset-0 animate-orb-ring rounded-full border-2 border-brand/50" />
          <span
            className="absolute inset-0 animate-orb-ring rounded-full border-2 border-brand/40"
            style={{ animationDelay: "0.6s" }}
          />
        </>
      )}

      {/* The orb itself. */}
      <div
        className={`relative flex h-36 w-36 items-center justify-center rounded-full bg-gradient-to-br from-grape via-grape to-brand shadow-soft ${
          speaking || connecting ? "" : "animate-orb-pulse"
        }`}
      >
        <div className="absolute left-7 top-6 h-10 w-10 rounded-full bg-white/30 blur-md" />

        {speaking ? (
          <SoundWave />
        ) : (
          <FaceMia listening={listening} />
        )}
      </div>
    </div>
  );
}

/** Five bouncing bars shown while Mia speaks. */
function SoundWave() {
  const bars = [0, 0.12, 0.24, 0.12, 0];
  return (
    <div className="flex items-center gap-1.5" aria-hidden="true">
      {bars.map((delay, i) => (
        <span
          key={i}
          className="w-2 rounded-full bg-white animate-[wave-bounce_0.8s_ease-in-out_infinite]"
          style={{ height: 44, animationDelay: `${delay}s` }}
        />
      ))}
    </div>
  );
}

/** A simple, cute face for Mia when she is not actively speaking. */
function FaceMia({ listening }: { listening: boolean }) {
  return (
    <div className="flex flex-col items-center gap-2" aria-hidden="true">
      <div className="flex gap-5">
        <span className="h-3.5 w-3.5 rounded-full bg-white" />
        <span className="h-3.5 w-3.5 rounded-full bg-white" />
      </div>
      <div
        className={`mt-1 rounded-b-full border-b-[3px] border-white ${
          listening ? "h-3 w-7" : "h-2 w-8"
        }`}
      />
    </div>
  );
}
