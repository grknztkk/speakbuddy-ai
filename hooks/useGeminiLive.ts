"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { GeminiLiveClient } from "@/lib/gemini-live";
import { friendlyError } from "@/lib/utils";
import type {
  EnglishLevel,
  SessionStatus,
  TranscriptEntry,
} from "@/lib/types";
import { useAudioPermission } from "./useAudioPermission";

interface UseGeminiLiveOptions {
  level: EnglishLevel;
}

/**
 * Orchestrates a full live voice session: permission -> connect -> stream.
 * Returns everything the UI needs to drive the conversation.
 */
export function useGeminiLive({ level }: UseGeminiLiveOptions) {
  const [status, setStatus] = useState<SessionStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isCaptionsEnabled, setIsCaptionsEnabled] = useState(true);
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);

  const { permission, requestMicrophone } = useAudioPermission();
  const clientRef = useRef<GeminiLiveClient | null>(null);

  const startSession = useCallback(async () => {
    if (clientRef.current) return; // already running
    setError(null);
    setTranscript([]);
    setIsMuted(false);
    setStatus("connecting");

    try {
      const stream = await requestMicrophone();
      const client = new GeminiLiveClient(level, {
        onStatus: setStatus,
        onError: (message) => {
          setError(message);
          setStatus("error");
        },
        onTranscript: setTranscript,
      });
      clientRef.current = client;
      await client.start(stream);
    } catch (err) {
      // Tear down a half-started client so the user can retry cleanly.
      if (clientRef.current) {
        await clientRef.current.stop().catch(() => undefined);
        clientRef.current = null;
      }
      setError(friendlyError(err));
      setStatus("error");
    }
  }, [level, requestMicrophone]);

  const stopSession = useCallback(async () => {
    const client = clientRef.current;
    if (!client) {
      setStatus("ended");
      return;
    }
    // Capture the transcript before teardown so feedback can use it.
    setTranscript(client.getTranscript());
    clientRef.current = null;
    await client.stop().catch(() => undefined);
    setStatus("ended");
  }, []);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      clientRef.current?.setMuted(next);
      return next;
    });
  }, []);

  const toggleCaptions = useCallback(() => {
    setIsCaptionsEnabled((prev) => !prev);
  }, []);

  // Safety net: close everything if the component unmounts mid-session.
  useEffect(() => {
    return () => {
      clientRef.current?.stop().catch(() => undefined);
      clientRef.current = null;
    };
  }, []);

  return {
    status,
    error,
    isMuted,
    isCaptionsEnabled,
    transcript,
    permission,
    startSession,
    stopSession,
    toggleMute,
    toggleCaptions,
  };
}
