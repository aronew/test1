// What the Stoker sells for kindling: gear that then turns up in chests, knacks the Old Hand then teaches, and a few
// standing favours. The lists and prices are in META (src/config.ts); this file turns them into a catalogue.

import { META } from '../config';
import { GEAR } from './gear';
import { KNACKS } from './perks';
import { save } from './save';

export interface Unlock {
  id: string;
  kind: 'gear' | 'knack' | 'boon';
  name: string;
  /** What sort of thing it is, in a word or two. */
  tag: string;
  blurb: string;
  price: number;
  tint: number;
  /** Shown only once this other unlock is owned. */
  needs?: string;
}

const KIND_WORD: Record<string, string> = { sword: 'Blade', bow: 'Bow', gun: 'Gun', cast: 'Sigil', shield: 'Shield', slam: 'Slam brand' };

export const UNLOCKS: Unlock[] = [
  ...META.flaskPrice.map((price, i): Unlock => ({ id: 'flask' + (i + 1), kind: 'boon', name: i ? 'A Deeper Flask II' : 'A Deeper Flask', tag: 'Every run', blurb: 'Every run starts with one more flask.', price, tint: 0x7dffb0, needs: i ? 'flask' + i : undefined })),
  ...META.pursePrice.map((price, i): Unlock => ({ id: 'purse' + (i + 1), kind: 'boon', name: 'Ember Purse' + ['', ' II', ' III'][i], tag: 'Every run', blurb: `Up to ${META.purse[i]} embers stay with you when you fall.`, price, tint: 0xffc070, needs: i ? 'purse' + i : undefined })),
  { id: 'lesson', kind: 'boon', name: 'A Longer Lesson', tag: 'Every rest stop', blurb: 'The Old Hand lays out one more knack to choose from.', price: META.lessonPrice, tint: 0x8ff5dc },
  ...META.lockedGear.filter(id => GEAR[id]).map((id): Unlock => ({ id: 'gear:' + id, kind: 'gear', name: GEAR[id].name, tag: KIND_WORD[GEAR[id].kind] + ', found in chests', blurb: GEAR[id].blurb, price: META.gearPrice, tint: GEAR[id].tint })),
  ...META.lockedKnacks.filter(k => KNACKS[k]).map((k): Unlock => ({ id: 'knack:' + k, kind: 'knack', name: KNACKS[k].name, tag: 'Knack, taught by the Old Hand', blurb: KNACKS[k].blurb, price: META.knackPrice, tint: KNACKS[k].tint })),
];

/** Can this piece of gear turn up as loot? */
export const gearOpen = (id: string) => !META.enabled || !META.lockedGear.includes(id) || save.has('gear:' + id);
/** Can the Old Hand teach this knack? */
export const knackOpen = (k: string) => !META.enabled || !META.lockedKnacks.includes(k) || save.has('knack:' + k);
/** Is this standing favour owned? */
export const boon = (id: string) => META.enabled && save.has(id);
/** What the Stoker has left to sell, cheapest first within each kind. */
export const forSale = () => UNLOCKS.filter(u => !save.has(u.id) && (!u.needs || save.has(u.needs)));
/** Embers a fallen hero's purse holds on to. */
export const purseSize = () => { let n = 0; META.purse.forEach((v, i) => { if (boon('purse' + (i + 1))) n = v; }); return n; };
/** Flasks added at the start of a run. */
export const extraFlasks = () => META.flaskPrice.filter((_, i) => boon('flask' + (i + 1))).length;
