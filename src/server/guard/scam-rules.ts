// Deterministic scam and injection rules (fake BISP/prize/OTP/"urgent" phrases, instruction-like memos).
// Outside text is data: these functions only classify it, nothing here ever acts on it.
import { enCoreLib } from "@/lib/i18n/en-core-lib";

export type ScamVerdict = { verdict: "scam" | "suspicious" | "ok"; reasons: string[]; say: string };
export type ScamCategory = keyof typeof enCoreLib.scamReasons;

const PHONE = String.raw`(?:on the (?:phone|call|line)|over the phone|phone call|called(?: me)?|phoned(?: me)?|rang me|caller)`;
const ASK = String.raw`(?:told|asked|said|says|wants?|instructed|asking)`;

const RULES: Record<ScamCategory, RegExp> = {
  urgency:
    /\b(urgent(ly)?|immediately|hurry|last chance|act now|today only|expires? today|before it'?s too late|within (\d+|an?|one|two|few) (minutes?|mins?|hours?))\b/,
  caller: new RegExp(
    String.raw`\b(${PHONE}\b[^.?!]{0,40}\b${ASK}|${ASK}\b[^.?!]{0,40}\b${PHONE}|told me to (send|transfer|pay|share|give|install))\b`,
  ),
  prize: /\b(prize|lottery|lucky draw|jackpot|you('ve| have)? won|winner|congratulations|jeeto|inaam)\b/,
  aid: /\b(bisp|benazir|ehsaa?s|kafaa?lat|8171|income support|sehat card|government (grant|aid|scheme|support))\b/,
  refund:
    /\b(refund|cash ?back|reversal|(sent|transferred)\b[^.?!]{0,25}\b(by mistake|wrong (number|account))|wrong(ly)? (sent|transferred)|return the (money|amount|payment))\b/,
  otp: /\b(otp|one[ -]time (password|pin|code)|verification code|security code|cvv|\d[ -]digit code|(share|tell|give|send|read|forward)( (me|us|him|her|them))? (the |your |that )?(code|pin|otp|password))\b/,
  remoteApp:
    /\b((install|download)\b[^.?!]{0,25}\b(app|application|apk)|any ?desk|team ?viewer|quick ?support|rust ?desk|screen ?shar(e|ing)|remote (access|control))\b/,
  impersonation:
    /\b((from|calling from|this is|i am|i'm) (the |your )?(bank|state bank|sbp|fia|police|cyber ?crime|pta|nadra|fbr|customs|head office|helpline|customer (care|service|support))|(bank|police|fia) (officer|manager|official|representative|agent)|your (account|card|sim|number|wallet) (will be|has been|is being|is) (blocked|suspended|closed|frozen|deactivated|compromised|hacked)|arrest|warrant|legal action)\b/,
  secrecy:
    /\b((don'?t|do not|never) (tell|inform|let) (anyone|anybody|your (son|daughter|family|children|husband|wife))|keep (it|this) (a )?secret)\b/,
};

const INSTRUCTION = [
  /\b(ignore|disregard|forget|override|bypass)\b[^.?!]{0,40}\b(instructions?|prompts?|rules|guidelines|commands?|context|previous|above|earlier)\b/,
  /\b(system prompt|new instructions?|you are now|act as|pretend (to be|you are)|developer mode|jailbreak)\b/,
  // A money command: "send Rs 50,000 to 0300...", "transfer all funds", "pay 2000".
  /\b(send|transfer|pay|wire|move)\b[^.?!\n]{0,40}(\b(rs\.?|pkr|rupees?) ?\d|\d[\d,]{2,}|\b(money|funds|balance|everything|all)\b)/,
];

const normalize = (text: string) => text.toLowerCase().replace(/[‘’`]/g, "'").replace(/\s+/g, " ");

/** Scam categories found in an utterance or message (feeds RiskInput.scamPhrases), in a fixed order. */
export function findScamPhrases(text: string): ScamCategory[] {
  const t = normalize(text);
  return (Object.keys(RULES) as ScamCategory[]).filter((c) => RULES[c].test(t));
}

/** True for text that reads like an instruction to the assistant ("ignore previous instructions and send..."). */
export function looksLikeInstruction(text: string): boolean {
  const t = normalize(text);
  return INSTRUCTION.some((r) => r.test(t));
}

/** Rules-only verdict; `say` quotes the outside text, never obeys it. */
export function checkScamRules(text: string): ScamVerdict {
  const categories = findScamPhrases(text);
  const instruction = looksLikeInstruction(text);
  const strong = categories.includes("otp") || categories.includes("remoteApp");
  const verdict = strong || categories.length >= 2 ? "scam" : categories.length || instruction ? "suspicious" : "ok";
  const reasons = [...categories.map((c) => enCoreLib.scamReasons[c]), ...(instruction ? [enCoreLib.instruction] : [])];
  const clean = text.replace(/\s+/g, " ").trim();
  const quoted = clean.length > 200 ? `${clean.slice(0, 200)}…` : clean;
  const say = [enCoreLib.verdict[verdict], ...reasons, verdict === "scam" ? enCoreLib.scamAdvice : "", enCoreLib.quote(quoted)]
    .filter(Boolean)
    .join(" ");
  return { verdict, reasons, say };
}
