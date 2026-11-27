import {
  startAuthentication,
  startRegistration,
  type PublicKeyCredentialCreationOptionsJSON,
  type PublicKeyCredentialRequestOptionsJSON,
} from "@simplewebauthn/browser";
import { z } from "zod";
import { enDialogue as t } from "@/lib/i18n/en-dialogue";
import type { VerbiApi } from "./index";
import {
  BillInfoSchema,
  ConfirmResultSchema,
  EventSchema,
  GuardianDecisionSchema,
  IntentResultSchema,
  PayeeSchema,
  PaymentIntentSchema,
  PreparedSchema,
  QrInfoSchema,
  RedteamResultSchema,
  ScamVerdictSchema,
  SummarySchema,
  TxnSchema,
  VisionResultSchema,
} from "./schemas";

/** A non-2xx answer. `reason` is the server's plain-language explanation, when it sent one. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly reason?: string,
  ) {
    super(message);
  }
}

const POLL_MS = 700; // docs/07: clients poll events every 700 ms
const Verified = z.object({ verified: z.boolean() });
const Frozen = z.object({ frozen: z.boolean() });

const sleep = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal.aborted) return reject(signal.reason);
    const timer = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => (clearTimeout(timer), reject(signal.reason)), { once: true });
  });

export function createApi(baseUrl = "/api", fetchImpl: typeof fetch = (...a) => fetch(...a)): VerbiApi {
  async function call<T>(schema: z.ZodType<T>, path: string, body?: unknown): Promise<T> {
    // The header lets the bank log tell Verbi's requests from the host app's (the console shows only Verbi's).
    const headers = { "x-verbi-client": "1" };
    const init: RequestInit =
      body === undefined
        ? { headers }
        : body instanceof Blob
          ? { method: "POST", body, headers: { ...headers, "content-type": body.type || "application/octet-stream" } }
          : { method: "POST", body: JSON.stringify(body), headers: { ...headers, "content-type": "application/json" } };
    const res = await fetchImpl(baseUrl + path, init);
    const data: unknown = await res.json().catch(() => undefined);
    if (!res.ok) {
      const err = z.object({ error: z.string().optional(), reason: z.string().optional() }).safeParse(data);
      const reason = err.success ? err.data.reason : undefined;
      throw new ApiError(res.status, (err.success && (err.data.error ?? reason)) || res.statusText, reason);
    }
    return schema.parse(data);
  }

  const query = (params: Record<string, string | number | undefined>) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v !== undefined) q.set(k, String(v));
    return q.size ? `?${q}` : "";
  };

  const api: VerbiApi = {
    summary: () => call(SummarySchema, "/bank/summary"),
    transactions: (q = {}) => call(z.array(TxnSchema), `/bank/transactions${query(q)}`),
    payees: () => call(z.array(PayeeSchema), "/bank/payees"),
    intent: (text, context, lang) => call(IntentResultSchema, "/intent", { text, context, lang }),
    stt: async (audio, lang) => (await call(z.object({ text: z.string() }), `/stt${query({ lang })}`, audio)).text,
    prepare: (body) => call(PreparedSchema, "/payments/prepare", body),
    async confirm({ paymentIntent, authOptions }) {
      let assertion;
      try {
        assertion = await startAuthentication({ optionsJSON: authOptions as unknown as PublicKeyCredentialRequestOptionsJSON });
      } catch {
        return { ok: false, reason: t.passkeyCancelled }; // user dismissed the screen lock, or no passkey
      }
      try {
        return await call(ConfirmResultSchema, "/payments/confirm", { intentId: paymentIntent.id, assertion });
      } catch (e) {
        if (e instanceof ApiError && e.reason) return { ok: false, reason: e.reason };
        throw e;
      }
    },
    billInquiry: (q) => call(BillInfoSchema, "/bills/inquiry", q),
    vision: (imageBase64, kind) => call(VisionResultSchema, "/vision", { imageBase64, kind }),
    resolveQr: (payload) => call(QrInfoSchema, "/qr/resolve", { payload }),
    checkScam: (text) => call(ScamVerdictSchema, "/scam/check", { text }),
    guardPending: () => call(z.array(PaymentIntentSchema), "/guard/pending"),
    guardDecision: async (intentId, decision) => void (await call(z.unknown(), "/guard/decision", { intentId, decision })),
    events: (since, channel) => call(z.array(EventSchema), `/events${query({ since, channel })}`),
    postMirror: async (type, payload) => void (await call(z.unknown(), "/events", { channel: "mirror", type, payload })),
    async waitForGuardian(intentId, signal) {
      let since = 0;
      for (;;) {
        for (const ev of await api.events(since, "guardian")) {
          since = Math.max(since, ev.id);
          const d = GuardianDecisionSchema.safeParse(ev.payload);
          if (d.success && d.data.intentId === intentId) return d.data.decision;
        }
        await sleep(POLL_MS, signal);
      }
    },
    async enrolPasskey() {
      const options = await call(z.looseObject({ challenge: z.string() }), "/passkey/register/options", {});
      const response = await startRegistration({ optionsJSON: options as unknown as PublicKeyCredentialCreationOptionsJSON });
      return (await call(Verified, "/passkey/register/verify", response)).verified;
    },
    async signIn() {
      const options = await call(z.looseObject({ challenge: z.string() }), "/passkey/login/options", {});
      const response = await startAuthentication({ optionsJSON: options as unknown as PublicKeyCredentialRequestOptionsJSON });
      return (await call(Verified, "/passkey/login/verify", response)).verified;
    },
    freeze: async () => (await call(Frozen, "/account/freeze", {})).frozen,
    async unfreeze() {
      const { authOptions } = await call(z.object({ authOptions: z.looseObject({ challenge: z.string() }) }), "/account/unfreeze", {});
      const assertion = await startAuthentication({ optionsJSON: authOptions as unknown as PublicKeyCredentialRequestOptionsJSON });
      return (await call(Frozen, "/account/unfreeze", { assertion })).frozen;
    },
    resetDemo: async () => void (await call(z.unknown(), "/demo/reset", {})),
    redteam: (attack) => call(RedteamResultSchema, `/redteam/${attack}`, {}),
  };
  return api;
}
