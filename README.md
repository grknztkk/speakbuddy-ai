# SpeakBuddy AI 🗣️

**Your AI English speaking coach.** Practice English by _talking_, not memorizing.

SpeakBuddy AI is a mobile-first web app that opens a **real-time voice
conversation** with **Mia**, a friendly AI English coach powered by the
**Gemini Live API**. Pick your level, tap one button, allow the microphone, and
start speaking. Mia greets you first, asks lots of questions, keeps you talking,
and gently corrects you along the way.

---

## ✨ Features

- 🎙️ **Real-time audio-to-audio** conversation (you speak, Mia speaks back) via
  Gemini Live native audio.
- 🧑‍🏫 **Mia, a level-aware coach** — adapts vocabulary, grammar, speed and topics
  to your CEFR level (A1–C1).
- 🇬🇧 **English immersion** — if you slip into Turkish (or any other language),
  Mia nudges you back to English in a friendly way.
- 📝 **Live captions** for both you and Mia (input + output transcription).
- 📊 **End-of-session feedback** — wins, 3 corrections, 3 better phrases and 5
  useful words.
- 🔒 **Secure by design** — your API key never reaches the browser. The client
  uses short-lived **ephemeral tokens**.
- 📱 **Mobile-first**, premium UI with a phone-style layout on desktop.

---

## 🧱 Tech stack

- **Next.js** (App Router) + **React** + **TypeScript** (strict)
- **Tailwind CSS**
- **@google/genai** SDK — Gemini Live API (realtime) + text feedback
- **Web Audio API** + **AudioWorklet** for mic capture and playback
- No database, no auth, no payments — pure MVP.

---

## 🚀 Run it locally

### 1. Prerequisites

- **Node.js 18.18+** (Node 20 LTS recommended)

### 2. Get a Gemini API key

1. Go to **<https://aistudio.google.com/apikey>**.
2. Sign in and click **Create API key**.
3. Copy the key.

### 3. Configure your environment

Copy the example env file and paste your key:

```bash
# macOS / Linux
cp .env.example .env.local

# Windows PowerShell
Copy-Item .env.example .env.local
```

Then open `.env.local` and set:

```env
GEMINI_API_KEY=your_key_here
GEMINI_LIVE_MODEL=gemini-3.1-flash-live-preview
GEMINI_TEXT_MODEL=gemini-3.1-flash-preview
```

> Only `GEMINI_API_KEY` is required. The model variables already have sensible
> defaults.

### 4. Install and run

```bash
npm install
npm run dev
```

Open **<http://localhost:3000>** on your phone or desktop. Use **Chrome** or
**Safari** for the best real-time audio support, and **headphones** to avoid
echo.

### Scripts

| Script              | What it does                          |
| ------------------- | ------------------------------------- |
| `npm run dev`       | Start the dev server                  |
| `npm run build`     | Production build                      |
| `npm run start`     | Run the production build              |
| `npm run lint`      | Lint with ESLint                      |
| `npm run typecheck` | Type-check with `tsc --noEmit`        |

---

## 🔁 How the realtime flow works

```
Browser                          Your Next.js server                 Google
─────────                        ───────────────────                 ──────
1. POST /api/gemini/session ───► creates ephemeral token using
                                 GEMINI_API_KEY (server-only)  ────► authTokens.create()
2.  ◄── { token, model } ─────── returns short-lived token
3. ai.live.connect(token) ─────────────────────────────────────────► Gemini Live (WebSocket)
4. mic → 16kHz PCM chunks ─────────────────────────────────────────► (audio in)
5. Mia's 24kHz PCM audio   ◄───────────────────────────────────────  (audio out) + captions
6. On end: POST /api/gemini/feedback ─► text model ────────────────► generateContent()
```

- **`/api/gemini/session`** mints a single-use ephemeral token with the full
  session config (Mia's level prompt, voice, transcription) **baked in**. The
  browser opens the Live API WebSocket **directly** with it, connecting with
  only a minimal config — so audio is low-latency, never proxied through us, and
  the prompt/voice are enforced server-side. (Baking the full config is also
  required: a token locked only to the model fails with a 1011 error once
  realtime audio starts.)
- **Microphone audio** is captured with an `AudioWorklet`, converted to the
  Gemini-required format (16-bit PCM, 16 kHz, mono) and streamed.
- **Mia's audio** (24 kHz PCM) is played back gap-free and supports **barge-in**
  (interrupt Mia by speaking).
- **Captions** come from Gemini's input/output transcription and also feed the
  feedback summary.

---

## 🤖 Changing the Gemini model

Set these in `.env.local` (no code changes needed):

```env
# Realtime voice model (audio-to-audio)
GEMINI_LIVE_MODEL=gemini-3.1-flash-live-preview

# Text model for the feedback summary
GEMINI_TEXT_MODEL=gemini-3.1-flash-preview
```

If your key/region doesn't have access to the default Live model, try a
fallback:

- `gemini-2.5-flash-native-audio-preview-09-2025`
- `gemini-live-2.5-flash-preview`

See the official model list: <https://ai.google.dev/gemini-api/docs/models>.

---

## ⚠️ Known limitations

- **Live API models are preview** and may change names or availability. If
  connection fails, swap `GEMINI_LIVE_MODEL` for a fallback above.
- **Ephemeral tokens** require API access in your region. If `authTokens.create`
  is unavailable, the session route will return an error — see the
  `Deployment > Without ephemeral tokens` note below.
- **iOS Safari** requires a user gesture before audio can play; the app only
  starts audio after you tap **Start speaking**, which satisfies this.
- **Echo**: without headphones, your mic may pick up Mia's voice. We enable echo
  cancellation, but headphones are recommended.
- **No persistence**: transcripts and feedback are not saved (MVP, no database).

---

## ☁️ Deployment notes

### Vercel (recommended)

1. Push this repo to GitHub.
2. Import it in **Vercel**.
3. Add `GEMINI_API_KEY` (and optionally the model vars) as **Environment
   Variables**.
4. Deploy. The API routes run on Node.js serverless functions; the realtime
   WebSocket runs **browser → Gemini** directly, so no special server is needed.

### Node server

```bash
npm run build
npm run start
```

Serve behind HTTPS (microphone access requires a secure context — `localhost`
is treated as secure for development).

### Without ephemeral tokens

This app keeps the key safe via ephemeral tokens, so a custom WebSocket proxy is
**not** required. If you ever need to support an environment without ephemeral
tokens, you would add a Node WebSocket proxy that forwards audio between the
client and Gemini using the server-side key. That trades latency for
compatibility and is intentionally out of scope for this MVP.

---

## 🔐 Security note

- **Never expose `GEMINI_API_KEY` to the client.** It is only read in server-side
  route handlers (`app/api/gemini/*`).
- The browser only ever receives **short-lived, single-use ephemeral tokens**.
- `.env.local` is git-ignored. Don't commit real keys.

---

## 🗂️ Project structure

```
app/
  api/gemini/session/route.ts   # mints ephemeral tokens (key stays server-side)
  api/gemini/feedback/route.ts  # structured end-of-session feedback
  layout.tsx  page.tsx  globals.css
components/
  LevelSelector.tsx  VoiceCoach.tsx  AvatarOrb.tsx
  StatusPill.tsx  ControlBar.tsx  FeedbackCard.tsx  MobileShell.tsx
hooks/
  useGeminiLive.ts        # orchestrates a full session
  useAudioPermission.ts   # microphone permission + stream
lib/
  gemini-live.ts  # client controller for the Live API session
  prompts.ts      # buildCoachPrompt(level) — Mia's persona
  audio.ts        # PCM conversion, mic capture, gap-free playback
  types.ts  utils.ts
public/
  worklets/pcm-recorder.js    # AudioWorklet mic processor
```

---

Made with 💚 for people who want to _speak_ English with confidence.
