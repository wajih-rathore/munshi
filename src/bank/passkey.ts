// Browser side of the passkey routes (docs/07): register once per device, then sign in.
import { browserSupportsWebAuthn, startAuthentication, startRegistration } from "@simplewebauthn/browser";
import { enOnboarding } from "@/lib/i18n/en-onboarding";

const REGISTERED = "verbi.passkey"; // set once this device has registered; onboarding reads it too
export const hasPasskey = () => localStorage.getItem(REGISTERED) === "1";

async function post<T>(path: string, body: object = {}): Promise<T> {
  const res = await fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return (await res.json()) as T;
}

export async function registerPasskey(): Promise<void> {
  if (!browserSupportsWebAuthn()) throw new Error(enOnboarding.passkey.unsupported);
  const optionsJSON = await post<Parameters<typeof startRegistration>[0]["optionsJSON"]>("/api/passkey/register/options");
  await post("/api/passkey/register/verify", await startRegistration({ optionsJSON }));
  localStorage.setItem(REGISTERED, "1");
}

/**
 * Sign in; registers first when this device has no passkey yet. The server never says "no credential", so the
 * local flag decides. shortcut: any sign-in failure clears the flag so the retry registers again (self-heals a
 * restarted memory store; a cancelled prompt just adds a second passkey). Upgrade with a server "enrolled" check.
 */
export async function signInWithPasskey(): Promise<void> {
  if (!browserSupportsWebAuthn()) throw new Error(enOnboarding.passkey.unsupported);
  if (!hasPasskey()) await registerPasskey();
  try {
    const optionsJSON = await post<Parameters<typeof startAuthentication>[0]["optionsJSON"]>("/api/passkey/login/options");
    await post("/api/passkey/login/verify", await startAuthentication({ optionsJSON }));
  } catch (e) {
    localStorage.removeItem(REGISTERED);
    throw e;
  }
}
