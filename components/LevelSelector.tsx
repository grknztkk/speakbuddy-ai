"use client";

import type { EnglishLevel } from "@/lib/types";
import { LEVEL_OPTIONS } from "@/lib/utils";

interface LevelSelectorProps {
  selected: EnglishLevel | null;
  onSelect: (level: EnglishLevel) => void;
}

export function LevelSelector({ selected, onSelect }: LevelSelectorProps) {
  return (
    <div className="flex flex-1 flex-col px-6 pb-8 pt-10">
      <header className="mb-7 text-center">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/70 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-grape-deep shadow-pill">
          <span className="h-2 w-2 rounded-full bg-brand" />
          SpeakBuddy
        </div>
        <h1 className="text-[28px] font-extrabold leading-tight text-ink">
          Choose your English level
        </h1>
        <p className="mt-2 text-[15px] font-semibold text-ink/60">
          Your AI coach will adapt the conversation to your level.
        </p>
      </header>

      <ul className="flex flex-col gap-3">
        {LEVEL_OPTIONS.map((option, i) => {
          const isActive = selected === option.level;
          return (
            <li key={option.level}>
              <button
                type="button"
                onClick={() => onSelect(option.level)}
                aria-pressed={isActive}
                aria-label={`Select level ${option.label}: ${option.blurb}`}
                className={`flex w-full animate-fade-up items-center gap-4 rounded-3xl border-2 bg-white/80 p-4 text-left transition-all active:scale-[0.98] ${
                  isActive
                    ? "border-brand shadow-soft ring-2 ring-brand/20"
                    : "border-transparent shadow-pill hover:border-grape/30"
                }`}
                style={{ animationDelay: `${i * 60}ms` }}
              >
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-grape/15 to-brand/15 text-2xl">
                  {option.emoji}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[17px] font-extrabold text-ink">
                    {option.label}
                  </span>
                  <span className="block text-sm font-semibold text-ink/55">
                    “{option.blurb}”
                  </span>
                </span>
                <span
                  className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 ${
                    isActive
                      ? "border-brand bg-brand text-white"
                      : "border-ink/15 text-transparent"
                  }`}
                  aria-hidden="true"
                >
                  ✓
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <p className="mt-auto pt-8 text-center text-xs font-semibold text-ink/40">
        Practice English by talking, not memorizing.
      </p>
    </div>
  );
}
