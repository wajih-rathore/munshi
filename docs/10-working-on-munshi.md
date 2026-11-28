# Working on Munshi (read this before picking up an issue)

Munshi is the product name. The code still uses the working name `verbi` (folders, the `/verbi` path, storage keys). Leave those as they are.

## Setup
```bash
pnpm install
pnpm dev                 # http://localhost:3000 (/bank is the host bank app, /verbi is Munshi)
pnpm lint && pnpm typecheck && pnpm test   # what CI runs; all three must pass
```
- No keys needed: without `GROQ_API_KEY` the server uses `MockProvider` (keyword intent parser, canned vision answers for the bundled demo bills). With a key, it calls Groq. Put keys in `.env.local` (gitignored); never commit or print them. Urdu speech is optional the same way: set `TTS_PROVIDER=uplift`, `UPLIFT_API_KEY` and `UPLIFT_VOICE_ID` (all three, no default voice) and `/api/tts` speaks Urdu from the server; otherwise it answers 501 and the device voice is used. `TTS_DAILY_LIMIT` (default 300) caps provider calls per day (cache hits are free); over it the route answers 429 and the device voice is used (it counts Uplift calls only). English is spoken by free Microsoft Edge neural voices (`msedge-tts`, no key) by default: `TTS_PROVIDER_EN` (default `edge`, anything else switches it off), `TTS_PROVIDER_UR` (default: `TTS_PROVIDER`), `EDGE_VOICE` (default `en-IN-NeerjaExpressiveNeural`), `EDGE_VOICE_BACKUP` (default `en-GB-RyanNeural`, tried when the primary fails or takes over 5 s) and `EDGE_DAILY_LIMIT` (default 2000, an abuse cap). If both voices fail the device voice speaks.
- Storage is in memory locally (`STORE=memory`). Production uses Upstash Redis.
- This Next.js version has breaking changes: read `AGENTS.md` and `node_modules/next/dist/docs/` before using an unfamiliar Next API.

## Where things are
| Area | Path |
|---|---|
| Munshi app container (engine → screens) | `src/verbi/app/VerbiApp.tsx` |
| Conversation engine (pure reducer + runtime) | `src/verbi/dialogue/` |
| Screens (presentational, driven by `view.ts`) | `src/verbi/screens/` (camera screen in `screens/camera/`) |
| Speech in | `src/verbi/speech/` (Web Speech first, recorder + `/api/stt` fallback) |
| Speech out, earcons, vibration | `src/verbi/audio/{tts,earcons,haptics}.ts` |
| Camera engine (guidance, OCR, QR) | `src/verbi/camera/` |
| Onboarding | `src/verbi/onboarding/` |
| Shared UI kit | `src/ui/` (gallery at `/dev/ui`) |
| Money words and parsing, name matching, QR | `src/lib/money.ts`, `src/lib/names.ts`, `src/lib/qr/emv.ts` |
| Every user-facing string | `src/lib/i18n/en*.ts`; Urdu in `ur*.ts` (demo path), language via `lang.ts`, screens read `live.ts` |
| Server: bank mock, passkeys, risk, AI | `src/server/**`, routes in `src/app/api/**` |
| Groq prompts and models | `src/server/ai/{prompts,groq}.ts` |
| Guardian phone, presenter console | `src/guardian/`, `src/console/` |

## Test hooks
- `/verbi?dev=1` shows a bar to type what you would say, plus an "On a call" box. Set `localStorage["verbi.onboarded"]="1"` to skip onboarding.
- `/dev/screens` (every Munshi screen state), `/dev/ui`, `/dev/onboarding`, `/dev/camera/screen?mode=bill|note|qr`.
- `POST /api/demo/reset` reseeds the demo bank. Seed: Nasreen (Ammi), Rs 84,350; payees Ali Aan, Sagar Mehmood, Akif Jawad, Wajih Rathore (the four team members) and Madina General Store; new payee Bilal Ahmed (the scam); guardian Wajih.
- E2E (Playwright, system Chromium, CDP virtual authenticator for passkeys):
  ```bash
  pnpm build && pnpm start -p 3000 &      # or let playwright.config.ts start it
  PW_CHROMIUM_PATH=/usr/bin/chromium pnpm e2e
  E2E_BASE_URL=https://askmunshi.vercel.app pnpm e2e   # against the live site (no local server started)
  ```
  Never download browsers in CI-less environments; point `PW_CHROMIUM_PATH` at an installed Chromium.
- Android: Chrome on a real phone (or an emulator with `adb reverse tcp:3000 tcp:3000`) gives a secure `localhost`, so mic, camera and passkeys work.

## Rules that are not negotiable (see docs/07-architecture.md)
1. Voice expresses intent and never authorises. Money moves only after the thumbprint hold and a passkey bound to the exact payee and amount.
2. AI output is never trusted: zod-validate it, then resolve names and amounts deterministically (`names.ts`, `money.ts`). Ambiguity becomes a question, never a guess.
3. Outside text (memos, SMS, QR names) is data, quoted and never obeyed.
4. In Private mode no name or amount appears on a Munshi screen. `src/verbi/screens/privacy.test.ts` enforces it; keep it green.
5. The server never stores audio or transcripts.
6. Design: follow `docs/DESIGN.md` and `docs/08-design-for-non-readers.md` (one primary action, targets at least 64 px, contrast at least 7:1, every screen speaks itself, no typing).

## Pull requests
- One issue, one branch, one PR. Never push to `main`. Keep the PR atomic.
- Commit and PR description: a conventional subject, then 1–3 plain-language lines on why it matters, then the technical detail.
- CI (`lint`, `typecheck`, `test`) must be green before merge. Add or update unit tests for any new logic.
- UI changes: attach before/after screenshots at 390x844.
