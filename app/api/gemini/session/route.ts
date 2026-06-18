import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { buildLiveConfig } from "@/lib/live-config";
import type { EnglishLevel } from "@/lib/types";

// Runs on the Node.js runtime so the API key stays server-side.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DEFAULT_LIVE_MODEL = "gemini-3.1-flash-live-preview";
const VALID_LEVELS: EnglishLevel[] = ["A1", "A2", "B1", "B2", "C1"];

/**
 * POST /api/gemini/session   body: { level }
 *
 * Mints a SHORT-LIVED ephemeral token the browser uses to open the Gemini
 * Live WebSocket directly. The real GEMINI_API_KEY never leaves the server.
 *
 * The full session config — including Mia's coaching prompt for the chosen
 * level, her voice, and transcription — is BAKED INTO the token here. The
 * browser then connects with only a minimal config, so the prompt/voice are
 * enforced server-side and can't be tampered with. (Baking the full config is
 * also required: a token locked only to the model fails with a 1011 error once
 * realtime audio starts.)
 *
 * The token is single-use, must start a new session within ~2 minutes, and
 * fully expires after ~30 minutes.
 */
export async function POST(req: Request) {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_LIVE_MODEL || DEFAULT_LIVE_MODEL;

  if (!apiKey) {
    return NextResponse.json({ error: "MISSING_KEY" }, { status: 500 });
  }

  // Read the requested level (defaults to B1 if missing/invalid).
  let level: EnglishLevel = "B1";
  try {
    const body = (await req.json()) as { level?: EnglishLevel };
    if (body.level && VALID_LEVELS.includes(body.level)) level = body.level;
  } catch {
    /* no body — use default */
  }

  try {
    // Ephemeral tokens are a v1alpha feature.
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { apiVersion: "v1alpha" },
    });

    const now = Date.now();
    const expireTime = new Date(now + 30 * 60 * 1000).toISOString();
    const newSessionExpireTime = new Date(now + 2 * 60 * 1000).toISOString();

    const token = await ai.authTokens.create({
      config: {
        uses: 1,
        expireTime,
        newSessionExpireTime,
        // Lock the token to this model AND bake the full live config.
        liveConnectConstraints: { model, config: buildLiveConfig(level) },
        httpOptions: { apiVersion: "v1alpha" },
      },
    });

    if (!token.name) {
      return NextResponse.json({ error: "TOKEN_FAILED" }, { status: 502 });
    }

    return NextResponse.json({
      token: token.name,
      model,
      expiresAt: expireTime,
    });
  } catch (err) {
    // Never leak raw provider errors to the client; log for the developer.
    console.error("[session] Failed to create ephemeral token:", err);
    return NextResponse.json({ error: "TOKEN_FAILED" }, { status: 502 });
  }
}
