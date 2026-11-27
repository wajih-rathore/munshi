// Urdu for the shared components on Munshi screens (mirrors en.ts): the thumbprint and the status row.
// Wording awaits a native speaker's review (FEATURES.md).
import { en, type Strings } from "./en";

export const ur: Strings = {
  ...en, // bank, guardian, console, menu tiles, cash counter and money digits stay English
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
