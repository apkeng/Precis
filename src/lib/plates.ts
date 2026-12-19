// Which drawn scene, in which inks, goes with a story.

import type { EventSummary } from '../api';
import { deskOf, type Desk, type PageDef } from './edition';

/** The scenes of each desk. "base" is the desk's first drawing. A scene with
 * words is preferred when the headline has one of them. */
const DESK_SCENES = {
  Nation: [
    ['base', /\b(parliament|lok sabha|rajya sabha|bill)\b/i],
    ['ballot', /\b(polls?|elections?|voters?|electoral|bypolls?|ballot)\b/i],
    ['gate', /\b(republic day|memorial|delhi|tributes?|dies|heritage)\b/i],
    ['train', /\b(rail\w*|trains?|metro|highway|expressway|bridge|corridor)\b/i],
  ],
  World: [
    ['base', null],
    ['ship', /\b(trade|tariffs?|fta|exports?|imports?|ships?|shipping|ports?|straits?|hormuz)\b/i],
    ['flags', /\b(summit|leaders|g-?20|g-?7|brics|saarc|quad|asean|un|treaty|declaration|mous?|talks)\b/i],
    ['plane', /\b(visits?|airlines?|flights?|airport|aircraft)\b/i],
  ],
  Polity: [
    ['base', /\b(bench|constitution|constitutional)\b/i],
    ['gavel', /\b(sc|hc|courts?|judges?|verdict|bail|convict\w*|plea|judicial)\b/i],
    ['statute', /\b(bills?|acts?|laws?|amendments?|rules|ordinance|code)\b/i],
    ['podium', /\b(minister|cm|governor|speaker|party|congress|bjp|opposition|assembly|polls?)\b/i],
  ],
  Economy: [
    ['base', /\b(rbi|repo|growth|gdp|inflation|markets?|sensex|rupee|shares?)\b/i],
    ['factory', /\b(industr\w*|manufactur\w*|factory|plants?|steel|coal|power|makers?)\b/i],
    ['market', /\b(prices?|retail|consumers?|gst|food|traders?|sales)\b/i],
    ['harvest', /\b(farm\w*|crops?|agricultur\w*|wheat|rice|paddy|msp|fertili[sz]ers?)\b/i],
  ],
  Science: [
    ['base', /\b(rockets?|crewed|gaganyaan|moon|lunar)\b/i],
    ['microscope', /\b(virus|vaccines?|disease|cells?|genes?|genetic|researchers|study|drugs?|cancer)\b/i],
    ['chip', /\b(ai|chips?|semiconductors?|data|digital|cyber|software|quantum|tech)\b/i],
    ['satellite', /\b(satellites?|orbit\w*|isro|nasa|space|telescope)\b/i],
  ],
  Environment: [
    ['base', /\b(himalaya\w*|glaciers?|earthquake|landslides?|mountains?)\b/i],
    ['turbines', /\b(solar|wind|renewables?|energy|emissions?|carbon|climate)\b/i],
    ['wetland', /\b(wetlands?|birds?|ramsar|rivers?|lakes?|water|species|wildlife)\b/i],
    ['sapling', /\b(forests?|trees?|plantation|biodiversity|conservation|green)\b/i],
  ],
  Society: [
    ['base', /\b(census|caste|population|women)\b/i],
    ['school', /\b(schools?|education|students?|teachers?|universit\w+|exams?|meal)\b/i],
    ['clinic', /\b(health|hospitals?|doctors?|patients?|nurses?|medical|deaths?)\b/i],
    ['village', /\b(villages?|rural|tribal|tribes?|housing|workers?|mgnrega)\b/i],
  ],
  Security: [
    ['base', /\b(border|infiltrat\w*|prison|police|security)\b/i],
    ['radar', /\b(missiles?|drones?|defence|drdo|radar|surveillance)\b/i],
    ['jet', /\b(air force|iaf|jets?|fighters?|aircraft|airstrikes?)\b/i],
    ['patrol', /\b(navy|naval|coast guard|maritime|warships?|submarines?|sea)\b/i],
  ],
  Ethics: [
    ['base', null],
    ['compass', null],
    ['crossroads', null],
    ['lamp', null],
  ],
} as const satisfies Record<Desk, readonly (readonly [string, RegExp | null])[]>;

export type SceneName = (typeof DESK_SCENES)[Desk][number][0] | 'storm';
export const INK_COUNT = 4;

export interface PlateChoice {
  scene: SceneName;
  ink: number;
  mirror: boolean;
}

const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

/** The story's own plate: always the same for the same story. */
function ownPlate(e: EventSummary): PlateChoice {
  const h = hash(e.id + e.date);
  const scenes = DESK_SCENES[deskOf(e)];
  const fits = scenes.filter(([, words]) => words?.test(e.title));
  // Security pictures are specific (a jet, a radar): don't hand one out at random.
  const pool = fits.length ? fits : deskOf(e) === 'Security' ? scenes.slice(0, 1) : scenes;
  const scene: SceneName = /\b(cyclon\w*|hurricanes?|typhoons?|floods?|monsoon|heavy rains?)\b/i.test(e.title)
    ? 'storm'
    : pool[(h >>> 6) % pool.length][0];
  return { scene, ink: h % INK_COUNT, mirror: (h >>> 4) % 2 === 1 };
}

const arranged = new Map<string, PlateChoice>();

export const plateOf = (e: EventSummary): PlateChoice => arranged.get(e.id) ?? ownPlate(e);

/** Settle the plates of a whole edition, so that no desk page repeats the
 * picture or the inks of the page before it. */
export function arrangePlates(pages: PageDef[]) {
  let before: PlateChoice | undefined;
  for (const p of pages) {
    if (p.kind !== 'front' && p.kind !== 'stories') continue;
    const e = p.events[0];
    const plate = { ...ownPlate(e) };
    const names: SceneName[] = DESK_SCENES[deskOf(e)].map(([name]) => name);
    if (plate.scene === before?.scene && plate.scene !== 'storm')
      plate.scene = names[(names.indexOf(plate.scene) + 1) % names.length];
    if (plate.ink === before?.ink) plate.ink = (plate.ink + 1) % INK_COUNT;
    arranged.set(e.id, plate);
    before = plate;
  }
}
