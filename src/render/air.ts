// The air of a place: mist lying on the floors, light falling in through the windows with dust hanging in it,
// fireflies that light what they pass, drops let go from the ceilings, seeds on the wind, and spray where the hero
// goes through standing water. What each place has, and how much, is its `air` (src/level/districts.ts); a place
// without one, the station, keeps only its old shafts through the viewports.

import * as Phaser from 'phaser';
import { CELL, DEPTH, T } from '../config';
import type { Level } from '../level/Level';
import type { AirLook } from '../level/districts';
import type { Fx } from '../game/fx';
import type { Body } from '../game/body';
import type { Lighting } from './lighting';
import { hash2, rnd } from '../core/util';
import { tuneFor, type Tune } from '../ui/tune';

/** The station's shafts, as they were: a share of its viewports, one teal. */
const STATION_SHAFT = { color: 0x8fe8d8, alpha: 0.09, share: 0.3, dust: 0 };
/** How far a shaft can fall before it fades out (cells), and how much it leans. */
const SHAFT_MAX = 10, SHAFT_LEAN = 0.32;
/** Mist banks: how wide each is (cells), how far apart they stand, and how far they sway (cells). */
const BANK_W = 6.2, BANK_STEP = 3, BANK_SWAY = 0.35;
/** The tuning panel can raise the fireflies to this many times a place's own count. */
const FLY_MAX = 3;

interface Shaft { img: Phaser.GameObjects.Image; x: number; y: number; dx: number; dy: number; len: number; half: number; alpha: number; ph: number; acc: number }
interface Bank { img: Phaser.GameObjects.Image; x: number; y: number; ph: number; sy: number }
interface Fly { img: Phaser.GameObjects.Image; halo: Phaser.GameObjects.Image; x: number; y: number; ph: number; color: number; age: number; life: number }

type View = { x: number; y: number; w: number; h: number };

export class Air {
  private air: AirLook;
  private shafts: Shaft[] = [];
  private banks: Bank[] = [];
  private flies: Fly[] = [];
  private dripAcc = 0;
  private seedAcc = 0;
  private wasGround = true;
  private splashT = 0;
  /** The tuning panel's values for this place (src/ui/tune.ts), read every frame. */
  private k: Tune;

  constructor(private scene: Phaser.Scene, private level: Level, private fx: Fx, private lighting: Lighting) {
    const L = level;
    this.air = L.look.air ?? {};
    this.k = tuneFor(L.look.id);
    const sh = this.air.shafts;
    if (!L.look.wild) {
      // the station: shafts through its viewports, as before
      for (const l of L.lights) {
        if (l.kind !== 'moon' || hash2(l.x, l.y, 7) > STATION_SHAFT.share) continue;
        const img = scene.add.image(l.x * CELL, (l.y - 3) * CELL, 'shaft').setOrigin(0.5, 0).setDepth(DEPTH.glow)
          .setBlendMode(Phaser.BlendModes.ADD).setTint(STATION_SHAFT.color).setAlpha(STATION_SHAFT.alpha).setRotation(SHAFT_LEAN).setScale(1.1, 1.2);
        this.shafts.push({ img, x: 0, y: 0, dx: 0, dy: 0, len: 0, half: 0, alpha: STATION_SHAFT.alpha, ph: -1, acc: 0 });
      }
    } else if (sh) {
      // light through the place's windows and openings, leaning the same way all through the level, as far as the floor
      const lean = (L.seed & 1 ? 1 : -1) * SHAFT_LEAN, dx = -Math.sin(lean), dy = Math.cos(lean);
      const shaft = (x: number, y: number, half: number, ph: number) => {
        let len = 0;
        while (len < SHAFT_MAX && !L.solid(Math.floor(x + dx * len), Math.floor(y + dy * len))) len += 0.25;
        if (len < 2) return;
        const img = scene.add.image(x * CELL, y * CELL, 'shaft').setOrigin(0.5, 0).setDepth(DEPTH.glow)
          .setBlendMode(Phaser.BlendModes.ADD).setTint(sh.color).setAlpha(sh.alpha).setRotation(lean)
          .setScale((half * 2 * CELL) / 160, (len * CELL) / (512 * 0.88)).setVisible(false);
        this.shafts.push({ img, x, y, dx, dy, len, half, alpha: sh.alpha, ph, acc: 0 });
      };
      for (const b of L.bays) {
        if (b.kind !== 'open' || hash2(b.x, b.y, 7) > sh.share) continue;
        shaft(b.x + b.w / 2, b.y + Math.min(0.6, b.h * 0.3), Math.min(b.w, 5) * 0.45, hash2(b.x, b.y, 8) * 6.28);
      }
      // and the sky's own light down through the rooms that stand open to it, one shaft for every so much of the room's width
      for (const r of L.rooms) {
        if (!L.openAt(r.x + (r.w >> 1), r.y + (r.h >> 1)) || hash2(r.uid, 9, L.seed & 0xffff) > sh.share) continue;
        const k = Math.max(1, Math.round(r.w / 16));
        for (let i = 0; i < k; i++) {
          const x = Math.floor(r.x + ((i + 0.25 + 0.5 * hash2(r.uid, i, 10)) * r.w) / k);
          let y = r.y;
          while (y < r.y + r.h - 3 && L.at(x, y) !== T.Air) y++;
          if (L.at(x, y) === T.Air) shaft(x + 0.5, y, 1.6 + hash2(r.uid, i, 11), hash2(r.uid, i, 12) * 6.28);
        }
      }
    }

    const mist = this.air.mist;
    if (mist) {
      // banks along the stretches of floor with headroom over them
      const open = (x: number, y: number) => L.wall(x, y) && L.at(x, y - 1) === T.Air && L.at(x, y - 2) === T.Air;
      const sy = (mist.height * CELL) / (64 * 0.56);
      for (let y = 2; y < L.h - 1; y++) {
        for (let x = 1; x < L.w - 1; x++) {
          if (!open(x, y) || open(x - 1, y)) continue;
          let x1 = x;
          while (x1 + 1 < L.w - 1 && open(x1 + 1, y)) x1++;
          const n = x1 - x + 1;
          if (n >= 2 && hash2(x, y, 501) < mist.share) {
            const k = Math.max(1, Math.round(n / BANK_STEP));
            for (let i = 0; i < k; i++) {
              const cx = x + (n * (i + 0.5)) / k, h = hash2(x + i, y, 502);
              const by = sy * (0.8 + h * 0.4);
              const img = scene.add.image(cx * CELL, (y + 0.12) * CELL, 'mist').setOrigin(0.5, 0.75).setDepth(DEPTH.frontProps + 1)
                .setTint(mist.color).setAlpha(mist.alpha).setFlipX(h < 0.5).setScale((Math.min(BANK_W, n + 2) * CELL) / 256, by).setVisible(false);
              this.banks.push({ img, x: cx * CELL, y: (y + 0.12) * CELL, ph: h * 40, sy: by });
            }
          }
          x = x1;
        }
      }
    }

    const flies = this.air.flies;
    if (flies) {
      for (let i = 0; i < flies.count * FLY_MAX; i++) {
        const color = flies.colors[i % flies.colors.length];
        const img = scene.add.image(0, 0, 'dot').setDepth(DEPTH.emissive).setBlendMode(Phaser.BlendModes.ADD).setTint(color).setScale(0.42).setVisible(false);
        const halo = scene.add.image(0, 0, 'glow').setDepth(DEPTH.glow).setBlendMode(Phaser.BlendModes.ADD).setTint(color).setScale(0.32).setVisible(false);
        this.flies.push({ img, halo, x: 0, y: 0, ph: Math.random() * 40, color, age: 0, life: -1 });
      }
    }
  }

  /** Once a frame, before the light map is drawn. `dt` is 0 while the picture is held still. */
  update(v: View, dt: number, t: number, hero: Body | null) {
    const L = this.level, fx = this.fx, air = this.air, k = this.k;
    const inView = (x: number, y: number, m: number) => x > v.x - m && x < v.x + v.w + m && y > v.y - m && y < v.y + v.h + m;

    for (const s of this.shafts) {
      if (s.ph < 0) { s.img.setAlpha(s.alpha * k.shafts); continue; }
      const on = k.shafts > 0 && inView(s.x * CELL, s.y * CELL, s.len * CELL);
      s.img.setVisible(on);
      if (!on) continue;
      s.img.setAlpha(Math.min(1, s.alpha * k.shafts * (0.82 + 0.18 * Math.sin(t * 0.55 + s.ph))));
      // dust turning over in the light
      s.acc += (air.shafts?.dust ?? 0) * k.dust * dt;
      while (s.acc >= 1) {
        s.acc--;
        const u = rnd(-0.7, 0.7) * s.half, k = rnd(0.08, 0.85) * s.len;
        const px = (s.x + s.dx * k + s.dy * u) * CELL, py = (s.y + s.dy * k - s.dx * u) * CELL;
        const p = fx.ember(px, py, 0, 0, rnd(3, 5), air.shafts!.color, 0.75);
        p.vx = rnd(-7, 7); p.vy = rnd(-5, 9); p.grav = 0; p.drag = 0; p.a0 = 0.6;
      }
    }

    if (this.banks.length) {
      const m = BANK_W * CELL, a = air.mist!.alpha * k.mist;
      for (const b of this.banks) {
        const on = a > 0 && inView(b.x, b.y, m);
        b.img.setVisible(on);
        if (on) b.img.setPosition(b.x + Math.sin(t * 0.13 + b.ph) * BANK_SWAY * CELL, b.y).setScale(b.img.scaleX, b.sy * k.mistHeight)
          .setAlpha(Math.min(1, a * (0.72 + 0.28 * Math.sin(t * 0.21 + b.ph * 1.7))));
      }
    }

    const fl = air.flies;
    if (fl) {
      const live = Math.round(fl.count * Math.min(FLY_MAX, k.flies));
      for (let i = 0; i < this.flies.length; i++) {
        const f = this.flies[i];
        if (i >= live) { f.img.setVisible(false); f.halo.setVisible(false); f.life = -1; continue; }
        f.age += dt;
        if (f.life < 0 || f.age > f.life || !inView(f.x, f.y, 5 * CELL)) {
          if (!this.place(f, v)) { f.img.setVisible(false); f.halo.setVisible(false); continue; }
        }
        // a slow wander, never into the ground
        const tt = t + f.ph;
        const vx = Math.sin(tt * 0.7) * 34 + Math.sin(tt * 1.9) * 12, vy = Math.cos(tt * 0.9) * 20 + Math.sin(tt * 2.3) * 6;
        const nx = f.x + vx * dt, ny = f.y + vy * dt;
        if (!L.solid(Math.floor(nx / CELL), Math.floor(ny / CELL))) { f.x = nx; f.y = ny; } else f.ph += 1.7;
        // each one glows up and dims on its own beat, and fades in and out at either end of its life
        const beat = Math.max(0, Math.sin(tt * 1.25)), b = (0.2 + 0.8 * beat * beat * beat) * Math.min(1, f.age / 0.8, (f.life - f.age) / 0.8);
        f.img.setVisible(true).setPosition(f.x, f.y).setAlpha(0.35 + 0.65 * b);
        f.halo.setVisible(true).setPosition(f.x, f.y).setAlpha(0.5 * b);
        if (k.flyLight > 0) this.lighting.add(f.x, f.y, fl.light * CELL, f.color, fl.intensity * k.flyLight * b);
      }
    }
    if (dt <= 0) return;

    const dr = air.drips;
    if (dr) {
      this.dripAcc += dr.rate * k.drips * dt;
      while (this.dripAcc >= 1) {
        this.dripAcc--;
        // drops fall from the same few places on a ceiling, again and again
        const cx = Math.floor((v.x + Math.random() * v.w) / CELL);
        let cy = Math.floor((v.y + Math.random() * v.h) / CELL), up = 0;
        while (up < 12 && L.at(cx, cy) === T.Air && !L.wall(cx, cy - 1)) { cy--; up++; }
        if (L.at(cx, cy) !== T.Air || !L.wall(cx, cy - 1) || L.at(cx, cy + 1) !== T.Air || hash2(cx, cy, 333) > 0.3) continue;
        fx.drip((cx + 0.2 + 0.6 * hash2(cx, cy, 334)) * CELL, cy * CELL + 2, dr.color);
      }
    }

    const se = air.seeds;
    if (se) {
      this.seedAcc += se.rate * k.seeds * dt;
      while (this.seedAcc >= 1) {
        this.seedAcc--;
        const edge = Math.random() < 0.6, x = edge ? (se.wind > 0 ? v.x - 12 : v.x + v.w + 12) : v.x + Math.random() * v.w, y = v.y + Math.random() * v.h;
        if (L.at(Math.floor(x / CELL), Math.floor(y / CELL)) !== T.Air) continue;
        fx.seed(x, y, se.wind, se.colors[(Math.random() * se.colors.length) | 0]);
      }
    }

    const sp = air.splash;
    if (sp && hero) {
      const cx = Math.floor(hero.x), cy = Math.floor(hero.y + 0.02);
      const wet = hero.onGround && L.water(cx, cy);
      if (wet && !this.wasGround) if (k.splash > 0) fx.splash(hero.x * CELL, cy * CELL, sp.color, (3 + Math.min(2, hero.landSpeed / 10)) * (sp.size ?? 1) * k.splash);
      this.splashT -= dt;
      if (wet && k.splash > 0 && Math.abs(hero.vx) > 1.5 && this.splashT <= 0) {
        this.splashT = 0.12;
        fx.splash(hero.x * CELL, cy * CELL, sp.color, (sp.size ?? 1) * k.splash, -Math.sign(hero.vx));
      }
      this.wasGround = hero.onGround;
    }
  }

  /** Puts a firefly somewhere in the view, low over a floor. False when no place was found this frame. */
  private place(f: Fly, v: View): boolean {
    const L = this.level;
    for (let i = 0; i < 8; i++) {
      const cx = Math.floor((v.x + Math.random() * v.w) / CELL);
      let cy = Math.floor((v.y + Math.random() * v.h) / CELL), down = 0;
      if (L.at(cx, cy) !== T.Air) continue;
      while (down < 8 && L.at(cx, cy + 1) === T.Air) { cy++; down++; }
      if (down >= 8) continue;
      f.x = (cx + Math.random()) * CELL;
      f.y = (cy + 1 - rnd(0.6, 2.4)) * CELL;
      if (L.solid(Math.floor(f.x / CELL), Math.floor(f.y / CELL))) continue;
      f.age = 0;
      f.life = rnd(9, 20);
      return true;
    }
    return false;
  }

  destroy() {
    for (const s of this.shafts) s.img.destroy();
    for (const b of this.banks) b.img.destroy();
    for (const f of this.flies) { f.img.destroy(); f.halo.destroy(); }
    this.shafts.length = this.banks.length = this.flies.length = 0;
  }
}
