// Burning and poisoned floor: left by slams, sigils and the Slagbrand. A strip of floor that hurts the foes standing on
// it and leaves the matching effect on them. Those never hurt the hero. A boss's cinders leave the other kind: a darker
// fire that burns the hero and leaves the foes alone.

import * as Phaser from 'phaser';
import { CELL, DEPTH } from '../config';
import { rnd } from '../core/util';
import { EFFECT, Effect } from './gear';
import type { World } from './world';

/** One lick of flame, or one patch of the haze over a poison pool. */
interface Tongue { img: Phaser.GameObjects.Image; x: number; ph: number; sx: number; sy: number; a: number }
interface Pool { x0: number; x1: number; y: number; kind: Effect; t: number; life: number; tick: number; power: number; glows: Tongue[]; hostile: number; col: number }
/** The colour of a fire that is not the hero's. */
const HOSTILE = 0xff4a22;

export class Pools {
  list: Pool[] = [];
  constructor(private w: World) {}

  /** Lays a pool on the floor under (x, y), up to `half` cells either side, stopping at walls and edges. */
  /** `hostile` above zero makes it the foes' pool: it burns the hero for that much, and nobody else. */
  spawn(x: number, y: number, half: number, kind: Effect, secs: number, power = 1, hostile = 0) {
    const L = this.w.level, fy = Math.floor(y + 0.2) - 1;
    // find the floor a little below if the burst was in the air
    let row = fy;
    for (let i = 0; i < 4 && !(L.standable(Math.floor(x), row) || L.oneWayTop(Math.floor(x), row + 1)); i++) row++;
    const floor = (cx: number) => !L.solid(cx, row) && (L.solid(cx, row + 1) || L.oneWayTop(cx, row + 1));
    if (!floor(Math.floor(x))) return;
    let x0 = x, x1 = x;
    while (x - x0 < half && floor(Math.floor(x0 - 0.5))) x0 -= 0.5;
    while (x1 - x < half && floor(Math.floor(x1 + 0.5))) x1 += 0.5;
    if (x1 - x0 < 0.6) return;
    const glows: Tongue[] = [];
    const fire = kind === 'burn', col = hostile ? HOSTILE : EFFECT[kind].color, py = (row + 1) * CELL;
    const add = (gx: number, tint: number, sx: number, sy: number, a: number, oy: number) => {
      const img = this.w.scene.add.image(gx * CELL, py, 'glow').setOrigin(0.5, oy).setDepth(DEPTH.glow).setBlendMode(Phaser.BlendModes.ADD).setTint(tint).setScale(sx, sy).setAlpha(0);
      glows.push({ img, x: gx * CELL, ph: Math.random() * 20, sx, sy, a });
    };
    // a bed of light along the floor, then flames standing on it (or a low haze, for poison)
    const beds = Math.max(1, Math.round((x1 - x0) / 1.1));
    for (let i = 0; i < beds; i++) add(x0 + (x1 - x0) * (i + 0.5) / beds, col, 1.5, fire ? 0.42 : 0.5, fire ? 0.7 : 0.6, 0.5);
    const n = Math.max(2, Math.round((x1 - x0) / (fire ? 0.42 : 0.7)));
    for (let i = 0; i < n; i++) {
      const gx = x0 + (x1 - x0) * (i + rnd(0.25, 0.75)) / n;
      if (fire) {
        add(gx, col, rnd(0.3, 0.42), rnd(0.7, 1.05), 0.75, 0.74);
        add(gx, 0xfff0b8, rnd(0.14, 0.2), rnd(0.32, 0.5), 0.8, 0.7);
      } else add(gx, col, rnd(0.6, 0.85), rnd(0.3, 0.42), 0.5, 0.62);
    }
    this.list.push({ x0, x1, y: row + 1, kind, t: 0, life: secs, tick: hostile ? 0.3 : 0, power, glows, hostile, col });
  }

  update(dt: number) {
    const w = this.w, fx = w.fx;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i];
      p.t += dt;
      p.tick -= dt;
      const fade = Math.min(1, (p.life - p.t) / 0.6), col = p.col;
      const rise = Math.min(1, p.t / 0.18) * Math.max(0, fade), fire = p.kind === 'burn', time = w.time;
      for (const g of p.glows) {
        // flames flicker fast and lean; the haze only breathes
        const k = fire ? 0.72 + 0.3 * Math.sin(time * 13 + g.ph) + 0.16 * Math.sin(time * 29 + g.ph * 1.7) : 0.9 + 0.12 * Math.sin(time * 2.6 + g.ph);
        g.img.setScale(g.sx, g.sy * k * (0.4 + 0.6 * rise)).setAlpha(g.a * rise * (fire ? 0.8 + 0.2 * Math.sin(time * 19 + g.ph) : 1));
        if (fire) g.img.x = g.x + Math.sin(time * 7 + g.ph) * 2.5;
      }
      // sparks fly up from the fire; the poison bubbles and pops
      const span = p.x1 - p.x0;
      for (let k = Math.random() < (span * dt * (fire ? 16 : 7)) % 1 ? 1 : 0, n = Math.floor(span * dt * (fire ? 16 : 7)) + k; n > 0; n--) {
        if (Math.random() > fade) continue;
        const px = (p.x0 + Math.random() * span) * CELL, py = p.y * CELL - 3;
        if (fire) fx.ember(px, py - rnd(0, 26), rnd(-24, 24), -rnd(90, 260), rnd(0.35, 0.7), Math.random() < 0.35 ? 0xffe8b0 : col, rnd(1.3, 2.4));
        else {
          fx.ember(px, py, rnd(-8, 8), -rnd(14, 60), rnd(0.6, 1.1), col, rnd(1.8, 3.4));
          if (Math.random() < 0.12) fx.glow(px, py - 6, 0.22, 0xd8ffd0, 0.22, 0.7);
        }
      }
      if (p.tick <= 0) {
        p.tick = 0.4;
        if (p.hostile) {
          const h = w.player.body;
          if (p.t < p.life - 0.3 && h.x + h.w / 2 > p.x0 && h.x - h.w / 2 < p.x1 && Math.abs(h.y - p.y) < 0.6) w.player.damage(p.hostile, (p.x0 + p.x1) / 2, w, 3);
        } else for (const e of w.enemies) {
          if (e.dead || !e.awake || e.flying) continue;
          const b = e.body;
          if (b.x + b.w / 2 < p.x0 || b.x - b.w / 2 > p.x1 || Math.abs(b.y - p.y) > 0.6) continue;
          e.afflict(p.kind, w, p.power);
        }
      }
      if (p.t >= p.life) { for (const g of p.glows) g.img.destroy(); this.list.splice(i, 1); }
    }
  }

  /** Per-frame: a pool lights the room around it. */
  render() {
    const li = this.w.lighting;
    for (const p of this.list) {
      const fade = Math.max(0, Math.min(1, (p.life - p.t) / 0.6)), fire = p.kind === 'burn', span = p.x1 - p.x0;
      const flick = fire ? 0.85 + 0.15 * Math.sin(this.w.time * 17 + p.x0) : 1;
      li.add(((p.x0 + p.x1) / 2) * CELL, p.y * CELL - 20, 190 + span * 36, p.col, (fire ? 0.85 : 0.5) * fade * flick);
    }
  }

  destroy() {
    for (const p of this.list) for (const g of p.glows) g.img.destroy();
    this.list.length = 0;
  }
}
