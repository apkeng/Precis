import { describe, expect, it } from 'vitest';
import type { EventSummary } from '../api';
import { TOPIC_IDS } from '../topics';
import { SECTIONS, buildEdition, paperTopics, sectionOf, sectionStarts } from './edition';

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

  it('keeps each section together and the page count even', () => {
    const pages = buildEdition(events(500));
    expect(pages.length % 2).toBe(0);
    const names = pages.flatMap((p) => (p.kind === 'stories' ? [p.section.name] : []));
    const runs = names.filter((d, i) => d !== names[i - 1]);
    expect(runs.length).toBe(new Set(names).size);
    expect(sectionStarts(pages).reduce((n, s) => n + s.count, 0)).toBe(497);
  });

  it('has a section for every syllabus topic but National Events, in the topic list’s order', () => {
    expect(SECTIONS.flatMap((s) => s.topics).sort()).toEqual(TOPIC_IDS.filter((t) => t !== 'natevents').sort());
    const firsts = SECTIONS.map((s) => TOPIC_IDS.indexOf(s.topics[0]));
    expect(firsts).toEqual([...firsts].sort((a, b) => a - b));
  });

  it('files an event under its main topic, or the first one switched on', () => {
    const e = { ...events(1)[0], topics: ['natevents', 'gensci', 'security'] };
    expect(sectionOf(e).name).toBe('General Science & Tech');
    expect(sectionOf(e, ['security', 'scitech']).name).toBe('Security');
  });

  const under = (topics: string[], on?: string[]) => sectionOf({ ...events(1)[0], topics }, on).name;

  it('files national events under their other topics', () => {
    expect(under(['natevents', 'society'])).toBe('Indian Society');
    expect(under(['polgov', 'socjust', 'natevents'])).toBe('Polity & Governance');
    // Also when National Events is the only topic switched on.
    expect(under(['natevents', 'economy'], ['natevents'])).toBe('Economy & Social Development');
    // With no other topic at all: domestic news, so Polity & Governance.
    expect(under(['natevents'])).toBe('Polity & Governance');
  });

  it('files international events tagged Society or Social Justice as news', () => {
    expect(under(['socjust', 'intlevents'])).toBe('International Events & Relations');
    expect(under(['society', 'natevents', 'intlevents'])).toBe('International Events & Relations');
    // Without both kinds of tag (or with one switched off) the main topic decides.
    expect(under(['society', 'polgov'])).toBe('Indian Society');
    expect(under(['polgov', 'intlevents'])).toBe('Polity & Governance');
    expect(under(['society', 'intlevents'], ['society'])).toBe('Indian Society');
  });

  it('never filters the paper by National Events', () => {
    const but = (...off: string[]) => TOPIC_IDS.filter((t) => !off.includes(t));
    expect(paperTopics(TOPIC_IDS)).toEqual(TOPIC_IDS);
    expect(paperTopics(but('natevents'))).toEqual(TOPIC_IDS);
    expect(paperTopics(but('economy'))).toEqual(but('economy', 'natevents'));
    expect(paperTopics(['natevents'])).toEqual(TOPIC_IDS);
    expect(paperTopics([])).toEqual([]);
  });

  it('has only the front page while the rest is on its way', () => {
    expect(buildEdition(events(60), undefined, true)).toHaveLength(1);
  });
});
