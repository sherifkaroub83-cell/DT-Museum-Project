/**
 * Simulated payment provider module behind a clean two-function interface
 * so a real payment gateway can replace it without changing booking rules.
 */

export interface CreatePaymentInput {
  holdId: string;
  totalEgp: number;
  currency: 'EGP';
  expiresAtMs: number;
}

export interface CreatePaymentResult {
  paymentId: string;
  paymentUrl: string;
  status: 'pending';
  provider: 'simulated-test';
}

export interface ConfirmPaymentInput {
  holdId: string;
  action: 'approve' | 'refuse';
}

export interface ConfirmPaymentResult {
  paymentId: string;
  approved: boolean;
  status: 'approved' | 'refused';
  provider: 'simulated-test';
}

export async function createPayment(
  input: CreatePaymentInput,
): Promise<CreatePaymentResult> {
  return {
    paymentId: `testpay_${input.holdId}`,
    paymentUrl: `/pay/${input.holdId}`,
    status: 'pending',
    provider: 'simulated-test',
  };
}

export async function confirmPayment(
  input: ConfirmPaymentInput,
): Promise<ConfirmPaymentResult> {
  const approved = input.action === 'approve';
  return {
    paymentId: `testpay_${input.holdId}`,
    approved,
    status: approved ? 'approved' : 'refused',
    provider: 'simulated-test',
  };
}
