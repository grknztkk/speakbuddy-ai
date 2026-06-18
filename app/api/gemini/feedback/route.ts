import { NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";
import { buildFeedbackPrompt } from "@/lib/prompts";
import type { EnglishLevel, TranscriptEntry } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DEFAULT_TEXT_MODEL = "gemini-3.1-flash-preview";

// Structured-output schema so the model returns clean, typed JSON.
const FEEDBACK_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    summary: { type: Type.STRING },
    wins: { type: Type.ARRAY, items: { type: Type.STRING } },
    mistakes: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          original: { type: Type.STRING },
          better: { type: Type.STRING },
          explanation: { type: Type.STRING },
        },
        required: ["original", "better", "explanation"],
      },
    },
    betterPhrases: { type: Type.ARRAY, items: { type: Type.STRING } },
    vocabulary: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          word: { type: Type.STRING },
          meaning: { type: Type.STRING },
          example: { type: Type.STRING },
        },
        required: ["word", "meaning", "example"],
      },
    },
  },
  required: ["summary", "wins", "mistakes", "betterPhrases", "vocabulary"],
};

interface FeedbackRequestBody {
  level: EnglishLevel;
  transcript: TranscriptEntry[];
}

/**
 * POST /api/gemini/feedback
 * Body: { level, transcript: [{ role, text }] }
 *
 * Sends the conversation transcript to a text model and returns structured
 * feedback. Only called by the client when a transcript actually exists.
 */
export async function POST(req: Request) {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_TEXT_MODEL || DEFAULT_TEXT_MODEL;

  if (!apiKey) {
    return NextResponse.json({ error: "MISSING_KEY" }, { status: 500 });
  }

  let body: FeedbackRequestBody;
  try {
    body = (await req.json()) as FeedbackRequestBody;
  } catch {
    return NextResponse.json({ error: "BAD_REQUEST" }, { status: 400 });
  }

  const transcript = Array.isArray(body.transcript) ? body.transcript : [];
  const userTurns = transcript.filter((t) => t.role === "user" && t.text.trim());
  if (userTurns.length === 0) {
    return NextResponse.json({ error: "NO_TRANSCRIPT" }, { status: 400 });
  }

  const rendered = transcript
    .filter((t) => t.text.trim())
    .map((t) => `${t.role === "mia" ? "Mia" : "Student"}: ${t.text.trim()}`)
    .join("\n");

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model,
      contents: buildFeedbackPrompt(body.level ?? "B1", rendered),
      config: {
        responseMimeType: "application/json",
        responseSchema: FEEDBACK_SCHEMA,
        temperature: 0.4,
      },
    });

    const text = response.text;
    if (!text) {
      return NextResponse.json({ error: "FEEDBACK_FAILED" }, { status: 502 });
    }

    // The schema guarantees JSON; parse and pass straight through.
    return NextResponse.json(JSON.parse(text));
  } catch (err) {
    console.error("[feedback] Failed to generate feedback:", err);
    return NextResponse.json({ error: "FEEDBACK_FAILED" }, { status: 502 });
  }
}
