import type { PrepareBody, VerbiApi } from "@/verbi/client";

const MIN_LEFT_MS = 15_000;

/**
 * B3 rule (docs/DESIGN.md): the 60 s passkey challenge is never shown; if under 15 s remain when she signs, the
 * payment is prepared again silently and the fresh challenge is signed. A guardian-approved intent is never
 * re-prepared: that would ask the guardian again (its own window is longer).
 */
export function withFreshChallenge(api: VerbiApi, now = () => Date.now()): VerbiApi {
  let last: PrepareBody | undefined;
  return {
    ...api,
    prepare(body) {
      last = body;
      return api.prepare(body);
    },
    async confirm(prepared) {
      const { status, expiresAt } = prepared.paymentIntent;
      const stale = status === "pending" && Date.parse(expiresAt) - now() < MIN_LEFT_MS;
      return api.confirm(stale && last ? await api.prepare(last) : prepared);
    },
  };
}
