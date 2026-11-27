// Urdu risk reasons and scam verdicts (mirrors en-core-lib.ts). Wording awaits a native speaker's review (FEATURES.md).
// The server keeps sending reasons in English (the guardian's app matches on them); Munshi says them with urReason.
import { enCoreLib } from "./en-core-lib";
import { en as enServer } from "./en-server";
import { urServer } from "./ur-server";

export const urCoreLib: typeof enCoreLib = {
  scamReasons: {
    urgency: "جلدی کرنے کا دباؤ ہے۔",
    caller: "فون پر کوئی آپ کو بتا رہا ہے کہ کیا کریں۔",
    prize: "انعام یا لاٹری کی کہانی ہے۔",
    aid: "بی آئی ایس پی یا کسی امدادی پروگرام کا ذکر ہے۔",
    refund: "رقم واپسی یا 'غلطی سے بھیج دیے' کی کہانی ہے۔",
    otp: "کوئی کوڈ، پن یا پاس ورڈ مانگ رہا ہے۔ آپ کا بینک یہ کبھی نہیں مانگتا۔",
    remoteApp: "کوئی آپ سے ایپ لگوانا یا سکرین دکھانا چاہتا ہے۔",
    impersonation: "کوئی خود کو بینک، پولیس یا حکومت کا بندہ بتا رہا ہے۔",
    secrecy: "کوئی چاہتا ہے کہ آپ یہ بات گھر والوں سے چھپائیں۔",
  },
  instruction: "اس میں ہدایات ہیں۔ میں صرف پڑھ کر سناتا ہوں، ان پر عمل نہیں کرتا۔",
  verdict: {
    scam: "یہ دھوکا لگتا ہے۔",
    suspicious: "اس پیغام سے ہوشیار رہیں۔",
    ok: "مجھے دھوکے کی عام نشانیاں نہیں ملیں۔",
  },
  scamAdvice: "پیسے نہ بھیجیں اور کوئی کوڈ نہ بتائیں۔",
  quote: (text) => `پیغام میں لکھا ہے: ${text}، بات ختم۔`,
  risk: {
    newPayee: "آپ نے اس شخص کو پہلے کبھی پیسے نہیں بھیجے۔",
    muchLarger: "یہ آپ کی عام رقم سے بہت زیادہ ہے۔",
    larger: "یہ آپ کی عام رقم سے زیادہ ہے۔",
    onCall: "آپ فون کال پر ہیں۔ دھوکے باز اکثر فون کر کے جلدی ادائیگی کرواتے ہیں۔",
    scamWords: "آپ کی بات ایک عام دھوکے جیسی لگتی ہے۔",
    lateNight: "رات بہت ہو گئی ہے۔",
    failedBefore: "پچھلی کوشش کامیاب نہیں ہوئی۔",
    tooManyFailures: "بہت سی کوششیں ناکام ہوئیں، اس لیے ادائیگیاں ابھی رکی ہوئی ہیں۔ آپ کے سرپرست مدد کر سکتے ہیں۔",
    helper: "اس وقت کوئی اور آپ کی مدد کر رہا ہے۔",
  },
};

const pairs = <T extends Record<string, unknown>>(en: T, ur: T) =>
  Object.keys(en).flatMap((k) => (typeof en[k] === "string" ? [[en[k], ur[k]] as [string, string]] : []));

// Server text that reaches Munshi's screen or voice: risk reasons and the payment errors from prepare and confirm.
const UR_BY_EN = new Map([
  ...pairs(enCoreLib.risk, urCoreLib.risk),
  ...pairs(enCoreLib.scamReasons, urCoreLib.scamReasons),
  ...pairs(enServer.payment, urServer.payment),
  ...pairs(enServer.passkey, urServer.passkey),
  ...pairs(enServer.account, urServer.account),
  ...pairs(enServer.bank, urServer.bank),
]);

/** A server reason in Urdu; "" when it has no translation, so no English leaks into an Urdu sentence. */
export const urReason = (text: string) => UR_BY_EN.get(text) ?? "";
