// Admin endpoints of precis-backend. Every call carries the signed-in
// user's Firebase ID token; the backend rejects anyone who isn't internal.

import { requestJson } from '../api/http';

export interface Edition {
  id: string;
  paper: string;
  date: string;
  pages: number;
  pagesDone: number;
  status: 'processing' | 'ready' | 'failed';
  error: string | null;
  createdAt: string;
  uploadedBy: string | null;
  /** Articles by status: ready, off_syllabus, failed, processing. */
  clippings: Partial<Record<ArticleStatus, number>>;
  events: number;
}

export type ArticleStatus = 'processing' | 'ready' | 'off_syllabus' | 'failed';

export interface Article {
  id: string;
  page: number | null;
  title: string;
  status: ArticleStatus;
  error: string | null;
  eventId: string | null;
  eventTitle: string | null;
}

export type SubscriberStatus = 'new' | 'payment_pending' | 'active' | 'expired';

export interface Subscriber {
  uid: string;
  email: string;
  name: string | null;
  /** Reference the reader puts in the UPI payment note. */
  ref: string;
  status: SubscriberStatus;
  createdAt: string;
  paymentConfirmedAt: string | null;
  paymentEmailSentAt: string | null;
  activatedAt: string | null;
  activatedBy: string | null;
  /** Last day (inclusive) of access, YYYY-MM-DD. */
  accessUntil: string | null;
  loginEmailSentAt: string | null;
}

export interface SubscriberCounts {
  accounts: number;
  /** Readers who pressed Confirm payment at least once. */
  paymentConfirmed: number;
  awaitingActivation: number;
  active: number;
}

export function adminApi(baseUrl: string, idToken: () => Promise<string>) {
  const base = baseUrl.replace(/\/+$/, '');
  const call = async <T>(path: string, init?: RequestInit) =>
    requestJson<T>(base, path, {
      ...init,
      headers: { Authorization: `Bearer ${await idToken()}` },
    });

  return {
    me: () => call<{ email: string }>('/admin/me'),
    editions: () => call<{ editions: Edition[]; papers: string[] }>('/admin/editions'),
    articles: (id: string) => call<{ articles: Article[] }>(`/admin/editions/${encodeURIComponent(id)}/articles`),
    subscribers: () => call<{ counts: SubscriberCounts; subscribers: Subscriber[] }>('/admin/subscribers'),
    /** Add `days` of access (0 only resends) and email the reader a sign-in link. */
    sendLoginEmail: (uid: string, days: number) =>
      call<Subscriber>(`/admin/subscribers/${encodeURIComponent(uid)}/login-email`, {
        method: 'POST',
        body: JSON.stringify({ days }),
      }),
    /** One PDF (text or scanned), or scanned page images in page order. */
    upload(files: File | File[], paper: string, date: string) {
      const form = new FormData();
      for (const file of Array.isArray(files) ? files : [files]) form.append('file', file);
      form.append('paper', paper);
      form.append('date', date);
      return call<Edition>('/editions/pdf', { method: 'POST', body: form });
    },
  };
}

export type AdminApi = ReturnType<typeof adminApi>;
