// Everything that sells an impact: pooled particles (some lit by the scene, some glowing over it), blood that flies,
// lands and stays painted on the masonry, flying body parts, shockwaves, light pulses, damage numbers, and the
// camera feel values (shake, kick, hit-stop, zoom punch) the scene reads each frame.

import * as Phaser from 'phaser';
import { CELL, DEPTH } from '../config';
import { Level } from '../level/Level';
import { Chunks } from '../render/chunks';
import { Lighting } from '../render/lighting';
import { Art } from '../render/textures';
import { PartSnap } from '../render/rig';
import { TAU, clamp, lerp, rnd, rndInt, rndSign, pick } from '../core/util';

const LIT = 0, GLOW = 1;
const MAX = [760, 620];
const BLOOD_TINTS = [0xc41822, 0xa0101a, 0xd8262e, 0x8a0c14, 0xb5141d];

class Particle {
  img!: Phaser.GameObjects.Image;
  alive = false;
  born = 0;
  x = 0; y = 0; vx = 0; vy = 0;
  life = 0; max = 1;
  grav = 0; drag = 0;
  rot = 0; vr = 0;
  s0 = 1; s1 = 1; ay = 1;
  a0 = 1; a1 = 0;
  /** Extra length per unit of speed; the sprite also turns to face its velocity. */
  stretch = 0;
  /** 0 none, 1 blood (splat and die), 2 bounce, 3 die, 4 a drop of water (splash and die). */
  collide = 0;
  tint = 0xffffff;
  size = 1;
  /** Fades in over this fraction of its life. */
  fadeIn = 0;
  easeOut = false;
  /** Frames of its sheet shown in turn over its life (a drawn effect), or null. */
  frames: number[] | null = null;
}

interface Gib { img: Phaser.GameObjects.Image; x: number; y: number; vx: number; vy: number; vr: number; life: number; rest: boolean; bleed: number; r: number; stone?: boolean }
interface Pulse { x: number; y: number; r: number; color: number; intensity: number; life: number; max: number }
interface Num { txt: Phaser.GameObjects.Text; life: number; max: number; x: number; y: number; vx: number; vy: number; scale: number }

export class Fx {
  private pools: Particle[][] = [[], []];
  private cursor = [0, 0];
  private gibs: Gib[] = [];
  private pulses: Pulse[] = [];
  private nums: Num[] = [];
  private numPool: Phaser.GameObjects.Text[] = [];
  private clock = 0;

  // ---- camera feel, read by the scene
  trauma = 0;
  kickX = 0;
  kickY = 0;
  /** Seconds of frozen simulation left. */
  freeze = 0;
  /** Seconds of slow motion left, and its speed. */
  slowT = 0;
  slowRate = 0.3;
  zoomPunch = 0;
  aberration = 0;
  bloodEnabled = true;

  constructor(private scene: Phaser.Scene, private level: Level, private chunks: Chunks, private lighting: Lighting, private art: Art) {
    for (const layer of [LIT, GLOW]) {
      for (let i = 0; i < MAX[layer]; i++) {
        const p = new Particle();
        p.img = scene.add.image(0, 0, 'dot').setVisible(false).setDepth(layer === LIT ? DEPTH.particles : DEPTH.emissive);
        if (layer === GLOW) p.img.setBlendMode(Phaser.BlendModes.ADD);
        this.pools[layer].push(p);
      }
    }
  }

  // ---- feel ------------------------------------------------------------------------------------------------------------

  shake(amount: number) { this.trauma = Math.min(1, this.trauma + amount); }
  kick(dx: number, dy: number) { this.kickX += dx; this.kickY += dy; }
  hitstop(seconds: number) { this.freeze = Math.max(this.freeze, seconds); }
  slowmo(seconds: number, rate = 0.3) { this.slowT = Math.max(this.slowT, seconds); this.slowRate = rate; }
  punch(zoom: number, aberration = 0) { this.zoomPunch = Math.max(this.zoomPunch, zoom); this.aberration = Math.max(this.aberration, aberration); }

  // ---- emitters ----------------------------------------------------------------------------------------------------------

  private emit(layer: number, key: string, x: number, y: number, vx: number, vy: number, life: number): Particle {
    const pool = this.pools[layer];
    let p: Particle | null = null;
    for (let i = 0; i < pool.length; i++) {
      const c = pool[(this.cursor[layer] + i) % pool.length];
      if (!c.alive) { p = c; this.cursor[layer] = (this.cursor[layer] + i + 1) % pool.length; break; }
    }
    if (!p) {
      p = pool[this.cursor[layer]];
      this.cursor[layer] = (this.cursor[layer] + 1) % pool.length;
    }
    p.alive = true;
    p.born = this.clock;
    p.x = x; p.y = y; p.vx = vx; p.vy = vy;
    p.life = p.max = life;
    p.grav = 0; p.drag = 0; p.rot = 0; p.vr = 0;
    p.s0 = p.s1 = 1; p.ay = 1; p.a0 = 1; p.a1 = 0;
    p.stretch = 0; p.collide = 0; p.size = 1; p.fadeIn = 0; p.easeOut = false; p.tint = 0xffffff; p.frames = null;
    p.img.setTexture(key).setVisible(true).setTint(0xffffff).setFlip(false, false).setOrigin(0.5);
    return p;
  }

  /** A spray of blood along (dx, dy). `power` 1 is a normal sword hit, 2+ a kill. */
  blood(x: number, y: number, dx: number, dy: number, power = 1, spread = 0.55) {
    if (!this.bloodEnabled) return;
    const len = Math.hypot(dx, dy) || 1;
    const base = Math.atan2(dy / len, dx / len);
    const n = Math.round(14 * power + rnd(0, 6));
    for (let i = 0; i < n; i++) {
      // most of the spray follows the blade; a few drops go wide
      const wide = Math.random() < 0.22;
      const a = base + rnd(-1, 1) * (wide ? 1.5 : spread) * (0.4 + Math.random());
      const sp = rnd(260, 1050) * (wide ? 0.5 : 1) * (0.75 + power * 0.25);
      const p = this.emit(LIT, 'drop', x + rnd(-6, 6), y + rnd(-8, 8), Math.cos(a) * sp, Math.sin(a) * sp - rnd(40, 200), rnd(0.35, 1.1));
      p.grav = 2100;
      p.drag = 1.4;
      p.size = rnd(0.35, 1.05) * (Math.random() < 0.12 ? 1.7 : 1);
      p.s0 = p.s1 = p.size;
      p.stretch = 0.0026;
      p.a0 = 1; p.a1 = 0.9;
      p.collide = 1;
      p.img.setTint(pick(BLOOD_TINTS));
    }
    // the wound: a quick red bloom that hangs for a moment
    for (let i = 0; i < 3 + power; i++) {
      const a = base + rnd(-0.8, 0.8);
      const sp = rnd(60, 320);
      const p = this.emit(LIT, 'soft', x + rnd(-8, 8), y + rnd(-8, 8), Math.cos(a) * sp, Math.sin(a) * sp, rnd(0.22, 0.42));
      p.drag = 5;
      p.s0 = rnd(0.3, 0.6); p.s1 = p.s0 * rnd(1.8, 2.6);
      p.a0 = 0.5; p.a1 = 0;
      p.easeOut = true;
      p.img.setTint(pick(BLOOD_TINTS));
    }
    // and the streak it throws across the wall behind
    const reach = rnd(60, 110) * (0.7 + power * 0.4);
    const sx = x + Math.cos(base) * reach * 0.75, sy = y + Math.sin(base) * reach * 0.75;
    this.chunks.stamp(0, pick(this.art.splats), sx, sy, reach * 2.1, rnd(36, 60) * (0.8 + power * 0.25), base + rnd(-0.2, 0.2), rnd(0.55, 0.85));
    if (power >= 2) this.chunks.stamp(0, pick(this.art.splats), x, y, rnd(120, 180), rnd(110, 160), rnd(0, TAU), 0.8);
  }

  /** Blood that wells up and drips straight down: bodies, the hero when hurt. */
  bleed(x: number, y: number, n = 3, speed = 160) {
    if (!this.bloodEnabled) return;
    for (let i = 0; i < n; i++) {
      const a = rnd(0, TAU);
      const p = this.emit(LIT, 'drop', x, y, Math.cos(a) * speed * Math.random(), Math.sin(a) * speed * Math.random() - 60, rnd(0.5, 1));
      p.grav = 2100;
      p.size = rnd(0.3, 0.7);
      p.s0 = p.s1 = p.size;
      p.stretch = 0.0026;
      p.a1 = 0.9;
      p.collide = 1;
      p.img.setTint(pick(BLOOD_TINTS));
    }
  }

  sparks(x: number, y: number, dx: number, dy: number, n = 10, color = 0xffd9a0, speed = 1) {
    const base = Math.atan2(dy, dx);
    for (let i = 0; i < n; i++) {
      const a = base + rnd(-0.9, 0.9) * (0.3 + Math.random());
      const sp = rnd(300, 1300) * speed;
      const p = this.emit(GLOW, 'spark', x, y, Math.cos(a) * sp, Math.sin(a) * sp, rnd(0.12, 0.42));
      p.grav = 1500;
      p.drag = 3.5;
      p.size = rnd(0.25, 0.6);
      p.s0 = p.size; p.s1 = p.size * 0.3;
      p.ay = rnd(0.5, 0.9);
      p.stretch = 0.0011;
      p.collide = 2;
      p.a0 = 1; p.a1 = 0;
      p.img.setTint(color).setOrigin(0.9, 0.5);
    }
  }

  /** The bright star at the point of contact. */
  impact(x: number, y: number, rot: number, scale = 1, color = 0xffffff) {
    for (let i = 0; i < 2; i++) {
      const p = this.emit(GLOW, 'spark', x, y, 0, 0, 0.11 + i * 0.03);
      p.rot = rot + (i ? Math.PI / 2 : 0) + rnd(-0.2, 0.2);
      p.s0 = (i ? 1.3 : 2.6) * scale; p.s1 = p.s0 * 1.5;
      p.ay = 1.6;
      p.a0 = 1; p.a1 = 0;
      p.img.setTint(color).setOrigin(0.5, 0.5);
    }
    const g = this.emit(GLOW, 'glow', x, y, 0, 0, 0.14);
    g.s0 = 0.55 * scale; g.s1 = 1.15 * scale;
    g.a0 = 0.6; g.a1 = 0;
    g.img.setTint(color);
  }

  ring(x: number, y: number, r: number, color = 0xffffff, life = 0.3, alpha = 0.8) {
    const p = this.emit(GLOW, 'ring', x, y, 0, 0, life);
    p.s0 = (r * 0.25) / 128; p.s1 = r / 128;
    p.a0 = alpha; p.a1 = 0;
    p.easeOut = true;
    p.img.setTint(color);
  }

  /** A sword's crescent. `rot` turns it, `flipY` reverses the sweep. */
  slash(x: number, y: number, rot: number, radius: number, flipX: boolean, flipY: boolean, heavy: boolean, color = 0xfff1d6, life = 0.16) {
    const key = heavy ? 'slashHeavy' : 'slash';
    const texR = heavy ? 192 : 160;
    for (let i = 0; i < 2; i++) {
      const p = this.emit(GLOW, key, x, y, 0, 0, life * (i ? 1.5 : 1));
      p.rot = rot;
      p.s0 = (radius / texR) * (i ? 0.9 : 0.94); p.s1 = (radius / texR) * (i ? 1.02 : 1.08);
      p.a0 = i ? 0.45 : 1; p.a1 = 0;
      p.easeOut = true;
      p.img.setTint(i ? 0xff9a4a : color).setFlip(flipX, flipY);
    }
  }

  /**
   * A drawn effect (white art, tinted and added as light): `frames` of the sheet `key` are shown in turn over its
   * life, pivoting on (ox, oy) (0 to 1 of a frame), mirrored about the pivot when `flipX`.
   */
  drawn(key: string, frames: number[], x: number, y: number, ox: number, oy: number, rot: number, scale: number, flipX: boolean, color: number, life: number, alpha = 1) {
    const p = this.emit(GLOW, key, x, y, 0, 0, life);
    p.frames = frames;
    // the image is mirrored within its frame, so the pivot is mirrored with it
    p.img.setFrame(frames[0]).setOrigin(flipX ? 1 - ox : ox, oy).setFlip(flipX, false).setTint(color);
    p.rot = rot;
    p.s0 = p.s1 = scale;
    p.a0 = alpha; p.a1 = 0;
    return p;
  }

  dust(x: number, y: number, n = 5, dirX = 0, speed = 1, color = 0x9aa0b4) {
    for (let i = 0; i < n; i++) {
      const p = this.emit(LIT, 'smoke', x + rnd(-10, 10), y + rnd(-4, 4), (dirX * rnd(60, 260) + rnd(-70, 70)) * speed, -rnd(10, 110) * speed, rnd(0.35, 0.8));
      p.drag = 3.2;
      p.grav = -60;
      p.rot = rnd(0, TAU);
      p.vr = rnd(-1.5, 1.5);
      p.s0 = rnd(0.16, 0.3); p.s1 = p.s0 * rnd(2, 3.4);
      p.a0 = rnd(0.3, 0.55); p.a1 = 0;
      p.easeOut = true;
      p.img.setTint(color);
    }
  }

  debris(x: number, y: number, n = 6, color = 0x7a7f90, speed = 1) {
    for (let i = 0; i < n; i++) {
      const a = rnd(-Math.PI, 0);
      const sp = rnd(200, 700) * speed;
      const p = this.emit(LIT, 'shard', x + rnd(-8, 8), y + rnd(-4, 4), Math.cos(a) * sp, Math.sin(a) * sp, rnd(0.5, 1.1));
      p.grav = 2000;
      p.rot = rnd(0, TAU);
      p.vr = rnd(-14, 14);
      p.s0 = rnd(0.4, 0.95); p.s1 = p.s0;
      p.a0 = 1; p.a1 = 0.6;
      p.collide = 2;
      p.img.setTint(color);
    }
  }

  ember(x: number, y: number, vx = 0, vy = -60, life = 1.6, color = 0xffa94d, size = 1) {
    const p = this.emit(GLOW, 'dot', x, y, vx + rnd(-26, 26), vy + rnd(-30, 10), life * rnd(0.6, 1.2));
    p.drag = 0.8;
    p.grav = -70;
    p.s0 = rnd(0.16, 0.34) * size; p.s1 = 0.04;
    p.a0 = 1; p.a1 = 0;
    p.fadeIn = 0.1;
    p.img.setTint(color);
    return p;
  }

  /** A drop of water let go from a ceiling: it swells for a moment, falls, and splashes where it lands. */
  drip(x: number, y: number, color: number) {
    const p = this.emit(LIT, 'drop', x, y, 0, 0, 2.4);
    p.grav = 1500;
    p.size = rnd(0.32, 0.5);
    p.s0 = p.s1 = p.size;
    p.stretch = 0.0024;
    p.a0 = 0.85; p.a1 = 0.85;
    p.fadeIn = 0.06;
    p.collide = 4;
    p.tint = color;
    p.img.setTint(color);
  }

  /** Water thrown up off a surface: a few drops and a flat ring. `power` 1 is a drip, 3+ a landing. */
  splash(x: number, y: number, color: number, power = 1, dirX = 0) {
    const n = Math.round(2 + power * 2.5);
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + rnd(-0.9, 0.9) + dirX * 0.5;
      const sp = rnd(90, 230) * (0.6 + power * 0.25);
      const p = this.emit(LIT, 'drop', x + rnd(-5, 5) * power, y - 2, Math.cos(a) * sp, Math.sin(a) * sp, rnd(0.25, 0.5));
      p.grav = 1700;
      p.size = rnd(0.2, 0.38);
      p.s0 = p.s1 = p.size;
      p.stretch = 0.002;
      p.a0 = 0.8; p.a1 = 0.4;
      p.collide = 3;
      p.img.setTint(color);
    }
    const r = this.emit(GLOW, 'ring', x, y, 0, 0, 0.35 + power * 0.06);
    r.s0 = (6 * power) / 128; r.s1 = (22 + 10 * power) / 128;
    r.ay = 0.22;
    r.a0 = 0.22 + 0.05 * power; r.a1 = 0;
    r.easeOut = true;
    r.img.setTint(color);
  }

  /** A seed or a torn leaf on the wind: it turns over as it goes, and is gone when it touches anything. */
  seed(x: number, y: number, vx: number, color: number) {
    const p = this.emit(LIT, 'shard', x, y, vx * rnd(0.7, 1.2), rnd(-14, 18), rnd(5, 8));
    p.grav = rnd(-6, 10);
    p.rot = rnd(0, TAU);
    p.vr = rnd(-4, 4);
    p.s0 = p.s1 = rnd(0.3, 0.5);
    p.ay = rnd(0.35, 0.6);
    p.a0 = 0.9; p.a1 = 0.7;
    p.fadeIn = 0.12;
    p.collide = 3;
    p.img.setTint(color);
  }

  /** A soft additive puff: muzzle flashes, spell bursts, pickups. */
  glow(x: number, y: number, scale: number, color: number, life = 0.2, alpha = 1, vx = 0, vy = 0) {
    const p = this.emit(GLOW, 'glow', x, y, vx, vy, life);
    p.s0 = scale; p.s1 = scale * 1.6;
    p.a0 = alpha; p.a1 = 0;
    p.easeOut = true;
    p.img.setTint(color);
  }

  /** A streak that hangs in the air behind a fast projectile or a dash. */
  trail(key: string, x: number, y: number, rot: number, sx: number, sy: number, color: number, life = 0.15, alpha = 0.7, lit = false) {
    const p = this.emit(lit ? LIT : GLOW, key, x, y, 0, 0, life);
    p.rot = rot;
    p.s0 = sx; p.s1 = sx * 0.6;
    p.ay = sy / sx;
    p.a0 = alpha; p.a1 = 0;
    p.img.setTint(color);
    return p;
  }

  /** A burst of light on the world that fades out. Radius in pixels. */
  light(x: number, y: number, r: number, color: number, intensity = 1, life = 0.18) {
    this.pulses.push({ x, y, r, color, intensity, life, max: life });
  }

  number(x: number, y: number, text: string, color = '#ffffff', scale = 1) {
    let txt = this.numPool.pop();
    if (!txt) {
      txt = this.scene.add.text(0, 0, '', { fontFamily: 'Cinzel, Georgia, serif', fontSize: '26px', fontStyle: '700', color: '#fff', stroke: '#0a0608', strokeThickness: 5 })
        .setOrigin(0.5).setDepth(DEPTH.numbers);
      txt.setResolution?.(2);
    }
    txt.setText(text).setColor(color).setVisible(true).setAlpha(1);
    this.nums.push({ txt, life: 0.8, max: 0.8, x: x + rnd(-14, 14), y, vx: rnd(-50, 50), vy: -rnd(230, 300), scale });
  }

  /** Throws a puppet's parts as physical pieces. */
  gib(parts: PartSnap[], vx: number, vy: number, tint = 0xffffff) {
    for (const s of parts) {
      const img = this.scene.add.image(s.x, s.y, s.key, s.frame).setOrigin(s.ox, s.oy).setScale(s.sx, s.sy).setRotation(s.rot).setDepth(DEPTH.corpses).setTint(s.tint ?? tint);
      const a = rnd(-Math.PI, 0);
      const sp = rnd(120, 520);
      this.gibs.push({
        img, x: s.x, y: s.y, vx: vx * rnd(0.4, 1.1) + Math.cos(a) * sp, vy: vy * rnd(0.4, 1) + Math.sin(a) * sp - rnd(100, 300),
        vr: rnd(-16, 16), life: rnd(5, 8), rest: false, bleed: rnd(0.3, 0.8), r: 9,
      });
    }
    while (this.gibs.length > 90) this.gibs.shift()!.img.destroy();
  }

  /** Loose pieces of something broken down (the keys of its debris sprites), thrown out along `dir` from a column of `h` px; they bounce, settle and fade. */
  rubble(keys: string[], x: number, y: number, h: number, n: number, dir: number, scale: number) {
    for (let i = 0; i < n; i++) {
      const px = x + rnd(-12, 12), py = y + rnd(0.1, 0.9) * h;
      const img = this.scene.add.image(px, py, pick(keys)).setScale(scale * rnd(0.8, 1.15)).setRotation(rnd(0, TAU)).setDepth(DEPTH.corpses);
      this.gibs.push({ img, x: px, y: py, vx: dir * rnd(140, 520) + rnd(-90, 90), vy: -rnd(120, 480), vr: rnd(-12, 12), life: rnd(4, 7), rest: false, bleed: 0, r: 8, stone: true });
    }
    while (this.gibs.length > 90) this.gibs.shift()!.img.destroy();
  }

  // ---- update ------------------------------------------------------------------------------------------------------------

  private solidPx(x: number, y: number) {
    return this.level.solid(Math.floor(x / CELL), Math.floor(y / CELL));
  }

  private landBlood(p: Particle, nx: number, ny: number) {
    const L = this.level;
    const cx = Math.floor(nx / CELL), cy = Math.floor(ny / CELL);
    const fromAbove = !L.solid(cx, Math.floor(p.y / CELL)) ? false : true;
    const pcy = Math.floor(p.y / CELL), pcx = Math.floor(p.x / CELL);
    const size = p.size;
    if (pcy < cy && !L.solid(cx, pcy)) {
      // landed on a floor: a pool along the lip, and a little on the wall just above it
      const top = cy * CELL;
      // big drops pool and run down the face of the floor; small ones only spot it
      const big = size > 0.55;
      const w = big ? rnd(34, 72) : rnd(9, 26);
      const h = big ? rnd(14, 30) : rnd(6, 12);
      this.chunks.stamp(1, pick(this.art.pools), nx, top + h * 0.3, w, h, 0, rnd(0.65, 0.95));
      if (big && Math.random() < 0.45) this.chunks.stamp(1, pick(this.art.drips), nx + rnd(-0.3, 0.3) * w, top + rnd(20, 36), rnd(7, 13), rnd(30, 84), 0, rnd(0.55, 0.8));
      if (Math.random() < 0.4) this.chunks.stamp(0, pick(this.art.splats), nx, top - 4, w * 0.7, rnd(10, 18), 0, 0.55);
      if (size > 0.8 && Math.random() < 0.6) {
        // heavy drops burst into smaller ones
        for (let i = 0; i < 3; i++) {
          const q = this.emit(LIT, 'drop', nx, top - 2, rnd(-220, 220), -rnd(120, 380), rnd(0.25, 0.5));
          q.grav = 2100; q.size = rnd(0.2, 0.4); q.s0 = q.s1 = q.size; q.stretch = 0.0026; q.collide = 1; q.a1 = 0.9;
          q.img.setTint(pick(BLOOD_TINTS));
        }
      }
    } else if (pcx !== cx && !L.solid(pcx, cy)) {
      // hit a wall face: a splat that runs
      const fx = (p.vx > 0 ? cx * CELL : (cx + 1) * CELL) + (p.vx > 0 ? 5 : -5);
      const s = rnd(20, 40) * (0.6 + size * 0.6);
      this.chunks.stamp(1, pick(this.art.splats), fx, ny, s, s * rnd(1, 1.6), rnd(0, TAU), rnd(0.7, 0.95));
      if (Math.random() < 0.55) this.chunks.stamp(1, pick(this.art.drips), fx + rnd(-3, 3), ny + 30, rnd(9, 16), rnd(40, 100), 0, rnd(0.6, 0.85));
    } else {
      // ceiling or a corner
      const s = rnd(18, 34) * (0.6 + size * 0.6);
      this.chunks.stamp(1, pick(this.art.splats), nx, ny - (fromAbove ? 0 : 4), s, s, rnd(0, TAU), rnd(0.6, 0.9));
    }
  }

  update(dt: number) {
    this.clock += dt;
    const L = this.level;
    for (let layer = 0; layer < 2; layer++) {
      const pool = this.pools[layer];
      for (let i = 0; i < pool.length; i++) {
        const p = pool[i];
        if (!p.alive) continue;
        p.life -= dt;
        if (p.life <= 0) {
          if (p.collide === 1 && Math.random() < 0.6) {
            // never reached a surface: it ends up on the wall behind
            const s = rnd(10, 26) * (0.5 + p.size);
            this.chunks.stamp(0, pick(this.art.splats), p.x, p.y, s * rnd(1, 2.2), s, Math.atan2(p.vy, p.vx), rnd(0.45, 0.8));
          }
          p.alive = false;
          p.img.setVisible(false);
          continue;
        }
        p.vy += p.grav * dt;
        if (p.drag) {
          const k = Math.exp(-p.drag * dt);
          p.vx *= k;
          p.vy *= k;
        }
        const nx = p.x + p.vx * dt, ny = p.y + p.vy * dt;
        if (p.collide) {
          const cx = Math.floor(nx / CELL), cy = Math.floor(ny / CELL);
          const hard = L.solid(cx, cy);
          const plank = !hard && p.vy > 0 && Math.floor(p.y / CELL) < cy && L.oneWayTop(cx, cy);
          if (hard || plank) {
            if (p.collide === 1) {
              this.landBlood(p, nx, ny);
              p.alive = false;
              p.img.setVisible(false);
              continue;
            } else if (p.collide === 2) {
              // bounce off whichever face was crossed
              if (L.solid(Math.floor(nx / CELL), Math.floor(p.y / CELL))) p.vx *= -0.45;
              else { p.vy *= -0.38; p.vx *= 0.7; p.vr *= 0.5; }
              if (Math.abs(p.vy) < 60 && Math.abs(p.vx) < 60) { p.vx = 0; p.vy = 0; p.grav = 0; p.vr = 0; p.collide = 0; }
            } else {
              if (p.collide === 4) this.splash(p.x, hard ? Math.floor(ny / CELL) * CELL : cy * CELL, p.tint, 1);
              p.alive = false;
              p.img.setVisible(false);
              continue;
            }
          } else {
            p.x = nx;
            p.y = ny;
          }
        } else {
          p.x = nx;
          p.y = ny;
        }
        p.rot += p.vr * dt;
        let t = 1 - p.life / p.max;
        const ts = p.easeOut ? 1 - (1 - t) * (1 - t) * (1 - t) : t;
        const s = lerp(p.s0, p.s1, ts);
        let a = lerp(p.a0, p.a1, t * t);
        if (p.fadeIn && t < p.fadeIn) a *= t / p.fadeIn;
        const img = p.img;
        if (p.frames) img.setFrame(p.frames[Math.min(p.frames.length - 1, Math.floor(t * p.frames.length))]);
        if (p.stretch) {
          const sp = Math.hypot(p.vx, p.vy);
          img.setRotation(Math.atan2(p.vy, p.vx));
          img.setScale(s * (1 + sp * p.stretch), s * p.ay);
        } else {
          img.setRotation(p.rot);
          img.setScale(s, s * p.ay);
        }
        img.setPosition(p.x, p.y);
        img.setAlpha(a);
      }
    }

    // body parts
    for (let i = this.gibs.length - 1; i >= 0; i--) {
      const g = this.gibs[i];
      g.life -= dt;
      if (g.life <= 0) { g.img.destroy(); this.gibs.splice(i, 1); continue; }
      if (!g.rest) {
        g.vy += 2300 * dt;
        const nx = g.x + g.vx * dt, ny = g.y + g.vy * dt;
        if (this.solidPx(nx, g.y)) { g.vx *= -0.4; g.vr *= -0.5; } else g.x = nx;
        const cy = Math.floor((ny + g.r) / CELL);
        const landing = g.vy > 0 && (this.solidPx(g.x, ny + g.r) || (Math.floor((g.y + g.r) / CELL) < cy && L.oneWayTop(Math.floor(g.x / CELL), cy)));
        if (landing || (g.vy < 0 && this.solidPx(g.x, ny - g.r))) {
          if (g.vy > 0) {
            if (g.vy > 260 && !g.stone) this.bleed(g.x, g.y, 2, 120);
            g.vy *= -0.3;
            g.vx *= 0.6;
            g.vr *= 0.5;
            if (Math.abs(g.vy) < 90) { g.rest = true; g.img.setRotation(Math.round(g.img.rotation / Math.PI) * Math.PI + rnd(-0.15, 0.15)); }
          } else g.vy = 0;
        } else g.y = ny;
        g.img.rotation += g.vr * dt;
        g.bleed -= dt;
        if (g.bleed > 0 && Math.random() < 0.35) this.bleed(g.x, g.y, 1, 60);
      }
      g.img.setPosition(g.x, g.y);
      g.img.setAlpha(clamp(g.life / 1.2, 0, 1));
    }

    // light pulses
    for (let i = this.pulses.length - 1; i >= 0; i--) {
      const l = this.pulses[i];
      l.life -= dt;
      if (l.life <= 0) { this.pulses.splice(i, 1); continue; }
      const k = l.life / l.max;
      this.lighting.add(l.x, l.y, l.r * (0.7 + 0.3 * k), l.color, l.intensity * k * k);
    }

    // numbers
    for (let i = this.nums.length - 1; i >= 0; i--) {
      const n = this.nums[i];
      n.life -= dt;
      if (n.life <= 0) { n.txt.setVisible(false); this.numPool.push(n.txt); this.nums.splice(i, 1); continue; }
      n.vy += 620 * dt;
      n.x += n.vx * dt;
      n.y += n.vy * dt;
      const t = 1 - n.life / n.max;
      const pop = t < 0.12 ? lerp(1.9, 1, t / 0.12) : 1;
      n.txt.setPosition(n.x, n.y).setScale(n.scale * pop).setAlpha(clamp(n.life / 0.25, 0, 1));
    }

    // feel decay
    this.trauma = Math.max(0, this.trauma - dt * 1.9);
    const kd = Math.exp(-16 * dt);
    this.kickX *= kd;
    this.kickY *= kd;
    this.zoomPunch *= Math.exp(-9 * dt);
    this.aberration *= Math.exp(-7 * dt);
    this.lighting.flash *= Math.exp(-7 * dt);
    if (this.lighting.flash < 0.004) this.lighting.flash = 0;
  }

  destroy() {
    for (const pool of this.pools) for (const p of pool) p.img.destroy();
    for (const g of this.gibs) g.img.destroy();
    for (const n of this.nums) n.txt.destroy();
    for (const t of this.numPool) t.destroy();
  }
}

export { rndInt, rndSign };
