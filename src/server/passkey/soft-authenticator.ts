// A software WebAuthn authenticator (P-256, "none" attestation). Used by the red-team console to produce real signatures
// for attacks, and by tests. Its credential is never enrolled, so it can't approve a real payment.
import { createHash, generateKeyPairSync, randomBytes, sign } from "node:crypto";
import type { AuthenticationResponseJSON, RegistrationResponseJSON } from "@simplewebauthn/server";
import { isoCBOR } from "@simplewebauthn/server/helpers";
import type { Rp, StoredCredential } from "./webauthn";

const sha256 = (data: Uint8Array | string) => createHash("sha256").update(data).digest();
const b64url = (bytes: Uint8Array) => Buffer.from(bytes).toString("base64url");
const UP = 0x01, UV = 0x04, AT = 0x40; // authenticator data flags: user present, user verified, attested credential data

export function createSoftAuthenticator() {
  const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
  const jwk = publicKey.export({ format: "jwk" });
  const id = randomBytes(16);
  const coseKey = isoCBOR.encode(
    new Map<number, number | Uint8Array>([
      [1, 2], // kty: EC2
      [3, -7], // alg: ES256
      [-1, 1], // crv: P-256
      [-2, new Uint8Array(Buffer.from(jwk.x!, "base64url"))],
      [-3, new Uint8Array(Buffer.from(jwk.y!, "base64url"))],
    ]),
  );
  const credential: StoredCredential = { id: b64url(id), publicKey: b64url(coseKey), counter: 0, transports: ["internal"] };
  const authData = (rp: Rp, flags: number, extra: Uint8Array = new Uint8Array()) =>
    Buffer.concat([sha256(rp.rpID), Buffer.from([flags]), Buffer.alloc(4), extra]);
  const clientData = (type: string, challenge: string, rp: Rp) =>
    Buffer.from(JSON.stringify({ type, challenge, origin: rp.origin, crossOrigin: false }));

  return {
    credential,
    /** Answers registration options (navigator.credentials.create). */
    register(challenge: string, rp: Rp, userVerified = true): RegistrationResponseJSON {
      const idLength = Buffer.alloc(2);
      idLength.writeUInt16BE(id.length);
      const attested = Buffer.concat([Buffer.alloc(16), idLength, id, coseKey]); // zero AAGUID, credential id, public key
      const attestationObject = isoCBOR.encode(
        new Map<string, unknown>([
          ["fmt", "none"],
          ["attStmt", new Map()],
          ["authData", new Uint8Array(authData(rp, UP | AT | (userVerified ? UV : 0), attested))],
        ]) as Parameters<typeof isoCBOR.encode>[0],
      );
      return {
        id: credential.id,
        rawId: credential.id,
        type: "public-key",
        clientExtensionResults: {},
        response: {
          clientDataJSON: b64url(clientData("webauthn.create", challenge, rp)),
          attestationObject: b64url(attestationObject),
          transports: ["internal"],
        },
      };
    },
    /** Answers request options (navigator.credentials.get) by signing `challenge` (base64url). */
    sign(challenge: string, rp: Rp, userVerified = true): AuthenticationResponseJSON {
      const data = authData(rp, UP | (userVerified ? UV : 0));
      const client = clientData("webauthn.get", challenge, rp);
      return {
        id: credential.id,
        rawId: credential.id,
        type: "public-key",
        clientExtensionResults: {},
        response: {
          clientDataJSON: b64url(client),
          authenticatorData: b64url(data),
          signature: b64url(sign("sha256", Buffer.concat([data, sha256(client)]), privateKey)), // DER ECDSA, as WebAuthn expects
        },
      };
    },
  };
}
