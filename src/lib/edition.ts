// Lays a list of events out as a newspaper: a front page, a contents page,
// section pages of one to three stories, and a back page.

import type { EventSummary } from '../api';
import { TOPIC_IDS } from '../topics';

export interface Section {
  /** As on the contents page. */
  name: string;
  /** As on the tabs, where there's little room. */
  tab: string;
  topics: string[];
}

/** The paper's sections: the syllabus topics in the order of the topic list
 * (see topics.ts), with those that cover the same ground under one name.
 * National Events has no section: its stories go under their other topics. */
export const SECTIONS: Section[] = [
  { name: 'International Events & Relations', tab: 'International', topics: ['intlevents', 'ir'] },
  { name: 'Economy & Social Development', tab: 'Economy', topics: ['econsoc', 'economy'] },
  { name: 'Environment & Ecology', tab: 'Environment', topics: ['ecology', 'env'] },
  { name: 'Polity & Governance', tab: 'Polity', topics: ['polgov', 'const'] },
  { name: 'General Science & Tech', tab: 'Science', topics: ['gensci', 'scitech'] },
  { name: 'Indian Society', tab: 'Society', topics: ['society'] },
  { name: 'Geography', tab: 'Geography', topics: ['geo'] },
  { name: 'Social Justice', tab: 'Social Justice', topics: ['socjust'] },
  { name: 'Security', tab: 'Security', topics: ['security'] },
  { name: 'Case Studies', tab: 'Case Studies', topics: ['cases'] },
];

/** The topics the paper can be filtered by: all but National Events. */
export const PAPER_TOPIC_IDS = TOPIC_IDS.filter((t) => t !== 'natevents');

/** The topics to print for a reader's selection. National Events isn't offered
 * in the paper, so it can't keep in stories whose other topics are all off: it
 * only counts when every other topic is on, for the stories with no other tag.
 * Selected alone (in the list or quiz), it leaves the paper unfiltered. */
export function paperTopics(selected: string[]): string[] {
  const own = selected.filter((t) => t !== 'natevents');
  const all = PAPER_TOPIC_IDS.every((t) => own.includes(t));
  return all || (selected.length > 0 && !own.length) ? TOPIC_IDS : own;
}

/** Where a story tagged National Events and nothing else goes. */
const DOMESTIC = SECTIONS.find((s) => s.topics.includes('polgov'))!;

/** An event is printed once, under its main (first) topic other than National
 * Events. With topics switched off, under the first one still `on`, if any.
 * The exception: international events that are also tagged Society or Social
 * Justice always go under International Events. */
export function sectionOf(e: EventSummary, on?: string[]): Section {
  const own = e.topics.filter((t) => t !== 'natevents');
  const topics = own.filter((t) => !on || on.includes(t));
  const abroad = topics.includes('intlevents') && (topics.includes('society') || topics.includes('socjust'));
  const main = abroad ? 'intlevents' : (topics[0] ?? own[0]);
  return SECTIONS.find((s) => s.topics.includes(main)) ?? DOMESTIC;
}

/** The themes the plates are drawn for (see plates.ts). */
const DESKS = [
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

/** The theme to picture: the event's first specific topic. The broad
 * "national" and "international events" only decide when there is nothing else. */
export function deskOf(e: EventSummary): Desk {
  const specific = e.topics.find((t) => t !== 'natevents' && t !== 'intlevents');
  return DESK_OF[specific ?? e.topics[0]] ?? 'Nation';
}

export type PageDef =
  | { kind: 'front'; events: EventSummary[] }
  | { kind: 'index' }
  | { kind: 'stories'; section: Section; events: EventSummary[] }
  | { kind: 'coverage' }
  | { kind: 'back' };

/** Every event given, each once. While more are `stillComing` there's only
 * the front page: the rest would be laid out again when they arrive. */
export function buildEdition(events: EventSummary[], topics?: string[], stillComing = false): PageDef[] {
  if (!events.length) return [];
  if (stillComing) return [{ kind: 'front', events: events.slice(0, 3) }];
  const pages: PageDef[] = [{ kind: 'front', events: events.slice(0, 3) }, { kind: 'index' }];
  const inside = events.slice(3);
  for (const section of SECTIONS) {
    const list = inside.filter((e) => sectionOf(e, topics) === section);
    for (let i = 0; i < list.length; i += 3) pages.push({ kind: 'stories', section, events: list.slice(i, i + 3) });
  }
  // A folded paper has an even number of pages.
  if (pages.length % 2 === 0) pages.push({ kind: 'coverage' });
  pages.push({ kind: 'back' });
  return pages;
}

export interface SectionStart {
  section: Section;
  page: number;
  count: number;
}

/** Where each section starts: its first page, and how many stories it has. */
export function sectionStarts(pages: PageDef[]): SectionStart[] {
  return SECTIONS.flatMap((section) => {
    const mine = pages.flatMap((p, page) =>
      p.kind === 'stories' && p.section === section ? [{ page, events: p.events }] : [],
    );
    if (!mine.length) return [];
    return [{ section, page: mine[0].page, count: mine.reduce((n, m) => n + m.events.length, 0) }];
  });
}
