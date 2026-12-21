// The enemies drawn from their SOL sheets (cards of docs/prompt-book/foe-motion-book.html) instead of the
// code-drawn puppets. tools/art/cut_foe_sheets.py cuts the sheets into public/assets/foes/ and writes
// src/data/foe-art.json (frame sizes, the feet point and each frame's ticks, taken from the book).
//
// Each foe still thinks and fights as before; only its look changes. Every state shows its sheet's frames for as long
// as the card times them, which is as long as the game holds the state (the Husk's wind-up is 26 ticks on its card and
// 0.44 s in its brain). On a kill it is cut into its drawn pieces (the pieces cards), which fly with the blood as the
// puppet's parts did. The old puppets are untouched: G swaps between the two, and the choice is remembered.

import * as Phaser from 'phaser';
import meta from '../data/foe-art.json';
import type { PartSnap } from './rig';
import { rimGlow } from './rimglow';

/** Tunables of the drawn enemies. */
export const FOE_ART = {
  /** Show the drawn enemies when the game starts (until G is pressed: then the last choice is kept). */
  defaultOn: true,
  /** The key that swaps between them and the old puppets. */
  key: 'KeyG',
  /** The drawn colours are darkened to this share before the room's light falls on them. The light map can brighten
   *  paint to twice its colour near lamps; without this the pale bone and steel wash out to white in a lit room.
   *  1: as SOL drew them. */
  shade: 0.72,
  /** An elite is drawn this much bigger, in this warm tint (as the puppets were). */
  eliteScale: 1.14,
  eliteTint: 0xffc8a0,
  /** Ground covered by one loop of the walk (two steps) and of the Husk's chase, in world px: sets how fast they play. */
  walkCyclePx: { husk: 70, archer: 92, warden: 104 } as Record<string, number>,
  chaseCyclePx: 150,
  /** Slower than this (cells a second) it stands in its idle instead of walking. */
  walkAbove: 0.35,
  /** The Archer aims steeper than this (radians from level) with its shot aimed up or down. */
  aimSteep: 0.36,
  /** The Moth leans into its flight by this much a cell a second (radians), at most mothLean. */
  mothTilt: 0.035,
  mothLean: 0.3,
  /** The far arm and leg among the pieces of a kill are darkened by this tint. */
  farTint: 0x8a8a98,
};

export type FoeKind = 'husk' | 'archer' | 'moth' | 'warden';
interface Anim { file: string; fw: number; fh: number; frames: number; feetX: number; feetY: number; ticks: number[] }
interface Pieces { file: string; fw: number; fh: number; frames: number; list: { name: string; x: number; y: number; twice: boolean }[] }
interface FoeData { game: number; anims: Record<string, Anim>; pieces?: Pieces }
const DATA = meta as unknown as { scale: number; foes: Partial<Record<FoeKind, FoeData>> };
const texKey = (kind: string, anim: string) => `foe_${kind}_${anim}`;
const STORE_KEY = 'emberwake-foe-art';

let wanted: boolean = (() => {
  try {
    const v = localStorage.getItem(STORE_KEY);
    return v === null ? FOE_ART.defaultOn : v === '1';
  } catch { return FOE_ART.defaultOn; }
})();

/** Whether the drawn enemies are shown (G swaps it). */
export function foeArtOn() { return wanted; }
export function setFoeArt(on: boolean) {
  wanted = on;
  try { localStorage.setItem(STORE_KEY, on ? '1' : '0'); } catch { /* not kept */ }
}
/** Whether this kind of foe has drawn frames. */
export function hasFoeArt(kind: string): kind is FoeKind {
  return !!DATA.foes[kind as FoeKind];
}

export function preloadFoes(scene: Phaser.Scene) {
  for (const [kind, f] of Object.entries(DATA.foes) as [FoeKind, FoeData][]) {
    for (const [name, a] of Object.entries(f.anims)) scene.load.spritesheet(texKey(kind, name), `assets/foes/${a.file}`, { frameWidth: a.fw, frameHeight: a.fh });
    if (f.pieces) scene.load.spritesheet(texKey(kind, 'pieces'), `assets/foes/${f.pieces.file}`, { frameWidth: f.pieces.fw, frameHeight: f.pieces.fh });
  }
}

/** The frame (0-based) of frames first..last (1-based, as the cards number them) shown `t` seconds in. */
function frameAt(a: Anim, t: number, first: number, last: number, loop: boolean) {
  let total = 0;
  for (let i = first - 1; i < last; i++) total += a.ticks[i];
  let k = Math.max(0, t * 60);
  if (loop) k %= total;
  for (let i = first - 1; i < last; i++) {
    if (k < a.ticks[i]) return i;
    k -= a.ticks[i];
  }
  return last - 1;
}

function shaded(c: number, k: number) {
  const ch = (v: number) => Math.round(Math.min(255, v * k));
  return (ch((c >> 16) & 255) << 16) | (ch((c >> 8) & 255) << 8) | ch(c & 255);
}

/** One drawn foe: a sprite showing a frame of one of its sheets, with its feet (the Moth's middle) at a point. */
export class FoeSprite {
  readonly img: Phaser.GameObjects.Sprite;
  private readonly data: FoeData;
  private anim = '';
  private frame = -1;
  private flashT = 0;
  private readonly size: number;
  private readonly tint: number;

  constructor(scene: Phaser.Scene, readonly kind: FoeKind, depth: number, elite: boolean) {
    this.data = DATA.foes[kind]!;
    const first = Object.keys(this.data.anims)[0];
    this.img = scene.add.sprite(0, 0, texKey(kind, first), 0).setDepth(depth);
    this.size = DATA.scale * (elite ? FOE_ART.eliteScale : 1);
    this.tint = shaded(elite ? FOE_ART.eliteTint : 0xffffff, FOE_ART.shade);
    this.img.setTint(this.tint);
    rimGlow(scene, 'foe', this.img);
  }

  has(anim: string) { return !!this.data.anims[anim]; }

  /** Total length of an animation's frames first..last, in seconds. */
  length(anim: string, first = 1, last = 0) {
    const a = this.data.anims[anim];
    let t = 0;
    for (let i = first - 1; i < (last || a.frames); i++) t += a.ticks[i];
    return t / 60;
  }

  /**
   * Shows `anim` `t` seconds into its frames first..last (the whole sheet when last is 0), looping or holding the
   * last, with its feet at (x, y), facing right for facing 1.
   */
  show(anim: string, t: number, x: number, y: number, facing: number, loop = false, first = 1, last = 0, rot = 0) {
    const a = this.data.anims[anim];
    const f = frameAt(a, t, first, last || a.frames, loop);
    if (anim !== this.anim || f !== this.frame) {
      if (anim !== this.anim) this.img.setTexture(texKey(this.kind, anim), f);
      else this.img.setFrame(f);
      this.img.setOrigin(a.feetX / a.fw, a.feetY / a.fh);
      this.anim = anim;
      this.frame = f;
    }
    this.img.setPosition(x, y).setScale(this.size * facing, this.size).setRotation(rot);
  }

  /** Shows `anim` looped over a stride: `dist` world px walked, `cyclePx` the ground one loop covers. */
  stride(anim: string, dist: number, cyclePx: number, x: number, y: number, facing: number) {
    const total = this.length(anim);
    const k = (((dist / cyclePx) % 1) + 1) % 1;
    this.show(anim, k * total, x, y, facing, true);
  }

  flash(t: number) { this.flashT = t; }

  update(dt: number) {
    if (this.flashT <= 0) return;
    this.flashT -= dt;
    if (this.flashT > 0) this.img.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    else this.img.setTintMode(Phaser.TintModes.MULTIPLY).setTint(this.tint);
  }

  setVisible(v: boolean) { this.img.setVisible(v); }

  /** The drawn pieces it is cut into, placed where each sits on the body, for fx.gib. */
  pieces(x: number, y: number, facing: number): PartSnap[] {
    const p = this.data.pieces;
    if (!p) return [];
    const out: PartSnap[] = [];
    const s = this.size;
    p.list.forEach((q, i) => {
      const k = s / DATA.scale;
      const snap = (dx: number, tint: number): PartSnap => ({
        key: texKey(this.kind, 'pieces'), frame: i, x: x + facing * (q.x + dx) * k, y: y + q.y * k,
        rot: Math.random() * Math.PI * 2, sx: s * facing, sy: s, ox: 0.5, oy: 0.5, tint,
      });
      out.push(snap(0, this.tint));
      if (q.twice) out.push(snap(-4, shaded(FOE_ART.farTint, FOE_ART.shade)));
    });
    return out;
  }

  destroy() { this.img.destroy(); }
}
