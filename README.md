# Munshi

Banking for people that banking apps leave out.

Live: https://askmunshi.vercel.app

Track 3: FinTech & Financial Inclusion (Capital Youth Expo 2026 hackathon)

## What it is

Munshi is a voice and camera banking companion that lives inside a bank's app. It is for blind and low-vision people, people who can't read, and elderly parents. You talk to it and point your camera at a bill, a rupee note or a QR code. You approve a payment by holding your thumb on the screen, then using your phone's fingerprint. That approval is bound to the exact payee and amount. Family Guard lets a trusted relative approve or block risky transfers on their own phone. Munshi is private by design.

This is a hackathon prototype. Everything is real except the bank: passkeys, camera, QR decoding, AI and guardian alerts are real; the bank (Sahulat Bank) and its money are simulated.

See everything it can do: [FEATURES.md](FEATURES.md)

## Try it

- https://askmunshi.vercel.app/bank : start here. Sign in with your phone's fingerprint.
- https://askmunshi.vercel.app/verbi : Munshi itself. Add `?dev=1` to type instead of speaking.
- https://askmunshi.vercel.app/guardian : the family member's phone.
- https://askmunshi.vercel.app/console : presenter view. It shows what a bystander sees, what she hears, what the bank received, and live attacks.
- https://askmunshi.vercel.app/dev/screens : every screen state.

Reset the demo: the Reset button on /console.

## Found a bug?

Open an issue: https://github.com/wajih-rathore/munshi/issues/new/choose

Say what you did, what you expected, what happened, and your phone and browser.

## Run it locally

Needs Node 24 and pnpm (the version is pinned in `package.json`).

```bash
pnpm install
pnpm dev                 # http://localhost:3000 (/bank is the host bank app, /verbi is Munshi)
```

No keys are needed. Without `GROQ_API_KEY` the server uses a mock AI provider. Put real keys in `.env.local` (gitignored). See `.env.example`. To have Munshi speak Urdu on every device, set `TTS_PROVIDER=uplift`, `UPLIFT_API_KEY` and `UPLIFT_VOICE_ID`; without them it uses the device's own Urdu voice. `TTS_DAILY_LIMIT` (default 300) caps provider calls per day; over it the device voice is used. English lines are spoken with a natural Microsoft Edge neural voice by default, with no key (`TTS_PROVIDER_EN=off` turns it off; see docs/10-working-on-munshi.md).

The product is called Munshi. The code paths still say `verbi` (folders, the `/verbi` route, storage keys).

## Test it

```bash
pnpm lint && pnpm typecheck && pnpm test   # what CI runs
pnpm build && pnpm start -p 3000 &         # or let playwright.config.ts start it
PW_CHROMIUM_PATH=/usr/bin/chromium pnpm e2e
```

Contributors: read [docs/10-working-on-munshi.md](docs/10-working-on-munshi.md) first. Design and architecture notes are in [docs/](docs/).

## Third-party APIs, libraries and assets (disclosure)

| Name | Used for | Licence/terms |
|---|---|---|
| [Groq API](https://groq.com): `whisper-large-v3-turbo` | Speech to text | Service, terms at https://groq.com/terms-of-use |
| Groq API: `openai/gpt-oss-20b` | Understanding requests and scam explanations | Service, terms at https://groq.com/terms-of-use |
| Groq API: `qwen/qwen3.8-27b` | Reading bills and notes | Service, terms at https://groq.com/terms-of-use |
| Groq API: `meta-llama/llama-prompt-guard-2-86m` | Prompt-injection checks | Service, terms at https://groq.com/terms-of-use |
| [Uplift AI](https://upliftai.org) (Orator text to speech) | Speaking Urdu lines on devices that have no Urdu voice | Service, terms at https://upliftai.org |
| [msedge-tts](https://www.npmjs.com/package/msedge-tts) (Microsoft Edge read-aloud neural voices) | Speaking English lines in a natural voice | MIT package; the Microsoft service behind it is unofficial and unsupported, so it may change or stop, and the device voice then takes over |
| [Upstash Redis](https://upstash.com) (via the Vercel Marketplace) | State storage | Service, terms at https://upstash.com/trust/terms.pdf |
| [Vercel](https://vercel.com) | Hosting | Service, terms at https://vercel.com/legal/terms |
| [Next.js](https://nextjs.org) (`next`) | App framework | MIT |
| [React](https://react.dev) (`react`, `react-dom`) | UI | MIT |
| [Tailwind CSS](https://tailwindcss.com) (`tailwindcss`, `@tailwindcss/turbopack`) | Styling | MIT |
| [Motion](https://motion.dev) (`motion`) | Animation | MIT |
| [Zod](https://zod.dev) (`zod`) | Validating API requests and all AI output | MIT |
| [SimpleWebAuthn](https://simplewebauthn.dev) (`@simplewebauthn/server`, `@simplewebauthn/browser`) | Passkeys that sign the exact payee and amount | MIT |
| [Lucide](https://lucide.dev) (`lucide-react`) | Icons | ISC |
| [OpenCV.js](https://docs.opencv.org/4.12.0/) via `@techstark/opencv-js` | Document detection, sharpness check, flattening the photo. Not in `public/`: the bundler copies `opencv.js` from `node_modules` and serves it from our own origin | Apache-2.0 |
| [jscanify](https://github.com/puffinsoft/jscanify) (ported into `src/verbi/camera/guidance.ts`) | Finding the document's corners | MIT |
| [Tesseract.js](https://github.com/naptha/tesseract.js) (`tesseract.js`, `tesseract.js-core`) | On-device OCR | Apache-2.0 |
| `@tesseract.js-data/eng` (English `eng.traineddata`, `4.0.0_best_int`, self-hosted) | OCR language model | MIT (package); model from Tesseract tessdata, Apache-2.0 |
| `public/dev/ear/balance-en.wav` (dev test page only) | A sample spoken sentence for the `/dev/ear` earpiece test | Generated with Meta MMS-TTS, CC-BY-NC 4.0 (non-commercial; not used in the product) |
| [jsQR](https://github.com/cozmo/jsQR) (`jsqr`) | QR fallback where the browser has no QR reader | Apache-2.0 |
| [qrcode](https://github.com/soldair/node-qrcode) (dev dependency) | Generating the demo QR codes | MIT |
| [DiceBear](https://www.dicebear.com) Lorelei avatars by Lisa Wischofsky (`public/demo/faces`) | Faces of the demo people | CC0 1.0 |
| Atkinson Hyperlegible Next and Atkinson Hyperlegible Mono (Google Fonts via `next/font`) | Text | SIL OFL 1.1 |
| Lexend (Google Fonts via `next/font`) | Headings | SIL OFL 1.1 |
| Noto Nastaliq Urdu (Google Fonts via `next/font`) | Urdu text on Munshi screens | SIL OFL 1.1 |
| [Vitest](https://vitest.dev) (dev) | Unit tests | MIT |
| [Playwright](https://playwright.dev) (`@playwright/test`, dev) | End-to-end tests | Apache-2.0 |
| TypeScript, ESLint, `eslint-config-next`, `@types/*` (dev) | Type checking and linting | Apache-2.0 (TypeScript), MIT (ESLint) |
| Web Speech API (browser) | Speech recognition | Browser API |
| `speechSynthesis` (browser) | Speech output | Browser API |
| WebAuthn (browser) | Passkeys | Browser API |
| `BarcodeDetector` (browser) | Reading QR codes | Browser API |
| `getUserMedia` (browser) | Camera and microphone | Browser API |
| Web Audio (browser) | Sounds | Browser API |
| Vibration API (browser) | Vibration | Browser API |

## Privacy and security notes

- No audio or transcripts are stored.
- Urdu lines Munshi speaks (including balances and names in Private mode) are sent to the text-to-speech provider (Uplift AI) as text, and the generated audio is cached on the server. No audio of the user's voice is involved.
- English lines Munshi speaks (including names and amounts) are sent as text to Microsoft's Edge read-aloud service, and the generated audio is cached on the server for 30 days.
- The bank receives structured payment fields only.
- In Private mode, names and amounts are never shown on Munshi screens.
- The guardian-decision and demo-reset routes are unauthenticated because this is a demo.

Built with AI coding assistance (Claude Code).
