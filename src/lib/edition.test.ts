import { describe, expect, it } from 'vitest';
import type { EventSummary } from '../api';
import { buildEdition, deskStarts } from './edition';

const TOPICS = ['ir', 'const', 'economy', 'scitech', 'env', 'society', 'security', 'natevents'];
const events = (n: number): EventSummary[] =>
  Array.from({ length: n }, (_, i) => ({
    id: `e${i}`,
    date: '2026-12-01',
    title: `Story ${i}`,
    dek: '',
    topics: [TOPICS[(i * 7) % TOPICS.length]],
    clippingCount: 1,
    paperCount: 1,
  }));
const printed = (n: number) =>
  buildEdition(events(n)).flatMap((p) => (p.kind === 'front' || p.kind === 'stories' ? p.events.map((e) => e.id) : []));

describe('buildEdition', () => {
  it('prints every event of the period exactly once', () => {
    for (const n of [1, 3, 4, 59, 60, 61, 1185]) {
      const ids = printed(n);
      expect(ids.length).toBe(n);
      expect(new Set(ids).size).toBe(n);
    }
  });

  it('keeps each desk together and the page count even', () => {
    const pages = buildEdition(events(500));
    expect(pages.length % 2).toBe(0);
    const desks = pages.flatMap((p) => (p.kind === 'stories' ? [p.desk] : []));
    const runs = desks.filter((d, i) => d !== desks[i - 1]);
    expect(runs.length).toBe(new Set(desks).size);
    expect(deskStarts(pages).reduce((n, s) => n + s.count, 0)).toBe(497);
  });

  it('has only the front page while the rest is on its way', () => {
    expect(buildEdition(events(60), true)).toHaveLength(1);
  });
});
