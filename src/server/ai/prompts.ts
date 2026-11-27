// System prompts for the Groq calls. Outside text (memos, SMS, QR names) goes in a delimited data block, never in the instructions.
export const PROMPTS: Record<"intent" | "bill" | "note" | "scam", string> = {
  intent: "TODO", // return one Intent as JSON (contracts.ts), nothing else
  bill: "TODO", // read a utility bill photo into BillInfo
  note: "TODO", // identify a PKR banknote denomination
  scam: "TODO", // explain a scam verdict in plain words, quoting the message
};
