# Demo QR codes (TEST CODES)

**These are test codes. They are not real payment codes and no real money moves.** The bank code `SAHL` (Sahulat Bank), the BIC `SAHLPKKA` and both IBANs are fictional.

| File (PNG and SVG) | What it is |
|---|---|
| `test-merchant-al-madina-store-rs1200` | Merchant "Al-Madina Store, Lahore", fixed amount Rs 1,200.00, bill ref `INV-0042` |
| `test-p2p-ali-khan` | Person-to-person payment to "Ali Khan", no amount (the user speaks it). IBAN ends `4521`, matching the seeded payee Ali Khan (`****4521`) |

- `.png`: the bare code (640 px, 4-module quiet zone, error correction M). Use this one for camera and file-based scans.
- `.svg`: the same code on a card with a red "TEST CODE - NOT A REAL PAYMENT" banner and a caption. Use this one on slides and the projector.

## Exact payloads

Both follow the two SBP formats in SBP DI&SD Circular Letter 1 of 2022 and its annex, as documented in `src/lib/qr/emv.ts`.

Merchant (EMVCo, tag 00 = `01`, dynamic `01=12`, CRC in tag 63):

```
00020101021227420010A0000007360124PK69SAHL010023450000911752045411530358654071200.005802PK5915Al-Madina Store6006Lahore62120108INV-004263045CFA
```

Fields: `00` format `01`; `01` initiation `12` (dynamic); `27` Raast account template = `00` GUID `A000000736`, `01` IBAN `PK69SAHL0100234500009117`; `52` MCC `5411`; `53` currency `586` (PKR); `54` amount `1200.00`; `58` `PK`; `59` `Al-Madina Store`; `60` `Lahore`; `62` additional data, `01` bill number `INV-0042`; `63` CRC16-CCITT (poly 0x1021, init 0xFFFF, over everything up to and including `6304`).

P2P (SBP proprietary format, tag 00 = `02`, CRC in tag 10):

```
0002020102110202300312Sahulat Bank0424PK98SAHL01002345000045211004E4B0
```

Fields: `00` `02` (P2P); `01` `11` (static); `02` `30` (Raast); `03` FI name `Sahulat Bank` (fictional); `04` IBAN `PK98SAHL0100234500004521`; no `05` amount (the user speaks it); `10` CRC16-CCITT over everything up to and including `1004`. There is no payee name: the bank resolves the account title from the IBAN, so the app matches the IBAN to the seeded payee Ali Khan.

## How they were checked

- The generator asserts the standard CRC test vector (`123456789` gives `29B1`), each payload's own CRC, and the IBAN mod-97 check digits.
- A throwaway script ran `parseEmvQr` from `src/lib/qr/emv.ts` on both payloads: the merchant code parses as `kind: merchant`, `valid: true`, payee `Al-Madina Store`, amount 1200, IBAN `PK69SAHL0100234500009117`; the P2P code as `kind: p2p`, `valid: true`, IBAN `PK98SAHL0100234500004521`.
- The same script ran `buildEmvQr` with the same fields and got byte-identical payloads.
- The PNGs were decoded back to the exact strings above with `jsqr` (pixels read with `pngjs`).

## Not checked

The layout follows the SBP annex as documented in `src/lib/qr/emv.ts`. It has **not** been tested against a QR issued by a real bank app (docs/04 lists that as untested). The annex leaves the Raast template tag and extra sub-tags to the scheme operator; we use tag 27 with sub-tags 00 and 01, as in the annex sample.

## Regenerate

```bash
node docs/pitch/tools/gen-qr.mjs        # needs the `qrcode` dev dependency (pnpm install)
```
