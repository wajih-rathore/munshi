# Deploy (Vercel)

## Project
- Vercel project: `verbi`, team `wajih's projects` (hobby), Framework Next.js, pnpm (from `pnpm-lock.yaml`).
- Dashboard: https://vercel.com/wajihs-projects-109cd685/verbi
- Production URL: https://verbi-brown.vercel.app (alias of the production deployment; `verbi-wajihs-projects-109cd685.vercel.app` also works).
- HTTPS is served on `*.vercel.app` by default, which mic, camera and passkeys need. Checked: `/` redirects to `/bank`, `/bank` returns 200.
- No `vercel.json`: the defaults are enough.

## Git connection and previews
- Target: every PR gets a preview deployment, `main` deploys to production. This needs the Vercel GitHub App on `wajih-rathore/verbi`.
- Status: **not connected yet.** `vercel git connect` failed because the app cannot see the private repo (repo search returns nothing). It needs a one-time browser step (below).
- Until then, deploy by hand from a clone: `npx vercel@latest deploy --prod` (production) or `npx vercel@latest deploy` (preview).

## Manual steps left
1. Install the Vercel GitHub App on the repo: https://github.com/apps/vercel/installations/new, pick `wajih-rathore`, "Only select repositories", `verbi`. Then run `npx vercel@latest git connect https://github.com/wajih-rathore/verbi` in a linked checkout (or Project Settings, Git, Connect in the dashboard).
2. Accept the Upstash marketplace terms: https://vercel.com/wajihs-projects-109cd685/~/integrations/accept-terms/upstash?source=cli . Then run `npx vercel@latest integration add upstash/upstash-kv --name verbi-redis -e production -e preview --no-env-pull`.
3. Enable 2FA on the Vercel account: https://vercel.com/account/settings/authentication?setup=authenticator

## Environment variables (names only)
| Name | Production | Preview | Note |
|---|---|---|---|
| `STORE` | `memory` | `memory` | Switch to `upstash` once Redis is connected |
| `RP_ID`, `RP_ORIGIN` | unset | unset | The app falls back to the request host |
| `GROQ_API_KEY` | unset | unset | Not set yet; the app uses `MockProvider` |

Add the Groq key later, with the value piped from stdin (never pasted in chat or committed):
```bash
vercel env add GROQ_API_KEY production   # type or pipe the value at the prompt
vercel env add GROQ_API_KEY preview
vercel deploy --prod                     # env changes apply to new deployments only
```

## Upstash Redis
Status: **not provisioned** (terms acceptance needs a browser, step 2 above). After install, check which variable names it injected with `vercel env ls`; the store expects `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`. If the integration uses other names (the Vercel KV style `KV_REST_API_URL` / `KV_REST_API_TOKEN`), map them in `src/server/store/upstash.ts` or re-add with `--prefix`. Then set `STORE=upstash`.

Note: with `STORE=memory`, state is per serverless instance and is not shared between requests on different instances.
