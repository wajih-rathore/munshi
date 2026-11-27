# Demo QR codes (TEST CODES)

**These are test codes. They are not real payment codes and no real money moves.** The bank code `SAHL` (Sahulat Bank), the BIC `SAHLPKKA` and both IBANs are fictional.

| File (PNG and SVG) | What it is |
|---|---|
| `test-merchant-al-madina-store-rs1200` | Merchant "Al-Madina Store, Lahore", fixed amount Rs 1,200.00, bill ref `INV-0042` |
| `test-p2p-ali-khan` | Person-to-person payment to "Ali Khan", no amount (the user speaks it). IBAN ends `4521`, matching the seeded payee Ali Khan (`****4521`) |

- `.png`: the bare code (640 px, 4-module quiet zone, error correction M). Use this one for camera and file-based scans.
- `.svg`: the same code on a card with a red "TEST CODE - NOT A REAL PAYMENT" banner and a caption. Use this one on slides and the projector.

## Exact payloads

Merchant (dynamic, `01=12`):

```
00020101021226560012com.p2pqrpay0108SAHLPKKA0224PK69SAHL010023450000911752045411530358654071200.005802PK5915Al-Madina Store6006Lahore62120108INV-00426304CE50
```

P2P (static, `01=11`):

```
00020101021126560012com.p2pqrpay0108SAHLPKKA0224PK98SAHL01002345000045215204000053035865802PK5908Ali Khan6006Lahore6304DB6C
```

Fields: `00` format `01`; `01` initiation (`11` static, `12` dynamic); `26` Raast account info = `00` `com.p2pqrpay`, `01` BIC, `02` IBAN; `52` MCC (`5411` grocery, `0000` person); `53` currency `586` (PKR); `54` amount (merchant only); `58` `PK`; `59` name; `60` city; `62` additional data, `01` bill number (merchant only); `63` CRC16-CCITT (poly 0x1021, init 0xFFFF, over everything up to and including `6304`).

## How they were checked

- The generator asserts the standard CRC test vector (`123456789` gives `29B1`), each payload's own CRC, and the IBAN mod-97 check digits.
- The CRCs were re-computed independently with Python `binascii.crc_hqx(data, 0xFFFF)` (same values).
- The PNGs were decoded back to the exact strings above with `jsqr`.

## Not checked

The layout follows the EMVCo merchant-presented format and the `com.p2pqrpay` account-info convention as we understand the SBP Raast QR standard. It has **not** been tested against a QR issued by a real bank app (docs/04 lists that as untested), and it is not the simplified tag layout used by the unofficial `pakpay-qr` library.

## Regenerate

```bash
node docs/pitch/tools/gen-qr.mjs        # needs the `qrcode` dev dependency (pnpm install)
```
