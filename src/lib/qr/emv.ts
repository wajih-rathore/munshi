// EMVCo merchant-presented QR (SBP Raast/merchant profile): TLV parser, CRC16-CCITT check, field mapping to QrInfo.
// Pure and isomorphic; unit-tested.
//
// Source: SBP DI&SD Circular Letter 1 of 2022 (https://www.sbp.org.pk/disd/2022/CL1.htm) and its annex
// (https://www.sbp.org.pk/assets/documents/circulars/DISD-20220-CL2-Annex.pdf). SBP defines two formats:
// - Merchant (P2M): EMVCo QRCPS. Tag 00 = "01", CRC in tag 63. Merchant account templates (MAI) in 26-51,
//   of which 28-30 are "reserved for Raast"; yet the annex's own sample puts Raast in tag 27 with
//   GUID A000000736 and the IBAN in sub-tag 01.
// - Person-to-person (P2P): an SBP-proprietary TLV in the same 2+2 digit encoding. Tag 00 = "02", 01 static/dynamic,
//   02 scheme (30 Raast, 31 1-Link), 03 FI name, 04 IBAN, 05 amount, 06 particulars, CRC in tag 10. No payee name:
//   the bank resolves the account title from the IBAN.
import type { QrInfo } from "@/lib/contracts";

export type TlvField = { tag: string; length: number; value: string };
/** A field to encode; a nested template is given as its own field list. */
export type EmvField = [tag: string, value: string | EmvField[]];

const RAAST_GUID = "A000000736";
const PK_IBAN = /^PK\d{2}[A-Z]{4}\d{16}$/;
const PK_MOBILE = /^(?:\+?92|0)?3\d{9}$/;
const AMOUNT = /^\d{1,10}(\.\d{1,2})?$/;

/** Splits an EMV payload into top-level TLV fields (nested templates are parsed by calling this on the value).
 *  Returns null when the payload is not well-formed TLV. */
export function parseTlv(payload: string): TlvField[] | null {
  const fields: TlvField[] = [];
  for (let i = 0; i < payload.length; ) {
    const head = payload.slice(i, i + 4);
    if (!/^\d{4}$/.test(head)) return null;
    const length = Number(head.slice(2));
    const value = payload.slice(i + 4, i + 4 + length);
    if (value.length !== length) return null;
    fields.push({ tag: head.slice(0, 2), length, value });
    i += 4 + length;
  }
  return fields;
}

/** CRC16-CCITT (poly 0x1021, init 0xFFFF) as 4 uppercase hex chars, as used by tag 63. */
export function crc16(data: string): string {
  let crc = 0xffff;
  for (const byte of new TextEncoder().encode(data)) {
    crc ^= byte << 8;
    for (let bit = 0; bit < 8; bit++) crc = (crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

/** Full decode: validates the CRC, maps Raast/merchant fields. Invalid payloads return valid: false, never throw.
 *  A payload that fails any check carries no payee fields, so a tampered code is never read aloud. */
export function parseEmvQr(payload: string): QrInfo {
  const data = payload.trim();
  const fields = parseTlv(data);
  const kind = fields?.[0]?.tag === "00" && fields[0].value === "02" ? "p2p" : "merchant";
  const invalid: QrInfo = { kind, valid: false, raw: payload };
  if (!fields || fields.length < 2 || fields[0].tag !== "00" || !["01", "02"].includes(fields[0].value)) return invalid;
  if (new Set(fields.map((f) => f.tag)).size !== fields.length) return invalid; // duplicate tags could spoof a name

  const crcField = fields[fields.length - 1];
  const crcTag = kind === "p2p" ? "10" : "63";
  if (crcField.tag !== crcTag || crcField.value.toUpperCase() !== crc16(data.slice(0, -4))) return invalid;

  const get = (tag: string) => fields.find((f) => f.tag === tag)?.value;
  const rawAmount = get(kind === "p2p" ? "05" : "54");
  const amount = rawAmount === undefined ? undefined : AMOUNT.test(rawAmount) ? Number(rawAmount) : NaN;
  if (amount !== undefined && !(amount > 0)) return invalid;

  if (kind === "p2p") {
    // Tag 02 is not checked: SBP says 30 (Raast) / 31 (1-Link), open-source generators emit "00".
    const iban = get("04");
    return iban && PK_IBAN.test(iban) ? { kind, iban, amount, valid: true, raw: payload } : invalid;
  }

  const name = get("59");
  if (get("53") !== "586" || !name) return invalid; // PKR only
  return { kind, payeeName: name, ...merchantAccount(fields), amount, city: get("60"), valid: true, raw: payload };
}

// Uncertain mapping: SBP leaves the Raast MAI layout to the scheme operator and the only public sample shows just
// sub-tags 00 (GUID) and 01 (IBAN). So we pick values by shape: a PK IBAN, and a mobile number as the Raast ID
// (Raast aliases are mobile numbers). Templates with the Raast GUID are searched first.
function merchantAccount(fields: TlvField[]): Pick<QrInfo, "iban" | "raastId"> {
  const templates = fields
    .filter((f) => Number(f.tag) >= 26 && Number(f.tag) <= 51)
    .map((f) => parseTlv(f.value) ?? [])
    .sort((a, b) => Number(b[0]?.value === RAAST_GUID) - Number(a[0]?.value === RAAST_GUID));
  const values = templates.flatMap((t) => t.filter((f) => f.tag !== "00").map((f) => f.value));
  return { iban: values.find((v) => PK_IBAN.test(v)), raastId: values.find((v) => PK_MOBILE.test(v)) };
}

/** Encodes fields as TLV and appends a correct CRC: tag 63, or tag 10 for the SBP P2P format (tag 00 = "02").
 *  For demo/test codes, e.g. buildEmvQr([["00","01"],["01","12"],["27",[["00","A000000736"],["01",iban]]],
 *  ["52","5411"],["53","586"],["54","1200"],["58","PK"],["59","Al-Madina Store"],["60","Lahore"]]). */
export function buildEmvQr(fields: EmvField[]): string {
  const crcTag = fields.find(([tag]) => tag === "00")?.[1] === "02" ? "10" : "63";
  const body = `${encodeTlv(fields)}${crcTag}04`;
  return body + crc16(body);
}

function encodeTlv(fields: EmvField[]): string {
  return fields
    .map(([tag, v]) => {
      const value = typeof v === "string" ? v : encodeTlv(v);
      if (!/^\d{2}$/.test(tag) || value.length > 99) throw new Error(`Invalid EMV field ${tag}`);
      return tag + String(value.length).padStart(2, "0") + value;
    })
    .join("");
}
