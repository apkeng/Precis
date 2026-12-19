import { describe, expect, it } from 'vitest';
import type { EventSummary } from '../api';
import { ClipStore, type Clip, type ClipRemote } from './clipStore';

const ev = (id: string): EventSummary => ({
  id,
  date: '2026-12-17',
  title: `Story ${id}`,
  dek: '',
  topics: ['ir'],
  clippingCount: 1,
  paperCount: 1,
});

const tick = (ms = 5) => new Promise((r) => setTimeout(r, ms));

/** The backend, shared by every browser. `down` makes it unreachable. */
class FakeBackend implements ClipRemote {
  list: Clip[] = [];
  down = false;
  private async answer<T>(fn: () => T): Promise<T> {
    await tick(1);
    if (this.down) throw Object.assign(new Error('unreachable'), { status: 0 });
    return fn();
  }
  clippings = () => this.answer(() => [...this.list]);
  saveClipping = (id: string, note?: string) =>
    this.answer(() => {
      if (id === 'gone') throw Object.assign(new Error('No event'), { status: 404 });
      const was = this.list.find((c) => c.event.id === id);
      const clip = { event: ev(id), note: note ?? was?.note ?? '' };
      this.list = was ? this.list.map((c) => (c === was ? clip : c)) : [clip, ...this.list];
      return clip;
    });
  removeClipping = (id: string) => this.answer(() => void (this.list = this.list.filter((c) => c.event.id !== id)));
}

function browser() {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  };
}

const open = async (backend: ClipRemote | null, storage = browser()) => {
  const store = new ClipStore('u1', backend, storage, () => {});
  await tick(10);
  return store;
};
const ids = (s: { clips: Clip[] }) => s.clips.map((c) => c.event.id);

describe('ClipStore', () => {
  it('shows one browser’s clippings, notes and removals in another', async () => {
    const backend = new FakeBackend();
    const laptop = await open(backend);
    laptop.add(ev('a'));
    laptop.add(ev('b'));
    laptop.setNote('a', 'Sendai');
    expect(laptop.status).toBe('saving');
    await laptop.flush();
    expect(laptop.status).toBe('saved');

    const phone = await open(backend);
    expect(ids(phone)).toEqual(['b', 'a']);
    expect(phone.clips[1].note).toBe('Sendai');

    phone.remove('b');
    await phone.flush();
    await laptop.refresh();
    expect(ids(laptop)).toEqual(['a']);
  });

  it('keeps the note when a story is clipped again in a browser that hadn’t caught up', async () => {
    const backend = new FakeBackend();
    const phone = await open(backend);
    await backend.saveClipping('a', 'written on the laptop');
    phone.add(ev('a'));
    await phone.flush();
    expect(phone.clips).toEqual([{ event: ev('a'), note: 'written on the laptop' }]);
  });

  it('holds changes made offline, across a reload, and sends them later', async () => {
    const backend = new FakeBackend();
    await backend.saveClipping('old');
    const storage = browser();
    const store = await open(backend, storage);
    backend.down = true;
    store.add(ev('a'));
    store.setNote('a', 'offline note');
    store.remove('old');
    await store.flush();
    expect(store.status).toBe('offline');

    const reloaded = await open(backend, storage);
    expect(ids(reloaded)).toEqual(['a']);
    backend.down = false;
    await reloaded.refresh();
    expect(reloaded.status).toBe('saved');
    expect(backend.list).toEqual([{ event: ev('a'), note: 'offline note' }]);
  });

  it('doesn’t lose a change made while the list is being fetched', async () => {
    const backend = new FakeBackend();
    await backend.saveClipping('a');
    const store = new ClipStore('u1', backend, browser(), () => {});
    store.add(ev('b'));
    await tick(30);
    expect(ids(store)).toEqual(['b', 'a']);
    expect(backend.list.length).toBe(2);
  });

  it('keeps typing that happens while an earlier note is being sent', async () => {
    const backend = new FakeBackend();
    const store = await open(backend);
    store.add(ev('a'));
    await store.flush();
    store.setNote('a', 'one');
    const sending = store.flush();
    store.setNote('a', 'one two');
    await sending;
    expect(store.clips[0].note).toBe('one two');
    await store.flush();
    expect(backend.list[0].note).toBe('one two');
  });

  it('gives up on a change the backend refuses', async () => {
    const store = await open(new FakeBackend());
    store.add(ev('gone'));
    await store.refresh();
    expect(ids(store)).toEqual([]);
    expect(store.status).toBe('saved');
  });

  it('leaves nothing behind on sign-out unless it is still unsent', async () => {
    const backend = new FakeBackend();
    const storage = browser();
    const store = await open(backend, storage);
    store.add(ev('a'));
    await store.flush();
    expect(storage.data.size).toBe(1);
    store.close();
    expect(storage.data.size).toBe(0);

    const again = await open(backend, storage);
    backend.down = true;
    again.setNote('a', 'unsent');
    await again.flush();
    again.close();
    expect(storage.data.size).toBe(1);
  });

  it('sends up clippings kept from before they synced', async () => {
    const backend = new FakeBackend();
    const storage = browser();
    storage.setItem('precis.clippings.u1', JSON.stringify([{ event: ev('b'), note: 'n' }, { event: ev('a'), note: '' }]));
    const store = await open(backend, storage);
    await tick(20);
    expect(ids(store)).toEqual(['b', 'a']);
    expect(backend.list).toEqual([{ event: ev('b'), note: 'n' }, { event: ev('a'), note: '' }]);
  });

  it('keeps sample-data clippings in the browser', async () => {
    const storage = browser();
    const store = await open(null, storage);
    store.add(ev('a'));
    store.close();
    expect(ids(await open(null, storage))).toEqual(['a']);
  });
});
