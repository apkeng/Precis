// What the reader keeps. Clippings need an account, and follow it to any
// browser (see clipStore.ts). Stories read, reading days and draft answers
// need none, and live in this browser's localStorage.

import { useSyncExternalStore } from 'react';
import type { EventSummary } from '../api';
import { ClipStore, type Clip, type ClipRemote, type SyncStatus } from './clipStore';
import { addDays, today } from './dates';

interface Kept {
  read: string[];
  days: string[];
  answers: Record<string, string>;
}

interface Library extends Kept {
  /** The signed-in reader's clippings; none when signed out. */
  clips: Clip[];
  clipStatus: SyncStatus;
}

const KEY = 'precis.library';
const EMPTY: Kept = { read: [], days: [], answers: {} };

function load(): Kept {
  try {
    return { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };
  } catch {
    return EMPTY;
  }
}

let state: Library = { ...load(), clips: [], clipStatus: 'saved' };
let store: ClipStore | null = null;
const listeners = new Set<() => void>();

function set(patch: Partial<Library>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

function update(patch: Partial<Kept>) {
  set(patch);
  const { read, days, answers } = state;
  try {
    localStorage.setItem(KEY, JSON.stringify({ read, days, answers }));
  } catch {
    // Storage is full or blocked: keep it for this visit only.
  }
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

export const useLibrary = () => useSyncExternalStore(subscribe, () => state);

const showClips = () => set({ clips: store?.clips ?? [], clipStatus: store?.status ?? 'saved' });

// Back in this tab: see what changed elsewhere. Leaving it: send what's left.
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void store?.refresh();
    else void store?.flush();
  });
  window.addEventListener('focus', () => void store?.refresh());
  window.addEventListener('online', () => void store?.refresh());
}

export const library = {
  /** Open a reader's clippings; returns what closes them, on sign-out. */
  openClips(uid: string, remote: ClipRemote | null): () => void {
    const mine = new ClipStore(uid, remote, localStorage, () => store === mine && showClips());
    store = mine;
    showClips();
    return () => {
      mine.close();
      if (store !== mine) return;
      store = null;
      showClips();
    };
  },
  /** Send any change still waiting, before the sign-in that allows it ends. */
  flushClips: async () => store?.flush(),
  refreshClips: async () => store?.refresh(),
  /** Nothing is clipped while signed out. */
  addClip: (event: EventSummary) => store?.add(event),
  toggleClip: (event: EventSummary) => (store?.has(event.id) ? store.remove(event.id) : store?.add(event)),
  setNote: (id: string, note: string) => store?.setNote(id, note),
  markRead(id: string) {
    const d = today();
    if (state.read.includes(id) && state.days.includes(d)) return;
    update({
      read: state.read.includes(id) ? state.read : [...state.read, id],
      days: state.days.includes(d) ? state.days : [...state.days, d],
    });
  },
  setAnswer(id: string, text: string) {
    update({ answers: { ...state.answers, [id]: text } });
  },
};

/** Days in a row with a story read, counting back from today (or from
 * yesterday, while today's reading is still to come). */
export function streak(days: string[]): number {
  let d = today();
  if (!days.includes(d)) d = addDays(d, -1);
  let n = 0;
  while (days.includes(d)) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}
