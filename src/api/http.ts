import { TOPIC_IDS } from '../topics';
import type {
  AskAnswer,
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

  return {
    listEvents(period, topics) {
      // All topics is the same as no filter; an empty selection must still
      // be sent, as an empty list.
      const all = TOPIC_IDS.every((t) => topics.includes(t));
      const filter = all ? '' : `&topics=${encodeURIComponent(topics.join(','))}`;
      return call<EventList>(`/events?${range(period)}${filter}`);
    },
    getEvent: (id) => call<EventDetail>(`/events/${encodeURIComponent(id)}`),
    ask: (id, question, period) =>
      call<AskAnswer>(`/events/${encodeURIComponent(id)}/ask`, post({ question, ...period })),
    trace: (id, period) => call<Trace>(`/events/${encodeURIComponent(id)}/trace?${range(period)}`),
    eventQuiz: (id) => signedCall<Quiz>(`/events/${encodeURIComponent(id)}/quiz`),
    createQuiz: (request: QuizRequest) => signedCall<Quiz>('/quizzes', post(request)),
    stats: () => call<IndexStats>('/stats'),
  };
}
