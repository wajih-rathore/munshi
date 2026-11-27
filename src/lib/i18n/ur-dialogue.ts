// Everything the dialogue speaks, in Urdu (mirrors en-dialogue.ts). Amounts arrive in Urdu words (amountInWordsUr).
// Spoken Pakistani Urdu, "aap", short sentences. Wording awaits a native speaker's review (FEATURES.md).
import type { enDialogue } from "./en-dialogue";

const list = (names: string[]) =>
  names.length < 2 ? names.join("") : `${names.slice(0, -1).join("، ")} یا ${names[names.length - 1]}`;

export const urDialogue: typeof enDialogue = {
  // general
  notUnderstood: "معاف کیجیے، سمجھ نہیں آیا۔ دوبارہ بولیں۔",
  noSpeech: "کچھ سنائی نہیں دیا۔ سکرین دبا کر بولیں۔",
  micDenied: "مائیک استعمال نہیں ہو رہا۔ اجازت دیں، پھر دوبارہ کوشش کریں۔",
  voiceUnavailable: "اس فون پر آواز کام نہیں کر رہی۔ مینو استعمال کرتے ہیں۔",
  menuMode: "مینو استعمال کرتے ہیں۔ ہر چیز سننے کے لیے سوائپ کریں۔ چننے کے لیے دو بار ٹیپ کریں۔",
  unknown: "معاف کیجیے، یہ میں نہیں کر سکتا۔ آپ کہہ سکتے ہیں: بیلنس، پچھلی ادائیگیاں، پیسے بھیجیں، بل ادا کریں، یا نوٹ پڑھیں۔",
  help:
    "آپ کہہ سکتے ہیں: میرا بیلنس کتنا ہے۔ یا، میری پچھلی ادائیگیاں۔ یا، علی کو پانچ ہزار بھیجیں۔ " +
    "یا، میرا بل ادا کریں۔ یا، یہ کون سا نوٹ ہے۔ روکنا ہو تو کسی بھی وقت کینسل کہیں۔",
  nothingToRepeat: "ابھی دہرانے کو کچھ نہیں۔",
  stopped: "ٹھیک ہے۔ روک دیا۔",
  error: "معاف کیجیے، کچھ گڑبڑ ہو گئی۔ دوبارہ کوشش کریں۔",
  privateHidden: "یہ نجی بات ہے۔ سننے کے لیے سیٹنگز میں ایئرفون یا فون کان پر چنیں۔",
  holdToEar: "سننے کے لیے فون کان سے لگائیں۔",
  spokenAtEar: "(کان پر سنایا)",

  // balance and history
  balance: (amount) => `آپ کے پاس ${amount} ہیں۔`,
  historyNone: "کوئی ادائیگی نہیں ملی۔",
  historyIntro: (n) => `${n === 1 ? "ایک ادائیگی ملی۔" : `${n} ادائیگیاں ملیں۔`} اگلی، دوبارہ، یا بس کہیں۔`,
  paidTo: (when, amount, name) => `${when} آپ نے ${name} کو ${amount} دیے۔`,
  gotFrom: (when, amount, name) => `${when} آپ کو ${name} سے ${amount} ملے۔`,
  memo: (text) => `نوٹ میں لکھا ہے: "${text}"۔`,
  memoFlagged: (text) => `اس پیغام میں ہدایات ہیں۔ میں ان پر عمل نہیں کروں گا۔ اس میں لکھا ہے: "${text}"۔`,
  historyEnd: "یہ آخری تھی۔",
  today: "آج",
  yesterday: "کل",
  onDate: (date) => `${date} کو`,

  // send money
  whoToPay: "پیسے کس کو بھیجنے ہیں؟ نام بتائیں۔",
  notFound: (name) => `آپ کے محفوظ لوگوں میں "${name}" نہیں ملا۔ نام دوبارہ بتائیں۔`,
  whichOne: (names) => `${list(names)}؟`,
  sayOneName: (names) => `ایک نام بتائیں۔ ${list(names)}؟`,
  mismatch: (nickname, title) => `دھیان سے۔ آپ انہیں ${nickname} کہتے ہیں۔ اکاؤنٹ پر نام ${title} ہے۔`,
  howMuch: (name) => `${name} کو کتنے پیسے بھیجوں؟`,
  howMuchShop: "کتنے پیسے دوں؟",
  countLikeCash: "نقد کی طرح گن لیتے ہیں۔ رقم بنانے کے لیے نوٹوں پر ٹیپ کریں۔",
  frozen: "ادائیگیاں بند ہیں۔ کوئی پیسہ نہیں گیا۔",

  // confirm, risk, guardian
  holdToPay: "ادائیگی کے لیے انگوٹھے کا نشان دبا کر رکھیں۔ یا کینسل کہیں۔",
  pleaseWait: "ذرا انتظار کریں۔ یا کینسل کہیں۔",
  tooLateToCancel: "اب منسوخ نہیں ہو سکتا۔ آپ کا بینک جواب دے رہا ہے۔ ذرا انتظار کریں۔",
  confirmUnknown: "بینک سے جواب نہیں آیا۔ دوبارہ کوشش سے پہلے اپنی پچھلی ادائیگیاں دیکھ لیں۔",
  cancelWindow: (reasons, seconds) => `ذرا رکیں۔ ${reasons} آپ اگلے ${seconds} سیکنڈ میں کینسل کہہ سکتے ہیں۔`,
  guardPause: (reasons) =>
    `رکیں۔ کیا فون پر کوئی آپ سے یہ کروا رہا ہے؟ ${reasons} میں نے آپ کے سرپرست سے دیکھنے کو کہا ہے۔ ذرا انتظار کریں۔`,
  guardianWaiting: "ابھی سرپرست کے جواب کا انتظار ہے۔ روکنے کے لیے کینسل کہیں۔",
  guardianAllowed: "آپ کے سرپرست نے ہاں کر دی۔",
  guardianBlocked: "آپ کے سرپرست نے یہ ادائیگی روک دی۔ کوئی پیسہ نہیں گیا۔",
  blocked: (reasons) => `میں نے یہ ادائیگی روک دی۔ ${reasons} اگر کوئی جلدی مچا رہا ہے تو فون بند کریں اور اپنے بینک کو کال کریں۔`,
  paid: (amount, name) => `ہو گیا۔ ${name} کو ${amount} بھیج دیے۔`,
  receipt: (ref) => `آپ کی رسید کا نمبر ${ref} پر ختم ہوتا ہے۔`,
  failed: (reason) => `ادائیگی نہیں ہو سکی۔ ${reason} کوئی پیسہ نہیں گیا۔`,
  cancelled: "منسوخ ہو گیا۔ کوئی پیسہ نہیں گیا۔",
  paymentError: "معاف کیجیے، کچھ گڑبڑ ہو گئی۔ کوئی پیسہ نہیں گیا۔",
  passkeyCancelled: "فنگر پرنٹ مکمل نہیں ہوا۔",

  // freeze
  frozenNow: "آپ کا اکاؤنٹ بند کر دیا گیا ہے۔ اس سے کوئی پیسہ نہیں جا سکتا۔",
  unfrozen: "آپ کا اکاؤنٹ دوبارہ کھل گیا ہے۔ اب آپ پیسے بھیج سکتے ہیں۔",
  unfreezeFailed: "فنگر پرنٹ نہیں چلا۔ اکاؤنٹ ابھی بند ہے۔ دوبارہ دبائیں، یا کینسل کہیں۔",

  // camera
  scanBill: "بل کو کیمرے کے سامنے رکھیں۔ میں بتاتا رہوں گا۔",
  scanNote: "نوٹ کو کیمرے کے سامنے رکھیں۔",
  scanQr: "کیمرا QR کوڈ کی طرف کریں۔",
  cameraClosed: "کیمرا بند ہو گیا۔",
  bill: (biller, month, amount, due) => `یہ آپ کا ${biller} کا ${month} کا بل ہے۔ ${amount} دینے ہیں، ${due} تک۔`,
  note: (amount) => `یہ نوٹ ${amount} کا ہے۔`,
  qrBad: "یہ ادائیگی کا کوڈ نہیں ہے۔ کچھ ادا نہیں ہوا۔",
  qrFor: (name) => `یہ کوڈ "${name}" کا ہے۔`,
  qrNoName: "اس کوڈ پر دکان کا نام نہیں ہے۔",

  // scam check
  pasteMessage: "پیغام شیئر یا پیسٹ کریں۔ میں آپ کے لیے دیکھ لوں گا۔",
};
