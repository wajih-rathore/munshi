# Deploy (Vercel)

## Project
- Vercel project: `verbi`, team `wajih's projects` (hobby), Framework Next.js, pnpm (from `pnpm-lock.yaml`).
- Dashboard: https://vercel.com/wajihs-projects-109cd685/verbi
- Production URL: https://askmunshi.vercel.app. The old alias https://verbi-brown.vercel.app still works.
- GitHub repo: `wajih-rathore/munshi`.
- HTTPS is served on `*.vercel.app` by default, which mic, camera and passkeys need.
- No `vercel.json`: the defaults are enough.

## Git connection and deploys
- Target: every PR gets a preview deployment, `main` deploys to production. This needs the Vercel GitHub App on `wajih-rathore/munshi`.
- Status: **not connected yet.** The Vercel GitHub App is still not installed on the repo.
- Until then, deploys are manual: from a checkout of `origin/main`, run `npx vercel@latest deploy --prod` (production) or `npx vercel@latest deploy` (preview).

## Manual steps left
1. Install the Vercel GitHub App on the repo: https://github.com/apps/vercel/installations/new, pick `wajih-rathore`, "Only select repositories", `munshi`. Then run `npx vercel@latest git connect https://github.com/wajih-rathore/munshi` in a linked checkout (or Project Settings, Git, Connect in the dashboard).
2. Enable 2FA on the Vercel account: https://vercel.com/account/settings/authentication?setup=authenticator

## Environment variables (names only)
| Name | Production | Preview | Development | Note |
|---|---|---|---|---|
| `STORE` | `upstash` | `upstash` | unset | Falls back to `memory` when unset |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` (and others) | set | set | | Injected by the Upstash integration |
| `RP_ID`, `RP_ORIGIN` | unset | unset | unset | The app falls back to the request host |
| `GROQ_API_KEY` | set | set | set | Sensitive variable: `vercel env pull` cannot read its value |

Replace a variable non-interactively with `--force`, piping the value from stdin (never pasted in chat or committed). `vercel env rm` needs interactive approval, so don't use it in scripts:
```bash
vercel env add GROQ_API_KEY production --force   # value from stdin
vercel deploy --prod                             # env changes apply to new deployments only
```

## Upstash Redis
Status: **provisioned** through the Vercel integration (resource name `verbi-redis`). It injects `KV_REST_API_URL`, `KV_REST_API_TOKEN` and related variables, and `STORE=upstash` is set for Production and Preview.

Note: with `STORE=memory`, state is per serverless instance and is not shared between requests on different instances.
