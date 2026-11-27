import { createHash } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PaymentIntent } from "@/lib/contracts";
import { getStore } from "@/server/store/store";
import { createSoftAuthenticator } from "./soft-authenticator";
import {
  canonicalPayment,
  loginOptions,
  MAX_CREDENTIALS,
  paymentAuthOptions,
  paymentChallenge,
  registrationOptions,
  rpFromRequest,
  verifyLogin,
  verifyPaymentAssertion,
  verifyRegistration,
} from "./webauthn";

const rp = { rpID: "localhost", origin: "http://localhost:3000" };

const intent = (over: Partial<PaymentIntent> = {}): PaymentIntent => ({
  id: "i1",
  kind: "transfer",
  payeeId: "ali-khan",
  payeeName: "Ali Khan",
  accountTitle: "ALI KHAN",
  accountTail: "4521",
  amount: 5000,
  currency: "PKR",
  nonce: "nonce-1",
  expiresAt: new Date(Date.now() + 60_000).toISOString(),
  status: "pending",
  risk: { level: "low", reasons: [], cooldownSeconds: 0, requiresGuardian: false },
  readBack: "",
  ...over,
});

async function enrol() {
  const device = createSoftAuthenticator();
  const options = await registrationOptions(rp);
  expect(options.authenticatorSelection?.userVerification).toBe("required");
  expect(await verifyRegistration(device.register(options.challenge, rp), rp)).toEqual({ verified: true });
  return device;
}

beforeEach(() => getStore().clear());
afterEach(() => vi.unstubAllEnvs());

describe("bound payment challenge", () => {
  it("canonical JSON has a fixed key order and amount as toFixed(2)", () => {
    const i = intent({ amount: 5000.5 });
    const shuffled = { expiresAt: i.expiresAt, nonce: i.nonce, currency: i.currency, amount: i.amount, payeeName: i.payeeName, payeeId: i.payeeId };
    expect(canonicalPayment(shuffled)).toBe(
      `{"payeeId":"ali-khan","payeeName":"Ali Khan","amount":"5000.50","currency":"PKR","nonce":"nonce-1","expiresAt":"${i.expiresAt}"}`,
    );
  });

  it("challenge is sha256 of the canonical JSON, as raw bytes", () => {
    const i = intent();
    expect(Buffer.from(paymentChallenge(i))).toEqual(createHash("sha256").update(canonicalPayment(i)).digest());
    expect(Buffer.from(paymentChallenge({ ...i, amount: 50_000 }))).not.toEqual(Buffer.from(paymentChallenge(i)));
  });
});

describe("registration and login", () => {
  it("enrols a passkey and signs in with it; each ceremony challenge works once", async () => {
    const device = await enrol();
    const options = await loginOptions(rp);
    expect(options.allowCredentials?.map((c) => c.id)).toEqual([device.credential.id]);
    const assertion = device.sign(options.challenge, rp);
    expect(await verifyLogin(assertion, rp)).toEqual({ verified: true });
    expect(await verifyLogin(assertion, rp)).toEqual({ verified: false });
  });

  it("keeps only the newest passkeys, and the newest still signs in", async () => {
    const devices = [];
    for (let i = 0; i < MAX_CREDENTIALS + 3; i++) devices.push(await enrol());
    const options = await loginOptions(rp);
    expect(options.allowCredentials).toHaveLength(MAX_CREDENTIALS);
    expect(options.allowCredentials?.map((c) => c.id)).not.toContain(devices[0].credential.id);
    const newest = devices.at(-1)!;
    expect(await verifyLogin(newest.sign(options.challenge, rp), rp)).toEqual({ verified: true });
  });

  it("refuses enrolment without user verification, or for another origin", async () => {
    const device = createSoftAuthenticator();
    const a = await registrationOptions(rp);
    expect(await verifyRegistration(device.register(a.challenge, rp, false), rp)).toEqual({ verified: false });
    const b = await registrationOptions(rp);
    expect(await verifyRegistration(device.register(b.challenge, { ...rp, origin: "https://evil.example" }), rp)).toEqual({ verified: false });
  });
});

describe("payment assertion", () => {
  it("accepts a signature over exactly this payment", async () => {
    const device = await enrol();
    const i = intent();
    const options = await paymentAuthOptions(i, rp);
    expect(options.userVerification).toBe("required");
    expect(options.challenge).toBe(Buffer.from(paymentChallenge(i)).toString("base64url"));
    expect(await verifyPaymentAssertion(i, device.sign(options.challenge, rp), rp)).toEqual({ ok: true });
  });

  it("rejects a tampered amount or payee", async () => {
    const device = await enrol();
    const i = intent();
    const assertion = device.sign((await paymentAuthOptions(i, rp)).challenge, rp);
    expect(await verifyPaymentAssertion({ ...i, amount: 50_000 }, assertion, rp)).toMatchObject({ ok: false, code: "wrong_payment" });
    expect(await verifyPaymentAssertion({ ...i, payeeId: "bilal-ahmed" }, assertion, rp)).toMatchObject({ ok: false, code: "wrong_payment" });
  });

  it("rejects expired intents, missing user verification and unknown passkeys", async () => {
    const device = await enrol();
    const expired = intent({ expiresAt: new Date(Date.now() - 1).toISOString() });
    const challenge = (i: PaymentIntent) => Buffer.from(paymentChallenge(i)).toString("base64url");
    expect(await verifyPaymentAssertion(expired, device.sign(challenge(expired), rp), rp)).toMatchObject({ code: "expired" });
    const i = intent();
    expect(await verifyPaymentAssertion(i, device.sign(challenge(i), rp, false), rp)).toMatchObject({ code: "no_user_verification" });
    const stranger = createSoftAuthenticator();
    expect(await verifyPaymentAssertion(i, stranger.sign(challenge(i), rp), rp)).toMatchObject({ code: "unknown_passkey" });
  });
});

describe("relying party", () => {
  it("uses RP_ID / RP_ORIGIN when set", () => {
    vi.stubEnv("RP_ID", "verbi.example");
    vi.stubEnv("RP_ORIGIN", "https://verbi.example");
    expect(rpFromRequest(new Request("http://localhost:3000/api/x"))).toEqual({ rpID: "verbi.example", origin: "https://verbi.example" });
  });

  it("falls back to the request host, preferring forwarded headers", () => {
    vi.stubEnv("RP_ID", "");
    vi.stubEnv("RP_ORIGIN", "");
    expect(rpFromRequest(new Request("http://localhost:3000/api/x"))).toEqual({ rpID: "localhost", origin: "http://localhost:3000" });
    const proxied = new Request("http://10.0.0.5:3000/api/x", { headers: { "x-forwarded-host": "verbi.vercel.app", "x-forwarded-proto": "https" } });
    expect(rpFromRequest(proxied)).toEqual({ rpID: "verbi.vercel.app", origin: "https://verbi.vercel.app" });
  });
});
