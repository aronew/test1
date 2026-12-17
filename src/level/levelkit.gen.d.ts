export interface KitTemplate { id: string; type: string; arch: string | null; group: string; w: number; h: number; rows: string[]; links: any[]; rnd: any[]; markers: any[]; flags: string[] }
export interface KitRoom { uid: number; id: string | null; type: string; arch: string | null; outside: boolean; template: string; x: number; y: number; w: number; h: number; depth: number; hidden: boolean; parent: number | null; exitTo: string | null; lock: string | null }
export interface KitMob { kind: string; x: number; y: number; room: number; tier: number; elite: boolean }
export interface KitMarker { type: string; x: number; y: number; room: number }
export interface KitLevel {
  ok: boolean; seed: number; theme: string; size: string; w: number; h: number; grid: string[]; rooms: KitRoom[]; mobs: KitMob[]; loot: KitMarker[]; stats: any;
  /** Result of walking the finished level with the hero's jump. */
  check: { ok: boolean; missed: string[]; lost: string[]; back: boolean };
  /** Per column: the row where the topmost room starts; everything above is open sky. Null for roofed styles. */
  sky: number[] | null;
}
export const THEMES: Record<string, { name: string; rhythm: string[]; sky: boolean; note: string }>;
export const SIZES: Record<string, number>;
export function generate(opts: { templates: KitTemplate[]; theme: string; size: string; seed: number }): KitLevel;
export function checkLevel(L: KitLevel): KitLevel['check'];
export class Rand { constructor(seed: number); float(): number; int(n: number): number; chance(p: number): boolean }
export function placeMobs(level: { at(x: number, y: number): string }, rooms: KitRoom[], rng: Rand, opts: any): { mobs: (KitMob & { canBeElite: boolean })[]; platforms: number; budget: number };
