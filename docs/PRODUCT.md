# Product

<!-- impeccable:product-schema 1 -->

Sources: `docs/02-verbi-v2-concept.md`, `docs/06-app-structure.md`, `docs/07-architecture.md`, `docs/08-design-for-non-readers.md`, the team lead's brief (2026-11-27). Facts marked *(inferred)* were not confirmed by the team; correct them here.

## Platform

web

Installed PWA on **Android Chrome**, portrait phone (390×844 baseline), plus a **laptop console** driven onto a projector (designed at 1920×1080, checked at 1440×900). Impeccable treats mobile web as `web`; Android conventions still apply where the browser exposes them (system Back, 48 dp targets, edge-to-edge insets, TalkBack).

## Users

- **Primary: people for whom text is a barrier.** Blind and low-vision people (4.3M in Pakistan), people who can't read (37% of people aged 10+, 56% of rural women) and elderly parents (13.5M aged 60+). They bring cash habits, digits, colours, voices, faces and the thumbprint. Many have never used a banking app and hand their PIN to a stranger today.
- **Guardian:** a son or daughter ("Hamza") who watches over big transfers from their own phone and decides Block / Call / Allow.
- **Audience at the demo:** hackathon judges watching a projector; a judge plays the guardian on a second phone.

## Product Purpose

"Munshi" (formerly the working name "Verbi"; set in `src/config/app.ts`) is a voice-and-camera banking companion that **listens, sees and protects**. It lives inside a bank's app as a drop-in module; the demo bank is the fictional **Sahulat Bank**. Success: a blind or non-reading person checks a balance, pays a paper bill, identifies a note, pays a QR and survives a scam call without reading a word or handing anyone their PIN.

## Positioning

Voice expresses intent and never authorises. Money moves only after a **hold on a thumbprint, then a passkey bound to the exact payee and amount**, and a guardian can stop a scam in real time. Sensitive details are spoken, never shown. Banks license it because SBP circulars already oblige them to serve blind customers.

## Surfaces and modes

| Surface | Where | Mode | Constraint |
|---|---|---|---|
| **Sahulat Bank** host app (A1 home, A2 transactions, A3 sign-in) | Phone 1 | Operate | Must read as an ordinary bank app in one second; Munshi is launched from it |
| **Munshi** module (B1 onboarding … B10 helper) | Phone 1, full screen | Operate, **audio-first** | Every screen speaks itself; one primary action; no typing; names and amounts are speech only |
| **Family Guard** guardian (C1 alert, C2 home) | Phone 2 | Operate | One decision under time pressure: Block is the easiest action |
| **Presenter console** (D1–D4) | Laptop on a projector | Operate, **at projector scale** | Read from the back row; shows what a bystander sees, what she hears, what the bank received |

## Operating Context

- Phone held one-handed, often by an elderly or blind user, sometimes with earphones; noisy homes and shops; bright daylight and dim rooms.
- TalkBack may or may not be on. Touch-to-hear must not break it.
- Real inputs: paper electricity bills (LESCO), real rupee notes, Raast and merchant QR codes, real passkeys on the phone's screen lock.
- The demo is live on stage: a blindfolded teammate, a scam-call audio clip, two phones and a projector.

## Capabilities and Constraints

- Next.js 16 App Router, TypeScript strict, Tailwind v4, pnpm; Vercel deploy; polling, not WebSockets.
- English first; Urdu (`ur-PK` TTS voice exists on Android) comes later. Every user-facing string lives in `src/lib/i18n/en.ts`.
- Web Speech for TTS/STT, Web Audio for earcons (no audio files), `navigator.vibrate` for haptics (Android only).
- The settlement ledger is simulated (`MockBankAdapter`); everything else is real.
- Undecided: final product name; whether the guardian gets push notifications or polling only; Urdu timing.

## Brand Commitments

- **Sahulat Bank** is a fictional demo bank: no real bank names, logos or banknote photos.
- **Munshi is near-black**, with big touch targets and no flashing (architecture rule).
- **Never icon-only**, never colour alone, never typing in Munshi.
- Team lead's taste (binding): clean, minimal, modern, beautiful; not cluttered; not the generic AI look; extremely accessible and usable by people who can't read.

## Anti-references

- The AI-assistant cliché: a glowing orb or blob, purple/indigo gradients, glassmorphism, sparkle icons, "AI-powered" badges, robot avatars, confetti.
- The AI-default palettes: warm cream + serif display + terracotta; near-black + one neon accent with glowing edges.
- Cluttered bank apps: promo carousels, ten-tile grids of tiny icons, 12px grey text, red debits, PIN pads, OTP fields.
- Dashboards on the console: hero-metric strips ("99.9% secure"), thumbnail-sized panes, sparklines.
- Text-heavy onboarding, toasts that vanish, timers that rush, alarms that flash red.

## Evidence on Hand

- Seed data specified in `docs/07-architecture.md` (implementation pending in `src/server/bank/seed.ts`): Nasreen "Ammi" Akhtar, Rs 84,350; guardian Hamza; payees Ali Khan, Ali Raza, Bilal / MUHAMMAD BILAL TRADERS, grocery, LESCO; scam payee Bilal Ahmed.
- Synthetic LESCO bills (`~/scratch/verbi-spikes/camera-ocr/out/bills/`, to be copied to `public/demo/`).
- Demo faces: CC0 cartoon avatars of the fictional payees in `public/demo/faces/` (see its README); test Raast/merchant QR codes in `public/demo/qr/`. Never use photos of real people.

## Product Principles

1. **Voice first, screen second.** The screen is a witness of state, not a display of money.
2. **Touch to hear, hold to do.** Accidental touches never move money.
3. **Meaning without words.** One icon, one colour, one sound per action; digits, note colours and faces instead of text.
4. **One thing at a time.** One primary action, at most three choices visible, nothing that rushes.
5. **Trust you can see and hear.** The bank's mark, the guardian's face, the thumbprint signature, and a plain-language reason for every pause.

## Accessibility & Inclusion

- WCAG 2.2 AA everywhere; Munshi and console text 7:1 (AAA) or better.
- Munshi: text 28 px minimum, targets 64 px minimum, the whole screen is the talk target.
- Zoom is never disabled; layouts reflow at 200% text.
- `prefers-reduced-motion`, `prefers-contrast: more` and screen readers (TalkBack) are first-class.
- Sounds and vibrations carry every state that colour or motion carries.
