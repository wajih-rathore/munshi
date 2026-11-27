// Builds the two demo payment QR codes (EMVCo merchant-presented layout, hand-assembled) into public/demo/qr/.
// Self-contained on purpose: it does not import the app's parser. Run from the repo root: node docs/pitch/tools/gen-qr.mjs
// These are TEST codes: fictional bank code SAHL, fictional accounts. Not verified against a bank-issued QR.
import QRCode from 'qrcode';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// CRC16-CCITT-FALSE: poly 0x1021, init 0xFFFF, no reflection, no final xor (EMVCo tag 63).
export function crc16(s) {
  let crc = 0xffff;
  for (const b of Buffer.from(s, 'utf8')) {
    crc ^= b << 8;
    for (let i = 0; i < 8; i++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

const tlv = (id, value) => {
  assert(value.length <= 99, `tag ${id} too long`);
  return id + String(value.length).padStart(2, '0') + value;
};

// ISO 13616 check digits for a PK IBAN (4-letter bank code + 16-digit account).
export function pkIban(bank, account) {
  const digits = (s) => s.replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55));
  const check = 98n - (BigInt(digits(`${bank}${account}PK00`)) % 97n);
  return `PK${String(check).padStart(2, '0')}${bank}${account}`;
}

// 26 = Raast account info (globally unique id "com.p2pqrpay", BIC, IBAN).
function build({ bic, iban, mcc, name, city, amount, bill }) {
  const body =
    tlv('00', '01') +
    tlv('01', amount ? '12' : '11') + // 11 static, 12 dynamic (amount fixed by the merchant)
    tlv('26', tlv('00', 'com.p2pqrpay') + tlv('01', bic) + tlv('02', iban)) +
    tlv('52', mcc) +
    tlv('53', '586') + // PKR
    (amount ? tlv('54', amount) : '') +
    tlv('58', 'PK') +
    tlv('59', name) +
    tlv('60', city) +
    (bill ? tlv('62', tlv('01', bill)) : '') +
    '6304';
  return body + crc16(body);
}

const codes = {
  'merchant-al-madina-store-rs1200': {
    title: 'Al-Madina Store, Lahore: Rs 1,200',
    payload: build({ bic: 'SAHLPKKA', iban: pkIban('SAHL', '0100234500009117'), mcc: '5411', name: 'Al-Madina Store', city: 'Lahore', amount: '1200.00', bill: 'INV-0042' }),
  },
  'p2p-ali-khan': {
    title: 'Person to person: Ali Khan (no amount)',
    payload: build({ bic: 'SAHLPKKA', iban: pkIban('SAHL', '0100234500004521'), mcc: '0000', name: 'Ali Khan', city: 'Lahore' }),
  },
};

// Self-checks: published CRC test vector, then every payload must verify against its own trailing CRC.
assert.equal(crc16('123456789'), '29B1');
for (const { payload } of Object.values(codes)) {
  assert.equal(crc16(payload.slice(0, -4)), payload.slice(-4));
  assert.match(payload, /6304[0-9A-F]{4}$/);
}
const ibanOk = (v) => BigInt((v.slice(4) + v.slice(0, 4)).replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55))) % 97n === 1n;
for (const { payload } of Object.values(codes)) assert(ibanOk(payload.match(/0224(PK\d{2}[A-Z]{4}\d{16})/)[1]), 'IBAN check digits');

const out = process.argv[2] ?? 'public/demo/qr';
fs.mkdirSync(out, { recursive: true });
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

for (const [file, { title, payload }] of Object.entries(codes)) {
  const opts = { errorCorrectionLevel: 'M', margin: 4 };
  await QRCode.toFile(`${out}/test-${file}.png`, payload, { ...opts, width: 640, type: 'png' });
  const inner = (await QRCode.toString(payload, { ...opts, type: 'svg' })).replace('<svg ', '<svg x="20" y="64" width="320" height="320" ');
  // Labelled card: the code plus a banner, so nobody mistakes it for a live payment code.
  fs.writeFileSync(
    `${out}/test-${file}.svg`,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 440" width="360" height="440"><rect width="360" height="440" fill="#fff"/><rect width="360" height="48" fill="#b3261e"/><text x="180" y="31" text-anchor="middle" font-family="sans-serif" font-size="18" font-weight="700" fill="#fff">TEST CODE - NOT A REAL PAYMENT</text>${inner}<text x="180" y="418" text-anchor="middle" font-family="sans-serif" font-size="16" fill="#222">${esc(title)}</text></svg>\n`,
  );
  console.log(`test-${file}\n  ${payload}`);
}
