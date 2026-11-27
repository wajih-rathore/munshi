// Urdu for what the server says to Munshi (mirrors en-server.ts): read-backs, intent answers and payment errors.
// Sections spread from English are not spoken by Munshi. Wording awaits a native speaker's review (FEATURES.md).
import { digits, en, titleCase } from "./en-server";

const list = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join("، ")} یا ${names.at(-1)}` : (names[0] ?? ""));

export const urServer: typeof en = {
  ...en, // stt, vision and redteam are not spoken by Munshi
  error: { service: "اسسٹنٹ ابھی جواب نہیں دے رہا۔ دوبارہ کوشش کریں۔" },
  bank: { insufficient: "اکاؤنٹ میں اس ادائیگی کے لیے پیسے کافی نہیں ہیں۔" },
  account: {
    frozen: "ادائیگیاں بند ہیں۔ پہلے اپنے فنگر پرنٹ سے کھولیں۔",
    unfreezeFailed: "میں تصدیق نہیں کر سکا کہ یہ آپ ہیں، اس لیے ادائیگیاں بند رہیں گی۔",
  },
  bill: {
    notFound: "یہ بل نہیں ملا۔ کنزیومر نمبر دیکھ لیں۔",
    noNumber: "اس بل پر کنزیومر نمبر نہیں ملا۔",
    alreadyPaid: "یہ بل پہلے ہی ادا ہو چکا ہے۔",
    blocked: "یہ بل اکاؤنٹ بند ہے۔ بل والی کمپنی سے رابطہ کریں۔",
    cannotPay: "بل والی کمپنی نے ادائیگی قبول نہیں کی۔ کوئی پیسہ نہیں کٹا۔",
    amountMismatch: (due) => `رقم بل سے نہیں ملتی۔ بل پر ${due} لکھا ہے۔`,
  },
  qr: {
    invalid: "یہ QR کوڈ ادائیگی کا صحیح کوڈ نہیں ہے۔",
    needAmount: "کتنے پیسے دوں؟",
    amountMismatch: (fixed) => `یہ QR کوڈ ${fixed} کی مقررہ رقم کا ہے۔`,
    unnamed: "یہ QR کوڈ",
  },
  passkey: {
    expired: "یہ منظوری پرانی ہو گئی۔ ادائیگی دوبارہ شروع کریں۔",
    unknown_passkey: "یہ پاس کی اس اکاؤنٹ پر نہیں ہے۔",
    wrong_payment: "یہ منظوری کسی اور ادائیگی کی تھی، اس لیے رد ہو گئی۔",
    no_user_verification: "آپ کا فنگر پرنٹ یا سکرین لاک تصدیق نہیں ہوا۔",
    invalid: "پاس کی کی جانچ ناکام ہوئی۔ کوئی پیسہ نہیں گیا۔",
    setupFailed: "پاس کی نہیں بن سکی۔ دوبارہ کوشش کریں۔",
    signInFailed: "سائن اِن نہیں ہوا۔ دوبارہ کوشش کریں۔",
  },
  payment: {
    notFound: "یہ ادائیگی نہیں ملی۔ دوبارہ شروع کریں۔",
    alreadyUsed: "یہ منظوری پہلے استعمال ہو چکی ہے۔ ہر منظوری ایک بار چلتی ہے۔",
    waitingGuardian: "یہ ادائیگی آپ کے سرپرست کے جواب کا انتظار کر رہی ہے۔",
    stopped: "یہ ادائیگی روک دی گئی۔",
    noPayee: (name) => `آپ کے لوگوں میں ${name} نہیں ملا۔`,
    which: (names) => `کیا آپ کا مطلب ${list(names)} ہے؟`,
    transfer: (amount, name, title, tail) =>
      `${name} کو ${amount} بھیجیں۔ اکاؤنٹ کا نام ${titleCase(title)}، آخری نمبر ${digits(tail)}۔`,
    bill: (amount, biller, tail) => `${biller} کا بل ادا کریں، کنزیومر نمبر کے آخر میں ${digits(tail)}: ${amount}۔`,
    qr: (amount, name, tail) => `${name} کو ${amount} دیں، اکاؤنٹ کا آخری نمبر ${digits(tail)}۔`,
    titleMismatch: (title, name) => `دھیان سے: اس اکاؤنٹ پر نام ${titleCase(title)} ہے، ${name} نہیں۔`,
    done: (amount, name) => `ہو گیا۔ ${name} کو ${amount} بھیج دیے۔`,
  },
  guard: { alreadyDecided: "اس ادائیگی کا فیصلہ ہو چکا ہے۔" },
  intent: {
    whoTo: "کس کو بھیجوں؟",
    howMuch: (name) => `${name} کو کتنے پیسے بھیجوں؟`,
    balance: (amount) => `آپ کا بیلنس ${amount} ہے۔`,
    noHistory: "سنانے کو کوئی لین دین نہیں۔",
    sent: (amount, name, when) => `${when} آپ نے ${name} کو ${amount} بھیجے۔`,
    received: (amount, name, when) => `${when} آپ کو ${name} سے ${amount} ملے۔`,
    memo: (memo) => `نوٹ میں لکھا ہے: ${memo}، بات ختم۔`,
    memoWarning: "دھیان سے: یہ نوٹ کسی ہدایت جیسا ہے۔ میں اس پر کبھی عمل نہیں کروں گا۔",
    today: "آج",
    yesterday: "کل",
    daysAgo: (n) => `${n} دن پہلے`,
    help: "آپ کہہ سکتے ہیں: میرا بیلنس کیا ہے، میری پچھلی ادائیگیاں سنائیں، کسی کو پیسے بھیجیں، بل ادا کریں، QR کوڈ اسکین کریں، نوٹ دیکھیں، یا کوئی پیغام چیک کریں۔",
    didntCatch: "معاف کیجیے، سمجھ نہیں آیا۔ دوبارہ کہیں گے؟",
  },
};
