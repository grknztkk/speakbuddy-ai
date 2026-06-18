"use client";

import type { Feedback } from "@/lib/types";

interface FeedbackCardProps {
  loading: boolean;
  feedback: Feedback | null;
  /** true when there was no transcript to analyse. */
  unavailable: boolean;
  onRestart: () => void;
  onChangeLevel: () => void;
}

export function FeedbackCard({
  loading,
  feedback,
  unavailable,
  onRestart,
  onChangeLevel,
}: FeedbackCardProps) {
  return (
    <div className="flex flex-1 flex-col overflow-y-auto scroll-soft px-6 pb-6 pt-10">
      <div className="text-center">
        <div className="text-5xl">👏</div>
        <h2 className="mt-2 text-2xl font-extrabold text-ink">Nice session</h2>
        <p className="mt-1 text-sm font-semibold text-ink/55">
          You practiced speaking today. That&apos;s the win.
        </p>
      </div>

      <div className="mt-6 flex-1">
        {loading && <FeedbackSkeleton />}

        {!loading && unavailable && (
          <div className="rounded-3xl bg-white/80 p-5 text-center shadow-pill">
            <p className="text-[15px] font-semibold text-ink/70">
              Detailed feedback will be available when transcript mode is
              enabled. For now, just keep talking — every session counts. 💪
            </p>
          </div>
        )}

        {!loading && !unavailable && feedback && (
          <div className="flex flex-col gap-4">
            <Section title="Summary" tone="grape">
              <p className="text-[15px] font-semibold leading-relaxed text-ink/80">
                {feedback.summary}
              </p>
            </Section>

            {feedback.wins.length > 0 && (
              <Section title="What you did well" tone="brand" emoji="✅">
                <ul className="flex flex-col gap-2">
                  {feedback.wins.map((win, i) => (
                    <Bullet key={i}>{win}</Bullet>
                  ))}
                </ul>
              </Section>
            )}

            {feedback.mistakes.length > 0 && (
              <Section title="3 things to fix" tone="grape" emoji="🛠️">
                <ul className="flex flex-col gap-3">
                  {feedback.mistakes.map((m, i) => (
                    <li key={i} className="rounded-2xl bg-cream/70 p-3">
                      <p className="text-sm font-bold text-soft-red line-through decoration-soft-red/50">
                        {m.original}
                      </p>
                      <p className="mt-0.5 text-sm font-extrabold text-brand-deep">
                        {m.better}
                      </p>
                      <p className="mt-1 text-xs font-semibold text-ink/55">
                        {m.explanation}
                      </p>
                    </li>
                  ))}
                </ul>
              </Section>
            )}

            {feedback.betterPhrases.length > 0 && (
              <Section title="Better phrases to try" tone="brand" emoji="💬">
                <ul className="flex flex-col gap-2">
                  {feedback.betterPhrases.map((p, i) => (
                    <Bullet key={i}>{p}</Bullet>
                  ))}
                </ul>
              </Section>
            )}

            {feedback.vocabulary.length > 0 && (
              <Section title="5 useful words" tone="grape" emoji="📚">
                <ul className="flex flex-col gap-2">
                  {feedback.vocabulary.map((v, i) => (
                    <li key={i} className="rounded-2xl bg-cream/70 p-3">
                      <p className="text-sm font-extrabold text-ink">
                        {v.word}{" "}
                        <span className="font-semibold text-ink/55">
                          — {v.meaning}
                        </span>
                      </p>
                      <p className="mt-1 text-xs font-semibold italic text-grape-deep">
                        “{v.example}”
                      </p>
                    </li>
                  ))}
                </ul>
              </Section>
            )}
          </div>
        )}
      </div>

      <div className="mt-6 flex flex-col gap-3">
        <button
          type="button"
          onClick={onRestart}
          className="w-full rounded-2xl bg-gradient-to-r from-grape to-brand py-4 text-base font-extrabold text-white shadow-soft transition-transform active:scale-[0.98]"
        >
          Practice again
        </button>
        <button
          type="button"
          onClick={onChangeLevel}
          className="w-full rounded-2xl bg-white/80 py-3 text-sm font-bold text-ink/70 shadow-pill transition-transform active:scale-[0.98]"
        >
          Change level
        </button>
      </div>
    </div>
  );
}

function Section({
  title,
  tone,
  emoji,
  children,
}: {
  title: string;
  tone: "brand" | "grape";
  emoji?: string;
  children: React.ReactNode;
}) {
  const accent = tone === "brand" ? "text-brand-deep" : "text-grape-deep";
  return (
    <section className="rounded-3xl bg-white/80 p-4 shadow-pill">
      <h3 className={`mb-2 text-xs font-extrabold uppercase tracking-wide ${accent}`}>
        {emoji ? `${emoji} ` : ""}
        {title}
      </h3>
      {children}
    </section>
  );
}

function Bullet({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex gap-2 text-[15px] font-semibold text-ink/80">
      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
      <span>{children}</span>
    </li>
  );
}

function FeedbackSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <div key={i} className="rounded-3xl bg-white/70 p-4 shadow-pill">
          <div className="mb-3 h-3 w-24 animate-pulse rounded-full bg-ink/10" />
          <div className="mb-2 h-3 w-full animate-pulse rounded-full bg-ink/10" />
          <div className="h-3 w-3/4 animate-pulse rounded-full bg-ink/10" />
        </div>
      ))}
      <p className="text-center text-sm font-semibold text-ink/50">
        Mia is writing your feedback…
      </p>
    </div>
  );
}
