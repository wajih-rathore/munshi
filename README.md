# Munshi

<img src="docs/screenshots/bank-home-phone.png" width="230" align="right" hspace="28" alt="Sahulat Bank home screen with a Talk to your bank button, balance, and people to pay: Akif, Wajih, Ali Aan, Sagar">

**A banking companion for blind, low-vision and elderly people, and anyone who can't read a screen.** Talk to your bank in Urdu or English, point your camera at a bill, and approve with your fingerprint.

[**Live app**](https://askmunshi.vercel.app) · [**Demo video**](https://youtu.be/xKc9KiSpgVA) · [**Pitch deck (PDF)**](docs/pitch/deck/Munshi-pitch-deck.pdf) · [**Deck (Canva)**](https://www.canva.com/d/YwYBfEra2n_zN2F) · Track 3: FinTech & Financial Inclusion, Capital Youth Expo 2026 · Team Noctis, FAST University, Islamabad

Munshi lives inside a bank's app as a "Talk to your bank" button (shown here in a demo bank, Sahulat Bank). It is for blind and low-vision people, people who can't read, elderly customers, and the families who look after them.

### At a glance

**Just say it:** "Send five thousand to Ali Aan." Munshi reads it back before anything moves.

**Point and pay:** the camera reads paper bills, rupee notes and QR codes aloud.

**Protection built in:** your fingerprint approves every payment; a large payment to someone new, scam phrases, or paying during a phone call raise the risk, Munshi pauses and asks, and high-risk payments wait for a family member.

**Private by design:** in Private mode, names and amounts go only into your earphones.

### For judges: Munshi in 30 seconds

**Problem:** 58.3% of surveyed blind Pakistanis were denied digital banking at first request, and only 17.5% can use an ATM unaided.

**Solution:** a voice and camera companion inside a bank's app: speak in Urdu or English, scan bills, approve by fingerprint.

**Proof it works:** [live app](https://askmunshi.vercel.app); 1136 unit tests, 21 end-to-end tests; 14 real-phone scenarios in [TESTING.md](TESTING.md).

**Why it's different:** voice proposes, fingerprint decides (passkey signs each payee and amount); a scam pause when the risk is high (new payee, big amount, scam phrases, a call); Urdu throughout.

**Viability:** banks are the customer; SBP circulars require accessible authentication; we have applied to the SBP Regulatory Sandbox (cohort 2).

<br clear="right">

## The problem

- **Banking apps assume you can read the screen.** 27.3% of adults in Pakistan have an account (11.9% of women). 37% of people aged 10+ can't read, 4.3 million have difficulty seeing, and 13.5 million are 60 or older (groups overlap). Sources: World Bank Findex 2025, Pakistan Economic Survey 2025-26, Census 2023 (PBS).
- **Blind customers are shut out.** In a survey of 120 blind and low-vision people in Pakistan, 58.3% were denied digital banking at their first request and 53.3% were blocked by CAPTCHA/OTP logins. Source: Dr Muhammad Shabbir, "Banking on Rights" (SSRN 6645999).
- **Help means giving up your privacy.** Only 17.5% of those respondents can use an ATM without help. Relying on a helper exposes balances and salary dates, and one helper used that to make himself a regular go-between for withdrawals (same survey).

## What it does

Full list, with what is live and what is still being tested: [FEATURES.md](FEATURES.md).

**Just say it**
- Hold anywhere on the screen and speak: "What's my balance?", "Send five thousand to Ali Aan." It asks instead of guessing.
- Urdu and Roman Urdu are understood, and every screen can show Urdu script (the Urdu wording still needs a native speaker's review).
- Before money moves it reads back the amount, the name and the last four digits of the account. If speech fails, you count out rupee notes by tapping.

**Point and pay**
- Point the camera at an electricity or gas bill (English or Urdu). Munshi guides you, reads the company, amount and due date, and one tap pays it.
- It recognises rupee notes and scans Raast and shop QR codes, checking the account holder's name with the bank.

**Protection built in**
- Your voice can't move money. Every payment needs a fingerprint signed for that exact person and amount.
- Scam pause: a large payment to someone new, scam phrases, or paying during a phone call raise the risk; Munshi pauses and asks, and high-risk payments wait for a family member. Scam X-ray explains a suspicious message.
- Family Guard: a trusted relative approves or blocks risky transfers on their own phone. Nothing is approved automatically.

**Private by design**
- In Private mode, names and amounts are spoken only into your earphones and never shown on screen.
- The bank gets structured payment fields only, never your voice. No audio or transcripts are stored.

## How a payment is approved

Voice proposes, the fingerprint decides. When you ask to pay, Munshi reads the payment back, then you hold your thumb on the screen and use the phone's fingerprint lock. That passkey (WebAuthn) signs the exact payee and amount. If anyone changes the amount, swaps the payee or replays an old approval, the bank rejects it.

## Architecture

```mermaid
flowchart LR
  UI["Phone UI: Munshi screens, speech, camera"] --> STT["/api/stt"]
  UI --> INT["/api/intent: Groq LLM, mock fallback"]
  UI --> VIS["/api/vision: bills and notes"]
  UI --> QR["/api/qr/resolve"]
  INT --> PREP["/api/payments/prepare"]
  VIS --> PREP
  QR --> PREP
  PREP --> SIGN["Passkey signature on the device, WebAuthn"]
  SIGN --> CONF["/api/payments/confirm: verifies signature for that payee and amount"]
  PREP --> GUARD["/api/guard/*: Family Guard"]
  GUARD --> CONF
  CONF --> ADAPT["BankAdapter"]
  QR --> ADAPT
  ADAPT --> BANK["Simulated Sahulat Bank"]
  ADAPT -.-> LIC["Licensed bank, later"]
  UI --> TTS["/api/tts: Uplift for Urdu, Edge for English"]
  PREP --> REDIS[("Upstash Redis store")]
  CONF --> REDIS
  GUARD --> REDIS
```

The phone turns speech, camera frames and QR codes into a payment proposal. Nothing moves until the device's passkey signs that exact payee and amount, and `/api/payments/confirm` checks the signature. Family Guard can hold a risky payment for a relative. The bank is reached only through `BankAdapter`, so a licensed bank replaces the simulated one without changes elsewhere.

## Try it

Open https://askmunshi.vercel.app on any smartphone (Android with Chrome works best) and sign in with the phone's fingerprint. Munshi opens from the "Talk to your bank" button (it lives at `/verbi`; add `?dev=1` to type instead of speaking). Step-by-step test scripts: [TESTING.md](TESTING.md).

1. **Balance and pay.** Hold the screen and say "What's my balance?", then "Send five thousand to Ali Aan." Check the read-back, hold your thumb, use your fingerprint. Other payees: Akif Jawad, Wajih Rathore, Sagar Mehmood.
2. **Point and pay.** Choose Pay bill and point the camera at a printed bill from [`public/demo/bills`](public/demo/bills), or Scan for the printed test QR codes in [`public/demo/qr`](public/demo/qr). Test codes only, no real money moves.
3. **Scam pause and Family Guard.** On a second phone open `/guardian` (the guardian is Wajih) and turn on alerts. On the first, tick "On a call" with `?dev=1` and say "send fifty thousand to Bilal Ahmed". Munshi pauses; the guardian can block it.
4. **Presenter view.** `/console` shows what a bystander sees, what the user hears, what the bank received, and live attacks. Its Reset button restores the demo.

## What's real, what's simulated

- **Real:** passkeys, camera, QR decoding, on-device OCR, speech, AI models, and guardian alerts.
- **Simulated:** the bank (Sahulat Bank), its balance and payees. Bill payments and Raast transfers use the shapes of real Pakistani payment APIs but go to the simulated bank. The guardian-decision and demo-reset routes are unauthenticated because this is a demo.

## Why a simulated bank, and the SBP Regulatory Sandbox

Munshi never listens to calls. Inside a bank's native app, the phone's call state (Android TelephonyCallback, iPhone CallKit CXCallObserver) says only whether a call is active; in this web prototype that signal is simulated.

- Real customer accounts and payment rails are open only to licensed banks and payment providers, and rightly so. A student team should not, and cannot, touch real customers' money or data.
- Munshi is built to plug in. It talks to the bank only through one interface, `BankAdapter` ([src/server/bank/adapter.ts](src/server/bank/adapter.ts)).
- The demo bank (Sahulat Bank) uses the shapes of real Pakistani payment APIs (Raast transfers, bill payments). A licensed partner connects by implementing one adapter, not by rebuilding Munshi.
- The route to such a partner and to real customers is the State Bank of Pakistan's Regulatory Sandbox. We have applied to cohort 2 (deadline 30 Nov 2026).
- Its first theme, AI in Financial Services, names "AI agents that initiate and execute payments within an explicit customer mandate" ([SBP Cohort 2 Themes Brief](https://www.sbp.org.pk/assets/document/RSB_2_-_Themes_Brief.pdf)). Munshi does exactly that: the voice AI proposes, and every payment needs the customer's fingerprint-signed mandate for that exact payee and amount.
- SBP's evaluation also scores consumer utility, including accessibility "with focus to the disadvantaged groups" ([Guidelines](https://www.sbp.org.pk/assets/document/RegulatorySandboxGuidlines.pdf), [FAQs](https://www.sbp.org.pk/assets/document/RSB-FAQs.pdf), [cohort 2 press release](https://www.sbp.org.pk/assets/documents/press-release/PR-02-Oct-2026.pdf)).
- SBP already requires accessible banking for blind customers: CPD Circular 6 of 2014 and BC&CPD Circular 5 of 2021 (Annexure-E).

## How Munshi meets the judging criteria

| Criterion | Evidence |
|---|---|
| **Innovation & Creativity** | Voice and camera banking inside the bank's own app, in Urdu and English. A risk-based scam pause (new payee, big amount, scam phrases, an active call), [Family Guard](FEATURES.md) approvals from a relative's phone, and Private mode (names and amounts only in earphones). Payment notes that try to give orders are read out, never obeyed. |
| **Technical Execution & Functionality** | [Live app](https://askmunshi.vercel.app). 1136 unit tests (Vitest, 45 files) and 21 end-to-end browser tests (Playwright, `e2e/`). Passkey (WebAuthn) signing per payee and amount. AI via Groq with a mock fallback when no key is set. On-device OCR and vision (Tesseract.js, OpenCV.js). Real-phone checks: [TESTING.md](TESTING.md). |
| **Real-World Impact & Viability** | [The problem numbers](#the-problem): 4.3 million Pakistanis have difficulty seeing, and 58.3% of surveyed blind people were denied digital banking. Banks are the customers: Munshi plugs into a bank's app through one adapter. Backed by SBP's accessibility circulars and the SBP Regulatory Sandbox application (cohort 2). Runs on any smartphone, nothing to install. |
| **Presentation, UI/UX & Pitch Clarity** | [Demo video](https://youtu.be/xKc9KiSpgVA) (1:41, under the 2-minute limit) and [pitch deck (PDF)](docs/pitch/deck/Munshi-pitch-deck.pdf). Every screen speaks itself and works by touch, hold and voice. Accessible design: [docs/DESIGN.md](docs/DESIGN.md). |

## Tech stack

| Layer | What we used |
|---|---|
| App | Next.js, React, TypeScript, Tailwind CSS, Motion |
| Speech and AI | Groq (Whisper, gpt-oss, Qwen, Prompt Guard), Zod-validated output; Uplift AI and Edge read-aloud voices for speech |
| Camera | OpenCV.js, jscanify, Tesseract.js (on-device OCR), BarcodeDetector with jsQR fallback |
| Security | WebAuthn passkeys via SimpleWebAuthn |
| State and hosting | Upstash Redis, Vercel |
| Tests | Vitest, Playwright |

## Run locally

Needs Node 24 and pnpm (the version is pinned in `package.json`).

```bash
pnpm install
pnpm dev                 # http://localhost:3000 (/bank is the host bank app, /verbi is Munshi)
```

No keys are needed. Without `GROQ_API_KEY` the server uses a mock AI provider. Put real keys in `.env.local` (gitignored); see `.env.example`. To have Munshi speak Urdu on every device, set `TTS_PROVIDER=uplift`, `UPLIFT_API_KEY` and `UPLIFT_VOICE_ID`; without them it uses the device's own Urdu voice. `TTS_DAILY_LIMIT` (default 300) caps provider calls per day; over it the device voice is used. English lines are spoken with a Microsoft Edge neural voice by default, with no key (`TTS_PROVIDER_EN=off` turns it off; see [docs/10-working-on-munshi.md](docs/10-working-on-munshi.md)).

The code paths still say `verbi` (folders, the `/verbi` route, storage keys): that was the project's earlier name.

```bash
pnpm lint && pnpm typecheck && pnpm test   # what CI runs
pnpm build && pnpm start -p 3000 &         # or let playwright.config.ts start it
PW_CHROMIUM_PATH=/usr/bin/chromium pnpm e2e
```

Contributors: read [docs/10-working-on-munshi.md](docs/10-working-on-munshi.md) first. Design and architecture notes are in [docs/](docs/). Found a bug? [Open an issue](https://github.com/wajih-rathore/munshi/issues/new/choose).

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

## AI assistance disclosure

Built with AI coding assistance (Claude Code). It was used to write and review code, tests and docs throughout the project, and the team directed and checked the work. The AI models the product calls at runtime are listed in the table above.

## Built during the hackathon

Munshi was designed and built by the team between 16 and 28 November 2026 for Capital Youth Expo 2026. No part of it existed before the hackathon window. All third-party code, services and assets are listed above.

The problem research rests on Dr Muhammad Shabbir's survey "Banking on Rights" (SSRN 6645999). Thank you.

## Submission checklist (Capital Youth Expo 2026 rulebook)

- ✅ Public repo with a clear README (this file).
- ✅ Live deployment: https://askmunshi.vercel.app
- ✅ Video walkthrough under 2 minutes (1:41): https://youtu.be/xKc9KiSpgVA
- ✅ Slide deck PDF: [docs/pitch/deck/Munshi-pitch-deck.pdf](docs/pitch/deck/Munshi-pitch-deck.pdf); Canva deck: https://www.canva.com/d/YwYBfEra2n_zN2F
- ✅ AI coding assistants and all third-party APIs and libraries disclosed: [AI assistance](#ai-assistance-disclosure), [third-party list](#third-party-apis-libraries-and-assets-disclosure)
- ✅ Core logic built in the 16-28 Nov 2026 window (first commit: 2026-11-27, see [Built during the hackathon](#built-during-the-hackathon))

## Team

Team Noctis, FAST University, Islamabad: Akif Jawad, Wajih Rathore, Ali Aan Khowaja, Sagar Mehmood.
