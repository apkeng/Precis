import { TOPIC_IDS } from '../topics';
import type {
  EventDetail,
  EventList,
  IndexStats,
  Period,
  PrecisApi,
  Quiz,
  QuizRequest,
  Trace,
} from './types';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Fetch JSON from precis-backend, turning failures into ApiError with the
 * backend's `detail` message. A FormData body is sent as multipart. */
export async function requestJson<T>(base: string, path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (typeof init?.body === 'string') headers.set('Content-Type', 'application/json');
  let res: Response;
  try {
    res = await fetch(base + path, { ...init, headers });
  } catch {
    throw new ApiError(0, `Couldn't reach the Précis backend at ${base}.`);
  }
  if (!res.ok) {
    let detail = res.statusText;
    try {
      const body = await res.json();
      if (typeof body.detail === 'string') detail = body.detail;
    } catch {
      // keep statusText
    }
    throw new ApiError(res.status, detail);
  }
  return res.json() as Promise<T>;
}

const LIST_CACHE_MS = 5 * 60_000;

/** PrecisApi backed by precis-backend at `baseUrl`. Quiz calls carry the
 * signed-in reader's ID token from `token`, when there is one. */
export function httpApi(baseUrl: string, token: () => Promise<string | null> = async () => null): PrecisApi {
  const base = baseUrl.replace(/\/+$/, '');
  const call = <T>(path: string, init?: RequestInit) => requestJson<T>(base, path, init);
  const signedCall = async <T>(path: string, init?: RequestInit) => {
    const t = await token();
    return call<T>(path, t ? { ...init, headers: { Authorization: `Bearer ${t}` } } : init);
  };

  const range = (p: Period) => `from=${p.from}&to=${p.to}`;
  const post = (body: unknown): RequestInit => ({ method: 'POST', body: JSON.stringify(body) });

  // Event lists are cached for a few minutes, so going back to a period
  // (or the chronology asking for the same one) doesn't wait on the network
  // again. A failed request isn't kept.
  const lists = new Map<string, { at: number; list: Promise<EventList> }>();

  return {
    listEvents(period, topics, options = {}) {
      // All topics is the same as no filter; an empty selection must still
      // be sent, as an empty list.
      const all = TOPIC_IDS.every((t) => topics.includes(t));
      let path = `/events?${range(period)}`;
      if (!all) path += `&topics=${encodeURIComponent(topics.join(','))}`;
      const q = options.q?.trim();
      if (q) path += `&q=${encodeURIComponent(q)}`;
      if (options.limit !== undefined) path += `&limit=${options.limit}`;
      if (options.offset) path += `&offset=${options.offset}`;

      const hit = lists.get(path);
      if (hit && Date.now() - hit.at < LIST_CACHE_MS) return hit.list;
      const list = call<EventList>(path);
      lists.set(path, { at: Date.now(), list });
      list.catch(() => lists.get(path)?.list === list && lists.delete(path));
      return list;
    },
    // An event's analysis and chronology are for signed-in readers.
    getEvent: (id) => signedCall<EventDetail>(`/events/${encodeURIComponent(id)}`),
    trace: (id, period) => signedCall<Trace>(`/events/${encodeURIComponent(id)}/trace?${range(period)}`),
    eventQuiz: (id) => signedCall<Quiz>(`/events/${encodeURIComponent(id)}/quiz`),
    createQuiz: (request: QuizRequest) => signedCall<Quiz>('/quizzes', post(request)),
    stats: () => call<IndexStats>('/stats'),
  };
}
