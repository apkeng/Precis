// The reader's account and paid quiz access, on precis-backend. Every call
// carries the signed-in reader's Firebase ID token.

import { requestJson } from './http';

export type AccountStatus = 'new' | 'payment_pending' | 'active' | 'expired';

export interface Account {
  email: string;
  name: string | null;
  internal: boolean;
  status: AccountStatus;
  quizAccess: boolean;
  /** Last day (inclusive) of paid access, YYYY-MM-DD. */
  accessUntil: string | null;
  paymentConfirmedAt: string | null;
  /** Reference the reader puts in the UPI payment note. */
  ref: string;
  priceInr: number;
  days: number;
}

export function accountApi(baseUrl: string, idToken: () => Promise<string>) {
  const base = baseUrl.replace(/\/+$/, '');
  const call = async <T>(path: string, init?: RequestInit) =>
    requestJson<T>(base, path, { ...init, headers: { Authorization: `Bearer ${await idToken()}` } });

  return {
    get: () => call<Account>('/account'),
    confirmPayment: () => call<Account>('/account/confirm-payment', { method: 'POST' }),
  };
}

export type AccountApi = ReturnType<typeof accountApi>;
