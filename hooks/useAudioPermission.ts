"use client";

import { useCallback, useEffect, useState } from "react";
import { AppError, isRealtimeAudioSupported } from "@/lib/utils";

export type MicPermission =
  | "unknown"
  | "prompt"
  | "granted"
  | "denied"
  | "unsupported";

/**
 * Manages microphone permission. We intentionally do NOT request the mic on
 * mount — getUserMedia is only called when the user taps "Start speaking".
 */
export function useAudioPermission() {
  const [permission, setPermission] = useState<MicPermission>("unknown");

  useEffect(() => {
    if (!isRealtimeAudioSupported()) {
      setPermission("unsupported");
      return;
    }
    // Best-effort: read existing permission state without prompting.
    if (typeof navigator !== "undefined" && navigator.permissions?.query) {
      navigator.permissions
        .query({ name: "microphone" as PermissionName })
        .then((status: PermissionStatus) => {
          setPermission(status.state as MicPermission);
          status.onchange = () =>
            setPermission(status.state as MicPermission);
        })
        .catch(() => setPermission("prompt"));
    } else {
      setPermission("prompt");
    }
  }, []);

  /** Prompts for the microphone and returns the live MediaStream. */
  const requestMicrophone = useCallback(async (): Promise<MediaStream> => {
    if (!isRealtimeAudioSupported()) {
      setPermission("unsupported");
      throw new AppError("UNSUPPORTED_BROWSER");
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });
      setPermission("granted");
      return stream;
    } catch (err) {
      setPermission("denied");
      throw err;
    }
  }, []);

  return { permission, requestMicrophone };
}
