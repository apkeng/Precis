import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../api';
import type { EventList, Period } from '../api';
import { errorMessage } from './useAsync';

/** Events fetched per page. A long period can hold a thousand events, and
 * fetching them all at once is what made wide searches slow. */
export const PAGE_SIZE = 60;

export interface EventSearch {
  status: 'loading' | 'ready' | 'error';
  /** The pages loaded so far; kept from the previous search while a new
   * one loads. */
  data?: EventList;
  error?: string;
  /** When the current search started (ms), for the "please wait" notice. */
  startedAt: number;
  loadingMore: boolean;
  hasMore: boolean;
  more: () => void;
}

interface State {
  key: string;
  status: EventSearch['status'];
  data?: EventList;
  error?: string;
  startedAt: number;
  loadingMore: boolean;
}

/** The event list for a period, topic set and keyword query, a page at a
 * time. A new query supersedes the one in flight. */
export function useEventSearch(period: Period, topics: string[], q: string): EventSearch {
  const key = [period.from, period.to, topics.join(','), q.trim()].join('|');
  const [state, setState] = useState<State>({ key, status: 'loading', startedAt: Date.now(), loadingMore: false });
  const current = useRef(key);
  current.current = key;

  useEffect(() => {
    setState((s) => ({ ...s, key, status: 'loading', error: undefined, startedAt: Date.now(), loadingMore: false }));
    api.listEvents(period, topics, { q, limit: PAGE_SIZE }).then(
      (data) => current.current === key && setState((s) => ({ ...s, status: 'ready', data })),
      (err: unknown) =>
        current.current === key && setState((s) => ({ ...s, status: 'error', error: errorMessage(err) })),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const loaded = state.data?.events.length ?? 0;
  const hasMore = state.status === 'ready' && !!state.data && loaded < state.data.total;

  const more = useCallback(() => {
    if (!hasMore || state.loadingMore) return;
    setState((s) => ({ ...s, loadingMore: true }));
    api.listEvents(period, topics, { q, limit: PAGE_SIZE, offset: loaded }).then(
      (page) =>
        current.current === key &&
        setState((s) => ({
          ...s,
          loadingMore: false,
          data: s.data && { ...page, events: [...s.data.events, ...page.events] },
        })),
      (err: unknown) =>
        current.current === key &&
        setState((s) => ({ ...s, loadingMore: false, status: 'error', error: errorMessage(err) })),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, hasMore, loaded, state.loadingMore]);

  return {
    status: state.status,
    data: state.data,
    error: state.error,
    startedAt: state.startedAt,
    loadingMore: state.loadingMore,
    hasMore,
    more,
  };
}
