// Kuickpay Bill Initiator API shapes (GetBillers -> BillInquiryV3 -> BillPaymentV3), mocked with canned bills.
// Pitch: "Kuickpay-ready"; the real sandbox needs business credentials, so only the bodies change later.
import type { BillInfo } from "@/lib/contracts";

/** BillInquiryV3: consumer number -> bill, or null if unknown. */
export async function billInquiry(consumerNumber: string): Promise<BillInfo | null> {
  throw new Error("not implemented");
}

/** BillPaymentV3: pays a looked-up bill; tranRef is our payment intent id. */
export async function billPayment(
  bill: BillInfo,
  tranRef: string,
): Promise<{ ok: true; authId: string } | { ok: false; reason: string }> {
  throw new Error("not implemented");
}
