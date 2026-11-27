# Verbi

Verbi (working name) is a banking companion that listens, sees and protects. People who can't see well, can't read, or are elderly talk to it ("send five thousand to Ali"), point the phone camera at a paper bill, a rupee note or a Raast QR code, and approve payments with a hold and their phone's passkey instead of a PIN. It warns about scams and can pause a risky payment until a family member approves it. This repo is a hackathon prototype: Verbi runs embedded in **Sahulat Bank**, a fictional bank with a simulated ledger. Only the settlement is simulated; voice, camera, QR decoding and passkeys are real.

Design and architecture notes are in [`docs/`](docs/); start with [`docs/07-architecture.md`](docs/07-architecture.md).

## Run locally

Requires Node 24 and pnpm (version pinned in `package.json`).

```bash
pnpm install
cp .env.example .env.local   # optional: works without any keys (mock AI)
pnpm dev                     # http://localhost:3000 -> /bank
```

| Script | What it does |
|---|---|
| `pnpm dev` / `build` / `start` | Next.js dev server, production build, production server |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | Generates Next route types, then `tsc --noEmit` |
| `pnpm test` | Unit tests (Vitest) |
| `pnpm e2e` | End-to-end tests (Playwright; starts the dev server, uses the Chromium already installed locally) |

Surfaces: `/bank` (host bank app), `/verbi` (Verbi), `/guardian` (Family Guard, second phone), `/console` (presenter console).

## Environment variables

All optional for local development. See [`.env.example`](.env.example); put real values in `.env.local`, which is gitignored.

| Variable | Purpose |
|---|---|
| `GROQ_API_KEY` | Groq API key. Unset = mock AI provider |
| `GROQ_STT_MODEL`, `GROQ_INTENT_MODEL`, `GROQ_VISION_MODEL`, `GROQ_GUARD_MODEL` | Override the Groq model per task |
| `STORE` | `memory` (default) or `upstash` |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Upstash Redis, when `STORE=upstash` |
| `RP_ID`, `RP_ORIGIN` | WebAuthn relying party ID and origin |

## Third-party APIs and libraries (disclosure)

| Name | Used for |
|---|---|
| [Next.js](https://nextjs.org) and React | App framework (pages and API routes) |
| [Tailwind CSS](https://tailwindcss.com) | Styling |
| [Motion](https://motion.dev) | Animation |
| [Zod](https://zod.dev) | Validating every API request and all AI output |
| [SimpleWebAuthn](https://simplewebauthn.dev) (`@simplewebauthn/server`, `@simplewebauthn/browser`) | Passkeys that sign the exact payee and amount |
| [Groq API](https://groq.com) (planned) | Speech-to-text fallback, intent understanding, bill and note reading, prompt-injection check |
| [Vitest](https://vitest.dev) | Unit tests |
| [Playwright](https://playwright.dev) | End-to-end tests |

Built with AI coding assistance (Claude Code).
