// Shared types, copied verbatim from docs/07-architecture.md. Single source of truth: change the doc first.

export type Intent =
  | { type: 'balance' }
  | { type: 'history'; count?: number; day?: 'today' | 'yesterday'; payee?: string }
  | { type: 'send_money'; payee: string; amount: number }          // amount in PKR
  | { type: 'pay_bill' }                                           // leads to camera(bill) or consumer number
  | { type: 'scan'; mode: 'bill' | 'note' | 'qr' }
  | { type: 'check_message'; text?: string }
  | { type: 'freeze' } | { type: 'repeat' } | { type: 'cancel' } | { type: 'help' }
  | { type: 'unknown'; reason?: string };

export type Payee = { id: string; nickname: string; accountTitle: string; bank: string; accountTail: string; isNew: boolean };
export type Txn = { id: string; ts: string; direction: 'in' | 'out'; amount: number; counterparty: string; memo?: string; flaggedMemo?: boolean };
export type RiskLevel = 'low' | 'medium' | 'high' | 'blocked';
export type RiskAssessment = { level: RiskLevel; reasons: string[]; cooldownSeconds: number; requiresGuardian: boolean };
export type PaymentIntent = {
  id: string; kind: 'transfer' | 'bill' | 'qr'; payeeId: string; payeeName: string; accountTitle: string; accountTail: string;
  amount: number; currency: 'PKR'; nonce: string; expiresAt: string; status: 'pending' | 'awaiting_guardian' | 'approved' | 'executed' | 'rejected' | 'expired';
  risk: RiskAssessment; readBack: string; // exactly what Verbi speaks before the hold
};
export type BillInfo = { biller: string; consumerNumber: string; month: string; amountDue: number; dueDate: string; amountAfterDue?: number };
export type QrInfo = { kind: 'merchant' | 'p2p'; payeeName?: string; iban?: string; raastId?: string; amount?: number; city?: string; valid: boolean; raw: string };
export type VerbiEvent = { id: number; ts: string; channel: 'mirror' | 'guardian' | 'bank' | 'redteam'; type: string; payload: unknown };
/** Pakistani rupee notes in circulation (camera note mode, the "count it like cash" picker). */
export type Denomination = 10 | 20 | 50 | 100 | 500 | 1000 | 5000;
