// Passkeys with payment-bound challenges (port of ~/scratch/verbi-spikes/passkey/server.js).
// Challenge = sha256(canonical JSON {payeeId, payeeName, amount.toFixed(2), currency, nonce, expiresAt}); single-use, 60 s, UV required.
import { createHash } from "node:crypto";
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
  type AuthenticationResponseJSON,
  type PublicKeyCredentialCreationOptionsJSON,
  type PublicKeyCredentialRequestOptionsJSON,
  type RegistrationResponseJSON,
} from "@simplewebauthn/server";
import { z } from "zod";
import { BANK_NAME } from "@/config/app";
import type { PaymentIntent } from "@/lib/contracts";
import { en } from "@/lib/i18n/en-server";
import { getStore } from "@/server/store/store";

export const CHALLENGE_TTL_SECONDS = 60;
export const CREDENTIALS_KEY = "passkey:creds";
const challengeKey = (challenge: string) => `passkey:challenge:${challenge}`;
const USER_NAME = "Nasreen Akhtar"; // the single demo account holder (seed.ts)

/** Shape check for request bodies; @simplewebauthn/server does the real verification. */
export const WebAuthnResponseSchema = z.looseObject({
  id: z.string().min(1),
  rawId: z.string().min(1),
  type: z.literal("public-key"),
  response: z.looseObject({ clientDataJSON: z.string().min(1) }),
});

/** Relying party: RP_ID / RP_ORIGIN from env, else the request host (behind a proxy, the forwarded host). */
export type Rp = { rpID: string; origin: string };

export function rpFromRequest(req: Request): Rp {
  const url = new URL(req.url);
  const host = req.headers.get("x-forwarded-host")?.split(",")[0].trim() || url.host;
  const proto = req.headers.get("x-forwarded-proto")?.split(",")[0].trim() || url.protocol.replace(":", "");
  const origin = process.env.RP_ORIGIN || `${proto}://${host}`;
  return { rpID: process.env.RP_ID || new URL(origin).hostname, origin };
}

/** A credential as stored (JSON-safe: the COSE public key is base64url). */
export type StoredCredential = { id: string; publicKey: string; counter: number; transports?: string[] };

const b64url = (bytes: Uint8Array) => Buffer.from(bytes).toString("base64url");
const toWebAuthn = (c: StoredCredential) => ({ ...c, publicKey: new Uint8Array(Buffer.from(c.publicKey, "base64url")) });

async function credentials(): Promise<Record<string, StoredCredential>> {
  return (await getStore().get<Record<string, StoredCredential>>(CREDENTIALS_KEY)) ?? {};
}
/** Passkeys kept per account. Every fresh device (and every e2e run) enrols a new one; an unbounded list grew past
 *  what the authenticator accepts in allowCredentials and broke sign-in. Oldest (first inserted) go first. */
export const MAX_CREDENTIALS = 10;

async function saveCredential(c: StoredCredential) {
  const all = { ...(await credentials()), [c.id]: c };
  await getStore().set(CREDENTIALS_KEY, Object.fromEntries(Object.entries(all).slice(-MAX_CREDENTIALS)));
}

/** The fields the passkey signs. */
export type BoundFields = Pick<PaymentIntent, "payeeId" | "payeeName" | "amount" | "currency" | "nonce" | "expiresAt">;

/** Fixed key order, amount as toFixed(2). */
export function canonicalPayment(fields: BoundFields): string {
  return JSON.stringify({
    payeeId: fields.payeeId,
    payeeName: fields.payeeName,
    amount: fields.amount.toFixed(2),
    currency: fields.currency,
    nonce: fields.nonce,
    expiresAt: fields.expiresAt,
  });
}

/** sha256(canonicalPayment(fields)) as raw bytes. Pass bytes, not a string, as the WebAuthn challenge. */
export function paymentChallenge(fields: BoundFields): Uint8Array<ArrayBuffer> {
  return new Uint8Array(createHash("sha256").update(canonicalPayment(fields)).digest());
}

/** The base64url challenge an authenticator signs for this payment. */
export const paymentChallengeB64 = (fields: BoundFields) => b64url(paymentChallenge(fields));

// Ceremony challenges are stored per value and burned on use, so they are single-use and concurrent ceremonies don't clash.
type Purpose = "register" | "login" | "unfreeze";

async function rememberChallenge(challenge: string, purpose: Purpose) {
  await getStore().set(challengeKey(challenge), purpose, { ttlSeconds: CHALLENGE_TTL_SECONDS });
}
async function burnChallenge(response: { response: { clientDataJSON: string } }, purpose: Purpose) {
  try {
    const { challenge } = JSON.parse(Buffer.from(response.response.clientDataJSON, "base64url").toString()) as { challenge?: string };
    return challenge && (await getStore().take<string>(challengeKey(challenge))) === purpose ? challenge : null;
  } catch {
    return null;
  }
}

export async function registrationOptions(rp: Rp): Promise<PublicKeyCredentialCreationOptionsJSON> {
  const options = await generateRegistrationOptions({
    rpName: BANK_NAME,
    rpID: rp.rpID,
    userName: USER_NAME,
    attestationType: "none",
    authenticatorSelection: { residentKey: "required", userVerification: "required" },
    timeout: CHALLENGE_TTL_SECONDS * 1000,
  });
  await rememberChallenge(options.challenge, "register");
  return options;
}

export async function verifyRegistration(response: RegistrationResponseJSON, rp: Rp): Promise<{ verified: boolean }> {
  const challenge = await burnChallenge(response, "register");
  if (!challenge) return { verified: false };
  try {
    const v = await verifyRegistrationResponse({
      response,
      expectedChallenge: challenge,
      expectedOrigin: rp.origin,
      expectedRPID: rp.rpID,
      requireUserVerification: true,
    });
    if (!v.verified) return { verified: false };
    const { id, publicKey, counter, transports } = v.registrationInfo.credential;
    await saveCredential({ id, publicKey: b64url(publicKey), counter, transports });
    return { verified: true };
  } catch {
    return { verified: false };
  }
}

const allowCredentials = async () => Object.values(await credentials()).map(({ id, transports }) => ({ id, transports }));

/** Sign-in options. `purpose` keeps an assertion made for one action (e.g. unfreeze) from being used for another. */
export async function loginOptions(rp: Rp, purpose: "login" | "unfreeze" = "login"): Promise<PublicKeyCredentialRequestOptionsJSON> {
  const options = await generateAuthenticationOptions({
    rpID: rp.rpID,
    userVerification: "required",
    allowCredentials: await allowCredentials(),
    timeout: CHALLENGE_TTL_SECONDS * 1000,
  });
  await rememberChallenge(options.challenge, purpose);
  return options;
}

export async function verifyLogin(
  response: AuthenticationResponseJSON,
  rp: Rp,
  purpose: "login" | "unfreeze" = "login",
): Promise<{ verified: boolean }> {
  const challenge = await burnChallenge(response, purpose);
  const credential = (await credentials())[response.id];
  if (!challenge || !credential) return { verified: false };
  try {
    const v = await verifyAuthenticationResponse({
      response,
      expectedChallenge: challenge,
      expectedOrigin: rp.origin,
      expectedRPID: rp.rpID,
      credential: toWebAuthn(credential),
      requireUserVerification: true,
    });
    if (v.verified) await saveCredential({ ...credential, counter: v.authenticationInfo.newCounter });
    return { verified: v.verified };
  } catch {
    return { verified: false };
  }
}

/** Request options whose challenge is paymentChallenge(intent), allowCredentials = the enrolled passkeys. */
export async function paymentAuthOptions(intent: PaymentIntent, rp: Rp): Promise<PublicKeyCredentialRequestOptionsJSON> {
  return generateAuthenticationOptions({
    rpID: rp.rpID,
    userVerification: "required",
    allowCredentials: await allowCredentials(),
    challenge: paymentChallenge(intent),
    timeout: CHALLENGE_TTL_SECONDS * 1000,
  });
}

export type AssertionFailure = "expired" | "unknown_passkey" | "wrong_payment" | "no_user_verification" | "invalid";

/**
 * Verifies an assertion against the server-held intent. The caller must burn the intent first (Store.take)
 * so it is single-use; this rejects expired intents and recomputes the challenge from the intent's own fields.
 * `credential` is only for the red-team console's own software authenticator; real payments use the enrolled passkeys.
 */
export async function verifyPaymentAssertion(
  intent: PaymentIntent,
  assertion: AuthenticationResponseJSON,
  rp: Rp,
  credential?: StoredCredential,
): Promise<{ ok: true } | { ok: false; code: AssertionFailure; reason: string }> {
  const fail = (code: AssertionFailure) => ({ ok: false as const, code, reason: en.passkey[code] });
  if (Date.now() > Date.parse(intent.expiresAt)) return fail("expired");
  const cred = credential ?? (await credentials())[assertion.id];
  if (!cred || cred.id !== assertion.id) return fail("unknown_passkey");
  try {
    const v = await verifyAuthenticationResponse({
      response: assertion,
      expectedChallenge: paymentChallengeB64(intent),
      expectedOrigin: rp.origin,
      expectedRPID: rp.rpID,
      credential: toWebAuthn(cred),
      requireUserVerification: true,
    });
    if (!v.verified) return fail("invalid");
    if (!credential) await saveCredential({ ...cred, counter: v.authenticationInfo.newCounter });
    return { ok: true };
  } catch (e) {
    const message = e instanceof Error ? e.message : "";
    return fail(/challenge/i.test(message) ? "wrong_payment" : /user verification/i.test(message) ? "no_user_verification" : "invalid");
  }
}
