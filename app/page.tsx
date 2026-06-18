"use client";

import { useState } from "react";
import type { EnglishLevel } from "@/lib/types";
import { MobileShell } from "@/components/MobileShell";
import { LevelSelector } from "@/components/LevelSelector";
import { VoiceCoach } from "@/components/VoiceCoach";

export default function Home() {
  const [level, setLevel] = useState<EnglishLevel | null>(null);

  return (
    <MobileShell>
      {level === null ? (
        <LevelSelector selected={level} onSelect={(l) => setLevel(l)} />
      ) : (
        <VoiceCoach level={level} onChangeLevel={() => setLevel(null)} />
      )}
    </MobileShell>
  );
}
