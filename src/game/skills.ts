// The hero's two skill slots (Q and E): grenades he throws and deployables he sets down, each on its own cooldown.
// Found like any other gear (see GEAR, slot 'skill'): this file holds what each one does, the numbers that tune it,
// and the world system that runs what is in the air or standing on the floor.
//
// Until SOL draws them, the thrown charges and the placed machines are stand-ins painted here in code (STAND_INS).

import * as Phaser from 'phaser';
import { CELL, DEPTH } from '../config';
import { clamp, rnd, TAU } from '../core/util';
import { GEAR, TIER_MULT, type Effect } from './gear';
import type { Enemy } from './enemies';
import type { World } from './world';

export type SkillKind = 'grenade' | 'deploy';

/**
 * Each skill's numbers. `cd` is the cooldown in seconds from the moment it is used; `dmg` is per blast, per shot or
 * per bite, before the stat and tier multipliers. Grenades: `r` the blast radius in cells. Deployables: `life` in
 * seconds, `rate` seconds between shots or bites, `range` in cells.
 */
export const SKILL: Record<string, {
  kind: SkillKind; cd: number; dmg: number;
  r?: number; bits?: number; pool?: Effect; poolHalf?: number; poolSecs?: number; stun?: number; pull?: number; pullR?: number;
  life?: number; rate?: number; range?: number; effect?: Effect; hold?: number; exposed?: number; speed?: number;
}> = {
  // ---- grenades
  charge: { kind: 'grenade', cd: 5, dmg: 55, r: 2.3 },
  clutch: { kind: 'grenade', cd: 16, dmg: 26, r: 1.5, bits: 5 },
  tarpot: { kind: 'grenade', cd: 12, dmg: 18, r: 2, pool: 'burn', poolHalf: 2.6, poolSecs: 6 },
  rotbulb: { kind: 'grenade', cd: 12, dmg: 14, r: 2, pool: 'poison', poolHalf: 2.6, poolSecs: 7 },
  clapper: { kind: 'grenade', cd: 14, dmg: 12, r: 3.2, stun: 2.6 },
  lodestone: { kind: 'grenade', cd: 16, dmg: 48, r: 2.4, pull: 0.9, pullR: 6.5 },
  // ---- deployables
  sentry: { kind: 'deploy', cd: 14, dmg: 9, life: 10, rate: 0.55, range: 9 },
  brazier: { kind: 'deploy', cd: 14, dmg: 4, life: 8, rate: 0.25, range: 3.2, effect: 'burn' },
  snare: { kind: 'deploy', cd: 12, dmg: 22, life: 20, hold: 3, effect: 'bleed', exposed: 1.5 },
  coil: { kind: 'deploy', cd: 15, dmg: 10, life: 9, rate: 0.5, range: 5.5 },
  lantern: { kind: 'deploy', cd: 30, dmg: 0, life: 20, range: 6, exposed: 1.25 },
  grinder: { kind: 'deploy', cd: 14, dmg: 6, life: 8, rate: 0.2, speed: 4, effect: 'bleed' },
};

/** How a thrown charge flies, in cells and seconds. */
const THROW = { vx: 13, vy: -7.5, carry: 0.3, grav: 30, fuse: 1.4, size: 0.22 };

interface Charge { id: string; x: number; y: number; vx: number; vy: number; t: number; fuse: number; mul: number; bit: boolean; img: Phaser.GameObjects.Image; glow: Phaser.GameObjects.Image }
interface Rig { id: string; x: number; y: number; dir: number; t: number; tick: number; mul: number; img: Phaser.GameObjects.Image; hits: Map<Enemy, number>; spent: boolean }
interface Pull { x: number; y: number; t: number; mul: number; id: string }
interface Bolt { pts: number[]; t: number; life: number; col: number }

export class Skills {
  private charges: Charge[] = [];
  private rigs: Rig[] = [];
  private pulls: Pull[] = [];
  private bolts: Bolt[] = [];
  private g: Phaser.GameObjects.Graphics;

  constructor(private w: World) {
    standIns(w.scene);
    this.g = w.scene.add.graphics().setDepth(DEPTH.emissive + 0.2).setBlendMode(Phaser.BlendModes.ADD);
  }

  /** The hero uses skill `id` (at `tier`, its damage times `mul`) from his hand at (x, y), facing `dir`. */
  use(id: string, tier: number, mul: number, x: number, y: number, dir: number, carryVx: number, feetY: number) {
    const S = SKILL[id], m = mul * TIER_MULT[tier];
    if (S.kind === 'grenade') this.throwCharge(id, x, y, dir * THROW.vx + carryVx * THROW.carry, THROW.vy, m, false);
    else this.deploy(id, x, feetY, dir, m);
  }

  private throwCharge(id: string, x: number, y: number, vx: number, vy: number, mul: number, bit: boolean) {
    const scene = this.w.scene, tint = GEAR[id].tint;
    const img = scene.add.image(x * CELL, y * CELL, 'sk_charge').setDepth(DEPTH.projectiles).setScale(bit ? 0.6 : 1).setTint(tint);
    const glow = scene.add.image(x * CELL, y * CELL, 'glow').setDepth(DEPTH.glow).setBlendMode(Phaser.BlendModes.ADD).setTint(tint).setScale(bit ? 0.35 : 0.55).setAlpha(0.8);
    this.charges.push({ id, x, y, vx, vy, t: 0, fuse: bit ? rnd(0.5, 0.9) : THROW.fuse, mul, bit, img, glow });
    if (!bit) this.w.sfx.play('swing', 0.6, 1.4);
  }

  /** Sets a machine down on the floor in front of him (or under him, if a wall is in the way, or below, in the air). */
  private deploy(id: string, x: number, feetY: number, dir: number, mul: number) {
    const L = this.w.level, w = this.w;
    let px = x + dir * 0.9;
    if (L.solid(Math.floor(px), Math.floor(feetY - 0.5))) px = x;
    let row = Math.floor(feetY - 0.5);
    for (let i = 0; i < 14 && !(L.solid(Math.floor(px), row + 1) || L.oneWayTop(Math.floor(px), row + 1)); i++) row++;
    const fy = row + 1;
    const img = w.scene.add.image(px * CELL, fy * CELL, 'sk_' + id).setOrigin(0.5, 1).setDepth(DEPTH.enemies - 0.5).setFlipX(dir < 0);
    this.rigs.push({ id, x: px, y: fy, dir, t: 0, tick: 0.2, mul, img, hits: new Map(), spent: false });
    w.fx.dust(px * CELL, fy * CELL, 5, 0, 1);
    w.fx.ring(px * CELL, (fy - 0.4) * CELL, 70, GEAR[id].tint, 0.25, 0.7);
    w.sfx.play('land', 0.8, 1.4);
  }

  /** Foes awake and alive within `r` cells of (x, y), nearest first. */
  private near(x: number, y: number, r: number, flying = true): Enemy[] {
    return this.w.enemies.filter(e => !e.dead && e.awake && (flying || !e.flying) && Math.hypot(e.body.x - x, e.body.y - e.body.h / 2 - y) < r)
      .sort((a, b) => Math.hypot(a.body.x - x, a.body.y - y) - Math.hypot(b.body.x - x, b.body.y - y));
  }

  private seen(x: number, y: number, e: Enemy) {
    const dx = e.body.x - x, dy = e.body.y - e.body.h / 2 - y, d = Math.hypot(dx, dy) || 1;
    return this.w.level.raycast(x, y, dx / d, dy / d, d) >= d - 0.3;
  }

  /** A charge bursts at (x, y). */
  private blast(id: string, x: number, y: number, mul: number, bit = false, pulled = false) {
    const S = SKILL[id], w = this.w, fx = w.fx, tint = GEAR[id].tint, r = bit ? 1.5 : S.r ?? 2;
    if (S.pull && !bit && !pulled) {
      // the lodestone: it drags first and bursts after
      this.pulls.push({ x, y, t: 0, mul, id });
      fx.ring(x * CELL, y * CELL, (S.pullR ?? 6) * CELL, tint, 0.5, 0.5);
      w.sfx.play('charge', 0.8, 0.6);
      return;
    }
    for (const e of this.near(x, y, r)) {
      const dir = Math.sign(e.body.x - x) || 1;
      e.hurt({ dmg: S.dmg * mul, dirX: dir, dirY: -0.5, knock: S.stun ? 3 : 9, breach: 3, kind: 'blast', heavy: true, x: e.body.x, y: e.body.y - e.body.h / 2 }, w);
      if (S.stun) e.stun(S.stun, w);
    }
    if (S.pool && !bit) w.pools.spawn(x, y, S.poolHalf ?? 2.4, S.pool, S.poolSecs ?? 6, mul);
    w.pickups.smash(x - r, y - r, x + r, y + r, 0);
    const px = x * CELL, py = y * CELL, k = r / 2.3;
    fx.ring(px, py, r * CELL * 1.1, S.stun ? 0xffffff : tint, 0.3, 0.9);
    fx.glow(px, py, 2.4 * k, S.stun ? 0xffffff : tint, 0.3, 1);
    fx.glow(px, py, 1.1 * k, 0xffffff, 0.12, 1);
    fx.sparks(px, py, 0, -1, Math.round(16 * k), 0xffd9a0, 1.2);
    fx.dust(px, py, Math.round(6 * k), 0, 1.4);
    fx.light(px, py, 520 * k, S.stun ? 0xffffff : tint, 1.4, 0.3);
    fx.shake(bit ? 0.15 : 0.4);
    if (S.stun) { fx.hitstop(0.05); w.lighting.flash = Math.max(w.lighting.flash, 0.5); }
    w.sfx.play('explode', bit ? 0.5 : 0.9, bit ? 1.4 : 1);
    if (S.bits && !bit) {
      for (let i = 0; i < S.bits; i++) this.throwCharge(id, x, y - 0.2, rnd(-7, 7), rnd(-11, -5), mul, true);
    }
  }

  update(dt: number) {
    const w = this.w, L = w.level, fx = w.fx;
    // what is in the air
    for (let i = this.charges.length - 1; i >= 0; i--) {
      const c = this.charges[i];
      c.t += dt;
      c.vy += THROW.grav * dt;
      const nx = c.x + c.vx * dt, ny = c.y + c.vy * dt;
      let burst = c.t >= c.fuse;
      if (L.solid(Math.floor(nx), Math.floor(ny))) {
        if (c.bit) {
          // the clutch's bits bounce
          if (L.solid(Math.floor(nx), Math.floor(c.y))) c.vx *= -0.5; else { c.vy *= -0.45; c.vx *= 0.7; }
        } else burst = true;
      } else { c.x = nx; c.y = ny; }
      if (!burst && w.enemies.some(e => !e.dead && e.awake && Math.abs(e.body.x - c.x) < e.body.w / 2 + THROW.size && c.y > e.body.y - e.body.h - THROW.size && c.y < e.body.y + THROW.size)) burst = true;
      c.img.setPosition(c.x * CELL, c.y * CELL).setRotation(c.t * 14 * Math.sign(c.vx || 1));
      c.glow.setPosition(c.x * CELL, c.y * CELL).setAlpha(0.6 + 0.3 * Math.sin(c.t * 30));
      if (Math.random() < 0.5) fx.ember(c.x * CELL, c.y * CELL, rnd(-20, 20), rnd(-40, 0), 0.3, GEAR[c.id].tint, 1);
      if (burst) {
        c.img.destroy(); c.glow.destroy();
        this.charges.splice(i, 1);
        this.blast(c.id, c.x, c.y, c.mul, c.bit);
      }
    }
    // the lodestone's drag, then its burst
    for (let i = this.pulls.length - 1; i >= 0; i--) {
      const p = this.pulls[i], S = SKILL[p.id];
      p.t += dt;
      for (const e of this.near(p.x, p.y, S.pullR ?? 6)) {
        if (e.boss) continue;
        const dx = p.x - e.body.x, d = Math.abs(dx);
        if (d > 0.4) e.body.vx = Math.sign(dx) * Math.min(14, 4 + d * 3);
      }
      if (Math.random() < 0.7) { const a = rnd(0, TAU), d = rnd(1.5, S.pullR ?? 6); fx.ember((p.x + Math.cos(a) * d) * CELL, (p.y + Math.sin(a) * d * 0.5) * CELL, -Math.cos(a) * d * 60, -Math.sin(a) * d * 30, 0.3, GEAR[p.id].tint, 1.2); }
      if (p.t >= (S.pull ?? 1)) { this.pulls.splice(i, 1); this.blast(p.id, p.x, p.y, p.mul, false, true); }
    }
    // what stands on the floor
    for (let i = this.rigs.length - 1; i >= 0; i--) {
      const r = this.rigs[i], S = SKILL[r.id];
      r.t += dt;
      r.tick -= dt;
      for (const [e, t] of r.hits) if (t - dt <= 0) r.hits.delete(e); else r.hits.set(e, t - dt);
      this.work(r, S, dt);
      const fade = clamp((S.life! - r.t) / 0.4, 0, 1);
      r.img.setAlpha(fade).setPosition(r.x * CELL, r.y * CELL);
      if (r.t >= S.life! || r.spent) {
        fx.dust(r.x * CELL, r.y * CELL, 4, 0, 0.8);
        r.img.destroy();
        this.rigs.splice(i, 1);
      }
    }
    for (let i = this.bolts.length - 1; i >= 0; i--) { this.bolts[i].t += dt; if (this.bolts[i].t >= this.bolts[i].life) this.bolts.splice(i, 1); }
  }

  /** One machine's turn. */
  private work(r: Rig, S: typeof SKILL[string], dt: number) {
    const w = this.w, fx = w.fx, tint = GEAR[r.id].tint, px = r.x * CELL, py = r.y * CELL;
    const hit = (e: Enemy, dmg: number, kind: 'bullet' | 'blast' | 'sword' = 'blast') =>
      e.hurt({ dmg, dirX: Math.sign(e.body.x - r.x) || r.dir, dirY: -0.2, knock: 3, breach: 1, kind, x: e.body.x, y: e.body.y - e.body.h / 2 }, w);
    switch (r.id) {
      case 'sentry': {
        if (r.tick > 0) break;
        const my = r.y - 0.7;
        const e = this.near(r.x, my, S.range!).find(o => this.seen(r.x, my, o));
        if (!e) { r.tick = 0.15; break; }
        r.tick = S.rate!;
        const dx = e.body.x - r.x, dy = e.body.y - e.body.h / 2 - my, d = Math.hypot(dx, dy) || 1;
        r.dir = Math.sign(dx) || r.dir;
        r.img.setFlipX(r.dir < 0);
        w.shots.spawn('bullet', r.x + r.dir * 0.35, my, (dx / d) * 60, (dy / d) * 60, S.dmg * r.mul, 1, null).soft = true;
        fx.glow(px + r.dir * 18, my * CELL, 0.6, 0xffd090, 0.08, 1);
        fx.light(px, my * CELL, 220, 0xffc080, 0.8, 0.08);
        w.sfx.play('gun', 0.35, 1.7);
        break;
      }
      case 'brazier': {
        const top = r.y - 0.75;
        if (Math.random() < 0.6) fx.ember(px + rnd(-8, 8), top * CELL, rnd(-20, 20), -rnd(60, 140), 0.5, tint, 1.3);
        if (r.tick > 0) break;
        r.tick = S.rate!;
        for (const e of this.near(r.x, top, S.range!)) {
          hit(e, S.dmg * r.mul);
          if (!r.hits.has(e)) { e.afflict('burn', w, r.mul); r.hits.set(e, 1); }
          const ex = e.body.x * CELL, ey = (e.body.y - e.body.h / 2) * CELL;
          for (let k = 0; k < 3; k++) fx.ember(px, top * CELL, (ex - px) * rnd(2, 3), (ey - top * CELL) * rnd(2, 3) - 40, 0.35, tint, 1.6);
        }
        break;
      }
      case 'snare': {
        if (r.hits.size) break;
        const e = this.w.enemies.find(o => !o.dead && o.awake && !o.flying && Math.abs(o.body.x - r.x) < 0.7 && Math.abs(o.body.y - r.y) < 0.6);
        if (!e) break;
        hit(e, S.dmg * r.mul, 'sword');
        if (!e.boss) e.pinT = Math.max(e.pinT, S.hold!);
        e.exposedT = Math.max(e.exposedT, S.hold!);
        e.afflict('bleed', w, r.mul); e.afflict('bleed', w, r.mul);
        r.hits.set(e, 99);
        r.img.setTexture('sk_snare_shut');
        fx.sparks(px, py - 10, 0, -1, 12, 0xffe0b0, 1);
        fx.shake(0.2);
        w.sfx.play('clang', 0.9, 0.8);
        // it holds as long as the foe is held, then it is done
        r.t = Math.max(r.t, S.life! - S.hold! - 0.4);
        break;
      }
      case 'coil': {
        const top = r.y - 0.95;
        if (Math.random() < 0.15) this.bolt(px, top * CELL, px + rnd(-20, 20), (top - rnd(0.2, 0.6)) * CELL, 0.06, 0x9ad8ff);
        if (r.tick > 0) break;
        const e = this.near(r.x, top, S.range!).find(o => this.seen(r.x, top, o));
        if (!e) { r.tick = 0.1; break; }
        r.tick = S.rate!;
        hit(e, S.dmg * r.mul);
        const ex = e.body.x * CELL, ey = (e.body.y - e.body.h / 2) * CELL;
        this.bolt(px, top * CELL, ex, ey, 0.12, 0x9ad8ff);
        this.bolt(px, top * CELL, ex, ey, 0.1, 0xffffff);
        fx.sparks(ex, ey, 0, -1, 6, 0x9ad8ff, 0.8);
        fx.light(ex, ey, 200, 0x80c8ff, 0.9, 0.1);
        w.sfx.play('hit', 0.35, 2.2);
        break;
      }
      case 'lantern': {
        const top = r.y - 0.8, R = S.range!;
        for (const e of this.near(r.x, top, R)) e.exposedT = Math.max(e.exposedT, 0.2);
        if (Math.random() < 0.2) fx.ember(px + rnd(-6, 6), top * CELL, rnd(-10, 10), -rnd(20, 50), 0.8, 0xffe4b0, 1);
        break;
      }
      case 'grinder': {
        const L = w.level, nx = r.x + r.dir * S.speed! * dt, row = Math.round(r.y);
        const ahead = Math.floor(nx + r.dir * 0.35);
        if (L.solid(ahead, row - 1) || !(L.solid(ahead, row) || L.oneWayTop(ahead, row))) r.dir = -r.dir;
        else r.x = nx;
        r.img.setRotation(r.img.rotation + r.dir * dt * 18);
        r.img.setOrigin(0.5, 0.5).setPosition(r.x * CELL, (r.y - 0.33) * CELL);
        if (Math.random() < 0.5) fx.sparks(r.x * CELL - r.dir * 10, py, -r.dir, -0.6, 1, 0xffd9a0, 0.5);
        for (const e of this.w.enemies) {
          if (e.dead || !e.awake || r.hits.has(e) || Math.abs(e.body.x - r.x) > e.body.w / 2 + 0.35 || Math.abs(e.body.y - r.y) > 0.6) continue;
          hit(e, S.dmg * r.mul, 'sword');
          if (Math.random() < 0.35) e.afflict('bleed', w, r.mul);
          r.hits.set(e, S.rate!);
          w.sfx.play('squelch', 0.4, 1.5);
        }
        return; // it sets its own position
      }
    }
  }

  private bolt(x0: number, y0: number, x1: number, y1: number, life: number, col: number) {
    const pts = [x0, y0], n = 6, dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
    for (let i = 1; i < n; i++) { const t = i / n, j = rnd(-1, 1) * len * 0.12; pts.push(x0 + dx * t + nx * j, y0 + dy * t + ny * j); }
    pts.push(x1, y1);
    this.bolts.push({ pts, t: 0, life, col });
  }

  render() {
    const g = this.g, li = this.w.lighting;
    g.clear();
    // lights last one frame, so they are laid here and not in update(), which may run no step or several in a frame
    for (const p of this.pulls) li.add(p.x * CELL, p.y * CELL, 220, GEAR[p.id].tint, 0.6);
    for (const r of this.rigs) {
      const px = r.x * CELL;
      if (r.id === 'brazier') li.add(px, (r.y - 0.75) * CELL, 200, 0xff9040, 0.7);
      else if (r.id === 'coil') li.add(px, (r.y - 0.95) * CELL, 160, 0x80c8ff, 0.5);
      else if (r.id === 'lantern') li.add(px, (r.y - 0.8) * CELL, SKILL.lantern.range! * CELL * 1.5, 0xffe4b0, 0.9 + 0.05 * Math.sin(r.t * 6));
    }
    for (const b of this.bolts) {
      const a = 1 - b.t / b.life;
      g.lineStyle(4, b.col, a * 0.5);
      g.beginPath(); g.moveTo(b.pts[0], b.pts[1]);
      for (let i = 2; i < b.pts.length; i += 2) g.lineTo(b.pts[i], b.pts[i + 1]);
      g.strokePath();
      g.lineStyle(1.5, 0xffffff, a);
      g.strokePath();
    }
  }

  destroy() {
    for (const c of this.charges) { c.img.destroy(); c.glow.destroy(); }
    for (const r of this.rigs) r.img.destroy();
    this.charges.length = this.rigs.length = this.pulls.length = this.bolts.length = 0;
    this.g.destroy();
  }
}

// ---- stand-in art -----------------------------------------------------------------------------------------------------

const INK = '#0d0e14', STEEL = '#59606c', STEEL_HI = '#9aa3b0', BRASS = '#c8964a';

/** Paints the stand-ins once: the thrown charge (white, tinted per skill), each machine, and the pedestal icons. */
function standIns(scene: Phaser.Scene) {
  const mk = (key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => {
    if (scene.textures.exists(key)) return;
    const t = scene.textures.createCanvas(key, w, h)!;
    const c = t.getContext();
    c.lineJoin = c.lineCap = 'round';
    draw(c);
    t.refresh();
  };
  const plate = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill: string, r = 3) => {
    c.fillStyle = INK; c.beginPath(); c.roundRect(x - 2, y - 2, w + 4, h + 4, r + 2); c.fill();
    c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill();
  };
  mk('sk_charge', 22, 22, c => {
    c.fillStyle = INK; c.beginPath(); c.arc(11, 12, 9, 0, TAU); c.fill();
    c.fillStyle = '#e8e8e8'; c.beginPath(); c.arc(11, 12, 6.5, 0, TAU); c.fill();
    c.fillStyle = '#ffffff'; c.fillRect(9, 1, 4, 5);
  });
  // a little gun on three legs
  mk('sk_sentry', 44, 40, c => {
    c.strokeStyle = INK; c.lineWidth = 5;
    for (const x of [8, 22, 36]) { c.beginPath(); c.moveTo(22, 22); c.lineTo(x, 39); c.stroke(); }
    c.strokeStyle = STEEL; c.lineWidth = 2.5;
    for (const x of [8, 22, 36]) { c.beginPath(); c.moveTo(22, 22); c.lineTo(x, 38); c.stroke(); }
    plate(c, 10, 9, 18, 13, STEEL_HI, 4);
    plate(c, 26, 13, 15, 5, STEEL, 2);
    c.fillStyle = '#ffd090'; c.fillRect(15, 13, 5, 4);
  });
  // a pot of coals on a stand
  mk('sk_brazier', 40, 38, c => {
    c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.moveTo(12, 37); c.lineTo(20, 22); c.lineTo(28, 37); c.stroke();
    c.strokeStyle = STEEL; c.lineWidth = 2.5; c.stroke();
    c.fillStyle = INK; c.beginPath(); c.moveTo(3, 6); c.lineTo(37, 6); c.lineTo(31, 24); c.lineTo(9, 24); c.closePath(); c.fill();
    c.fillStyle = STEEL; c.beginPath(); c.moveTo(6, 8); c.lineTo(34, 8); c.lineTo(29, 22); c.lineTo(11, 22); c.closePath(); c.fill();
    c.fillStyle = '#ff9040'; c.fillRect(8, 5, 24, 4);
    c.fillStyle = '#ffe0a0'; c.fillRect(13, 4, 4, 3); c.fillRect(22, 4, 5, 3);
  });
  // a jawed trap, open and shut
  const jaws = (c: CanvasRenderingContext2D, shut: boolean) => {
    plate(c, 4, 13, 32, 5, STEEL, 2);
    c.fillStyle = INK; c.strokeStyle = INK; c.lineWidth = 4;
    const tip = shut ? 3 : 8;
    for (const s of [-1, 1]) {
      c.beginPath(); c.moveTo(20 + s * 14, 14); c.quadraticCurveTo(20 + s * 12, tip, 20 + (shut ? s * 1 : s * 6), tip); c.stroke();
      for (let k = 0; k < 4; k++) { const x = 20 + s * (4 + k * 3); c.beginPath(); c.moveTo(x, 13); c.lineTo(x - s, shut ? 6 : 9); c.stroke(); }
    }
    c.strokeStyle = STEEL_HI; c.lineWidth = 2;
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(20 + s * 14, 14); c.quadraticCurveTo(20 + s * 12, tip, 20 + (shut ? s * 1 : s * 6), tip); c.stroke(); }
  };
  mk('sk_snare', 40, 20, c => jaws(c, false));
  mk('sk_snare_shut', 40, 20, c => jaws(c, true));
  // a coil on a post
  mk('sk_coil', 30, 50, c => {
    plate(c, 6, 40, 18, 8, STEEL, 2);
    plate(c, 12, 12, 6, 30, STEEL, 2);
    c.strokeStyle = INK; c.lineWidth = 4;
    for (let k = 0; k < 5; k++) { c.beginPath(); c.ellipse(15, 16 + k * 5, 9, 2.6, 0, 0, TAU); c.stroke(); }
    c.strokeStyle = BRASS; c.lineWidth = 2;
    for (let k = 0; k < 5; k++) { c.beginPath(); c.ellipse(15, 16 + k * 5, 9, 2.6, 0, 0, TAU); c.stroke(); }
    c.fillStyle = INK; c.beginPath(); c.arc(15, 7, 6, 0, TAU); c.fill();
    c.fillStyle = '#bfe6ff'; c.beginPath(); c.arc(15, 7, 4, 0, TAU); c.fill();
  });
  // a hanging lantern on a hook-stand
  mk('sk_lantern', 30, 46, c => {
    c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.moveTo(15, 45); c.lineTo(15, 4); c.lineTo(24, 4); c.stroke();
    c.strokeStyle = STEEL; c.lineWidth = 2.5; c.stroke();
    plate(c, 5, 38, 20, 6, STEEL, 2);
    plate(c, 17, 9, 12, 16, BRASS, 3);
    c.fillStyle = '#fff2c8'; c.fillRect(20, 12, 6, 10);
  });
  // a toothed wheel
  mk('sk_grinder', 34, 34, c => {
    c.fillStyle = INK; c.beginPath();
    for (let k = 0; k < 20; k++) { const a = (k / 20) * TAU, r = k % 2 ? 13 : 17; c.lineTo(17 + Math.cos(a) * r, 17 + Math.sin(a) * r); }
    c.closePath(); c.fill();
    c.fillStyle = STEEL_HI; c.beginPath();
    for (let k = 0; k < 20; k++) { const a = (k / 20) * TAU, r = k % 2 ? 11 : 14.5; c.lineTo(17 + Math.cos(a) * r, 17 + Math.sin(a) * r); }
    c.closePath(); c.fill();
    c.fillStyle = INK; c.beginPath(); c.arc(17, 17, 4, 0, TAU); c.fill();
  });
  // the pedestal icons, white so the game can tint them: a fused charge, and a machine on legs
  mk('w_grenade', 72, 72, c => {
    for (const [col, lw] of [[INK, 10], ['#f6f6f6', 5.5]] as [string, number][]) {
      c.strokeStyle = col; c.lineWidth = lw;
      c.beginPath(); c.arc(34, 42, 20, 0, TAU); c.stroke();
      c.beginPath(); c.moveTo(34, 22); c.lineTo(34, 14); c.quadraticCurveTo(40, 6, 50, 10); c.stroke();
    }
  });
  mk('w_deploy', 72, 72, c => {
    for (const [col, lw] of [[INK, 10], ['#f6f6f6', 5.5]] as [string, number][]) {
      c.strokeStyle = col; c.lineWidth = lw;
      c.strokeRect(20, 16, 26, 20);
      c.beginPath(); c.moveTo(46, 26); c.lineTo(60, 26); c.stroke();
      c.beginPath(); c.moveTo(33, 36); c.lineTo(18, 62); c.moveTo(33, 36); c.lineTo(48, 62); c.moveTo(33, 36); c.lineTo(33, 62); c.stroke();
    }
  });
}
