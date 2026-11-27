// Simulated Sahulat Bank ledger over the Store: balances, payees, transfers, bills (via kuickpay.ts).
// Everything else in the demo is real; only settlement is simulated.
import type { BillInfo, PaymentIntent, Payee, QrInfo, Txn } from "@/lib/contracts";
import type { Store } from "@/server/store/store";
import type { AccountSummary, BankAdapter, BankResult, TxnQuery } from "./adapter";

export class MockBankAdapter implements BankAdapter {
  constructor(private readonly store: Store) {}

  async getSummary(): Promise<AccountSummary> {
    throw new Error("not implemented");
  }
  async listTransactions(query?: TxnQuery): Promise<Txn[]> {
    throw new Error("not implemented");
  }
  async listPayees(): Promise<Payee[]> {
    throw new Error("not implemented");
  }
  async lookupBill(consumerNumber: string): Promise<BillInfo | null> {
    throw new Error("not implemented");
  }
  async resolveQr(payload: string): Promise<QrInfo> {
    throw new Error("not implemented");
  }
  async transfer(intent: PaymentIntent): Promise<BankResult> {
    throw new Error("not implemented");
  }
  async payBill(intent: PaymentIntent): Promise<BankResult> {
    throw new Error("not implemented");
  }
}
