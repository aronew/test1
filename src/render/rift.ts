// The rift: the sigil's spell, ported from the cast of the Hit Lab prototype (github.com/aronew/justatest, src/fx.js,
// the spell recipes and the primitives they draw with). A circle opens under the caster and the room goes dark, power
// is drawn in, one cut crosses the room as far as the next wall and holds what it struck, then it bursts.
//
// Everything here is light: drawn additively on one Graphics layer over the world, with soft glows through the
// game's own particles and lights. Times are 60 Hz ticks, as in the prototype; sizes are its pixels times K (its
// fighters stand about 92 px, the Cat 82). The colours come from the sigil's palette, by the prototype's names.

import * as Phaser from 'phaser';
import { DEPTH } from '../config';
import type { Fx } from '../game/fx';
import { TAU, clamp, lerp, rnd, pick } from '../core/util';

const K = 0.9;
/** How much of each glow also lights the room (the game's light pulses run far hotter than the prototype's blobs). */
const LIGHT_ON_ROOM = 0.35;

export type RiftCol = 'violet' | 'cyan' | 'purple' | 'white' | 'hot';
export interface RiftPalette { violet: number; cyan: number; purple: number; white: number; hot: number; dim: number }

/** Each sigil's colours, by the prototype's names: the Cinder Sigil keeps the prototype's own. */
export const RIFT_PALETTES: Record<string, RiftPalette> = {
  cast: { violet: 0x783cdc, cyan: 0x50e1ff, purple: 0xb96eff, white: 0xffffff, hot: 0xffeebe, dim: 0x080416 },
  pyre: { violet: 0xd8401c, cyan: 0xffcd5a, purple: 0xff8a30, white: 0xffffff, hot: 0xffeebe, dim: 0x140604 },
  blight: { violet: 0x1f9a5a, cyan: 0x78ff96, purple: 0x3cf5c8, white: 0xffffff, hot: 0xe8ffd8, dim: 0x03120a },
};

const easeOut = (t: number) => 1 - (1 - t) * (1 - t);
const easeOut3 = (t: number) => 1 - (1 - t) ** 3;

interface Base { life: number; max: number }
interface Ring extends Base { x: number; y: number; r0: number; r1: number; w: number; sy: number; col: RiftCol }
interface Line extends Base { x: number; y: number; ang: number; d0: number; d1: number; len: number; w: number; col: RiftCol }
interface Beam extends Base { x: number; y: number; ang: number; len: number; w: number; cols: RiftCol[] }
interface Arc extends Base { x: number; y: number; r: number; a0: number; a1: number; w: number; rot: number; col: RiftCol; grow: number }
interface Glint extends Base { x: number; y: number; size: number; rot: number; col: RiftCol }
interface Bolt extends Base { pts: number[]; col: RiftCol; w: number }
interface Light extends Base { x: number; y: number; r: number; col: RiftCol; a: number }
interface Spark extends Base { x: number; y: number; vx: number; vy: number; len: number; w: number; col: RiftCol; grav: number; drag: number }

/** The cut as the player casts it: where it starts, which way it runs, how far, and what it holds. */
export interface RiftCut { dir: number; x: number; y: number; len: number }

export class RiftFx {
  private g: Phaser.GameObjects.Graphics;
  private dimRect: Phaser.GameObjects.Rectangle;
  private flashRect: Phaser.GameObjects.Rectangle;
  private rings: Ring[] = []; private lines: Line[] = []; private beams: Beam[] = []; private arcs: Arc[] = [];
  private glints: Glint[] = []; private bolts: Bolt[] = []; private sparks: Spark[] = []; private lights: Light[] = [];
  /** The soft glows, the prototype's gradient blobs, one image each. */
  private blobs: Phaser.GameObjects.Image[] = [];
  private P: RiftPalette = RIFT_PALETTES.cast;
  /** How dark the room is (0 to 1), and how long it stays dark (ticks). */
  dim = 0;
  dimHold = 0;
  private flash = 0;
  private flashCol = 0xffffff;

  constructor(private scene: Phaser.Scene, private fx: Fx) {
    if (!scene.textures.exists('rift_blob')) {
      // the prototype's light: a radial gradient that is mostly falloff, so many of them can stack without whiting out
      const n = 128, tex = scene.textures.createCanvas('rift_blob', n, n)!, c = tex.getContext();
      const gr = c.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.22, 'rgba(255,255,255,0.5)');
      gr.addColorStop(0.55, 'rgba(255,255,255,0.12)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = gr; c.fillRect(0, 0, n, n); tex.refresh();
    }
    this.g = scene.add.graphics().setDepth(DEPTH.emissive + 0.5).setBlendMode(Phaser.BlendModes.ADD);
    // the dark falls behind the fighters: they and the light stay bright
    this.dimRect = scene.add.rectangle(0, 0, 10, 10, 0x080416).setOrigin(0).setDepth(DEPTH.corpses + 1).setAlpha(0).setVisible(false);
    this.flashRect = scene.add.rectangle(0, 0, 10, 10, 0xffffff).setOrigin(0).setDepth(DEPTH.numbers - 0.5).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0).setVisible(false);
  }

  /** The sigil whose colours the next cast takes. */
  palette(id: string) { this.P = RIFT_PALETTES[id] ?? RIFT_PALETTES.cast; this.dimRect.setFillStyle(this.P.dim); }

  // ---- primitives (the prototype's, in its units) ---------------------------------------------------------------------

  private ring(x: number, y: number, r0: number, r1: number, o: { w?: number; sy?: number; col?: RiftCol; life?: number } = {}) {
    this.rings.push({ x, y, r0: r0 * K, r1: r1 * K, w: (o.w ?? 8) * K, sy: o.sy ?? 1, col: o.col ?? 'hot', life: 0, max: o.life ?? 16 });
  }
  private line(x: number, y: number, ang: number, d0: number, d1: number, len: number, o: { w?: number; col?: RiftCol; life?: number } = {}) {
    this.lines.push({ x, y, ang, d0: d0 * K, d1: d1 * K, len: len * K, w: (o.w ?? 5) * K, col: o.col ?? 'white', life: 0, max: o.life ?? 12 });
  }
  private lineBurst(x: number, y: number, n: number, o: { cols: RiftCol[]; scale?: number; d0?: number }) {
    for (let i = 0; i < n; i++) {
      const a = rnd(0, TAU), d0 = rnd(o.d0 ?? 30, (o.d0 ?? 30) * 2.2), s = o.scale ?? 1;
      this.line(x, y, a, d0, d0 + rnd(60, 220) * s, rnd(50, 190) * s, { w: rnd(2, 7), col: pick(o.cols), life: rnd(8, 16) });
    }
  }
  private beam(x: number, y: number, ang: number, len: number, w: number, o: { life?: number; cols: RiftCol[] }) {
    this.beams.push({ x, y, ang, len, w: w * K, cols: o.cols, life: 0, max: o.life ?? 30 });
  }
  private arc(x: number, y: number, r: number, a0: number, a1: number, o: { col: RiftCol; w: number; rot: number; life: number; grow: number }) {
    this.arcs.push({ x, y, r: r * K, a0, a1, w: o.w * K, rot: o.rot, col: o.col, grow: o.grow * K, life: 0, max: o.life });
  }
  private glint(x: number, y: number, size: number, o: { col?: RiftCol; life?: number; rot?: number } = {}) {
    this.glints.push({ x, y, size: size * K, rot: o.rot ?? rnd(0, TAU), col: o.col ?? 'white', life: 0, max: o.life ?? 9 });
  }
  private bolt(x0: number, y0: number, x1: number, y1: number, o: { col: RiftCol; w: number; life: number }) {
    const pts = [x0, y0], n = 7, dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len, jag = len * 0.16;
    for (let i = 1; i < n; i++) { const t = i / n, j = rnd(-jag, jag); pts.push(x0 + dx * t + nx * j, y0 + dy * t + ny * j); }
    pts.push(x1, y1);
    this.bolts.push({ pts, col: o.col, w: o.w * K, life: 0, max: o.life });
  }
  private boltBurst(x: number, y: number, n: number, r0: number, r1: number, o: { col: RiftCol; w: number; life: number }) {
    for (let i = 0; i < n; i++) {
      const a = rnd(0, TAU), a2 = a + rnd(-0.5, 0.5), d0 = rnd(r0 * 0.2, r0) * K, d1 = rnd(r0, r1) * K;
      this.bolt(x + Math.cos(a) * d0, y + Math.sin(a) * d0, x + Math.cos(a2) * d1, y + Math.sin(a2) * d1, o);
    }
  }
  private spark(x: number, y: number, ang: number, speed: number, o: { col: RiftCol; w?: number; life?: number; grav?: number; drag?: number }) {
    this.sparks.push({ x, y, vx: Math.cos(ang) * speed * K, vy: Math.sin(ang) * speed * K, len: 2.2, w: (o.w ?? 2) * K, col: o.col,
      grav: (o.grav ?? 0.25) * K, drag: o.drag ?? 0.92, life: 0, max: o.life ?? rnd(10, 22) });
  }
  private sparkBurst(x: number, y: number, ang: number, spread: number, n: number, s0: number, s1: number, o: { cols: RiftCol[]; grav?: number }) {
    for (let i = 0; i < n; i++) this.spark(x, y, ang + rnd(-spread, spread), rnd(s0, s1), { col: pick(o.cols), w: rnd(1.2, 3), grav: o.grav });
  }
  /** A soft glow and a pulse of light on the world: the prototype's `light`, through the game's own. */
  private light(x: number, y: number, r: number, col: RiftCol, life: number, alpha = 0.6) {
    this.lights.push({ x, y, r: r * K, col, a: alpha, life: 0, max: life });
    // and a little of it on the room's own lighting, so the walls answer
    this.fx.light(x, y, r * K, this.P[col], alpha * LIGHT_ON_ROOM, life / 60);
  }
  private ember(x: number, y: number, vx: number, vy: number, col: RiftCol, life: number, r = 5) {
    this.fx.ember(x, y, vx * 60 * K, vy * 60 * K, life / 60, this.P[col], r / 4);
  }
  private emberBurst(x: number, y: number, n: number, speed: number, col: RiftCol) {
    for (let i = 0; i < n; i++) {
      const a = rnd(0, TAU), s = rnd(speed * 0.2, speed);
      this.ember(x + rnd(-10, 10), y + rnd(-10, 10), Math.cos(a) * s, Math.sin(a) * s - rnd(0, 2), col, rnd(30, 70));
    }
  }
  private shake(amount: number, ang?: number) {
    this.fx.shake(amount * 0.5);
    if (ang !== undefined) this.fx.kick(Math.cos(ang) * amount * 22, Math.sin(ang) * amount * 22);
  }
  private flashScreen(a: number, col: RiftCol) { if (a > this.flash) { this.flash = a; this.flashCol = this.P[col]; } }

  // ---- the spell ---------------------------------------------------------------------------------------------------------

  /** The circle opens under the caster (feet at fx, fy) and the room goes dark. */
  start(px: number, feetY: number) {
    const x = px, y = feetY - 50 * K;
    this.dimHold = 20;
    this.ring(x, feetY - 4, 40, 230, { sy: 0.26, w: 7, col: 'violet', life: 26 });
    this.ring(x, feetY - 4, 20, 170, { sy: 0.26, w: 4, col: 'cyan', life: 22 });
    this.ring(x, y, 320, 30, { w: 5, col: 'purple', life: 14 });
    this.glint(x, y, 170, { col: 'cyan', life: 12, rot: 0 });
    this.light(x, y, 300, 'violet', 30, 0.7);
    this.flashScreen(0.22, 'violet');
    for (let i = 0; i < 18; i++) this.line(x, y, rnd(0, TAU), rnd(300, 460), rnd(30, 70), rnd(60, 150), { w: rnd(2, 5), col: pick<RiftCol>(['violet', 'cyan', 'white']), life: rnd(9, 15) });
  }

  /** Power gathers: motes and lines fall inward. `t` is 0 to 1 through the wind-up; called once a tick. */
  charge(px: number, feetY: number, t: number) {
    const x = px, y = feetY - 50 * K;
    this.dimHold = Math.max(this.dimHold, 3);
    if (Math.random() < 0.35) this.light(x, y, 150 + t * 120, 'violet', 6, 0.25 + t * 0.3);
    for (let i = 0; i < 2; i++) { const a = rnd(0, TAU), d = rnd(120, 240) * K; this.spark(x + Math.cos(a) * d, y + Math.sin(a) * d, a + Math.PI, d / 9 / K, { col: pick<RiftCol>(['cyan', 'white', 'purple']), grav: 0, life: 9, w: 2.5, drag: 1 }); }
    if (Math.random() < 0.6) this.line(x, y, rnd(0, TAU), rnd(180, 280), 30, rnd(40, 110), { w: rnd(2, 4), col: pick<RiftCol>(['violet', 'cyan']), life: 8 });
    if (Math.random() < 0.35) this.bolt(x + rnd(-60, 60) * K, y + rnd(-70, 60) * K, x + rnd(-18, 18) * K, y + rnd(-18, 18) * K, { col: 'cyan', w: 2.5, life: 5 });
    if (Math.random() < 0.5) this.ember(x + rnd(-90, 90) * K, feetY, rnd(-0.5, 0.5), -rnd(2, 5), pick<RiftCol>(['violet', 'cyan', 'purple']), rnd(16, 30), rnd(2, 5));
  }

  /** The cut: one line across the room that stays open until it bursts. */
  cut(R: RiftCut) {
    const ang = R.dir > 0 ? 0 : Math.PI, x1 = R.x + R.dir * R.len;
    this.dimHold = 40;
    this.flashScreen(0.6, 'white');
    this.shake(0.55, ang);
    this.beam(R.x - R.dir * 40 * K, R.y, ang, R.len + 60 * K, 46, { life: 13, cols: ['violet', 'purple', 'cyan', 'white'] });
    this.beam(R.x - R.dir * 60 * K, R.y, ang, R.len + 90 * K, 7, { life: 34, cols: ['violet', 'cyan', 'white'] });
    this.arc(R.x, R.y, 150, -1.25, 1.25, { col: 'cyan', w: 46, rot: ang, life: 13, grow: 3 });
    this.arc(R.x, R.y, 108, -1.05, 1.05, { col: 'white', w: 20, rot: ang, life: 10, grow: 2 });
    this.glint(R.x + R.dir * 30 * K, R.y, 240, { col: 'white', life: 11, rot: 0 });
    this.glint(x1, R.y, 150, { col: 'cyan', life: 12 });
    this.ring(R.x, R.y, 30, 260, { w: 9, col: 'cyan', life: 14 });
    for (let d = 60 * K; d < R.len; d += 70 * K) {
      const x = R.x + R.dir * d;
      this.sparkBurst(x, R.y, -Math.PI / 2, 1.3, 3, 3, 11, { cols: ['cyan', 'white', 'purple'], grav: 0.05 });
      this.sparkBurst(x, R.y, Math.PI / 2, 1.3, 2, 3, 9, { cols: ['cyan', 'white', 'purple'], grav: 0.05 });
      this.light(x, R.y, 110, 'violet', 30, 0.35);
    }
  }

  /** Keeps the room dark while the cut hangs open. */
  hold() { this.dimHold = Math.max(this.dimHold, 8); }

  /** A slash drawn through a held foe. */
  mark(x: number, y: number, small = false) {
    const a = rnd(-0.9, 0.9) + (Math.random() < 0.5 ? 0 : Math.PI);
    this.line(x, y, a, -150, -60, small ? 170 : 240, { w: small ? 3.5 : 6, col: 'white', life: 7 });
    this.line(x, y, a, -150, -60, small ? 170 : 240, { w: small ? 8 : 12, col: 'cyan', life: 9 });
    this.glint(x, y, small ? 70 : 120, { col: 'white', life: 7 });
    this.sparkBurst(x, y, a, 0.5, small ? 3 : 7, 5, 15, { cols: ['cyan', 'white', 'purple'], grav: 0.05 });
    if (!small) { this.ring(x, y, 10, 90, { w: 6, col: 'cyan', life: 10 }); this.light(x, y, 160, 'cyan', 12, 0.6); }
  }

  /** The burst at one foe. */
  burst(x: number, y: number, k = 1) {
    this.ring(x, y, 20, 300 * k, { w: 16, col: 'white', life: 16 });
    this.ring(x, y, 10, 210 * k, { w: 10, col: 'cyan', life: 20 });
    this.ring(x, y, 10, 150 * k, { w: 8, col: 'violet', life: 26 });
    this.lineBurst(x, y, 16, { cols: ['white', 'cyan', 'violet'], scale: 1.4 * k, d0: 30 });
    this.boltBurst(x, y, 9, 40, 280 * k, { col: 'cyan', w: 3, life: 8 });
    this.sparkBurst(x, y, 0, Math.PI, 26, 6, 24, { cols: ['cyan', 'white', 'purple', 'violet'], grav: 0.1 });
    this.emberBurst(x, y, 16, 9, 'violet');
    this.emberBurst(x, y, 10, 7, 'cyan');
    this.light(x, y, 420 * k, 'cyan', 22, 0.9);
    this.glint(x, y, 300 * k, { col: 'white', life: 12 });
  }

  /** The whole line lets go. */
  release(R: RiftCut, hits: number) {
    const ang = R.dir > 0 ? 0 : Math.PI;
    this.dimHold = hits ? 8 : 0;
    this.flashScreen(hits ? 0.75 : 0.4, 'white');
    this.shake(hits ? 0.85 : 0.4, ang);
    this.beam(R.x - R.dir * 40 * K, R.y, ang, R.len + 80 * K, 90, { life: 16, cols: ['violet', 'purple', 'cyan', 'white'] });
    for (let d = 40 * K; d < R.len; d += 90 * K) {
      const x = R.x + R.dir * d;
      this.ring(x, R.y, 10, rnd(90, 150), { w: 7, col: pick<RiftCol>(['cyan', 'violet']), life: rnd(12, 18) });
      this.sparkBurst(x, R.y, -Math.PI / 2, 1.5, 5, 5, 17, { cols: ['cyan', 'white', 'purple'], grav: 0.12 });
      this.ember(x, R.y, rnd(-2, 2), -rnd(2, 6), pick<RiftCol>(['violet', 'cyan']), rnd(24, 46));
      if (Math.random() < 0.6) this.bolt(x, R.y - rnd(60, 170) * K, x + rnd(-40, 40) * K, R.y + rnd(40, 110) * K, { col: 'cyan', w: 3, life: 7 });
    }
  }

  // ---- update and drawing --------------------------------------------------------------------------------------------------

  /** `dt` in seconds; it keeps running through a hit-stop, as the prototype's effects do. */
  update(dt: number) {
    const f = dt * 60, P = this.P, g = this.g;
    const age = <T extends Base>(list: T[], fn?: (o: T) => void) => {
      let j = 0;
      for (let i = 0; i < list.length; i++) { const o = list[i]; o.life += f; if (o.life < o.max) { fn?.(o); list[j++] = o; } }
      list.length = j;
    };
    age(this.sparks, s => { const d = Math.pow(s.drag, f); s.vx *= d; s.vy = s.vy * d + s.grav * f; s.x += s.vx * f; s.y += s.vy * f; });
    age(this.lights); age(this.rings); age(this.lines); age(this.beams); age(this.arcs); age(this.glints); age(this.bolts);
    if (this.dimHold > 0) this.dimHold -= f;
    this.dim = lerp(this.dim, this.dimHold > 0 ? 1 : 0, 1 - Math.pow(this.dimHold > 0 ? 0.7 : 0.86, f));
    if (this.dim < 0.004) this.dim = 0;
    this.flash *= Math.pow(0.8, f);
    if (this.flash < 0.004) this.flash = 0;

    // the dark and the flash cover the view
    const v = this.scene.cameras.main.worldView;
    for (const [r, a] of [[this.dimRect, 0.72 * this.dim], [this.flashRect, 0.45 * this.flash]] as [Phaser.GameObjects.Rectangle, number][]) {
      r.setVisible(a > 0.003).setAlpha(a).setPosition(v.x - 40, v.y - 40).setSize(v.width + 80, v.height + 80);
    }
    this.flashRect.setFillStyle(this.flashCol);
    while (this.blobs.length < this.lights.length) this.blobs.push(this.scene.add.image(0, 0, 'rift_blob').setDepth(DEPTH.emissive + 0.4).setBlendMode(Phaser.BlendModes.ADD));
    for (let i = 0; i < this.blobs.length; i++) {
      const im = this.blobs[i], l = this.lights[i];
      if (!l) { im.setVisible(false); continue; }
      const t = l.life / l.max;
      im.setVisible(true).setPosition(l.x, l.y).setTint(this.P[l.col]).setAlpha(l.a * (1 - t) * (1 - t)).setScale(l.r * (0.8 + t * 0.3) * 2 / 128);
    }

    g.clear();
    for (const b of this.beams) {
      const t = b.life / b.max, fade = 1 - t * t, n = b.cols.length, cs = Math.cos(b.ang), sn = Math.sin(b.ang);
      const len = b.len * (0.25 + 0.75 * easeOut(Math.min(1, t * 4)));
      for (let i = 0; i < n; i++) {
        const w = b.w * (1 - i / n) * (1 - t * 0.7) * (0.85 + Math.random() * 0.3);
        const pts: [number, number][] = [[-20, -w * 0.9], [len * 0.5, -w * 0.55], [len, 0], [len * 0.5, w * 0.55], [-20, w * 0.9]];
        g.fillStyle(P[b.cols[i]], fade * (0.35 + 0.65 * (i / (n - 1 || 1))));
        g.fillPoints(pts.map(([px, py]) => new Phaser.Math.Vector2(b.x + px * cs - py * sn, b.y + px * sn + py * cs)), true);
      }
    }
    for (const a of this.arcs) this.drawArc(a);
    for (const r of this.rings) {
      const t = r.life / r.max, rad = lerp(r.r0, r.r1, easeOut3(t));
      if (rad <= 0) continue;
      g.lineStyle(Math.max(0.5, r.w * (1 - t)), P[r.col], 1 - t);
      g.strokeEllipse(r.x, r.y, rad * 2, rad * 2 * r.sy, 40);
    }
    for (const l of this.lines) {
      const t = l.life / l.max, d = lerp(l.d0, l.d1, easeOut(t)), len = l.len * (1 - t * 0.6), w = l.w * (1 - t);
      const cs = Math.cos(l.ang), sn = Math.sin(l.ang);
      const x0 = l.x + cs * d, y0 = l.y + sn * d, x1 = l.x + cs * (d + len), y1 = l.y + sn * (d + len);
      g.fillStyle(P[l.col], 1 - t);
      g.fillTriangle(x0 - sn * w, y0 + cs * w, x1, y1, x0 + sn * w, y0 - cs * w);
    }
    for (const s of this.sparks) {
      const t = s.life / s.max, tx = s.x - s.vx * s.len, ty = s.y - s.vy * s.len;
      g.lineStyle(s.w * (1 - t * 0.6), P[s.col], 1 - t * t);
      g.lineBetween(s.x, s.y, tx, ty);
      if (t < 0.5) { g.lineStyle(s.w * 0.45, 0xffffff, 1 - t * t); g.lineBetween(s.x, s.y, lerp(s.x, tx, 0.5), lerp(s.y, ty, 0.5)); }
    }
    for (const gl of this.glints) {
      const t = gl.life / gl.max, s = gl.size * (0.4 + 0.6 * easeOut(Math.min(1, t * 3))) * (1 - t * 0.5);
      g.fillStyle(0xffffff, 1 - t);
      for (let i = 0; i < 2; i++) {
        const L = i === 0 ? s : s * 0.55, T = s * 0.09, rot = gl.rot + i * Math.PI / 4;
        for (const q of [0, Math.PI / 2]) {
          const c = Math.cos(rot + q), sn = Math.sin(rot + q);
          g.fillTriangle(gl.x - c * L, gl.y - sn * L, gl.x + sn * T, gl.y - c * T, gl.x + c * L, gl.y + sn * L);
          g.fillTriangle(gl.x - c * L, gl.y - sn * L, gl.x - sn * T, gl.y + c * T, gl.x + c * L, gl.y + sn * L);
        }
      }
      g.fillStyle(gl.col === 'white' ? P.hot : P[gl.col], (1 - t) * 0.35);
      g.fillCircle(gl.x, gl.y, s * 0.35);
    }
    for (const b of this.bolts) {
      const t = b.life / b.max;
      if (Math.random() < 0.25) continue; // flicker
      const pts: Phaser.Math.Vector2[] = [];
      for (let i = 0; i < b.pts.length; i += 2) pts.push(new Phaser.Math.Vector2(b.pts[i], b.pts[i + 1]));
      g.lineStyle(b.w * 2.2, P[b.col], 1 - t); g.strokePoints(pts);
      g.lineStyle(b.w * 0.7, 0xffffff, 1 - t); g.strokePoints(pts);
    }
  }

  private drawArc(a: Arc) {
    const g = this.g, t = a.life / a.max, span = a.a1 - a.a0;
    const head = a.a0 + span * easeOut3(Math.min(1, t * 2.4));
    const tail = a.a0 + span * easeOut(clamp((t - 0.22) * 1.5, 0, 1));
    if (Math.abs(head - tail) < 0.02) return;
    const r = a.r + a.grow * t, alpha = 1 - t * t, N = 20, cs = Math.cos(a.rot), sn = Math.sin(a.rot);
    const shape = (width: number, shrink: number, col: number, al: number) => {
      const pts: Phaser.Math.Vector2[] = [];
      const put = (ang: number, rr: number) => { const px = Math.cos(ang) * rr, py = Math.sin(ang) * rr; pts.push(new Phaser.Math.Vector2(a.x + px * cs - py * sn, a.y + px * sn + py * cs)); };
      for (let i = 0; i <= N; i++) put(lerp(tail, head, i / N), r - shrink);
      for (let i = N; i >= 0; i--) { const u = i / N; put(lerp(tail, head, u), r - shrink - width * Math.sin(Math.PI * Math.pow(u, 1.7))); }
      g.fillStyle(col, al);
      g.fillPoints(pts, true);
    };
    shape(a.w, 0, this.P[a.col], alpha * 0.9);
    shape(a.w * 0.45 * 1.5, a.w * 0.08, this.P.hot, alpha);
    shape(a.w * 0.45, a.w * 0.12, 0xffffff, alpha);
  }

  destroy() { for (const b of this.blobs) b.destroy(); this.g.destroy(); this.dimRect.destroy(); this.flashRect.destroy(); }
}
