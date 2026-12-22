// A generated level: the merged collision grid from the room stitcher plus everything derived from it
// (room lookup, wall depth, back-wall openings, light and prop placement).

import { WAYPAD } from '../game/waypad';
import { generate as kitGenerate, placeMobs, Rand, KitLevel, KitRoom, KitTemplate } from './levelkit.gen.js';
import roomLibrary from '../data/rooms-keep.json';
import arenaRooms from '../data/rooms-arena.json';
import wardRooms from '../data/rooms-ward.json';
import { BOSS, T } from '../config';
import { biomeOf, BOSS_LOOK, WARD_HALL, type Biome, type FloraKind, type Look, type Wild } from './districts';
import { Rng, fbm, hash2 } from '../core/util';
import { OPENINGS, TILE, WINDOWS, WindowKind } from '../render/kit';

export interface Room {
  uid: number;
  type: string;
  x: number;
  y: number;
  w: number;
  h: number;
  depth: number;
  parent: number | null;
  /** The node's name in the level script: 'start', 'cross', 'key', 'gate', 'exitA', 'exitB' or null. */
  id: string | null;
  /** Which room family the architect built: cells, hall, tower, roof, or null for service rooms. */
  arch: string | null;
  /** The template it was built from (a flipped one ends in ~f). */
  template: string;
  /** Open-air room: no back wall, the sky shows. */
  outside: boolean;
  /** Behind a walled-up doorway. */
  hidden: boolean;
  visited: boolean;
  cleared: boolean;
}
export interface MobSpawn { kind: string; x: number; y: number; room: number; tier: number; elite: boolean }
export interface Marker { type: string; x: number; y: number; room: number }
/**
 * A column of cells that blocks the way until it is opened: a locked gate (needs the key), a walled-up doorway (break it),
 * a door that opens for embers, one of a rest stop's two doors that open only for a fast or an unhurt hero (after a
 * boss the second asks for a fight without a single wound), or a boss arena's own door, which stands open until the
 * fight starts and shuts until it is over.
 */
export interface Gate { kind: 'lock' | 'secret' | 'paid' | 'speed' | 'streak' | 'flawless' | 'arena'; x: number; y0: number; y1: number; open: boolean }

export { BIOMES, biomeOf, WARD_HALL } from './districts';
export type { Biome, Look, Theme } from './districts';
/** What a level is: one of the districts, the rest stop after it, or a boss's arena. */
export type LevelKind = 'level' | 'rest' | 'boss';
/** What the rest stop between two levels is called. */
export const REST_PLACE = { name: 'The Still Lock', line: 'A breath between descents' };
export interface LightDef { x: number; y: number; r: number; color: [number, number, number]; intensity: number; flicker: boolean; kind: string }
export interface Prop { kind: string; x: number; y: number; variant: number; flip: boolean; len?: number }
/** Something big growing behind the action in a place that is not the station: where it stands (the floor line), how tall, and the seed it is drawn from. */
export interface Flora { kind: FloraKind; x: number; y: number; h: number; seed: number; glow?: [number, number, number] }
/**
 * Something set into the back wall: one of the window frames (`obs`, `ports`, `port`), a whole section left open to the
 * far station (`open`), a machinery recess (`deep`), or one of the tileset's backdrop pieces (`cooling`, `shaft`).
 * Measured in cells; windows keep their art's own proportions, so theirs are fractional.
 */
export type BayKind = WindowKind | 'open' | 'deep' | 'cooling' | 'shaft';
/** `art`: for a place's own opening, the kit art it is cut and framed with (no extension, before -frame / -opening-mask); `glass` if it is glazed. */
export interface Bay { x: number; y: number; w: number; h: number; kind: BayKind; art?: string; glass?: boolean }
/** A ground-kit panel set into the rock: which of the place's plates, where the top-left of its art lies and its size (cells), and whether it is mirrored. */
export interface PlateAt { i: number; x: number; y: number; w: number; h: number; flip: boolean }
/** Wall skins, in the order the renderer keeps them. A cell's `skin` is the index + 1. */
const SKIN = { hull: 1, green: 2, brace: 3, deep: 4, service: 5, truss: 6 };

/** Enemy mix for the first biome (share of quantity). Earlier rows get first pick of platforms. */
const ROSTER = [
  { kind: 'husk', qf: 2.3, minPfSize: 6, pfCost: 1, canBeElite: true },
  { kind: 'archer', qf: 1.5, minPfSize: 5, pfCost: 1, canBeElite: true },
  { kind: 'moth', qf: 1.0, minPfSize: 0, pfCost: 0.3, canBeElite: false, flying: true },
  { kind: 'warden', qf: 0.65, minPfSize: 9, pfCost: 1.4, canBeElite: true },
];

const CHAR_TO_T: Record<string, number> = { '#': T.Wall, '.': T.Air, '=': T.OneWay, H: T.Ladder, i: T.Invisible, r: T.RollGap, '/': T.Wall, '\\': T.Wall };

export class Level {
  seed: number;
  depthIndex: number;
  w: number;
  h: number;
  grid: Uint8Array;
  roomAt: Int16Array;
  /** For solid cells: distance (in cells, capped) to the nearest open cell. 0 for open cells. */
  dist: Uint8Array;
  /** For open cells: distance to the nearest solid cell (capped). */
  open: Uint8Array;
  /** 1 where there is no back wall at all: the open decks. (Windows and open bays are cut out of the wall when it is painted.) */
  hole: Uint8Array;
  /** Which wall skin stands behind each cell (index + 1; 0 = default). */
  skin: Uint8Array;
  bays: Bay[] = [];
  /** The ground kit's panels, and 1 on every cell one of them covers (so the chunk there is painted, not left flat). */
  plates: PlateAt[] = [];
  plated: Uint8Array = new Uint8Array(0);
  /** 1 where a bay covers the back wall, so nothing is hung there. */
  bayAt: Uint8Array;
  /** 1 where nothing is drawn at all: the open sky above the keep, and the air of open-air rooms. */
  sky: Uint8Array;
  /** 0..1 light of the far station reaching each cell: full in the open, less through gantry framework and windows. */
  skyLight: Float32Array;
  hasSky = false;
  biome: Biome;
  /** How this level is painted and lit: its district's look. */
  look!: Look;
  gates: Gate[] = [];
  /** Plain doorways between rooms that have a gate of their own, opening as anyone comes near (column x, cells y0..y1). */
  sideDoors: { x: number; y0: number; y1: number }[] = [];
  rooms: Room[] = [];
  roomByUid = new Map<number, Room>();
  mobs: MobSpawn[] = [];
  /** Low things the hero walks up onto (waystone pads): the middle, the floor under them, how high, and how far out the top and the slope to it reach. */
  steps: { x: number; y: number; h: number; flat: number; rim: number }[] = [];
  markers: Marker[] = [];
  lights: LightDef[] = [];
  props: Prop[] = [];
  flora: Flora[] = [];
  /** Where the back of a room is broken through to the open, in a place that is not the station. */
  private breaches: { x: number; y: number; r: number }[] = [];
  spikes: { x: number; y: number }[] = [];
  start = { x: 0, y: 0 };
  tier: number;
  rest: boolean;
  /** A boss level, and the floor of its arena: the cells between its doors and the row the boss stands on. */
  boss: boolean;
  arena: { x0: number; x1: number; y: number; top: number } | null = null;
  /** A rest stop that follows a boss: its second door asks for a fight without a wound. */
  afterBoss: boolean;

  /**
   * `rest` builds the rest stop that follows level `depthIndex` instead of the level itself: no foes, a fountain, a
   * workshop and two earned vaults, dressed like the district the hero is about to enter.
   */
  constructor(seed: number, depthIndex: number, kind: LevelKind = 'level', afterBoss = false) {
    const rest = kind === 'rest';
    this.seed = seed;
    this.depthIndex = depthIndex;
    this.rest = rest;
    this.boss = kind === 'boss';
    this.afterBoss = rest && afterBoss;
    this.tier = 1 + depthIndex * 2;
    this.biome = rest ? { ...biomeOf(depthIndex + 1), name: REST_PLACE.name, line: REST_PLACE.line }
      : this.boss ? { theme: 'arena', size: 'short', name: BOSS.place, line: BOSS.line, look: BOSS_LOOK } : biomeOf(depthIndex);
    this.look = this.biome.look;
    // a district with a hall of its own (the ward's gate hall, painted as one picture) ends every level in it
    const own = !rest && !this.boss && WARD_HALL.on && this.look.id === 'ward';
    const templates = (this.boss ? [...roomLibrary, ...arenaRooms] : own ? [...roomLibrary.filter(t => t.type !== 'Exit'), ...wardRooms] : roomLibrary) as unknown as KitTemplate[];
    const L = kitGenerate({ templates, theme: rest ? 'rest' : this.biome.theme, size: this.biome.size, seed });
    // the generator walks every level with the hero's jump; one that fails the walk is not used
    if (!L.ok || !L.check || !L.check.ok) throw new Error('level generation failed for seed ' + seed);
    this.w = L.w;
    this.h = L.h;
    const n = this.w * this.h;
    this.grid = new Uint8Array(n);
    for (let y = 0; y < this.h; y++) {
      const row = L.grid[y];
      for (let x = 0; x < this.w; x++) this.grid[y * this.w + x] = CHAR_TO_T[row[x]] ?? T.Wall;
    }
    this.roomAt = new Int16Array(n).fill(-1);
    L.rooms.forEach((r, i) => {
      const room: Room = { uid: r.uid, type: r.type, x: r.x, y: r.y, w: r.w, h: r.h, depth: r.depth, parent: r.parent, id: r.id, arch: r.arch, template: r.template, outside: r.outside, hidden: r.hidden, visited: false, cleared: false };
      this.rooms.push(room);
      this.roomByUid.set(r.uid, room);
      for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) this.roomAt[y * this.w + x] = i;
    });
    // the kit's placement rules, with this game's own roster
    const M = placeMobs({ at: (x, y) => (L.grid[y] && L.grid[y][x]) || '#' }, L.rooms, new Rand((seed % 100000) * 31 + 7), {
      roster: ROSTER, density: Math.min(1.05, 0.7 + depthIndex * 0.07), tier: this.tier, extraTiers: 2, eliteWanderChance: depthIndex > 0 ? 0.5 : 0, minTotal: 20,
    });
    this.mobs = rest || this.boss ? [] : M.mobs.map(m => ({ kind: m.kind, x: m.x, y: m.y, room: m.room, tier: m.tier, elite: m.elite }));
    this.sinkSpikes(L.loot);
    this.markSky(L);
    this.cleanGrid();
    this.computeDistances();
    const rng = new Rng(seed * 7919 + 13);
    this.placeMarkers(L.loot, rng);
    this.dressWalls(rng);
    this.placeLightsAndProps(rng);
    this.dressHalls();
  }

  /** The rooms built from the ward's gate hall. */
  halls(): Room[] {
    return this.rooms.filter(r => r.template === WARD_HALL.id);
  }

  /** A hall with its painted backdrop carries its own lamps: the level's props and lights in it give way to the painting's. */
  private dressHalls() {
    if (!WARD_HALL.art) return;
    for (const h of this.halls()) {
      const inside = (p: { x: number; y: number }) => p.x >= h.x && p.x < h.x + h.w && p.y >= h.y && p.y < h.y + h.h;
      this.props = this.props.filter(p => !inside(p));
      this.lights = this.lights.filter(l => l.kind === 'door' || !inside(l));
      for (const [x, y, r, color] of WARD_HALL.lights) this.lights.push({ x: h.x + x, y: h.y + y, r, color, intensity: 0.8, flicker: false, kind: 'hall' });
    }
  }

  // ---- queries --------------------------------------------------------------------------------------------------------

  at(x: number, y: number): number {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return T.Wall;
    return this.grid[y * this.w + x];
  }
  /** Blocks movement from every side. Roll gaps block everyone except a rolling hero. */
  solid(x: number, y: number, rolling = false): boolean {
    const t = this.at(x, y);
    return t === T.Wall || t === T.Invisible || t === T.Gate || (t === T.RollGap && !rolling);
  }
  /** Drawn stone. Invisible walls, gates, roll gaps and the solid cells of the open sky are not. */
  wall(x: number, y: number): boolean {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return true;
    const i = y * this.w + x;
    return this.grid[i] === T.Wall && this.sky[i] === 0;
  }
  /** A cell whose top edge can be stood on from above without being solid: one-way platforms and ladder tops. */
  oneWayTop(x: number, y: number): boolean {
    const t = this.at(x, y);
    if (t === T.OneWay) return true;
    return t === T.Ladder && this.at(x, y - 1) !== T.Ladder && !this.solid(x, y - 1);
  }
  /**
   * Where feet at (x, y) stand on a step: its surface there, and the floor beneath it. Null where there is none, or for
   * feet above it or under its floor.
   */
  stepAt(x: number, y: number): { top: number; floor: number } | null {
    for (const s of this.steps) {
      const d = Math.abs(x - s.x), cx = Math.floor(x);
      if (d >= s.rim + 0.4 || y > s.y + 0.02 || y < s.y - s.h - 0.02) continue;
      // a little way past the rim it is the bare floor, so a quick step or roll off the slope comes down without a hop
      if (d >= s.rim && !this.solid(cx, s.y) && !this.oneWayTop(cx, s.y)) continue;
      return { top: s.y - s.h * Math.max(0, Math.min(1, (s.rim - d) / (s.rim - s.flat))), floor: s.y };
    }
    return null;
  }
  ladder(x: number, y: number): boolean {
    return this.at(x, y) === T.Ladder;
  }
  /** A ladder cell, or the hatch platform a ladder ends under: the hero climbs through it in both directions. */
  climbable(x: number, y: number): boolean {
    const t = this.at(x, y);
    return t === T.Ladder || (t === T.OneWay && this.at(x, y + 1) === T.Ladder);
  }
  /** Open cell with something to stand on directly below. */
  standable(x: number, y: number): boolean {
    const t = this.at(x, y);
    if (t !== T.Air) return false;
    return this.solid(x, y + 1) || this.at(x, y + 1) === T.OneWay;
  }
  /** Whether a pad on the floor at (x, y) leaves the hero his height over it, all the way across. (A wall beside it does no harm; a lintel would.) */
  private roomToStep(x: number, y: number): boolean {
    for (let cx = Math.floor(x - WAYPAD.rim - 0.31); cx <= Math.floor(x + WAYPAD.rim + 0.31); cx++) {
      if (!this.solid(cx, y - 1) && (this.solid(cx, y - 2) || this.solid(cx, y - 3))) return false;
    }
    return true;
  }
  /** Whether a cell is out in the open: under the sky, in a room with nothing behind it, or in a gantry room whose only wall is lattice. */
  openAt(x: number, y: number): boolean {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return false;
    const i = y * this.w + x;
    return this.hole[i] === 1 || this.skin[i] === SKIN.truss;
  }

  roomOf(x: number, y: number): Room | null {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return null;
    const i = this.roomAt[(y | 0) * this.w + (x | 0)];
    return i < 0 ? null : this.rooms[i];
  }
  /** True if a straight line between two points (cells) is not blocked by walls. */
  lineOfSight(x0: number, y0: number, x1: number, y1: number): boolean {
    const dx = x1 - x0, dy = y1 - y0;
    const d = Math.hypot(dx, dy);
    const steps = Math.ceil(d / 0.4);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (this.solid(Math.floor(x0 + dx * t), Math.floor(y0 + dy * t))) return false;
    }
    return true;
  }
  /** Marches a ray and returns the distance to the first wall (or max). */
  raycast(x0: number, y0: number, dx: number, dy: number, max: number): number {
    const step = 0.2;
    for (let d = 0; d < max; d += step) {
      if (this.solid(Math.floor(x0 + dx * d), Math.floor(y0 + dy * d))) return d;
    }
    return max;
  }

  // ---- build steps ------------------------------------------------------------------------------------------------------

  /**
   * Finds the plain doorways between rooms that sit side by side: a gap through the wall between them, stone over it and
   * under it, as tall as a kit's gates come. A share of them, chosen by hash, get a gate. Never next to a gate already there.
   */
  private placeSideDoors(share: number) {
    const seen = new Set<string>();
    for (const a of this.rooms) for (const b of this.rooms) {
      if (a === b || a.x + a.w !== b.x) continue;
      const y0 = Math.max(a.y, b.y), y1 = Math.min(a.y + a.h, b.y + b.h) - 1;
      for (let y = y0; y <= y1; y++) {
        const x = b.x;
        if (this.at(x, y) !== T.Air || this.at(x, y - 1) === T.Air) continue;
        let e = y;
        while (e + 1 <= y1 && this.at(x, e + 1) === T.Air) e++;
        const h = e - y + 1, key = x + ':' + y;
        if (h >= 3 && h <= 5 && this.wall(x, y - 1) && this.wall(x, e + 1) && !seen.has(key)
          && this.at(x - 1, e) === T.Air && this.at(x + 1, e) === T.Air
          && !this.gates.some(g => Math.abs(g.x - x) <= 2 && g.y0 <= e && g.y1 >= y)
          && hash2(x, y, 4242 + (this.seed & 0xffff)) < share) {
          seen.add(key);
          this.sideDoors.push({ x, y0: y, y1: e });
        }
        y = e;
      }
    }
  }

  /** Whether water stands on this floor cell, in a place with standing water. It lies in stretches. */
  water(x: number, y: number): boolean {
    const wet = this.look.wild?.wet ?? 0;
    if (wet <= 0 || !this.wall(x, y) || this.at(x, y - 1) !== T.Air) return false;
    return fbm(x * 0.13, y * 0.9, 2, 77) < 0.2 + wet * 0.36;
  }

  /** Opens a gate: its cells become air. */
  openGate(g: Gate) {
    if (g.open) return;
    g.open = true;
    for (let y = g.y0; y <= g.y1; y++) this.grid[y * this.w + g.x] = T.Air;
  }
  /** Shuts a gate that stood open (an arena's doors, when the fight starts). */
  closeGate(g: Gate) {
    if (!g.open) return;
    g.open = false;
    for (let y = g.y0; y <= g.y1; y++) this.grid[y * this.w + g.x] = T.Gate;
  }

  /**
   * Works out where the sky shows. Above the topmost room of every column is open sky (the generator's sky line),
   * and so is the air of an open-air room wherever no stone roof is overhead. Then moonlight is spread from there:
   * full under the sky, fading over a few cells through doorways, and one cell into stone so lit faces read.
   */
  private markSky(L: KitLevel) {
    const n = this.w * this.h, W = this.w;
    this.sky = new Uint8Array(n);
    this.skyLight = new Float32Array(n);
    if (L.sky) {
      this.hasSky = true;
      for (let x = 0; x < W; x++) {
        const top = Math.min(this.h, L.sky[x] ?? 0);
        for (let y = 0; y < top; y++) if (this.roomAt[y * W + x] < 0) this.sky[y * W + x] = 1;
      }
    }
    for (const r of this.rooms) {
      if (!r.outside) continue;
      this.hasSky = true;
      // a one-way platform set into a stone roof (a hatch, stone at both ends) counts as roof; a free-standing one does not
      const inRoof = (x: number, y: number) => {
        let a = x, b = x;
        while (this.grid[y * W + a - 1] === T.OneWay) a--;
        while (this.grid[y * W + b + 1] === T.OneWay) b++;
        return b - a < 5 && this.grid[y * W + a - 1] === T.Wall && this.grid[y * W + b + 1] === T.Wall;
      };
      for (let x = r.x; x < r.x + r.w; x++) {
        let roofed = false;
        for (let y = r.y; y < r.y + r.h; y++) {
          const i = y * W + x, t = this.grid[i];
          if (t === T.Invisible) { this.sky[i] = 1; continue; }
          if (t === T.Wall) { roofed = true; continue; }
          if (t === T.OneWay && !roofed && inRoof(x, y)) roofed = true;
          if (!roofed) this.sky[i] = 1;
        }
      }
    }
    if (!this.hasSky) return;
    const d = new Uint8Array(n).fill(255);
    const q = new Int32Array(n);
    let head = 0, tail = 0;
    for (let i = 0; i < n; i++) if (this.sky[i]) { d[i] = 0; q[tail++] = i; }
    while (head < tail) {
      const i = q[head++], di = d[i];
      if (di >= 6 || (di > 0 && this.grid[i] === T.Wall)) continue;
      const x = i % W, y = (i / W) | 0;
      if (x > 0 && d[i - 1] === 255) { d[i - 1] = di + 1; q[tail++] = i - 1; }
      if (x < W - 1 && d[i + 1] === 255) { d[i + 1] = di + 1; q[tail++] = i + 1; }
      if (y > 0 && d[i - W] === 255) { d[i - W] = di + 1; q[tail++] = i - W; }
      if (y < this.h - 1 && d[i + W] === 255) { d[i + W] = di + 1; q[tail++] = i + W; }
    }
    for (let i = 0; i < n; i++) {
      if (d[i] === 255) continue;
      this.skyLight[i] = d[i] === 0 ? 1 : this.grid[i] === T.Wall ? 0.5 : Math.max(0, 1 - d[i] * 0.17);
    }
  }

  /** Ladders may not start or end inside a wall seam; isolated ladder cells become air. */
  private cleanGrid() {
    for (let y = 1; y < this.h - 1; y++) {
      for (let x = 1; x < this.w - 1; x++) {
        const i = y * this.w + x;
        if (this.grid[i] === T.Ladder && this.grid[i - this.w] !== T.Ladder && this.grid[i + this.w] !== T.Ladder) this.grid[i] = T.Air;
      }
    }
  }

  private computeDistances() {
    const n = this.w * this.h;
    this.dist = new Uint8Array(n);
    this.open = new Uint8Array(n);
    const pass = (out: Uint8Array, isSeed: (i: number) => boolean) => {
      const INF = 255;
      const q = new Int32Array(n);
      let head = 0, tail = 0;
      for (let i = 0; i < n; i++) {
        if (isSeed(i)) { out[i] = 0; q[tail++] = i; } else out[i] = INF;
      }
      while (head < tail) {
        const i = q[head++];
        const d = out[i];
        if (d >= 8) continue;
        const x = i % this.w, y = (i / this.w) | 0;
        if (x > 0 && out[i - 1] === INF) { out[i - 1] = d + 1; q[tail++] = i - 1; }
        if (x < this.w - 1 && out[i + 1] === INF) { out[i + 1] = d + 1; q[tail++] = i + 1; }
        if (y > 0 && out[i - this.w] === INF) { out[i - this.w] = d + 1; q[tail++] = i - this.w; }
        if (y < this.h - 1 && out[i + this.w] === INF) { out[i + this.w] = d + 1; q[tail++] = i + this.w; }
      }
      for (let i = 0; i < n; i++) if (out[i] === INF) out[i] = 9;
    };
    const isWall = (i: number) => this.grid[i] === T.Wall && this.sky[i] === 0;
    pass(this.dist, i => !isWall(i));
    pass(this.open, i => isWall(i));
  }

  /** Nearest standable cell to (x, y), searched outward inside the same room. */
  private fixSpot(x: number, y: number): { x: number; y: number } | null {
    if (this.standable(x, y)) return { x, y };
    const room = this.roomOf(x, y);
    for (let r = 1; r < 14; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
          const nx = x + dx, ny = y + dy;
          if (this.roomOf(nx, ny) === room && this.standable(nx, ny) && this.at(nx, ny - 1) === T.Air) return { x: nx, y: ny };
        }
      }
    }
    return null;
  }

  /** Widest clear standing spot near a marker, so big objects (doors, chests) do not hug a wall. */
  private roomySpot(x: number, y: number, need: number): { x: number; y: number } | null {
    const base = this.fixSpot(x, y);
    if (!base) return null;
    const room = this.roomOf(base.x, base.y);
    let best = base, bestScore = -1;
    for (let r = 0; r < 12; r++) {
      for (const dx of r === 0 ? [0] : [-r, r]) {
        const cx = base.x + dx;
        if (this.roomOf(cx, base.y) !== room || !this.standable(cx, base.y)) continue;
        let score = 0;
        for (let k = -need; k <= need; k++) {
          if (this.standable(cx + k, base.y) && this.at(cx + k, base.y - 1) === T.Air && this.at(cx + k, base.y - 2) === T.Air) score++;
        }
        score -= r * 0.15;
        if (score > bestScore) { bestScore = score; best = { x: cx, y: base.y }; }
      }
    }
    return best;
  }

  /**
   * Spikes stand in a pit one cell deep, cut into the floor, so they read as a gap to jump and not as something lying
   * on the deck. A pit needs a floor at least two cells thick; where it is thinner there are no spikes at all.
   * Runs before anything is derived from the grid, so the sky, the wall skins and the light all see the pits.
   */
  private sinkSpikes(raw: { type: string; x: number; y: number }[]) {
    const seen = new Set<number>();
    for (const m of raw) {
      if (m.type !== 'Spikes') continue;
      const w = 2 + (hash2(m.x, m.y, 5) * 3 | 0);
      for (let i = 0; i < w; i++) {
        const x = m.x + i, pit = (m.y + 1) * this.w + x;
        if (seen.has(pit) || !this.standable(x, m.y) || this.at(x, m.y + 1) !== T.Wall || this.at(x, m.y + 2) !== T.Wall) continue;
        seen.add(pit);
        this.spikes.push({ x, y: m.y + 1 });
      }
    }
    for (const s of this.spikes) this.grid[s.y * this.w + s.x] = T.Air;
  }

  private placeMarkers(raw: { type: string; x: number; y: number; room: number }[], rng: Rng) {
    const BIG = new Set(['ExitDoor', 'Chest', 'PaidChest', 'CursedChest', 'Teleporter', 'HealFountain', 'Start', 'Merchant']);
    for (const m of raw) {
      if (m.type === 'BreakableFloor') continue;
      const room = this.roomByUid.get(m.room);
      if (m.type === 'Spikes') continue;
      if (m.type === 'LockedDoor' || m.type === 'BreakableWall') {
        // a column across the passage, floor to ceiling
        const p = this.fixSpot(m.x, m.y);
        if (!p) continue;
        let y0 = p.y;
        while (y0 > p.y - 10 && this.at(p.x, y0 - 1) === T.Air) y0--;
        for (let y = y0; y <= p.y; y++) this.grid[y * this.w + p.x] = T.Gate;
        // which door it is follows from the room the level script put it in
        const kind = m.type !== 'LockedDoor' ? 'secret' : room?.id === 'paidGate' ? 'paid' : room?.id === 'speedGate' ? 'speed' : room?.id === 'streakGate' ? (this.afterBoss ? 'flawless' : 'streak') : 'lock';
        this.gates.push({ kind, x: p.x, y0, y1: p.y, open: false });
        continue;
      }
      if (m.type === 'ArenaGate') {
        // the arena's own doors: open columns in its two doorways, shut by the fight
        const p = this.fixSpot(m.x, m.y);
        if (!p) continue;
        let y0 = p.y;
        while (y0 > p.y - 10 && this.at(p.x, y0 - 1) === T.Air) y0--;
        this.gates.push({ kind: 'arena', x: p.x, y0, y1: p.y, open: true });
        continue;
      }
      if (m.type === 'BossSpot') {
        const p = this.fixSpot(m.x, m.y);
        if (!p || !room) continue;
        this.mobs.push({ kind: 'clinker', x: p.x, y: p.y, room: m.room, tier: this.tier, elite: false });
        this.arena = { x0: room.x + 2, x1: room.x + room.w - 2, y: p.y + 1, top: room.y + 2 };
        continue;
      }
      if (m.type === 'EliteSpot') {
        const p = this.fixSpot(m.x, m.y);
        if (p) this.mobs.push({ kind: 'warden', x: p.x, y: p.y, room: m.room, tier: this.tier + 2, elite: true });
        continue;
      }
      const p = BIG.has(m.type) ? this.roomySpot(m.x + (m.type === 'Merchant' ? 2 : 0), m.y, m.type === 'Merchant' ? 4 : 2) : this.fixSpot(m.x, m.y);
      if (!p) continue;
      let type = m.type;
      // the chest on the branch before the crossing holds the key to the gate; the exit behind that gate is the better one
      if (type === 'Chest' && room && room.id === 'key') type = 'KeyChest';
      if (type === 'ExitDoor' && room && room.id === 'exitB') type = 'ExitDoorSealed';
      if (type === 'Chest' && room && room.id === 'speedVault') type = 'SpeedChest';
      if (type === 'Chest' && room && room.id === 'streakVault') type = this.afterBoss ? 'FlawlessChest' : 'StreakChest';
      this.markers.push({ type, x: p.x, y: p.y, room: m.room });
      if (m.type === 'Start') this.start = { x: p.x + 0.5, y: p.y + 1 };
    }
    // nothing spawns over a spike pit or right at the entrance
    const spikeKey = new Set(this.spikes.map(s => s.x + ',' + (s.y - 1)));
    // a flier's marker may lie in the masonry over a doorway or a ledge: it hatches in the nearest open air of its room
    for (const m of this.mobs) {
      if (m.kind !== 'moth' || !this.solid(m.x, m.y)) continue;
      const room = this.roomOf(m.x, m.y);
      let best = Infinity, bx = m.x, by = m.y;
      for (let dy = -6; dy <= 6; dy++) {
        for (let dx = -6; dx <= 6; dx++) {
          const d = dx * dx + dy * dy, x = m.x + dx, y = m.y + dy;
          if (d < best && !this.solid(x, y) && this.roomOf(x, y) === room) { best = d; bx = x; by = y; }
        }
      }
      m.x = bx;
      m.y = by;
    }
    this.mobs = this.mobs.filter(m => m.kind === 'clinker' || (!spikeKey.has(m.x + ',' + m.y) && Math.hypot(m.x - this.start.x, m.y - this.start.y) > 12));
  }

  /**
   * Chooses what stands behind each room: one wall skin per room, then windows and bays set into it.
   * A gantry room has no wall at all, only framework, and the far station shows through.
   */
  private dressWalls(rng: Rng) {
    const W = this.w, n = W * this.h;
    this.hole = new Uint8Array(n);
    this.skin = new Uint8Array(n);
    this.bayAt = new Uint8Array(n);
    this.plated = new Uint8Array(n);
    if (this.look.wild) { this.dressWild(rng, this.look.wild); return; }
    const glow = new Float32Array(n);
    const taken = new Uint8Array(n);
    const openCell = (i: number) => this.grid[i] === T.Air || this.grid[i] === T.Ladder || this.grid[i] === T.OneWay;
    const look = this.look, gantries = look.lattice, WS = look.walls;
    const wallSum = WS[0] + WS[1] + WS[2] + WS[3] + WS[4] || 1;
    const BAYS: BayKind[] = ['obs', 'ports', 'port', 'open', 'deep', 'cooling', 'shaft'];
    const baySum = BAYS.reduce((a, b) => a + look.bays[b], 0);
    for (const r of this.rooms) {
      const k = hash2(r.uid, 17, this.seed & 0xffff), k2 = hash2(r.uid, 29, this.seed & 0xffff);
      const plain = r.type === 'Combat' || r.type === 'Corridor' || r.type === 'Entrance' || r.type === 'Teleport' || r.type === 'Trap';
      // the service-deck wall is the station's everyday face; the others are districts of it
      // each district is built mostly of its own wall faces
      let main = SKIN.service, acc = 0;
      for (const [share, skin] of [[WS[0], SKIN.service], [WS[1], SKIN.hull], [WS[2], SKIN.brace], [WS[3], SKIN.green], [WS[4], SKIN.deep]]) {
        acc += share / wallSum;
        if (k < acc) { main = skin; break; }
      }
      if (r.type === 'CursedTreasure' || r.type === 'EliteRoom' || r.type === 'Boss') main = SKIN.deep;
      else if (!plain && look.id === 'decks') main = k < 0.7 ? SKIN.service : SKIN.green;
      else if (look.id === 'decks' && r.arch === 'hall' && k > 0.82) main = SKIN.deep;
      if (plain && !r.outside && r.type !== 'Entrance' && r.w >= 12 && r.h >= 8 && k2 < gantries) main = SKIN.truss;
      for (let y = r.y; y < r.y + r.h; y++) {
        for (let x = r.x; x < r.x + r.w; x++) {
          const i = y * W + x;
          this.skin[i] = main;
          if (main === SKIN.truss && openCell(i)) glow[i] = 0.72;
        }
      }
      if (r.outside || !plain || main === SKIN.truss) continue; // a turret's rooms keep a plain wall, so they read as buildings
      const tries = baySum > 0 ? Math.round((r.w * r.h) / 20 * look.bayRate) : 0;
      for (let t = 0; t < tries; t++) {
        let roll = rng.next() * baySum, kind: BayKind = 'shaft';
        for (const b of BAYS) { roll -= look.bays[b]; if (roll < 0) { kind = b; break; } }
        if (kind === 'deep' && main === SKIN.deep) continue;
        const win = kind === 'obs' || kind === 'ports' || kind === 'port' ? WINDOWS[kind] : null;
        let bx: number, by: number, bw: number, bh: number;
        if (win) {
          bw = win.w / TILE;
          bh = win.h / TILE;
          const cw = Math.ceil(bw), ch = Math.ceil(bh);
          if (r.w < cw + 3 || r.h < ch + 3) continue;
          const ax = win.at ? win.at[0] / TILE : 0, ay = win.at ? win.at[1] / TILE : 0;
          const kx0 = Math.ceil((r.x + 1 - ax) / 12), kx1 = Math.floor((r.x + r.w - 1 - bw - ax) / 12);
          const ky0 = Math.ceil((r.y + 1 - ay) / 7), ky1 = Math.floor((r.y + r.h - 2 - bh - ay) / 7);
          if (win.at && main === SKIN.service && kx1 >= kx0 && ky1 >= ky0 && rng.chance(0.75)) {
            // on the wall base's own 12 x 7 lattice the frame's seams meet the wall's
            bx = rng.int(kx0, kx1) * 12 + ax;
            by = rng.int(ky0, ky1) * 7 + ay;
          } else {
            bx = rng.int(r.x + 1, r.x + r.w - 1 - cw) + (cw - bw) / 2;
            by = rng.int(r.y + 1, r.y + r.h - 2 - ch) + (ch - bh) / 2;
          }
        } else {
          // open bays come in the art kit's three sizes
          const o = OPENINGS[rng.int(0, OPENINGS.length - 1)];
          bw = kind === 'open' ? o.w : kind === 'deep' ? rng.int(4, 7) : kind === 'cooling' ? 4 : 2;
          bh = kind === 'open' ? o.h : kind === 'deep' ? rng.int(3, 4) : kind === 'cooling' ? 5 : rng.int(6, 9);
          if (r.w < bw + 5 || r.h < bh + 3) continue;
          bx = rng.int(r.x + 2, r.x + r.w - 3 - bw);
          by = rng.int(r.y + 1, r.y + r.h - 2 - bh);
        }
        const x0 = Math.floor(bx), y0 = Math.floor(by), x1 = Math.ceil(bx + bw) - 1, y1 = Math.ceil(by + bh) - 1;
        let open = 0, bad = x0 < 2 || y0 < 2 || x1 > W - 3 || y1 > this.h - 3;
        for (let y = y0 - 1; y <= y1 + 1 && !bad; y++) {
          for (let x = x0 - 1; x <= x1 + 1; x++) {
            const i = y * W + x;
            if (taken[i] || this.sky[i]) { bad = true; break; }
            if (x >= x0 && x <= x1 && y >= y0 && y <= y1 && openCell(i)) open++;
          }
        }
        if (bad || open < (x1 - x0 + 1) * (y1 - y0 + 1) * (kind === 'open' ? 0.86 : 0.8)) continue;
        for (let y = y0 - 1; y <= y1 + 1; y++) for (let x = x0 - 1; x <= x1 + 1; x++) taken[y * W + x] = 1;
        for (let y = y0; y <= y1; y++) {
          for (let x = x0; x <= x1; x++) {
            const i = y * W + x;
            this.bayAt[i] = 1;
            if (kind === 'open') {
              if (openCell(i)) glow[i] = 0.85;
            } else if (win) {
              // light comes in where the cell sits behind glass
              const fx = (x + 0.5 - bx) * TILE, fy = (y + 0.5 - by) * TILE;
              if (openCell(i) && win.open.some(o => fx > o[0] - 26 && fx < o[2] + 26 && fy > o[1] - 40 && fy < o[3] + 40)) glow[i] = 0.9;
            }
          }
        }
        this.bays.push({ x: bx, y: by, w: bw, h: bh, kind });
      }
    }
    for (let i = 0; i < n; i++) if (this.sky[i]) this.hole[i] = 1;
    this.spreadGlow(glow);
  }

  /**
   * A place that is not the station has no wall faces, windows or bays. Most of its ordinary rooms have nothing behind
   * them but the open; the rest have a back (old masonry, rock, a tangle of roots) with ragged breaches through it.
   */
  private dressWild(rng: Rng, wild: Wild) {
    const W = this.w, n = W * this.h;
    const glow = new Float32Array(n), taken = new Uint8Array(n);
    const openCell = (i: number) => this.grid[i] === T.Air || this.grid[i] === T.Ladder || this.grid[i] === T.OneWay;
    // no window or breach behind a door: the start and exit doors stand two cells wide and three tall over their markers
    for (const m of this.markers) {
      if (m.type !== 'Start' && m.type !== 'ExitDoor' && m.type !== 'ExitDoorSealed') continue;
      for (let y = m.y - 3; y <= m.y + 1; y++) for (let x = m.x - 2; x <= m.x + 2; x++) if (x >= 0 && y >= 0 && x < W && y < this.h) taken[y * W + x] = 1;
    }
    for (const r of this.rooms) {
      const plain = r.type === 'Combat' || r.type === 'Corridor' || r.type === 'Entrance' || r.type === 'Teleport' || r.type === 'Trap';
      if (!plain && !r.outside) continue;
      if (r.outside || (r.type !== 'Entrance' && hash2(r.uid, 29, this.seed & 0xffff) < wild.open)) {
        for (let y = r.y; y < r.y + r.h; y++) {
          for (let x = r.x; x < r.x + r.w; x++) {
            const i = y * W + x;
            this.hole[i] = 1;
            if (this.grid[i] !== T.Wall || this.sky[i]) glow[i] = 1;
          }
        }
        continue;
      }
      // with an art kit, breaches are its framed ones: whole cells, in the sizes its frames come in
      for (let t = wild.kit ? Math.round((r.w * r.h) / 26 * wild.breaches) : 0; t > 0; t--) {
        let [bw, bh] = wild.kit!.breaches[rng.int(0, wild.kit!.breaches.length - 1)], art = `breaches/${bw}x${bh}`, glass = false;
        // some are glazed windows instead (chosen by hash, so the rest of the level is dressed as before)
        const ws = wild.kit!.windows, hw = hash2(r.uid * 31 + t, 677, this.seed & 0xffff);
        if (ws.length && hw < wild.kit!.windowShare) {
          const win = ws[Math.floor((hw / wild.kit!.windowShare) * ws.length) % ws.length];
          [bw, bh, art, glass] = [win.w, win.h, `windows/${win.name}`, true];
        }
        if (r.w < bw + 5 || r.h < bh + 3) continue;
        const bx = rng.int(r.x + 2, r.x + r.w - 3 - bw), by = rng.int(r.y + 1, r.y + r.h - 2 - bh);
        let open = 0, bad = false;
        for (let y = by - 1; y <= by + bh && !bad; y++) {
          for (let x = bx - 1; x <= bx + bw; x++) {
            const i = y * W + x;
            if (taken[i] || this.sky[i] || this.hole[i]) { bad = true; break; }
            if (x >= bx && x < bx + bw && y >= by && y < by + bh && openCell(i)) open++;
          }
        }
        if (bad || open < bw * bh * 0.75) continue;
        for (let y = by - 1; y <= by + bh; y++) for (let x = bx - 1; x <= bx + bw; x++) taken[y * W + x] = 1;
        for (let y = by; y < by + bh; y++) {
          for (let x = bx; x < bx + bw; x++) {
            const i = y * W + x;
            this.bayAt[i] = 1;
            if (openCell(i)) glow[i] = 0.85;
          }
        }
        this.bays.push({ x: bx, y: by, w: bw, h: bh, kind: 'open', art, glass });
      }
      if (wild.kit) continue;
      for (let t = Math.floor((r.w * r.h) / 60 * wild.breaches + rng.next()); t > 0; t--) {
        const rx = rng.range(2, 4.2), ry = rng.range(1.4, 2.8);
        if (r.w < rx * 2 + 5 || r.h < ry * 2 + 4) continue;
        const cx = rng.range(r.x + 2 + rx, r.x + r.w - 2 - rx), cy = rng.range(r.y + 1.5 + ry, r.y + r.h - 2 - ry);
        const cells: number[] = [];
        let open = 0, bad = false;
        for (let y = Math.floor(cy - ry) - 1; y <= Math.ceil(cy + ry) && !bad; y++) {
          for (let x = Math.floor(cx - rx) - 1; x <= Math.ceil(cx + rx); x++) {
            const i = y * W + x;
            if (taken[i] || this.sky[i]) { bad = true; break; }
            const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
            if (dx * dx + dy * dy > 1 + (hash2(x, y, 53) - 0.5) * 0.5) continue;
            cells.push(i);
            if (openCell(i)) open++;
          }
        }
        if (bad || cells.length < 6 || open < cells.length * 0.7) continue;
        for (const i of cells) {
          this.hole[i] = 1;
          if (openCell(i)) glow[i] = 0.85;
          for (const j of [i - 1, i + 1, i - W, i + W, i - W - 1, i - W + 1, i + W - 1, i + W + 1]) taken[j] = 1;
          taken[i] = 1;
        }
        this.breaches.push({ x: cx, y: cy, r: rx });
      }
    }
    // only a room has a back: whatever lies between rooms or over them is open
    for (let i = 0; i < n; i++) {
      if (!this.sky[i] && this.roomAt[i] >= 0) continue;
      this.hole[i] = 1;
      if (this.grid[i] !== T.Wall || this.sky[i]) glow[i] = 1; // rock that is not drawn is sky too
    }
    this.spreadGlow(glow);
  }

  /** The big growth of a place that is not the station: on floors with the headroom for it, each kind as often as the place says. */
  /**
   * The ground kit's panels, each flush with the edge of the rock it is made for: the top of a floor, the underside of a
   * ledge or ceiling, or a wall's face. A panel needs rock behind most of it (the painter cuts it to the rock's outline),
   * a straight edge as long as it is, and two cells' room from the others. Decided by the cells alone, so a seed always gets the same.
   */
  private placePlates(wild: Wild) {
    const plates = wild.plates;
    if (!wild.terrain || !plates?.length) return;
    const W = this.w, H = this.h, S = this.seed & 0xffff, used = new Uint8Array(W * H);
    const rock = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && this.wall(x, y);
    const air = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && !this.wall(x, y);
    const fits = (x0: number, y0: number, w: number, h: number) => {
      if (x0 < 1 || y0 < 1 || x0 + w > W - 1 || y0 + h > H - 1) return false;
      let n = 0;
      for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (rock(x, y)) n++;
      if (n < 0.8 * w * h) return false;
      for (let y = y0 - 2; y <= y0 + h + 1; y++) for (let x = x0 - 2; x <= x0 + w + 1; x++) if (y >= 0 && x >= 0 && y < H && x < W && used[y * W + x]) return false;
      return true;
    };
    const every = (n: number, f: (k: number) => boolean) => { for (let k = 0; k < n; k++) if (!f(k)) return false; return true; };
    plates.forEach((p, i) => {
      const pw = p.size[0] / TILE, ph = p.size[1] / TILE, inset = p.inset ?? 0;
      const cw = Math.max(1, Math.ceil(pw - 0.15)), ch = Math.max(1, Math.ceil(ph - 0.15));
      for (let y = 1; y < H - 1; y++) {
        for (let x = 1; x < W - 1; x++) {
          let box: [number, number] | null = null, at: [number, number] = [0, 0], flip = hash2(x, y, S + 523 + i) < 0.5;
          if (p.at === 'top') {
            if (!every(cw, k => rock(x + k, y) && air(x + k, y - 1))) continue;
            const leftEnd = air(x - 1, y), rightEnd = air(x + cw, y);
            if (p.open && !leftEnd && !rightEnd) continue;
            box = [x, y];
            if (p.open) {
              // a corner piece: its open side to the end of the floor it sits on
              flip = p.open === 'left' ? !leftEnd : leftEnd;
              at = [(p.open === 'left') !== flip ? x : x + cw - pw, y + inset];
            } else at = [x + (cw - pw) / 2, y + inset];
          } else if (p.at === 'under') {
            if (!every(cw, k => rock(x + k, y) && air(x + k, y + 1))) continue;
            box = [x, y - ch + 1];
            at = [x + (cw - pw) / 2, y + 1 - ph - inset];
          } else {
            const right = every(ch, j => rock(x, y + j) && air(x + 1, y + j)), left = !right && every(ch, j => rock(x, y + j) && air(x - 1, y + j));
            if (!right && !left) continue;
            box = right ? [x - cw + 1, y] : [x, y];
            if (p.open) flip = (p.open === 'right') !== right;
            at = [right ? x + 1 - pw - inset : x + inset, y + (ch - ph) / 2];
          }
          if (!fits(box[0], box[1], cw, ch) || hash2(x, y, S + 519 + i) >= p.rate) continue;
          this.plates.push({ i, x: at[0], y: at[1], w: pw, h: ph, flip });
          for (let yy = box[1]; yy < box[1] + ch; yy++) for (let xx = box[0]; xx < box[0] + cw; xx++) used[yy * W + xx] = 1;
          for (let yy = Math.floor(at[1]); yy < at[1] + ph; yy++) {
            for (let xx = Math.floor(at[0]); xx < at[0] + pw; xx++) if (xx >= 0 && yy >= 0 && xx < W && yy < H) this.plated[yy * W + xx] = 1;
          }
        }
      }
    });
  }

  private placeFlora(wild: Wild, free: (x: number, y: number) => boolean, mark: (x: number, y: number, r: number) => void) {
    const W = this.w;
    for (let y = 3; y < this.h - 1; y++) {
      for (let x = 2; x < W - 2; x++) {
        if (this.at(x, y) !== T.Air || !this.wall(x, y + 1) || !free(x, y) || !this.roomOf(x, y)) continue;
        const hv = hash2(x, y, 733);
        let acc = 0;
        for (const f of wild.flora) {
          acc += f.rate / 100;
          if (hv >= acc) continue;
          if ((f.kind === 'machine' || f.kind === 'stump' || f.kind === 'railing') && !wild.kit?.growth[f.kind]) break;
          let wide = true;
          for (let d = 1; d <= (f.span ?? 0) && wide; d++) for (const ax of [x - d, x + d]) if (this.at(ax, y) !== T.Air || !this.wall(ax, y + 1) || !free(ax, y)) wide = false;
          if (!wide) break;
          let clear = 0;
          while (clear < f.h[1] + 1 && this.at(x, y - clear) === T.Air) clear++;
          const h = Math.min(clear - 0.3, f.h[0] + (f.h[1] - f.h[0]) * hash2(x, y, 734));
          if (h < f.h[0] || (f.sky && !this.hole[y * W + x])) break;
          this.flora.push({ kind: f.kind, x: x + 0.5, y: y + 1, h, seed: (hv * 1e9) | 0, glow: f.glow });
          if (f.glow) this.lights.push({ x: x + 0.5, y: y + 1 - h * 0.75, r: 3.2 + h, color: f.glow, intensity: 0.6, flicker: false, kind: 'flora' });
          mark(x, y, Math.max(f.span ?? 0, f.h[1] > 4 ? 2 : 1));
          break;
        }
      }
    }
  }

  /** Adds the far station's light where it gets in indoors: strongest at the opening, fading over a few cells. */
  private spreadGlow(glow: Float32Array) {
    const W = this.w, n = W * this.h;
    const d = new Uint8Array(n).fill(255), src = new Float32Array(n), q = new Int32Array(n);
    let head = 0, tail = 0;
    for (let i = 0; i < n; i++) if (glow[i] > 0) { d[i] = 0; src[i] = glow[i]; q[tail++] = i; }
    if (!tail) return;
    this.hasSky = true;
    while (head < tail) {
      const i = q[head++], di = d[i];
      if (di >= 4 || (di > 0 && this.grid[i] === T.Wall)) continue;
      const x = i % W, y = (i / W) | 0;
      for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < this.h - 1 ? i + W : -1]) {
        if (j < 0 || d[j] !== 255) continue;
        d[j] = di + 1;
        src[j] = src[i];
        q[tail++] = j;
      }
    }
    for (let i = 0; i < n; i++) {
      if (d[i] === 255) continue;
      const v = d[i] === 0 ? src[i] : src[i] * (this.grid[i] === T.Wall ? 0.4 : Math.max(0, 0.62 - d[i] * 0.16));
      if (v > this.skyLight[i]) this.skyLight[i] = v;
    }
  }

  private placeLightsAndProps(rng: Rng) {
    const torchCol: [number, number, number] = [1.0, 0.6, 0.26];
    const used = new Uint8Array(this.w * this.h);
    const mark = (x: number, y: number, r: number) => {
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < this.w && ny < this.h) used[ny * this.w + nx] = 1;
      }
    };
    const free = (x: number, y: number) => this.at(x, y) === T.Air && !used[y * this.w + x];
    for (const m of this.markers) mark(m.x, m.y - 1, 3);
    for (const s of this.spikes) mark(s.x, s.y, 0);

    // floor runs: wall torches above them, and floor clutter on them
    for (let y = 2; y < this.h - 1; y++) {
      let x0 = -1;
      for (let x = 1; x <= this.w - 1; x++) {
        // floor that is drawn: an unseen wall under the open sky is not somewhere to stand a crate
        const ok = x < this.w - 1 && this.standable(x, y) && this.wall(x, y + 1);
        if (ok && x0 < 0) x0 = x;
        if (!ok && x0 >= 0) {
          const len = x - x0;
          const room = this.roomOf(x0, y);
          if (room && len >= 3) this.dressFloorRun(x0, y, len, room, rng, free, mark, torchCol);
          x0 = -1;
        }
      }
    }

    // ceilings: a work lamp on its cable here and there (never a bare cable: loose wires read as clutter)
    for (let y = 2; y < this.h - 3; y++) {
      for (let x = 2; x < this.w - 2; x++) {
        if (!this.wall(x, y) || this.at(x, y + 1) !== T.Air) continue;
        if (!this.roomOf(x, y + 1)) continue;
        const h = hash2(x, y, 91);
        let clear = 0;
        while (clear < 7 && this.at(x, y + 1 + clear) === T.Air) clear++;
        if (clear >= 4 && h < 0.014 && free(x, y + 1) && free(x, y + 2)) {
          this.props.push({ kind: 'chain', x: x + 0.5, y: y + 1, variant: (h * 1000) | 0, flip: false, len: Math.min(clear - 2, 2 + ((h * 977) % 3 | 0)) });
          mark(x, y + 1, 1);
        }
      }
    }

    const wild = this.look.wild;
    if (wild) {
      this.placeFlora(wild, free, mark);
      this.placePlates(wild);
      if (wild.kit?.walls) this.placeSideDoors(wild.kit.sideDoorShare);
      for (const b of this.breaches) this.lights.push({ x: b.x, y: b.y, r: 4 + b.r, color: this.look.farLight, intensity: 0.3, flicker: false, kind: 'moon' });
    } else if (this.look.gates) this.placeSideDoors(this.look.gates.sideDoorShare);
    // the far station's glow spilling in through the windows and the open bays
    for (const b of this.bays) {
      if (b.kind === 'deep' || b.kind === 'cooling' || b.kind === 'shaft') continue;
      this.lights.push({ x: b.x + b.w / 2, y: b.y + b.h / 2, r: 4 + b.w * 0.45, color: this.look.farLight, intensity: b.kind === 'open' ? 0.3 : 0.24, flicker: false, kind: 'moon' });
    }
    // the deck's own service strips: a little cyan wherever the floor art carries one (same rule as the chunk painter)
    const floorShape = (x: number, y: number) =>
      this.wall(x, y) && !this.wall(x, y - 1) && this.wall(x - 1, y) && this.wall(x + 1, y) && this.wall(x, y + 1) && this.wall(x - 1, y + 1) && this.wall(x + 1, y + 1);
    for (let y = 2; y < this.h - 2 && !wild; y++) {
      for (let x = 3; x < this.w - 3; x += 3) {
        if (!floorShape(x, y) || !floorShape(x + 1, y) || !floorShape(x + 2, y) || !this.roomOf(x, y - 1)) continue;
        const hv = hash2(x, y, 301);
        if (hv >= 0.72) continue;
        this.lights.push({ x: x + (hv < 0.5 ? 0.84 : 0.3), y: y - 0.15, r: 2.7, color: this.look.strip, intensity: 0.5, flicker: false, kind: 'strip' });
      }
    }

    // an arena glows like a banked furnace: two low fires in the wall behind the fight
    if (this.arena) {
      const a = this.arena, mid = (a.x0 + a.x1) / 2;
      for (const fx of [mid - 10, mid + 10]) this.lights.push({ x: fx, y: a.y - 6.5, r: 13, color: [1.0, 0.46, 0.18], intensity: 0.55, flicker: true, kind: 'furnace' });
    }
    for (const g of this.gates) if (g.kind !== 'secret') this.lights.push({ x: g.x + 0.5, y: g.y1 - 1, r: 5, color: [1.0, 0.75, 0.4], intensity: 0.5, flicker: false, kind: 'gate' });

    // special rooms
    for (const m of this.markers) {
      const cx = m.x + 0.5, cy = m.y + 1;
      if (m.type === 'Chest' || m.type === 'KeyChest' || m.type === 'PaidChest') {
        for (const s of [-1, 1]) this.addTorch(cx + s * 3.2, cy - 3.2, torchCol, 6.5, 1.1);
      } else if (m.type === 'CursedChest') {
        this.lights.push({ x: cx, y: cy - 1.4, r: 6.5, color: [0.75, 0.35, 1.0], intensity: 0.8, flicker: false, kind: 'curse' });
      } else if (m.type === 'Merchant') {
        this.lights.push({ x: cx, y: cy - 2, r: 8, color: [1.0, 0.72, 0.4], intensity: 0.85, flicker: false, kind: 'shop' });
      } else if (m.type === 'ExitDoor' || m.type === 'ExitDoorSealed') {
        this.lights.push({ x: cx, y: cy - 2, r: 7, color: m.type === 'ExitDoor' ? [0.5, 0.9, 0.8] : [1.0, 0.8, 0.45], intensity: 0.5, flicker: false, kind: 'door' });
      } else if (m.type === 'Teleporter') {
        // (the pad throws its own light once woken: asleep it only glows a little at the floor)
        if (WAYPAD.on && this.roomToStep(cx, cy)) this.steps.push({ x: cx, y: cy, h: WAYPAD.top, flat: WAYPAD.flat, rim: WAYPAD.rim });
        if (WAYPAD.on) this.lights.push({ x: cx, y: cy - 0.5, r: 3.2, color: [0.3, 0.45, 1.0], intensity: 0.3, flicker: false, kind: 'tele' });
        else this.lights.push({ x: cx, y: cy - 1.6, r: 6, color: [0.35, 0.55, 1.0], intensity: 0.7, flicker: false, kind: 'tele' });
      } else if (m.type === 'HealFountain') {
        this.lights.push({ x: cx, y: cy - 1.4, r: 6.5, color: [0.45, 1.0, 0.7], intensity: 0.8, flicker: false, kind: 'fountain' });
      } else if (m.type === 'Start') {
        this.addTorch(cx - 2.5, cy - 3, torchCol, 7, 1.1);
        this.addTorch(cx + 3.5, cy - 3, torchCol, 7, 1.1);
      }
    }
  }

  /** No back wall to hang anything on: open sky, a bay or a window, or a gantry room's framework. */
  private noWall(x: number, y: number): boolean {
    const i = y * this.w + x;
    return this.hole[i] === 1 || this.bayAt[i] === 1 || this.skin[i] === SKIN.truss;
  }

  private addTorch(x: number, y: number, col: [number, number, number], r: number, intensity: number) {
    const cx = Math.floor(x), cy = Math.floor(y);
    if (this.at(cx, cy) !== T.Air || this.noWall(cx, cy)) return false;
    // two flames side by side only burn the wall out
    if (this.lights.some(l => l.kind === 'torch' && Math.abs(l.x - x) < 4.2 && Math.abs(l.y - y) < 3)) return false;
    // most wall lights are cyan service strips; about a third are amber caged lamps
    const amber = hash2(cx, cy, 5) < this.look.cagedShare;
    void col;
    this.lights.push({ x, y, r: amber ? r : r * 0.92, color: amber ? this.look.caged : this.look.strip, intensity: amber ? intensity : intensity * 0.9, flicker: amber, kind: 'torch' });
    this.props.push({ kind: 'torch', x, y, variant: amber ? 1 : 0, flip: false });
    return true;
  }

  private dressFloorRun(
    x0: number, y: number, len: number, room: Room, rng: Rng,
    free: (x: number, y: number) => boolean, mark: (x: number, y: number, r: number) => void, torchCol: [number, number, number],
  ) {
    // torches: one per ~10 cells of floor, 3 cells up, on back wall that is really there
    const special = room.type === 'Treasure' || room.type === 'PaidTreasure' || room.type === 'CursedTreasure' || room.type === 'Shop';
    if (!special && len >= 4) {
      const count = Math.max(1, Math.round(len / 11));
      for (let k = 0; k < count; k++) {
        const tx = x0 + Math.floor(((k + 0.5) / count) * len + rng.range(-1.2, 1.2));
        const ty = y - 2;
        if (tx < x0 || tx >= x0 + len) continue;
        if (!free(tx, ty) || this.at(tx, ty - 1) !== T.Air || this.at(tx, y - 1) !== T.Air || this.noWall(tx, ty)) continue;
        if (this.lights.some(l => l.kind === 'torch' && Math.abs(l.x - tx) < 6 && Math.abs(l.y - ty) < 4)) continue;
        if (this.addTorch(tx + 0.5, ty + 0.35, torchCol, rng.range(7.6, 9.0), rng.range(0.95, 1.15))) mark(tx, ty, 1);
      }
    }
    // floor clutter, thinned so combat floors stay readable
    if (room.type === 'Combat' || room.type === 'Corridor' || room.type === 'Entrance' || room.type === 'Trap' || room.type === 'EliteRoom') {
      for (let x = x0; x < x0 + len; x++) {
        const h = hash2(x, y, 211);
        if (!free(x, y) || this.at(x, y - 1) !== T.Air) continue;
        const nearWall = this.wall(x - 1, y) || this.wall(x + 1, y);
        if (h < 0.05 || (nearWall && h < 0.3)) {
          const kinds = nearWall ? ['crate', 'barrel', 'urn', 'crate'] : ['bones', 'urn', 'rubble', 'bones'];
          this.props.push({ kind: kinds[(h * 9973) % kinds.length | 0], x: x + 0.5, y: y + 1, variant: (h * 7919) | 0, flip: h * 37 % 1 < 0.5 });
          mark(x, y, 0);
        } else if (h > 0.93) {
          this.props.push({ kind: 'candles', x: x + 0.5, y: y + 1, variant: (h * 7919) | 0, flip: false });
          this.lights.push({ x: x + 0.5, y: y + 0.5, r: 3.6, color: this.look.strip, intensity: 0.5, flicker: false, kind: 'candle' });
          mark(x, y, 1);
        }
      }
    }
    // banners on tall back walls
    if (len >= 6 && hash2(x0, y, 77) < 0.4) {
      const bx = x0 + 1 + ((hash2(x0, y, 78) * (len - 2)) | 0);
      let top = y;
      while (top > y - 7 && this.at(bx, top - 1) === T.Air) top--;
      if (y - top >= 5 && free(bx, top) && free(bx, top + 1) && !this.noWall(bx, top) && !this.noWall(bx, top + 2)) {
        this.props.push({ kind: 'banner', x: bx + 0.5, y: top, variant: (hash2(bx, top, 3) * 100) | 0, flip: false });
        mark(bx, top + 1, 1);
      }
    }
  }
}
