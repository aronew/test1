// A generated level: the merged collision grid from the room stitcher plus everything derived from it
// (room lookup, wall depth, back-wall openings, light and prop placement).

import { generate as kitGenerate, placeMobs, Rand, KitLevel, KitRoom, KitTemplate } from './levelkit.gen.js';
import roomLibrary from '../data/rooms-keep.json';
import { T } from '../config';
import { Rng, fbm, hash2 } from '../core/util';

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
  /** Open-air room: no back wall, the sky shows. */
  outside: boolean;
  /** Behind a walled-up doorway. */
  hidden: boolean;
  visited: boolean;
  cleared: boolean;
}
export interface MobSpawn { kind: string; x: number; y: number; room: number; tier: number; elite: boolean }
export interface Marker { type: string; x: number; y: number; room: number }
/** A column of cells that blocks the way until it is opened: a locked gate (needs the key) or a walled-up doorway (break it). */
export interface Gate { kind: 'lock' | 'secret'; x: number; y0: number; y1: number; open: boolean }

export type Theme = 'keep' | 'warren' | 'galleries' | 'ramparts';
export interface Biome { theme: Theme; size: 'short' | 'normal' | 'long'; name: string; line: string }
/** One generator style per depth. After the last the run loops, with harder foes. */
export const BIOMES: Biome[] = [
  { theme: 'keep', size: 'short', name: 'The Hollow Keep', line: 'Cells, towers and broken walls' },
  { theme: 'warren', size: 'short', name: 'The Underwarren', line: 'Tight cells and low doors' },
  { theme: 'galleries', size: 'normal', name: 'The Long Galleries', line: 'Halls that do not end' },
  { theme: 'ramparts', size: 'normal', name: 'The Wakeful Ramparts', line: 'Open walls under the moon' },
];
export const biomeOf = (depth: number) => BIOMES[depth % BIOMES.length];
export interface LightDef { x: number; y: number; r: number; color: [number, number, number]; intensity: number; flicker: boolean; kind: string }
export interface Prop { kind: string; x: number; y: number; variant: number; flip: boolean; len?: number }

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
  /** 1 where the back wall is broken open and the far background shows through. */
  hole: Uint8Array;
  /** 1 where nothing is drawn at all: the open sky above the keep, and the air of open-air rooms. */
  sky: Uint8Array;
  /** 0..1 moonlight reaching each cell from the open sky. */
  skyLight: Float32Array;
  hasSky = false;
  biome: Biome;
  gates: Gate[] = [];
  rooms: Room[] = [];
  roomByUid = new Map<number, Room>();
  mobs: MobSpawn[] = [];
  markers: Marker[] = [];
  lights: LightDef[] = [];
  props: Prop[] = [];
  spikes: { x: number; y: number }[] = [];
  start = { x: 0, y: 0 };
  tier: number;

  constructor(seed: number, depthIndex: number) {
    this.seed = seed;
    this.depthIndex = depthIndex;
    this.tier = 1 + depthIndex * 2;
    this.biome = biomeOf(depthIndex);
    const L = kitGenerate({ templates: roomLibrary as unknown as KitTemplate[], theme: this.biome.theme, size: this.biome.size, seed });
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
      const room: Room = { uid: r.uid, type: r.type, x: r.x, y: r.y, w: r.w, h: r.h, depth: r.depth, parent: r.parent, id: r.id, arch: r.arch, outside: r.outside, hidden: r.hidden, visited: false, cleared: false };
      this.rooms.push(room);
      this.roomByUid.set(r.uid, room);
      for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) this.roomAt[y * this.w + x] = i;
    });
    // the kit's placement rules, with this game's own roster
    const M = placeMobs({ at: (x, y) => (L.grid[y] && L.grid[y][x]) || '#' }, L.rooms, new Rand((seed % 100000) * 31 + 7), {
      roster: ROSTER, density: Math.min(1.05, 0.7 + depthIndex * 0.07), tier: this.tier, extraTiers: 2, eliteWanderChance: depthIndex > 0 ? 0.5 : 0, minTotal: 20,
    });
    this.mobs = M.mobs.map(m => ({ kind: m.kind, x: m.x, y: m.y, room: m.room, tier: m.tier, elite: m.elite }));
    this.markSky(L);
    this.cleanGrid();
    this.computeDistances();
    const rng = new Rng(seed * 7919 + 13);
    this.placeMarkers(L.loot, rng);
    this.carveHoles();
    this.placeLightsAndProps(rng);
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

  /** Opens a gate for good: its cells become air. */
  openGate(g: Gate) {
    if (g.open) return;
    g.open = true;
    for (let y = g.y0; y <= g.y1; y++) this.grid[y * this.w + g.x] = T.Air;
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

  private placeMarkers(raw: { type: string; x: number; y: number; room: number }[], rng: Rng) {
    const BIG = new Set(['ExitDoor', 'Chest', 'PaidChest', 'CursedChest', 'Teleporter', 'HealFountain', 'Start', 'Merchant']);
    for (const m of raw) {
      if (m.type === 'BreakableFloor') continue;
      const room = this.roomByUid.get(m.room);
      if (m.type === 'Spikes') {
        const w = 2 + (hash2(m.x, m.y, 5) * 3 | 0);
        for (let i = 0; i < w; i++) {
          const x = m.x + i;
          if (this.standable(x, m.y) && this.solid(x, m.y + 1)) this.spikes.push({ x, y: m.y });
        }
        continue;
      }
      if (m.type === 'LockedDoor' || m.type === 'BreakableWall') {
        // a column across the passage, floor to ceiling
        const p = this.fixSpot(m.x, m.y);
        if (!p) continue;
        let y0 = p.y;
        while (y0 > p.y - 10 && this.at(p.x, y0 - 1) === T.Air) y0--;
        for (let y = y0; y <= p.y; y++) this.grid[y * this.w + p.x] = T.Gate;
        this.gates.push({ kind: m.type === 'LockedDoor' ? 'lock' : 'secret', x: p.x, y0, y1: p.y, open: false });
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
      this.markers.push({ type, x: p.x, y: p.y, room: m.room });
      if (m.type === 'Start') this.start = { x: p.x + 0.5, y: p.y + 1 };
    }
    // nothing spawns on top of the spikes or right at the entrance
    const spikeKey = new Set(this.spikes.map(s => s.x + ',' + s.y));
    this.mobs = this.mobs.filter(m => !spikeKey.has(m.x + ',' + m.y) && Math.hypot(m.x - this.start.x, m.y - this.start.y) > 12);
  }

  /** Breaks in the back wall where the far background shows: blobby noise regions, kept off door thresholds. */
  private carveHoles() {
    this.hole = new Uint8Array(this.w * this.h);
    const salt = this.seed & 0xffff;
    for (const r of this.rooms) {
      if (r.type !== 'Combat' && r.type !== 'Corridor' && r.type !== 'Entrance' && r.type !== 'Teleport') continue;
      if (r.outside) continue; // the rooms inside a turret keep their back wall, so they read as buildings against the sky
      for (let y = r.y + 1; y < r.y + r.h - 1; y++) {
        for (let x = r.x + 3; x < r.x + r.w - 3; x++) {
          const i = y * this.w + x;
          if (this.grid[i] !== T.Air && this.grid[i] !== T.Ladder && this.grid[i] !== T.OneWay) continue;
          const n = fbm(x * 0.075, y * 0.1, 3, salt);
          if (n > 0.585) this.hole[i] = 1;
        }
      }
    }
    for (let i = 0; i < this.hole.length; i++) if (this.sky[i]) this.hole[i] = 1;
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
        const ok = x < this.w - 1 && this.standable(x, y) && this.solid(x, y + 1);
        if (ok && x0 < 0) x0 = x;
        if (!ok && x0 >= 0) {
          const len = x - x0;
          const room = this.roomOf(x0, y);
          if (room && len >= 3) this.dressFloorRun(x0, y, len, room, rng, free, mark, torchCol);
          x0 = -1;
        }
      }
    }

    // ceilings: hanging chains and roots
    for (let y = 2; y < this.h - 3; y++) {
      for (let x = 2; x < this.w - 2; x++) {
        if (!this.wall(x, y) || this.at(x, y + 1) !== T.Air) continue;
        if (!this.roomOf(x, y + 1)) continue;
        const h = hash2(x, y, 91);
        let clear = 0;
        while (clear < 7 && this.at(x, y + 1 + clear) === T.Air) clear++;
        if (clear >= 4 && h < 0.035 && free(x, y + 1) && free(x, y + 2)) {
          this.props.push({ kind: 'chain', x: x + 0.5, y: y + 1, variant: (h * 1000) | 0, flip: false, len: Math.min(clear - 2, 2 + ((h * 977) % 3 | 0)) });
          mark(x, y + 1, 1);
        } else if (clear >= 3 && h > 0.9) {
          this.props.push({ kind: 'roots', x: x + 0.5, y: y + 1, variant: (h * 1000) | 0, flip: h > 0.95 });
        }
      }
    }

    // moonlight spilling in through the back-wall openings
    for (let y = 2; y < this.h - 2; y += 3) {
      for (let x = 2; x < this.w - 2; x += 3) {
        if (this.hole[y * this.w + x] && !this.sky[y * this.w + x] && this.open[y * this.w + x] >= 2 && hash2(x, y, 33) < 0.5) {
          this.lights.push({ x: x + 0.5, y: y + 0.5, r: 6.5, color: [0.42, 0.62, 0.95], intensity: 0.34, flicker: false, kind: 'moon' });
        }
      }
    }

    for (const g of this.gates) if (g.kind === 'lock') this.lights.push({ x: g.x + 0.5, y: g.y1 - 1, r: 5, color: [1.0, 0.75, 0.4], intensity: 0.5, flicker: false, kind: 'gate' });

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
        this.lights.push({ x: cx, y: cy - 2, r: 7, color: m.type === 'ExitDoor' ? [0.5, 0.9, 0.8] : [1.0, 0.8, 0.45], intensity: 0.9, flicker: false, kind: 'door' });
      } else if (m.type === 'Teleporter') {
        this.lights.push({ x: cx, y: cy - 1.6, r: 6, color: [0.35, 0.55, 1.0], intensity: 0.7, flicker: false, kind: 'tele' });
      } else if (m.type === 'HealFountain') {
        this.lights.push({ x: cx, y: cy - 1.4, r: 6.5, color: [0.45, 1.0, 0.7], intensity: 0.8, flicker: false, kind: 'fountain' });
      } else if (m.type === 'Start') {
        this.addTorch(cx - 2.5, cy - 3, torchCol, 7, 1.1);
        this.addTorch(cx + 3.5, cy - 3, torchCol, 7, 1.1);
      }
    }
  }

  private addTorch(x: number, y: number, col: [number, number, number], r: number, intensity: number) {
    const cx = Math.floor(x), cy = Math.floor(y);
    if (this.at(cx, cy) !== T.Air) return false;
    // two flames side by side only burn the wall out
    if (this.lights.some(l => l.kind === 'torch' && Math.abs(l.x - x) < 4.2 && Math.abs(l.y - y) < 3)) return false;
    this.lights.push({ x, y, r, color: col, intensity, flicker: true, kind: 'torch' });
    this.props.push({ kind: 'torch', x, y, variant: 0, flip: false });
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
        if (!free(tx, ty) || this.at(tx, ty - 1) !== T.Air || this.at(tx, y - 1) !== T.Air || this.hole[ty * this.w + tx]) continue;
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
          this.lights.push({ x: x + 0.5, y: y + 0.5, r: 3.6, color: [1.0, 0.7, 0.36], intensity: 0.55, flicker: true, kind: 'candle' });
          mark(x, y, 1);
        }
      }
    }
    // banners on tall back walls
    if (len >= 6 && hash2(x0, y, 77) < 0.4) {
      const bx = x0 + 1 + ((hash2(x0, y, 78) * (len - 2)) | 0);
      let top = y;
      while (top > y - 7 && this.at(bx, top - 1) === T.Air) top--;
      if (y - top >= 5 && free(bx, top) && free(bx, top + 1) && !this.hole[top * this.w + bx]) {
        this.props.push({ kind: 'banner', x: bx + 0.5, y: top, variant: (hash2(bx, top, 3) * 100) | 0, flip: false });
        mark(bx, top + 1, 1);
      }
    }
  }
}
