// Lays a list of events out as a newspaper: a front page, an index, desk
// pages of one to three stories, and a back page.

import type { EventSummary } from '../api';

export const DESKS = [
  'Nation',
  'World',
  'Polity',
  'Economy',
  'Science',
  'Environment',
  'Society',
  'Security',
  'Ethics',
] as const;
export type Desk = (typeof DESKS)[number];

const DESK_OF: Record<string, Desk> = {
  natevents: 'Nation',
  intlevents: 'World',
  ir: 'World',
  econsoc: 'Economy',
  economy: 'Economy',
  ecology: 'Environment',
  env: 'Environment',
  geo: 'Environment',
  polgov: 'Polity',
  const: 'Polity',
  gensci: 'Science',
  scitech: 'Science',
  society: 'Society',
  socjust: 'Society',
  security: 'Security',
  cases: 'Ethics',
};

/** The desk of the event's first specific topic; the broad "national" and
 * "international events" topics only decide when there is nothing else. */
export function deskOf(e: EventSummary): Desk {
  const specific = e.topics.find((t) => t !== 'natevents' && t !== 'intlevents');
  return DESK_OF[specific ?? e.topics[0]] ?? 'Nation';
}

export type PageDef =
  | { kind: 'front'; events: EventSummary[] }
  | { kind: 'index' }
  | { kind: 'stories'; desk: Desk; events: EventSummary[] }
  | { kind: 'coverage' }
  | { kind: 'back' };

/** Every event given, each once. While more are `stillComing` there's only
 * the front page: the rest would be laid out again when they arrive. */
export function buildEdition(events: EventSummary[], stillComing = false): PageDef[] {
  if (!events.length) return [];
  if (stillComing) return [{ kind: 'front', events: events.slice(0, 3) }];
  const pages: PageDef[] = [{ kind: 'front', events: events.slice(0, 3) }, { kind: 'index' }];
  const inside = events.slice(3);
  for (const desk of DESKS) {
    const list = inside.filter((e) => deskOf(e) === desk);
    for (let i = 0; i < list.length; i += 3) pages.push({ kind: 'stories', desk, events: list.slice(i, i + 3) });
  }
  // A folded paper has an even number of pages.
  if (pages.length % 2 === 0) pages.push({ kind: 'coverage' });
  pages.push({ kind: 'back' });
  return pages;
}

export interface DeskStart {
  desk: Desk;
  page: number;
  top: EventSummary;
  count: number;
}

/** Where each desk starts: its first page and that page's top story. */
export function deskStarts(pages: PageDef[]): DeskStart[] {
  return DESKS.flatMap((desk) => {
    const mine = pages.flatMap((p, page) =>
      p.kind === 'stories' && p.desk === desk ? [{ page, events: p.events }] : [],
    );
    if (!mine.length) return [];
    return [{ desk, page: mine[0].page, top: mine[0].events[0], count: mine.reduce((n, m) => n + m.events.length, 0) }];
  });
}
