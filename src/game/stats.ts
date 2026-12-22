// The hero's three stats. Each piece of gear follows one or two of them, and every point in a stat multiplies the damage
// of the gear that follows it. A point also adds life: most for Grit, least for Guile, and less each time in the same stat.
// Points come from Marks found in the levels. The numbers are in MARKS in config.ts.

import { MARKS } from '../config';

export type Stat = 'ire' | 'guile' | 'grit';
export const STATS: Stat[] = ['ire', 'guile', 'grit'];

export const STAT: Record<Stat, { name: string; color: number; css: string; blurb: string }> = {
  ire: { name: 'Ire', color: 0xff5a48, css: '#ff6a58', blurb: 'Blades and brute force.' },
  guile: { name: 'Guile', color: 0xb48cff, css: '#c19cff', blurb: 'Bows, guns and sigils.' },
  grit: { name: 'Grit', color: 0x6fe08a, css: '#7ce896', blurb: 'Shields, slams and staying alive.' },
};

/** The number shown for `points` in a stat (MARKS.shownFrom for none). */
export const statShown = (points: number) => points + MARKS.shownFrom;

/** What `points` in a stat multiply the damage of gear that follows it by. */
export const statMul = (points: number) => Math.pow(MARKS.dmgPerPoint, points);
/** Life the next point in a stat gives to a hero who already has `have` points in it. */
export const hpGain = (s: Stat, have: number) => Math.max(MARKS.hpMin, Math.round(MARKS.hp[s] * Math.pow(MARKS.hpFalloff, have)));
