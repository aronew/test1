// Everything the hero can hold: blades for the main hand, bows, guns, sigils and shields for the off-hand, and the
// brands that change what a slam leaves behind. Each piece has one rule that sets it apart from the plain one of its kind.
// The numbers here are the whole of the tuning: change a line and the piece changes with it.

import type { RangedKind } from '../config';
import type { Stat } from './stats';

export type Effect = 'bleed' | 'poison' | 'burn';

/** What each lasting effect does to a foe. Bleed stacks; the others are refreshed by a new dose. */
export const EFFECT: Record<Effect, { dps: number; secs: number; stacks: number; color: number; css: string }> = {
  bleed: { dps: 6, secs: 4, stacks: 3, color: 0xd8303a, css: '#ff6a6a' },
  poison: { dps: 4, secs: 7, stacks: 1, color: 0x7dff8a, css: '#8dff9a' },
  burn: { dps: 9, secs: 3, stacks: 1, color: 0xff9a40, css: '#ffb060' },
};

/** Damage multiplier by tier, and how a tier is written after a name. */
export const EFFECTS: Effect[] = ['bleed', 'poison', 'burn'];

export const TIER_MULT = [1, 1.25, 1.55];
export const TIER_MARK = ['', '+', '++'];

export type GearRule = 'backstab' | 'reach' | 'venom' | 'slag' | 'twin' | 'pool' | 'thorns';

export interface GearDef {
  slot: 'main' | 'off' | 'slam' | 'skill';
  /** The stats it follows: points in the higher of them multiply its damage. */
  stats: Stat[];
  /** Which weapon it handles like. */
  kind: RangedKind | 'sword' | 'slam' | 'grenade' | 'deploy';
  name: string;
  blurb: string;
  /** Damage against the plain piece of its kind. */
  dmg: number;
  /** Left on whatever it hits. */
  effect?: Effect;
  rule?: GearRule;
  /** Glow of the pickup. */
  tint: number;
  /** The plain piece of its kind: handed out by the rules in LOADOUT, never rolled as loot. */
  base?: boolean;
}

export const GEAR: Record<string, GearDef> = {
  // ---- blades
  sword: { slot: 'main', kind: 'sword', stats: ['ire'], name: 'Wakeblade', blurb: 'An honest edge.', dmg: 1, tint: 0xffe2a8, base: true },
  rasp: { slot: 'main', kind: 'sword', stats: ['ire'], name: 'Gutting Rasp', blurb: 'Bites shallow, but every cut bleeds, and the bleeding stacks.', dmg: 0.8, effect: 'bleed', tint: 0xff6a6a },
  fang: { slot: 'main', kind: 'sword', stats: ['ire', 'guile'], name: 'Mire Fang', blurb: 'Poisons, and cuts half again as deep into anything already poisoned.', dmg: 0.9, effect: 'poison', rule: 'venom', tint: 0x8dff9a },
  slag: { slot: 'main', kind: 'sword', stats: ['ire'], name: 'Slagbrand', blurb: 'The third stroke sets foes alight and leaves the floor burning.', dmg: 1, rule: 'slag', tint: 0xffb060 },
  pike: { slot: 'main', kind: 'sword', stats: ['ire', 'grit'], name: 'Longarm', blurb: 'Reaches a third further. Hits a little softer.', dmg: 0.9, rule: 'reach', tint: 0xcfe4ff },
  shiv: { slot: 'main', kind: 'sword', stats: ['guile'], name: 'Backbiter', blurb: 'Twice the damage in the back. A little less to the face.', dmg: 0.9, rule: 'backstab', tint: 0xd8b0ff },
  // ---- bows
  bow: { slot: 'off', kind: 'bow', stats: ['guile'], name: 'Thornbow', blurb: 'Hold to draw. A full draw pierces.', dmg: 1, tint: 0xffe2a8, base: true },
  barb: { slot: 'off', kind: 'bow', stats: ['guile', 'ire'], name: 'Bramblebow', blurb: 'Barbed heads. Whatever they hit bleeds.', dmg: 0.85, effect: 'bleed', tint: 0xff6a6a },
  mirebow: { slot: 'off', kind: 'bow', stats: ['guile'], name: 'Mirebow', blurb: 'Arrows dipped in something green.', dmg: 0.85, effect: 'poison', tint: 0x8dff9a },
  twin: { slot: 'off', kind: 'bow', stats: ['guile'], name: 'Twinstring', blurb: 'Looses two arrows at once, each a little weaker.', dmg: 0.62, rule: 'twin', tint: 0xcfe4ff },
  // ---- guns
  gun: { slot: 'off', kind: 'gun', stats: ['guile'], name: 'Emberlock', blurb: 'Two barrels. Loud. Kicks like a mule.', dmg: 1, tint: 0xffe2a8, base: true },
  slaglock: { slot: 'off', kind: 'gun', stats: ['guile', 'ire'], name: 'Slaglock', blurb: 'Hot shot. What it hits catches fire.', dmg: 0.85, effect: 'burn', tint: 0xffb060 },
  // ---- sigils
  cast: { slot: 'off', kind: 'cast', stats: ['guile'], name: 'Cinder Sigil', blurb: 'Opens a rift: one cut to the far wall holds every foe in front of you, then bursts.', dmg: 1, tint: 0xffe2a8, base: true },
  pyre: { slot: 'off', kind: 'cast', stats: ['guile', 'ire'], name: 'Pyre Sigil', blurb: 'A rift of fire: it bursts into flame, and the floor under each foe keeps burning.', dmg: 0.8, effect: 'burn', rule: 'pool', tint: 0xffb060 },
  blight: { slot: 'off', kind: 'cast', stats: ['guile', 'grit'], name: 'Blight Sigil', blurb: 'A rift of rot: each foe it held is left poisoned, standing in a pool of it.', dmg: 0.7, effect: 'poison', rule: 'pool', tint: 0x8dff9a },
  // ---- shields
  shield: { slot: 'off', kind: 'shield', stats: ['grit'], name: 'Hatchplate', blurb: 'Hold to guard your front. Raise it just as a blow lands to turn it aside.', dmg: 1, tint: 0xffe2a8, base: true },
  thorn: { slot: 'off', kind: 'shield', stats: ['grit', 'ire'], name: 'Thornplate', blurb: 'A shield with teeth: a parried foe is cut open and left bleeding.', dmg: 1, effect: 'bleed', rule: 'thorns', tint: 0xff6a6a },
  // ---- slam brands
  slam_fire: { slot: 'slam', kind: 'slam', stats: ['grit'], name: 'Pyre Brand', blurb: 'Your slam leaves the floor burning.', dmg: 1, effect: 'burn', tint: 0xffb060 },
  slam_poison: { slot: 'slam', kind: 'slam', stats: ['grit'], name: 'Blight Brand', blurb: 'Your slam leaves a pool of poison.', dmg: 1, effect: 'poison', tint: 0x8dff9a },
  // ---- grenades (Q or E; their numbers and cooldowns are in SKILL, skills.ts)
  charge: { slot: 'skill', kind: 'grenade', stats: ['ire'], name: 'Cinder Charge', blurb: 'A fused lump of coal and powder. Bursts on whatever it hits. Back in 5 s.', dmg: 1, tint: 0xffb060 },
  clutch: { slot: 'skill', kind: 'grenade', stats: ['ire', 'grit'], name: 'Scatter Clutch', blurb: 'Bursts, and throws five smaller charges that bounce where they will. Back in 16 s.', dmg: 1, tint: 0xffd27a },
  tarpot: { slot: 'skill', kind: 'grenade', stats: ['ire'], name: 'Tar Pot', blurb: 'Shatters into burning tar that keeps the floor alight. Back in 12 s.', dmg: 1, effect: 'burn', tint: 0xff7a3a },
  rotbulb: { slot: 'skill', kind: 'grenade', stats: ['guile'], name: 'Rot Bulb', blurb: 'Bursts into a spreading pool of poison. Back in 12 s.', dmg: 1, effect: 'poison', tint: 0x8dff9a },
  clapper: { slot: 'skill', kind: 'grenade', stats: ['grit'], name: 'Clapper', blurb: 'A flash and a bang: every foe near it reels, stunned. Back in 14 s.', dmg: 1, tint: 0xf0f0ff },
  lodestone: { slot: 'skill', kind: 'grenade', stats: ['grit', 'ire'], name: 'Lodestone', blurb: 'Drags every foe nearby in to it, then bursts. Back in 16 s.', dmg: 1, tint: 0xb48cff },
  // ---- deployables
  sentry: { slot: 'skill', kind: 'deploy', stats: ['guile'], name: 'Rivet Sentry', blurb: 'A little gun on three legs that shoots the nearest foe, for 10 s. Back in 14 s.', dmg: 1, tint: 0xcfe4ff },
  brazier: { slot: 'skill', kind: 'deploy', stats: ['guile', 'ire'], name: 'Brazier', blurb: 'A pot of coals that spits fire at any foe close by, for 8 s. Back in 14 s.', dmg: 1, effect: 'burn', tint: 0xffa050 },
  snare: { slot: 'skill', kind: 'deploy', stats: ['guile', 'grit'], name: 'Jaw Snare', blurb: 'Snaps shut on the first foe to step on it: held fast, bleeding, and open to harm. Back in 12 s.', dmg: 1, effect: 'bleed', tint: 0xff6a6a },
  coil: { slot: 'skill', kind: 'deploy', stats: ['guile'], name: 'Arc Coil', blurb: 'Throws sparks at the nearest foe in reach, for 9 s. Back in 15 s.', dmg: 1, tint: 0x9ad8ff },
  lantern: { slot: 'skill', kind: 'deploy', stats: ['grit'], name: 'Ward Lantern', blurb: 'A bright lamp for 20 s: it lights the room, and foes in its light take a quarter more harm. Back in 30 s.', dmg: 1, tint: 0xffe4b0 },
  grinder: { slot: 'skill', kind: 'deploy', stats: ['ire', 'guile'], name: 'Grinder', blurb: 'A wheel of teeth that runs along the floor and back, cutting what it meets, for 8 s. Back in 14 s.', dmg: 1, effect: 'bleed', tint: 0xe0e6f0 },
};

export const gearName = (id: string, tier = 0) => GEAR[id].name + (TIER_MARK[tier] ? ' ' + TIER_MARK[tier] : '');

/** Ids that can be rolled as loot, optionally only those that handle like one of `kinds`. */
export const lootIds = (kinds?: string[]) => Object.keys(GEAR).filter(id => !GEAR[id].base && (!kinds || kinds.includes(GEAR[id].kind)));
