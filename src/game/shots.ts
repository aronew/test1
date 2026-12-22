// Projectiles: the hero's arrows, shot and cinder orbs, and whatever the keep throws back.

import * as Phaser from 'phaser';
import { CELL, DEPTH } from '../config';
import { TAU, rnd } from '../core/util';
import type { Enemy } from './enemies';
import { EFFECT, Effect } from './gear';
import type { World } from './world';

export type ShotKind = 'arrow' | 'bullet' | 'orb' | 'earrow' | 'spit';

/** What a shot from a special weapon carries: an effect for whatever it hits, a pool where it bursts, and how strong both are. */
export interface ShotMod { effect?: Effect; pool?: Effect; power?: number }

interface Shot {
  kind: ShotKind;
  x: number; y: number; vx: number; vy: number;
  life: number;
  dmg: number;
  hostile: boolean;
  img: Phaser.GameObjects.Image;
  glow: Phaser.GameObjects.Image | null;
  pierce: number;
  /** From a machine, not the hero's hand: it lands without stopping the game or shaking the picture. */
  soft?: boolean;
  grav: number;
  r: number;
  hit: Set<Enemy>;
  power: number;
  trail: number;
  dead: boolean;
  mod: ShotMod | null;
}

interface Stuck { img: Phaser.GameObjects.Image; life: number }

export class Shots {
  list: Shot[] = [];
  private stuck: Stuck[] = [];

  constructor(private w: World) {}

  spawn(kind: ShotKind, x: number, y: number, vx: number, vy: number, dmg: number, power = 1, mod: ShotMod | null = null): Shot {
    const scene = this.w.scene;
    const hostile = kind === 'earrow' || kind === 'spit';
    let key = 'arrow', depth = DEPTH.projectiles, add = false, scale = 0.85, tint = 0xffffff, glowTint = 0, glowScale = 0;
    let grav = 0, life = 2.2, r = 0.18, pierce = 0;
    if (kind === 'arrow') {
      grav = 9 * (1.25 - power * 0.6);
      pierce = power >= 0.98 ? 2 : 0;
      if (power >= 0.98) { glowTint = 0xffc27a; glowScale = 0.45; }
    } else if (kind === 'bullet') {
      key = 'bullet'; depth = DEPTH.emissive; add = true; scale = 1; tint = 0xffe2b0; life = 0.9; r = 0.22; glowTint = 0xffb060; glowScale = 0.6;
    } else if (kind === 'orb') {
      key = 'orb'; depth = DEPTH.emissive; add = true; scale = 0.95; life = 1.6; r = 0.38; glowTint = 0xff8a3a; glowScale = 1.5; grav = 3;
    } else if (kind === 'earrow') {
      tint = 0xd8c0c0; scale = 0.8; life = 3; r = 0.16; glowTint = 0xff4030; glowScale = 0.5;
    } else {
      key = 'bolt'; depth = DEPTH.emissive; add = true; tint = 0xffa050; scale = 0.9; life = 3.2; r = 0.24; glowTint = 0xff6a28; glowScale = 0.8;
    }
    const mark = mod?.effect ?? mod?.pool;
    if (mark) { glowTint = EFFECT[mark].color; glowScale = Math.max(glowScale, 0.5); if (kind !== 'arrow') tint = EFFECT[mark].color; }
    const img = scene.add.image(x * CELL, y * CELL, key).setDepth(depth).setScale(scale).setTint(tint).setRotation(Math.atan2(vy, vx));
    if (add) img.setBlendMode(Phaser.BlendModes.ADD);
    const glow = glowScale ? scene.add.image(x * CELL, y * CELL, 'glow').setDepth(DEPTH.glow).setBlendMode(Phaser.BlendModes.ADD).setTint(glowTint).setScale(glowScale).setAlpha(0.8) : null;
    const shot: Shot = { kind, x, y, vx, vy, life, dmg, hostile, img, glow, pierce, grav, r, hit: new Set(), power, trail: 0, dead: false, mod };
    this.list.push(shot);
    return shot;
  }

  /** Destroys hostile shots inside a box (cells). Returns how many were cut down. */
  deflect(x0: number, y0: number, x1: number, y1: number): number {
    let n = 0;
    for (const s of this.list) {
      if (!s.hostile || s.dead) continue;
      if (s.x > x0 && s.x < x1 && s.y > y0 && s.y < y1) {
        s.dead = true;
        n++;
        this.w.fx.sparks(s.x * CELL, s.y * CELL, -s.vx, -s.vy, 9, 0xffe0b0, 0.8);
        this.w.fx.impact(s.x * CELL, s.y * CELL, rnd(0, TAU), 0.7);
      }
    }
    return n;
  }

  explode(x: number, y: number, dmg: number, radius = 2.5, mod: ShotMod | null = null) {
    const w = this.w, fx = w.fx, px = x * CELL, py = y * CELL;
    for (const e of w.enemies) {
      if (e.dead || !e.awake) continue;
      const dx = e.body.x - x, dy = e.body.y - e.body.h / 2 - y;
      const d = Math.hypot(dx, dy);
      if (d > radius + e.body.w / 2) continue;
      const k = 1 - 0.5 * (d / radius);
      const dir = d > 0.01 ? dx / d : 1;
      e.hurt({ dmg: dmg * k, dirX: dir, dirY: -0.5, knock: 11 * k, breach: 3, kind: 'blast', heavy: true, x: e.body.x, y: e.body.y - e.body.h / 2 }, w);
      if (mod?.effect) e.afflict(mod.effect, w, mod.power ?? 1);
    }
    if (mod?.pool) w.pools.spawn(x, y, 2.3, mod.pool, 5, mod.power ?? 1);
    fx.ring(px, py, radius * CELL * 1.15, 0xffc890, 0.34, 0.9);
    fx.ring(px, py, radius * CELL * 0.7, 0xffffff, 0.2, 0.7);
    fx.glow(px, py, 3.4, 0xff9a40, 0.4, 1);
    fx.glow(px, py, 1.8, 0xfff0c8, 0.22, 1);
    fx.sparks(px, py, 0, -1, 26, 0xffb060, 1.1);
    fx.sparks(px, py, 0, 1, 14, 0xff7a30, 0.9);
    for (let i = 0; i < 16; i++) fx.ember(px + rnd(-40, 40), py + rnd(-40, 40), rnd(-160, 160), rnd(-220, 40), 1.4, 0xff9a50, 1.3);
    fx.dust(px, py, 9, 0, 1.6, 0x5a5560);
    fx.light(px, py, 620, 0xffa050, 1.6, 0.5);
    fx.shake(0.5);
    fx.punch(0.03, 0.9);
    w.sfx.play('explode');
  }

  private end(s: Shot, hitWall: boolean) {
    if (s.dead) return;
    s.dead = true;
    const w = this.w, fx = w.fx, px = s.x * CELL, py = s.y * CELL;
    if (s.kind === 'orb') {
      this.explode(s.x, s.y, s.dmg, 2.5, s.mod);
    } else if (s.kind === 'bullet') {
      fx.sparks(px, py, -s.vx, -s.vy, 12, 0xffd9a0);
      fx.impact(px, py, Math.atan2(s.vy, s.vx), 0.9, 0xffe6c0);
      if (hitWall) { fx.debris(px, py, 5); fx.dust(px, py, 3, -Math.sign(s.vx)); }
      fx.light(px, py, 200, 0xffb060, 0.8, 0.12);
    } else if (s.kind === 'spit') {
      fx.sparks(px, py, -s.vx, -s.vy, 8, 0xff8a40, 0.6);
      fx.glow(px, py, 0.9, 0xff7a30, 0.2);
    } else if (hitWall) {
      // arrows stay where they land
      const ang = Math.atan2(s.vy, s.vx);
      const img = w.scene.add.image(px - Math.cos(ang) * 6, py - Math.sin(ang) * 6, 'arrow').setDepth(DEPTH.frontProps).setScale(0.8).setRotation(ang + rnd(-0.08, 0.08)).setOrigin(0.9, 0.5).setTint(s.hostile ? 0xb0a0a0 : 0xffffff);
      this.stuck.push({ img, life: 7 });
      if (this.stuck.length > 28) this.stuck.shift()!.img.destroy();
      fx.dust(px, py, 2, -Math.sign(s.vx), 0.6);
      fx.sparks(px, py, -s.vx, -s.vy, 4, 0xffe0b0, 0.5);
      w.sfx.play('arrowHit', 0.7);
    }
  }

  update(dt: number) {
    const w = this.w, L = w.level, fx = w.fx, pl = w.player;
    for (const s of this.list) {
      if (s.dead) continue;
      s.life -= dt;
      if (s.life <= 0) { this.end(s, false); continue; }
      s.vy += s.grav * dt;
      const dist = Math.hypot(s.vx, s.vy) * dt;
      const n = Math.max(1, Math.ceil(dist / 0.3));
      for (let i = 0; i < n && !s.dead; i++) {
        s.x += (s.vx * dt) / n;
        s.y += (s.vy * dt) / n;
        if (L.solid(Math.floor(s.x), Math.floor(s.y))) { this.end(s, true); break; }
        if (s.hostile) {
          const b = pl.body;
          if (!pl.dead && Math.abs(s.x - b.x) < b.w / 2 + s.r && s.y > b.y - b.h - s.r && s.y < b.y + s.r) {
            if (pl.damage(s.dmg, s.x - s.vx * 0.1, w)) this.end(s, false);
            else if (pl.guardHit === 'parry') {
              // sent straight back, harder than it came
              s.hostile = false;
              s.vx *= -1.5; s.vy *= -1.5;
              s.dmg *= 3;
              s.life = 2;
              s.img.setTint(0xfff0c8);
              break;
            } else if (pl.guardHit === 'block') { s.dead = true; fx.sparks(s.x * CELL, s.y * CELL, -s.vx, -s.vy, 6, 0xffd9a0, 0.6); }
          }
        } else {
          for (const e of w.enemies) {
            if (e.dead || !e.awake || s.hit.has(e)) continue;
            const b = e.body;
            if (Math.abs(s.x - b.x) < b.w / 2 + s.r && s.y > b.y - b.h - s.r && s.y < b.y + s.r) {
              if (s.kind === 'orb') { this.end(s, false); break; }
              const sp = Math.hypot(s.vx, s.vy) || 1;
              const res = e.hurt({
                dmg: s.dmg, dirX: s.vx / sp, dirY: s.vy / sp, knock: s.kind === 'bullet' ? 9 : 4 + s.power * 3, breach: s.kind === 'bullet' ? 2 : 0.6 + s.power * 0.6,
                kind: s.kind === 'bullet' ? 'bullet' : 'arrow', heavy: s.kind === 'bullet' || s.power >= 0.98, x: s.x, y: s.y,
              }, w);
              s.hit.add(e);
              if (s.mod?.effect && (res === 'hit')) e.afflict(s.mod.effect, w, s.mod.power ?? 1);
              if (res !== 'miss') {
                if (!s.soft) {
                  fx.hitstop(s.kind === 'bullet' ? 0.06 : 0.03 + s.power * 0.03);
                  fx.shake(s.kind === 'bullet' ? 0.3 : 0.1 + s.power * 0.12);
                }
                if (res === 'blocked' || s.pierce-- <= 0) { this.end(s, false); break; }
              }
            }
          }
        }
      }
      if (s.dead) continue;
      const px = s.x * CELL, py = s.y * CELL, ang = Math.atan2(s.vy, s.vx);
      s.img.setPosition(px, py).setRotation(ang);
      s.glow?.setPosition(px, py);
      s.trail -= dt;
      if (s.kind === 'orb') {
        s.img.setRotation(w.time * 9).setScale(0.95 + 0.08 * Math.sin(w.time * 40));
        if (s.trail <= 0) { s.trail = 0.016; fx.ember(px, py, -s.vx * 6, -s.vy * 6, 0.6, 0xffa050, 1.5); fx.glow(px, py, 0.5, 0xff7a30, 0.22, 0.5); }
      } else if (s.kind === 'bullet') {
        void 0;
      } else if (s.kind === 'spit') {
        if (s.trail <= 0) { s.trail = 0.03; fx.ember(px, py, 0, 0, 0.4, 0xff8a40, 1.2); }
      } else if (s.trail <= 0) {
        s.trail = 0.022;
        if (s.kind === 'earrow') fx.trail('spark', px, py, ang, 0.5, 0.5, 0xff5040, 0.16, 0.5);
        else if (s.power >= 0.98) fx.trail('spark', px, py, ang, 0.7, 0.6, 0xffc27a, 0.2, 0.7);
        else fx.trail('spark', px, py, ang, 0.45, 0.4, 0xcfd8ff, 0.1, 0.25);
      }
    }
    for (let i = this.list.length - 1; i >= 0; i--) {
      const s = this.list[i];
      if (s.dead) { s.img.destroy(); s.glow?.destroy(); this.list.splice(i, 1); }
    }
    for (let i = this.stuck.length - 1; i >= 0; i--) {
      const s = this.stuck[i];
      s.life -= dt;
      if (s.life <= 0) { s.img.destroy(); this.stuck.splice(i, 1); } else if (s.life < 1) s.img.setAlpha(s.life);
    }
  }

  /** Per-frame: glowing shots light the room. */
  render() {
    const li = this.w.lighting;
    for (const s of this.list) {
      if (s.dead) continue;
      const px = s.x * CELL, py = s.y * CELL;
      if (s.kind === 'orb') li.add(px, py, 330, 0xff9040, 0.95);
      else if (s.kind === 'bullet') li.add(px, py, 170, 0xffc080, 0.6);
      else if (s.kind === 'spit') li.add(px, py, 150, 0xff7030, 0.55);
    }
  }

  destroy() {
    for (const s of this.list) { s.img.destroy(); s.glow?.destroy(); }
    for (const s of this.stuck) s.img.destroy();
    this.list.length = 0;
    this.stuck.length = 0;
  }
}
