// Urdu for the shared components on Munshi screens (mirrors en.ts): menu tiles, the cash counter, notes, the thumbprint
// and the status row. Wording awaits a native speaker's review (FEATURES.md).
import { en, type Strings } from "./en";

export const ur: Strings = {
  ...en, // bank, guardian, console and money digits stay English
  actions: {
    talk: "بات کریں",
    balance: "بیلنس",
    recent: "حالیہ لین دین",
    send: "پیسے بھیجیں",
    bill: "بل ادا کریں",
    scan: "اسکین کریں",
    check: "پیغام چیک کریں",
    freeze: "رقم بھیجنا روکیں",
    settings: "سیٹنگز",
    help: "مدد",
    repeat: "دوبارہ سنائیں",
    cancel: "منسوخ کریں",
  },
  notes: {
    name: (value) => `${value} روپے کا نوٹ`,
    count: (value, count) => `${value} روپے کے ${count} نوٹ`,
  },
  cash: {
    empty: "گننے کے لیے نوٹ چھوئیں",
    smaller: "چھوٹے نوٹ",
    fewer: "چھوٹے نوٹ چھپائیں",
    takeAway: "ایک نوٹ ہٹائیں",
    done: "ٹھیک ہے",
    hiddenTotal: "کل رقم سنائی جاتی ہے، دکھائی نہیں جاتی",
    total: "کل",
    srTotal: (n) => `کل ${n} روپے`,
    added: (note, total) => `${note} اور۔ کل ${total} روپے۔`,
    removed: (total) => (total ? `کل ${total} روپے۔` : "ابھی کچھ نہیں گنا۔"),
  },
  thumbprint: {
    idle: "یہاں انگوٹھا رکھیں",
    holding: "رکھے رکھیں",
    armed: "دستخط کے لیے دوبارہ دبائیں",
    done: "دستخط ہو گیا",
    cancelled: "منسوخ",
    disabled: "پہلے سن لیں",
    letGo: "منسوخ کرنے کے لیے چھوڑ دیں",
    instructions: "تھوڑی دیر انگوٹھا رکھے رکھیں۔ کی بورڈ پر اسپیس دبائے رکھیں، یا انٹر دو بار دبائیں۔",
    screenReader: "دستخط کے لیے دو بار ڈبل ٹیپ کریں، یا ڈبل ٹیپ کر کے دبائے رکھیں۔",
  },
  status: {
    privacy: { private: "پرائیویٹ", quiet: "خاموش", open: "کھلا" },
    audio: { earphones: "ایئرفون", phone: "فون کان پر", speaker: "اسپیکر", vibration: "صرف وائبریشن" },
    guardianOn: (name) => `${name} نظر رکھ رہے ہیں`,
    frozen: "رقم بھیجنا بند ہے",
    summary: (privacy, audio, guardian, frozen) =>
      [
        `پرائیویسی: ${privacy}`,
        `آواز: ${audio}`,
        guardian ? `${guardian} بڑی ادائیگیوں پر نظر رکھتے ہیں` : "",
        frozen ? "رقم بھیجنا بند ہے" : "",
      ]
        .filter(Boolean)
        .join("، ") + "۔",
  },
};
