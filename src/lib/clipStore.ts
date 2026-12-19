// One signed-in reader's clippings. The backend holds them, so they follow
// the reader to any browser; this keeps a copy here to show at once, and any
// change the backend hasn't taken yet (offline, or the tab closed too soon),
// which is sent again until it has.

import type { EventSummary } from '../api';

export interface Clip {
  event: EventSummary;
  note: string;
}

/** The backend's side of it. `save` without a note keeps the note there. */
export interface ClipRemote {
  clippings: () => Promise<Clip[]>;
  saveClipping: (eventId: string, note?: string) => Promise<Clip>;
  removeClipping: (eventId: string) => Promise<unknown>;
}

/** A change waiting to be sent. */
type Pending = { event: EventSummary; saved: true; note?: string } | { saved: false };

export type SyncStatus = 'loading' | 'saved' | 'saving' | 'offline';

type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem' | 'removeItem'>;

interface Kept {
  clips: Clip[];
  pending: Record<string, Pending>;
}

/** Refused for good (no such story, note too long), so not worth resending. */
const refused = (err: unknown) => [400, 404, 409, 422].includes((err as { status?: number })?.status ?? 0);

const unsent = (clips: Clip[]): Kept['pending'] =>
  // Oldest first, so they're saved in the order they were clipped.
  Object.fromEntries(
    [...clips].reverse().map((c) => [c.event.id, { event: c.event, saved: true, note: c.note || undefined }]),
  );

const NOTE_DELAY_MS = 700;
export const NOTE_LIMIT = 5000;

export class ClipStore {
  clips: Clip[];
  status: SyncStatus;
  private pending: Kept['pending'];
  private readonly key: string;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private sending: Promise<void> | null = null;
  /** Counts changes made or sent, to spot a list fetched before one. */
  private version = 0;
  private closed = false;

  /** Without a `remote` (sample data) clippings stay in this browser. */
  constructor(
    uid: string,
    private readonly remote: ClipRemote | null,
    private readonly storage: Storage,
    private readonly onChange: () => void,
  ) {
    this.key = `precis.clippings.${uid}`;
    let kept: Partial<Kept> = {};
    try {
      const was = JSON.parse(storage.getItem(this.key) ?? '{}') ?? {};
      // A bare list is from before clippings synced: send it all up once.
      kept = Array.isArray(was) ? { clips: was, pending: remote ? unsent(was) : {} } : was;
    } catch {
      // Unreadable: start from the backend's list.
    }
    this.clips = kept.clips ?? [];
    this.pending = kept.pending ?? {};
    this.status = remote ? 'loading' : 'saved';
    if (remote) void this.refresh();
  }

  has = (id: string) => this.clips.some((c) => c.event.id === id);

  add(event: EventSummary) {
    if (this.has(event.id)) return;
    this.clips = [{ event, note: '' }, ...this.clips];
    this.change(event.id, { event, saved: true }, 0);
  }

  remove(id: string) {
    this.clips = this.clips.filter((c) => c.event.id !== id);
    this.change(id, { saved: false }, 0);
  }

  setNote(id: string, note: string) {
    const clip = this.clips.find((c) => c.event.id === id);
    if (!clip) return;
    this.clips = this.clips.map((c) => (c === clip ? { ...c, note } : c));
    this.change(id, { event: clip.event, saved: true, note }, NOTE_DELAY_MS);
  }

  /** Fetch the list again, to pick up changes made in other browsers. */
  async refresh(): Promise<void> {
    if (!this.remote || this.closed) return;
    await this.flush();
    const before = this.version;
    try {
      const clips = await this.remote.clippings();
      if (this.closed) return;
      if (this.version !== before) return void (await this.refresh());
      this.clips = this.withPending(clips);
      if (!Object.keys(this.pending).length) this.status = 'saved';
    } catch {
      if (this.closed) return;
      this.status = 'offline';
    }
    this.keep();
  }

  /** Send what's waiting now. Resolves when sent, or when that failed. */
  async flush(): Promise<void> {
    clearTimeout(this.timer);
    if (!this.remote) return;
    while (this.sending) await this.sending;
    if (!Object.keys(this.pending).length) return;
    this.sending = this.send(this.remote);
    await this.sending;
  }

  /** Stop, on sign-out. Nothing personal is left in this browser unless it
   * has yet to reach the backend. */
  close() {
    this.closed = true;
    clearTimeout(this.timer);
    if (this.remote && !Object.keys(this.pending).length) this.storage.removeItem(this.key);
  }

  private change(id: string, change: Pending, delay: number) {
    this.version++;
    if (this.remote) {
      const waiting = this.pending[id];
      // Saved again before its note was sent: the note still has to go.
      if (change.saved && change.note === undefined && waiting?.saved && waiting.note !== undefined)
        change = { ...change, note: waiting.note };
      this.pending = { ...this.pending, [id]: change };
      this.status = 'saving';
      clearTimeout(this.timer);
      this.timer = setTimeout(() => void this.flush(), delay);
    }
    this.keep();
  }

  private async send(remote: ClipRemote) {
    this.status = 'saving';
    this.onChange();
    let lost = false;
    for (const [id, change] of Object.entries(this.pending)) {
      try {
        const clip = change.saved ? await remote.saveClipping(id, change.note) : void (await remote.removeClipping(id));
        this.version++;
        // Changed again meanwhile: leave that to be sent too.
        if (this.pending[id] !== change) continue;
        if (clip) this.clips = this.clips.map((c) => (c.event.id === id ? clip : c));
        this.drop(id);
      } catch (err) {
        if (refused(err)) {
          if (this.pending[id] === change) this.drop(id);
        } else {
          lost = true;
          break;
        }
      }
    }
    this.sending = null;
    if (lost) this.status = 'offline';
    else if (!Object.keys(this.pending).length) this.status = 'saved';
    else if (!this.closed) this.timer = setTimeout(() => void this.flush(), NOTE_DELAY_MS);
    this.keep();
  }

  private drop(id: string) {
    const { [id]: _, ...rest } = this.pending;
    this.pending = rest;
  }

  private withPending(clips: Clip[]): Clip[] {
    let out = clips;
    for (const [id, p] of Object.entries(this.pending)) {
      const there = out.find((c) => c.event.id === id);
      if (!p.saved) out = out.filter((c) => c.event.id !== id);
      else if (!there) out = [{ event: p.event, note: p.note ?? '' }, ...out];
      else if (p.note !== undefined) out = out.map((c) => (c === there ? { ...c, note: p.note! } : c));
    }
    return out;
  }

  private keep() {
    // After sign-out only unsent changes are worth keeping.
    if (this.closed && !Object.keys(this.pending).length) {
      if (this.remote) this.storage.removeItem(this.key);
      return;
    }
    try {
      this.storage.setItem(this.key, JSON.stringify({ clips: this.clips, pending: this.pending } satisfies Kept));
    } catch {
      // Storage is full or blocked: the backend still has them.
    }
    if (!this.closed) this.onChange();
  }
}
