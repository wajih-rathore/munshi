// EMVCo merchant-presented QR (SBP Raast/merchant profile): TLV parser, CRC16-CCITT check, field mapping to QrInfo.
// Pure and isomorphic; unit-tested.
import type { QrInfo } from "@/lib/contracts";

export type TlvField = { tag: string; length: number; value: string };

/** Splits an EMV payload into top-level TLV fields (nested templates are parsed by calling this on the value). */
export function parseTlv(payload: string): TlvField[] {
  throw new Error("not implemented");
}

/** CRC16-CCITT (poly 0x1021, init 0xFFFF) as 4 uppercase hex chars, as used by tag 63. */
export function crc16(data: string): string {
  throw new Error("not implemented");
}

/** Full decode: validates the CRC, maps Raast/merchant fields. Invalid payloads return valid: false, never throw. */
export function parseEmvQr(payload: string): QrInfo {
  throw new Error("not implemented");
}
