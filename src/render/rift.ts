// The rift: the sigil's spell, drawn in the game's own fire. Embers gather in his hand and the room dims, one burning
// seam tears across the room as far as the next wall and holds what it struck, then it bursts into flame and cinders.
//
// The seam, the heat glows and the shock rings are drawn here, on one additive Graphics layer and soft gradient
// images; the embers, smoke and cinders go through the game's own particles, and each flare also lights the room.
// Times are 60 Hz ticks; sizes are world pixels (the Cat stands 82). The colours come from the sigil's palette, and
// every size, count and strength is in RIFT_LOOK below.

import * as Phaser from 'phaser';
import { CELL, DEPTH } from '../config';
import type { Fx } from '../game/fx';
import { TAU, clamp, lerp, rnd, pick } from '../core/util';

/** The look of the rift: tune here. Alphas are 0 to 1; widths and radii are world pixels. */
export const RIFT_LOOK = {
  /** How dark the room goes while the rift is open, and how much each flare lights the walls. */
  dim: 0.5, lightOnRoom: 0.4, flash: 0.22,
  /** Where his hand is, from his feet, in cells: the embers gather there and the seam starts there. */
  handX: 0.68, handY: 1.1,
  /** The seam: its width, how jagged it is, how far apart its kinks are, and how much it flickers. */
  seamW: 15, seamJag: 4, seamStep: 30, seamFlicker: 0.25,
  /** The burst at each held foe: its heat glow, shock ring, embers, cinders and smoke. */
  burstGlow: 150, burstRing: 95, burstEmbers: 22, burstCinders: 16, burstSmoke: 7,
};

export type RiftCol = 'deep' | 'flame' | 'gold' | 'hot';
export interface RiftPalette { deep: number; flame: number; gold: number; hot: number; smoke: number; dim: number }

/** Each sigil's fire: the Cinder Sigil burns orange, Pyre red, Blight a sick green. */
export const RIFT_PALETTES: Record<string, RiftPalette> = {
  cast: { deep: 0x8a2410, flame: 0xff6a1e, gold: 0xffb347, hot: 0xfff0c8, smoke: 0x3a2a22, dim: 0x0a0605 },
  pyre: { deep: 0x9a140a, flame: 0xff3c14, gold: 0xff9a3c, hot: 0xffe2b4, smoke: 0x3a1a10, dim: 0x0e0403 },
  blight: { deep: 0x1c5a26, flame: 0x52c94e, gold: 0xb4e866, hot: 0xeaffd2, smoke: 0x23332a, dim: 0x040a05 },
};

const easeOut = (t: number) => 1 - (1 - t) * (1 - t);
const easeOut3 = (t: number) => 1 - (1 - t) ** 3;

interface Base { life: number; max: number }
/** A soft ring of heat: thick, warm, quick. `sy` squashes it (a ring on the floor). */
interface Ring extends Base { x: number; y: number; r0: number; r1: number; w: number; sy: number; col: RiftCol }
/** A glowing cinder flung out that falls, drawn as a short streak. */
interface Cinder extends Base { x: number; y: number; vx: number; vy: number; w: number; col: RiftCol; grav: number }
/** A soft glow, one gradient image. */
interface Heat extends Base { x: number; y: number; r: number; col: RiftCol; a: number }
/** A burning tear: from (x, y) along dir for len, with kinks; it opens, hangs, then breaks. */
interface Seam extends Base { x: number; y: number; ux: number; uy: number; len: number; w: number; kinks: number[]; open: number; breakT: number }

/** The cut as the player casts it: where it starts, which way he faces, the way it runs (a unit vector), how far. */
export interface RiftCut { dir: number; ux: number; uy: number; x: number; y: number; len: number }

export class RiftFx {
  private g: Phaser.GameObjects.Graphics;
  private dimRect: Phaser.GameObjects.Rectangle;
  private flashRect: Phaser.GameObjects.Rectangle;
  private rings: Ring[] = []; private cinders: Cinder[] = []; private heats: Heat[] = []; private seams: Seam[] = [];
  private blobs: Phaser.GameObjects.Image[] = [];
  private P: RiftPalette = RIFT_PALETTES.cast;
  private dir = 1;
  /** How dark the room is (0 to 1), and how long it stays dark (ticks). */
  dim = 0;
  dimHold = 0;
  private flash = 0;

  constructor(private scene: Phaser.Scene, private fx: Fx) {
    if (!scene.textures.exists('rift_blob')) {
      // a soft light that is mostly falloff, so several can stack without whiting out
      const n = 128, tex = scene.textures.createCanvas('rift_blob', n, n)!, c = tex.getContext();
      const gr = c.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.22, 'rgba(255,255,255,0.5)');
      gr.addColorStop(0.55, 'rgba(255,255,255,0.12)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = gr; c.fillRect(0, 0, n, n); tex.refresh();
    }
    this.g = scene.add.graphics().setDepth(DEPTH.emissive + 0.5).setBlendMode(Phaser.BlendModes.ADD);
    // the dark falls behind the fighters: they and the fire stay bright
    this.dimRect = scene.add.rectangle(0, 0, 10, 10, 0x0a0605).setOrigin(0).setDepth(DEPTH.corpses + 1).setAlpha(0).setVisible(false);
    this.flashRect = scene.add.rectangle(0, 0, 10, 10, 0xffffff).setOrigin(0).setDepth(DEPTH.numbers - 0.5).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0).setVisible(false);
  }

  /** The sigil whose colours the next cast takes. */
  palette(id: string) { this.P = RIFT_PALETTES[id] ?? RIFT_PALETTES.cast; this.dimRect.setFillStyle(this.P.dim); }

  // ---- pieces ---------------------------------------------------------------------------------------------------------

  private ring(x: number, y: number, r0: number, r1: number, o: { w?: number; sy?: number; col?: RiftCol; life?: number } = {}) {
    this.rings.push({ x, y, r0, r1, w: o.w ?? 10, sy: o.sy ?? 1, col: o.col ?? 'gold', life: 0, max: o.life ?? 16 });
  }
  /** A soft glow, and a little of it on the room's own lighting so the walls answer. */
  private heat(x: number, y: number, r: number, col: RiftCol, life: number, a = 0.5) {
    this.heats.push({ x, y, r, col, a, life: 0, max: life });
    this.fx.light(x, y, r * 1.4, this.P[col], a * RIFT_LOOK.lightOnRoom, life / 60);
  }
  private cinder(x: number, y: number, ang: number, speed: number, col: RiftCol, life = rnd(18, 34)) {
    this.cinders.push({ x, y, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, w: rnd(1.4, 3), col, grav: 0.32, life: 0, max: life });
  }
  private cinderBurst(x: number, y: number, ang: number, spread: number, n: number, s0: number, s1: number) {
    for (let i = 0; i < n; i++) this.cinder(x, y, ang + rnd(-spread, spread), rnd(s0, s1), pick<RiftCol>(['gold', 'flame', 'hot']));
  }
  /** Embers through the game's particles: they drift up and fade. Speeds are pixels a second. */
  private embers(x: number, y: number, n: number, speed: number, spread = 14) {
    for (let i = 0; i < n; i++) {
      const a = rnd(0, TAU), s = rnd(speed * 0.2, speed);
      this.fx.ember(x + rnd(-spread, spread), y + rnd(-spread, spread), Math.cos(a) * s, Math.sin(a) * s - rnd(20, 90), rnd(0.6, 1.4), this.P[pick<RiftCol>(['gold', 'flame', 'flame', 'hot'])], rnd(0.9, 1.6));
    }
  }
  private smoke(x: number, y: number, n: number, dirX = 0) { this.fx.dust(x, y, n, dirX, 0.8, this.P.smoke); }
  private shake(amount: number, dir?: number) {
    this.fx.shake(amount * 0.5);
    if (dir !== undefined) this.fx.kick(dir * amount * 18, 0);
  }
  private flashScreen(a: number) { this.flash = Math.max(this.flash, a * RIFT_LOOK.flash); }
  private hand(px: number, feetY: number): [number, number] { return [px + this.dir * RIFT_LOOK.handX * CELL, feetY - RIFT_LOOK.handY * CELL]; }

  // ---- the spell ---------------------------------------------------------------------------------------------------------

  /** He raises the sigil (feet at px, feetY, facing dir): a ring of coals flares under him and the room dims. */
  start(px: number, feetY: number, dir = 1) {
    this.dir = dir || 1;
    const [hx, hy] = this.hand(px, feetY);
    this.dimHold = 20;
    this.ring(px, feetY - 2, 20, 120, { sy: 0.22, w: 12, col: 'flame', life: 24 });
    this.ring(px, feetY - 2, 10, 80, { sy: 0.22, w: 6, col: 'gold', life: 18 });
    this.heat(hx, hy, 90, 'flame', 22, 0.55);
    this.heat(px, feetY - 6, 120, 'deep', 26, 0.4);
    this.embers(px, feetY - 4, 10, 60, 40);
    this.smoke(px, feetY - 2, 3);
  }

  /** Embers are drawn into his hand and its glow swells. `t` is 0 to 1 through the wind-up; called once a tick. */
  charge(px: number, feetY: number, t: number) {
    const [hx, hy] = this.hand(px, feetY);
    this.dimHold = Math.max(this.dimHold, 3);
    if (Math.random() < 0.4) this.heat(hx, hy, 40 + t * 60, 'gold', 7, 0.3 + t * 0.35);
    for (let i = 0; i < 2; i++) {
      const a = rnd(0, TAU), d = rnd(50, 110);
      this.fx.ember(hx + Math.cos(a) * d, hy + Math.sin(a) * d, -Math.cos(a) * d * 5, -Math.sin(a) * d * 5 + 60, 0.2, this.P[pick<RiftCol>(['gold', 'flame'])], 1.3);
    }
    if (Math.random() < 0.3) this.embers(px, feetY - 2, 1, 40, 30);
  }

  /** The tear: one burning seam across the room that stays open until it bursts. */
  cut(R: RiftCut) {
    const L = RIFT_LOOK, n = Math.max(2, Math.ceil(R.len / L.seamStep));
    const kinks: number[] = [];
    for (let i = 0; i <= n; i++) kinks.push(i === 0 || i === n ? 0 : rnd(-L.seamJag, L.seamJag));
    this.seams.push({ x: R.x, y: R.y, ux: R.ux, uy: R.uy, len: R.len, w: L.seamW, kinks, open: 0, breakT: -1, life: 0, max: 70 });
    this.dimHold = 40;
    this.flashScreen(1);
    this.shake(0.5, R.dir);
    this.heat(R.x, R.y, 80, 'hot', 12, 0.45);
    this.ring(R.x, R.y, 12, 70, { w: 10, col: 'gold', life: 12 });
    for (let d = 30; d < R.len; d += 60) {
      const x = R.x + R.ux * d, y = R.y + R.uy * d;
      this.heat(x, y, 70, 'flame', 24, 0.35);
      this.cinderBurst(x, y, -Math.PI / 2, 1.2, 2, 2, 6);
      if (Math.random() < 0.5) this.smoke(x, y, 1);
    }
  }

  /** Keeps the room dim while the seam hangs open; embers lift off it. Called once a tick. */
  hold() {
    this.dimHold = Math.max(this.dimHold, 8);
    for (const s of this.seams) {
      if (s.breakT >= 0 || Math.random() > 0.55) continue;
      const d = rnd(0, s.len);
      this.fx.ember(s.x + s.ux * d, s.y + s.uy * d + rnd(-4, 4), rnd(-20, 20), -rnd(40, 120), rnd(0.5, 1.1), this.P[pick<RiftCol>(['gold', 'flame'])], rnd(0.8, 1.3));
    }
  }

  /** The seam burns into a held foe. */
  mark(x: number, y: number, small = false) {
    this.heat(x, y, small ? 40 : 70, small ? 'flame' : 'gold', small ? 8 : 12, small ? 0.35 : 0.55);
    this.cinderBurst(x, y, -Math.PI / 2, 1.4, small ? 3 : 7, 2, small ? 5 : 8);
    if (!small) { this.ring(x, y, 8, 46, { w: 7, col: 'flame', life: 10 }); this.embers(x, y, 5, 80); }
  }

  /** The burst at one foe: a bloom of flame, a ring of heat, cinders that fall and smoke that rises. */
  burst(x: number, y: number, k = 1) {
    const L = RIFT_LOOK;
    this.heat(x, y, L.burstGlow * k, 'flame', 24, 0.75);
    this.heat(x, y, L.burstGlow * 0.5 * k, 'hot', 12, 0.8);
    this.ring(x, y, 14, L.burstRing * k, { w: 16, col: 'flame', life: 18 });
    this.ring(x, y, 8, L.burstRing * 0.65 * k, { w: 8, col: 'gold', life: 13 });
    this.cinderBurst(x, y, -Math.PI / 2, Math.PI * 0.9, L.burstCinders, 3, 9);
    this.embers(x, y, L.burstEmbers, 180);
    this.smoke(x, y, L.burstSmoke);
  }

  /** The whole seam lets go: it flares, breaks apart into cinders and leaves smoke. */
  release(R: RiftCut, hits: number) {
    this.dimHold = hits ? 8 : 0;
    this.flashScreen(hits ? 1.2 : 0.6);
    this.shake(hits ? 0.8 : 0.4, R.dir);
    for (const s of this.seams) if (s.breakT < 0) s.breakT = s.life;
    for (let d = 20; d < R.len; d += 50) {
      const x = R.x + R.ux * d, y = R.y + R.uy * d;
      this.heat(x, y, rnd(55, 85), 'flame', rnd(14, 22), 0.45);
      this.cinderBurst(x, y, -Math.PI / 2, 1.6, 3, 2, 7);
      this.embers(x, y, 2, 70, 6);
      if (Math.random() < 0.6) this.smoke(x, y, 1, R.dir * 0.3);
    }
  }

  // ---- update and drawing --------------------------------------------------------------------------------------------------

  /** `dt` in seconds; it keeps running through a hit-stop, so the fire never freezes. */
  update(dt: number) {
    const f = dt * 60, P = this.P, g = this.g;
    const age = <T extends Base>(list: T[], fn?: (o: T) => void) => {
      let j = 0;
      for (let i = 0; i < list.length; i++) { const o = list[i]; o.life += f; if (o.life < o.max) { fn?.(o); list[j++] = o; } }
      list.length = j;
    };
    age(this.cinders, c => { const d = Math.pow(0.95, f); c.vx *= d; c.vy = c.vy * d + c.grav * f; c.x += c.vx * f; c.y += c.vy * f; });
    age(this.heats); age(this.rings);
    age(this.seams, s => {
      s.open = Math.min(1, s.open + f / 5);
      // once broken it burns out in 16 ticks
      if (s.breakT >= 0 && s.life - s.breakT > 16) s.max = 0;
    });
    if (this.dimHold > 0) this.dimHold -= f;
    this.dim = lerp(this.dim, this.dimHold > 0 ? 1 : 0, 1 - Math.pow(this.dimHold > 0 ? 0.72 : 0.86, f));
    if (this.dim < 0.004) this.dim = 0;
    this.flash *= Math.pow(0.78, f);
    if (this.flash < 0.004) this.flash = 0;

    // the dim and the flash cover the view
    const v = this.scene.cameras.main.worldView;
    for (const [r, a] of [[this.dimRect, RIFT_LOOK.dim * this.dim], [this.flashRect, this.flash]] as [Phaser.GameObjects.Rectangle, number][]) {
      r.setVisible(a > 0.003).setAlpha(a).setPosition(v.x - 40, v.y - 40).setSize(v.width + 80, v.height + 80);
    }
    this.flashRect.setFillStyle(P.gold);
    while (this.blobs.length < this.heats.length) this.blobs.push(this.scene.add.image(0, 0, 'rift_blob').setDepth(DEPTH.emissive + 0.4).setBlendMode(Phaser.BlendModes.ADD));
    for (let i = 0; i < this.blobs.length; i++) {
      const im = this.blobs[i], h = this.heats[i];
      if (!h) { im.setVisible(false); continue; }
      const t = h.life / h.max;
      im.setVisible(true).setPosition(h.x, h.y).setTint(P[h.col]).setAlpha(h.a * (1 - t) * (1 - t)).setScale(h.r * (0.85 + t * 0.3) * 2 / 128);
    }

    g.clear();
    for (const s of this.seams) this.drawSeam(s);
    for (const r of this.rings) {
      const t = r.life / r.max, rad = lerp(r.r0, r.r1, easeOut3(t));
      if (rad <= 0) continue;
      // a soft band: a wide faint stroke under a thinner bright one
      g.lineStyle(r.w * (1 - t) * 2.4, P.deep, (1 - t) * 0.4);
      g.strokeEllipse(r.x, r.y, rad * 2, rad * 2 * r.sy, 36);
      g.lineStyle(Math.max(0.5, r.w * (1 - t) * 0.9), P[r.col], (1 - t) * 0.55);
      g.strokeEllipse(r.x, r.y, rad * 2, rad * 2 * r.sy, 36);
    }
    for (const c of this.cinders) {
      const t = c.life / c.max, tx = c.x - c.vx * 1.6, ty = c.y - c.vy * 1.6;
      g.lineStyle(c.w * (1 - t * 0.5), P[c.col], 1 - t * t);
      g.lineBetween(c.x, c.y, tx, ty);
    }
  }

  /** The seam: a jagged band of fire, darkest at its edge and white-hot at its core, tapered at both ends. */
  private drawSeam(s: Seam) {
    const g = this.g, P = this.P, L = RIFT_LOOK, n = s.kinks.length - 1;
    const broken = s.breakT >= 0 ? clamp((s.life - s.breakT) / 16, 0, 1) : 0;
    const reach = s.len * easeOut(s.open);
    const alpha = 1 - broken;
    if (alpha <= 0 || reach <= 1) return;
    const flick = 1 + rnd(-L.seamFlicker, L.seamFlicker);
    // along the line, with the kinks square to it (nx, ny)
    const nx = -s.uy, ny = s.ux;
    const at = (i: number): [number, number] => {
      const u = i / n, d = Math.min(u * s.len, reach), k = s.kinks[i] * (1 + broken * 1.5);
      return [s.x + s.ux * d + nx * k, s.y + s.uy * d + ny * k];
    };
    const band = (wMul: number, col: number, a: number) => {
      const top: Phaser.Math.Vector2[] = [], bot: Phaser.Math.Vector2[] = [];
      for (let i = 0; i <= n; i++) {
        const u = i / n, [x, y] = at(i);
        // tapered: thin at the hand, widest a third along, thin again at the wall
        const taper = Math.sin(Math.PI * Math.min(1, u * 1.02)) ** 0.6 * (u < 0.33 ? 0.7 + u : 1);
        const hw = s.w * wMul * taper * flick * (1 - broken * 0.6) * 0.5;
        top.push(new Phaser.Math.Vector2(x - nx * hw, y - ny * hw)); bot.push(new Phaser.Math.Vector2(x + nx * hw, y + ny * hw));
      }
      g.fillStyle(col, a);
      g.fillPoints(top.concat(bot.reverse()), true);
    };
    band(2.6, P.deep, alpha * 0.35);
    band(1.4, P.flame, alpha * 0.75);
    band(0.7, P.gold, alpha * 0.9);
    band(0.28, P.hot, alpha);
  }

  destroy() { for (const b of this.blobs) b.destroy(); this.g.destroy(); this.dimRect.destroy(); this.flashRect.destroy(); }
}
