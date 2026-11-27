// Passkeys with payment-bound challenges (port of ~/scratch/verbi-spikes/passkey/server.js).
// Challenge = sha256(canonical JSON {payeeId, payeeName, amount.toFixed(2), currency, nonce, expiresAt}); single-use, 60 s, UV required.
import type {
  AuthenticationResponseJSON,
  PublicKeyCredentialCreationOptionsJSON,
  PublicKeyCredentialRequestOptionsJSON,
  RegistrationResponseJSON,
} from "@simplewebauthn/server";
import { z } from "zod";
import type { PaymentIntent } from "@/lib/contracts";

export const CHALLENGE_TTL_SECONDS = 60;

/** Shape check for request bodies; @simplewebauthn/server does the real verification. */
export const WebAuthnResponseSchema = z.looseObject({
  id: z.string().min(1),
  rawId: z.string().min(1),
  type: z.literal("public-key"),
  response: z.looseObject({}),
});

/** The fields the passkey signs. */
export type BoundFields = Pick<PaymentIntent, "payeeId" | "payeeName" | "amount" | "currency" | "nonce" | "expiresAt">;

/** Fixed key order, amount as toFixed(2). */
export function canonicalPayment(fields: BoundFields): string {
  throw new Error("not implemented");
}

/** sha256(canonicalPayment(fields)) as raw bytes. Pass bytes, not a string, as the WebAuthn challenge. */
export function paymentChallenge(fields: BoundFields): Uint8Array<ArrayBuffer> {
  throw new Error("not implemented");
}

export async function registrationOptions(): Promise<PublicKeyCredentialCreationOptionsJSON> {
  throw new Error("not implemented");
}

export async function verifyRegistration(response: RegistrationResponseJSON): Promise<{ verified: boolean }> {
  throw new Error("not implemented");
}

export async function loginOptions(): Promise<PublicKeyCredentialRequestOptionsJSON> {
  throw new Error("not implemented");
}

export async function verifyLogin(response: AuthenticationResponseJSON): Promise<{ verified: boolean }> {
  throw new Error("not implemented");
}

/** Request options whose challenge is paymentChallenge(intent), allowCredentials = the enrolled passkey. */
export async function paymentAuthOptions(intent: PaymentIntent): Promise<PublicKeyCredentialRequestOptionsJSON> {
  throw new Error("not implemented");
}

/**
 * Verifies an assertion against the server-held intent. The caller must burn the intent first (Store.take)
 * so it is single-use; this rejects expired intents and recomputes the challenge from the intent's own fields.
 */
export async function verifyPaymentAssertion(
  intent: PaymentIntent,
  assertion: AuthenticationResponseJSON,
): Promise<{ ok: true } | { ok: false; reason: string }> {
  throw new Error("not implemented");
}
