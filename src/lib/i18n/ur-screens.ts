// Urdu for the Munshi screens (mirrors en-screens.ts). ur.test.ts fails if a string is left in English.
// Spoken Pakistani Urdu, "aap", short. Wording awaits a native speaker's review (FEATURES.md).
import { APP_NAME } from "@/config/app";
import { enScreens } from "./en-screens";

const digits = (code: string) => code.split("").join(" ");

export const urScreens: typeof enScreens = {
  common: {
    cancel: "منسوخ کریں",
    done: "ٹھیک ہے",
    back: "واپس",
    skip: "چھوڑیں",
    next: "اگلا",
    previous: "پچھلا",
    continue: "آگے چلیں",
    sayAgain: "دوبارہ سنائیں",
    menu: "مینو",
    nothingLeft: "آپ کے اکاؤنٹ سے کچھ نہیں گیا",
    page: (n, of) => `صفحہ ${n}، کل ${of}`,
    step: (n, of) => `مرحلہ ${n}، کل ${of}`,
    seconds: (n) => `${n} سیکنڈ`,
  },

  strip: { audio: { earphones: "ایئرفون", phone: "فون", speaker: "اسپیکر", vibration: "وائبریشن" } },

  onboarding: {
    language: enScreens.onboarding.language, // asks in both languages, so the same in both
    reader: {
      title: "کیا آپ ٹاک بیک یا سکرین ریڈر استعمال کرتے ہیں؟",
      yes: "جی ہاں",
      no: "جی نہیں",
      arrive: "کیا آپ ٹاک بیک یا کوئی اور سکرین ریڈر استعمال کرتے ہیں؟ سننے کے لیے کسی ایک کو چھوئیں۔ چننے کے لیے دوبارہ چھوئیں۔",
    },
    welcome: {
      title: `${APP_NAME} میں خوش آمدید`,
      hint: "شروع کرنے کے لیے کہیں بھی دبا کر رکھیں",
      arrive: `${APP_NAME} میں خوش آمدید۔ میں آواز سے بینکاری میں آپ کی مدد کرتا ہوں۔ شروع کرنے کے لیے سکرین پر کہیں بھی دبا کر رکھیں۔`,
    },
    listen: {
      title: "نجی باتیں آپ کو کیسے بتاؤں؟",
      earphones: "ایئرفون",
      phone: "فون کان سے لگا کر",
      vibration: "صرف وائبریشن",
      arrive: "آپ کا بیلنس جیسی نجی باتیں آپ کو کیسے بتاؤں؟ سننے کے لیے کسی ایک کو چھوئیں۔ چننے کے لیے دوبارہ چھوئیں۔",
    },
    passkey: {
      title: "انگوٹھا آپ کا دستخط ہے",
      idle: "یہاں انگوٹھا رکھیں",
      creating: "فنگر پرنٹ لگائیں",
      done: "محفوظ ہو گیا",
      failed: "یہ نہیں ہوا",
      again: "دوبارہ دبائیں",
      arrive: "اب اپنا دستخط بنائیں۔ سکرین پر انگوٹھا رکھیں۔ پھر فون آپ کا فنگر پرنٹ مانگے گا۔",
    },
    guardian: {
      title: "کسی بھروسے والے کو شامل کریں",
      qr: "اسکین کے لیے کوڈ دکھائیں",
      code: "نمبر بتائیں",
      qrTitle: "ان سے کہیں یہ اسکین کریں",
      codeTitle: "انہیں یہ نمبر بتائیں",
      qrAlt: "جوڑنے کا کوڈ",
      arrive: "کسی بھروسے والے کو شامل کریں، جیسے بیٹا یا بیٹی۔ اگر کوئی بڑی ادائیگی غلط لگے تو انہیں پیغام جائے گا۔",
      arriveQr: "ان سے کہیں اپنے فون پر Family Guard کھولیں اور آپ کی سکرین اسکین کریں۔",
      arriveCode: (code) => `انہیں یہ نمبر بتائیں: ${digits(code)}۔`,
      arrivePaired: (name) => `${name} بڑی ادائیگیوں پر نظر رکھیں گے۔`,
    },
    sounds: {
      title: "آوازیں پہچانیں",
      play: "آوازیں سنیں",
      again: "دوبارہ سنیں",
      finish: "ختم",
      done: "ہو گیا",
      careful: "دھیان سے",
      stopped: "روک دیا",
      notUnderstood: "سمجھ نہیں آیا",
      frozen: "رقم بھیجنا بند ہے",
      family: "گھر والوں کو اطلاع",
      arrive: "ہر آواز کے ساتھ اپنی تھرتھراہٹ ہے، تاکہ آپ محسوس کر سکیں کہ کیا ہوا۔ سننے کے لیے دبائیں۔",
    },
  },

  home: {
    title: APP_NAME,
    surface: `${APP_NAME} سے بات کریں۔ دبا کر رکھیں، یا ایک بار چھوئیں، پھر بولیں۔`,
    talk: "بات کریں",
    word: { listening: "سن رہا ہوں", thinking: "سوچ رہا ہوں", speaking: "بول رہا ہوں", error: "سمجھ نہیں آیا" },
    hint: {
      idle: "بات کرنے کے لیے کہیں بھی دبا کر رکھیں",
      listening: "بات ختم ہو تو چھوڑ دیں",
      thinking: "بات کرنے کے لیے کہیں بھی دبا کر رکھیں",
      speaking: "روکنے کے لیے دبا کر رکھیں",
      error: "دبا کر رکھیں اور دوبارہ بولیں",
      frozen: "کھولنے کے لیے دبا کر بات کریں",
    },
    arrive: "کہیں بھی دبا کر رکھیں اور بولیں۔ مینو کے لیے سوائپ کریں۔",
  },

  confirm: {
    title: "ادائیگی کریں؟",
    mismatch: "نام نہیں ملتا",
    cooldown: "ادائیگی سے پہلے ذرا رکیں",
    cooldownHint: "منسوخ کرنے کے لیے نیچے سوائپ کریں",
    signing: "فنگر پرنٹ لگائیں",
    sent: "بھیج دیا",
    notSent: "نہیں بھیجا",
    cancelled: "منسوخ",
    arrive: {
      ready: "ادائیگی کے لیے سکرین پر انگوٹھا رکھے رکھیں۔ روکنا ہو تو چھوڑ دیں۔",
      mismatch: "دھیان سے۔ اکاؤنٹ پر نام کچھ اور ہے۔",
      cooldown: "ادائیگی سے پہلے ذرا سوچ لیں۔ آپ کسی بھی وقت منسوخ کر سکتے ہیں۔",
      signing: "اب اپنا فنگر پرنٹ لگائیں۔",
      cancelled: "منسوخ ہو گیا۔ کوئی پیسہ نہیں گیا۔",
    },
  },

  guard: {
    question: "کیا فون پر کوئی آپ سے یہ کروا رہا ہے؟",
    yes: "ہاں، روک دیں",
    no: "نہیں، یہ میری مرضی ہے",
    waiting: (name) => `${name} سے پوچھ رہا ہوں`,
    stillWaiting: "ابھی انتظار ہے۔ جواب آنے تک کچھ نہیں جائے گا۔",
    blocked: (name) => `${name} نے اسے روک دیا`,
    allowed: (name) => `${name} نے ہاں کر دی`,
    nobody: "آپ کے سرپرست",
    arrive: {
      asking: "رکیں۔ کیا فون پر کوئی آپ سے یہ کروا رہا ہے؟ دھوکے باز اکثر فون کر کے جلدی مچاتے ہیں۔",
      waiting: (name) => `میں نے ${name} سے یہ ادائیگی دیکھنے کو کہا ہے۔ ان کے جواب تک کچھ نہیں جائے گا۔`,
      blocked: (name) => `روک دیا گیا۔ ${name} نے اسے روک دیا۔ آپ کے اکاؤنٹ سے کچھ نہیں گیا۔`,
      allowed: (name) => `${name} نے ہاں کر دی۔ اب آپ ادائیگی کر سکتے ہیں۔`,
    },
  },

  menu: {
    title: "مینو",
    arrive: "مینو۔ سننے کے لیے کسی چیز کو چھوئیں۔ چننے کے لیے دوبارہ چھوئیں۔ مزید کے لیے سوائپ کریں۔",
  },

  scam: {
    title: "پیغام چیک کریں",
    paste: "پیغام پیسٹ کریں",
    voiceNote: "وائس نوٹ سنائیں",
    listening: "اب وائس نوٹ چلائیں",
    analysing: "جانچ رہا ہوں",
    verdict: { scam: "دھوکا لگتا ہے", suspicious: "ہوشیار رہیں", ok: "دھوکے کی نشانی نہیں ملی" },
    quote: "پیغام میں لکھا ہے",
    another: "دوسرا پیغام چیک کریں",
    emptyClipboard: "پیسٹ کرنے کو کچھ نہیں ہے۔ پہلے پیغام کاپی کریں، پھر پیسٹ دبائیں۔",
    arrive: {
      input: "کوئی پیغام کاپی کریں، پھر پیسٹ دبائیں۔ یا فون کے پاس وائس نوٹ چلائیں۔",
      listening: "اب وائس نوٹ چلائیں۔ میں سن رہا ہوں۔",
    },
  },

  settings: {
    title: "سیٹنگز",
    rate: { label: "بولنے کی رفتار", slow: "آہستہ", normal: "عام رفتار", fast: "تیز" },
    detail: { label: "تفصیل", short: "مختصر جواب", full: "پورا جواب" },
    privacy: { label: "پرائیویسی" },
    guardian: { label: "سرپرست", none: "سرپرست شامل کریں" },
    cameraTone: { label: "کیمرے کی آواز", on: "کیمرے کی آواز چالو", off: "کیمرے کی آواز بند" },
    ear: {
      ...enScreens.settings.ear, // the one-time check is spoken in English: ear mode plays English recordings only
      label: "نجی باتیں کان پر سنیں",
      on: "کان پر: چالو",
      off: "کان پر: بند",
    },
    language: { label: "زبان", value: "اردو" },
    screenReader: { label: "سکرین ریڈر", on: "سکرین ریڈر: چالو", off: "سکرین ریڈر: بند" },
    spoken: (label, value) => `${label}: ${value}۔ بدلنے کے لیے دوبارہ چھوئیں۔`,
    arrive: "سیٹنگز۔ سننے کے لیے کسی سیٹنگ کو چھوئیں۔ بدلنے کے لیے دوبارہ چھوئیں۔",
  },

  ear: enScreens.ear, // ear mode plays English recordings only, so this cover never shows in Urdu

  frozen: {
    frozen: "رقم بھیجنا بند ہے",
    locked: "لاک ہے",
    unfreeze: "رقم بھیجنا کھولیں",
    unlock: "کھولنے کے لیے انگوٹھا رکھیں",
    arrive: {
      frozen: "رقم بھیجنا بند ہے۔ آپ کے اکاؤنٹ سے کچھ نہیں جا سکتا۔ کھولنے کے لیے کہیں بھی دبا کر بات کریں۔",
      locked: "لاک ہے۔ کھولنے کے لیے سکرین پر انگوٹھا رکھیں۔",
    },
  },

  amount: {
    title: "کتنے پیسے؟",
    arrive: "نقد کی طرح گننے کے لیے نوٹ چھوئیں۔ پھر ٹھیک ہے دبائیں۔",
  },
};
