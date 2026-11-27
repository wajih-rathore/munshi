// Private lines for the ear, built from recorded clips (public/audio/en/<id>.wav, see its README): the browser's
// own voice can't be panned to the earpiece, a recorded clip can. Pure; unit-tested against amountInWords.
import type { PaymentIntent } from "@/lib/contracts";
import { amountParts, type Vocabulary } from "@/lib/money";

const CLIPS: Vocabulary = {
  under100: (n) => [String(n)], // one clip per number word, 0 to 99
  hundred: "hundred", thousand: "thousand", lakh: "lakh", crore: "crore",
  rupee: "rupee", rupees: "rupees", and: "and", paisa: "paisa",
};

/** 84350 -> ["84", "thousand", "3", "hundred", "50", "rupees"] */
export const amountClips = (amount: number) => amountParts(amount, CLIPS);

const digits = (s: string) => s.replace(/\D/g, "").split("");

/** Names can't be recorded ahead: the payee is "this person" at the ear, and the face is on the screen. */
export const earLines = {
  balance: (amount: number) => ["your-balance-is", ...amountClips(amount)],
  readBack: (i: Pick<PaymentIntent, "kind" | "amount" | "accountTail">) =>
    i.kind === "bill"
      ? ["pay", ...amountClips(i.amount), "account-ending", ...digits(i.accountTail)]
      : ["send", ...amountClips(i.amount), "to", "this-person", "account-ending", ...digits(i.accountTail)],
  paid: (amount: number) => ["you-have", "sent", ...amountClips(amount), "to", "this-person"],
};
