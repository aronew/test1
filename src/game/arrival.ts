// How the Cat comes into a level: no door. A mote of ember-light kindles where he will stand, draws the air's sparks in
// as it swells, a thin beam reaching down to it, and bursts; he is standing in the flash, drawn out of it tall and thin
// and settling into himself, and the last of the light goes up off him as embers. The exit keeps its door.

import * as Phaser from 'phaser';
import { CELL, DEPTH } from '../config';
import { rnd } from '../core/util';
import type { World } from './world';

/** The arrival's tunables. `on: false` brings back the door he came in by (game/pickups.ts) and starts him standing. */
export const ARRIVAL = {
  on: true,
  /** Seconds the light gathers before it bursts, and how long after the burst before he can move. */
  gather: 0.8, settle: 0.22,
  /** Seconds over which he comes out of the flash, and how stretched he is as he does (height x, width / x). */
  appear: 0.2, stretch: 1.45,
  /** The orb: height above his feet (cells), its largest size (glow scale), and its colours, core and rim. */
  orbUp: 1.0, orbScale: 0.9, core: 0xfff2d8, rim: 0xffa040,
  /** Sparks drawn in per second while it gathers, and from how far (cells). */
  pull: 70, pullFrom: 2.6,
  /** The beam: how tall it reaches above the orb (cells) and how bright it gets. */
  beamUp: 6, beamAlpha: 0.32,
  /** The burst: the light's radius (px) and strength, the sparks, the ring, the shake. */
  burstR: 380, burstI: 1.5, sparks: 22, ring: 150, shake: 0.22,
};

const easeOutBack = (t: number) => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

export class Arrival {
  private t = 0;
  private burst = false;
  private orb: Phaser.GameObjects.Image;
  private halo: Phaser.GameObjects.Image;
  private beam: Phaser.GameObjects.Image;
  private acc = 0;
  done = false;

  constructor(scene: Phaser.Scene, private w: World) {
    const p = w.player;
    p.arriving = ARRIVAL.gather + ARRIVAL.settle;
    p.appear = 0;
    const add = (key: string) => scene.add.image(0, 0, key).setDepth(DEPTH.glow + 0.6).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0);
    this.beam = add('glow').setTint(ARRIVAL.rim);
    this.halo = add('glow').setTint(ARRIVAL.rim);
    this.orb = add('glow').setTint(ARRIVAL.core);
  }

  /** `dt` is game time: the arrival waits while the title is up, and holds still while the game does. */
  update(dt: number) {
    if (this.done) return;
    const w = this.w, p = w.player, fx = w.fx, A = ARRIVAL;
    this.t += dt;
    const x = p.body.x * CELL, feet = p.body.y * CELL, cy = feet - A.orbUp * CELL;
    if (!this.burst) {
      const k = Math.min(1, this.t / A.gather), swell = k * k * (3 - 2 * k);
      const flick = 1 + Math.sin(this.t * 41) * 0.06 + Math.sin(this.t * 23) * 0.05;
      this.orb.setPosition(x, cy).setScale(0.08 + swell * A.orbScale * 0.55 * flick).setAlpha(0.35 + swell * 0.65);
      this.halo.setPosition(x, cy).setScale(0.3 + swell * A.orbScale * 1.25 * flick).setAlpha(swell * 0.5);
      this.beam.setPosition(x, cy - A.beamUp * CELL * 0.5).setScale(0.22 + swell * 0.18, A.beamUp * 0.9).setAlpha(swell * A.beamAlpha * flick);
      w.lighting.add(x, cy, (2 + swell * 5) * CELL, 0xffb070, 0.4 + swell * 0.9);
      // the air's sparks are drawn in, faster as it fills
      this.acc += A.pull * (0.3 + swell) * dt;
      while (this.acc >= 1) {
        this.acc--;
        const a = Math.random() * Math.PI * 2, r = A.pullFrom * CELL * rnd(0.6, 1);
        const sx = x + Math.cos(a) * r, sy = cy + Math.sin(a) * r * 0.8, life = rnd(0.28, 0.42);
        const e = fx.ember(sx, sy, 0, 0, 1, Math.random() < 0.5 ? A.core : A.rim, 0.8);
        e.vx = (x - sx) / life; e.vy = (cy - sy) / life; e.drag = 0; e.grav = 0; e.life = e.max = life;
      }
      if (this.t >= A.gather) this.pop();
      return;
    }
    // he comes out of the flash, drawn up tall and thin and settling into himself
    const s = this.t - A.gather, k = Math.min(1, s / A.appear);
    p.appear = k;
    p.appearSy = 1 + (A.stretch - 1) * (1 - easeOutBack(k));
    const fade = Math.max(0, 1 - s / 0.4);
    this.orb.setPosition(x, cy).setScale(A.orbScale * 0.9 * fade).setAlpha(fade);
    this.halo.setPosition(x, cy).setScale(A.orbScale * (1.8 + s * 4)).setAlpha(fade * 0.6);
    this.beam.setAlpha(fade * A.beamAlpha).setScale(0.4 * fade + 0.01, A.beamUp * 0.9);
    if (fade > 0) w.lighting.add(x, cy, (7 * fade + 1) * CELL, 0xffc080, 1.2 * fade);
    if (s > 0.6) this.end();
  }

  private pop() {
    const w = this.w, p = w.player, fx = w.fx, A = ARRIVAL;
    this.burst = true;
    const x = p.body.x * CELL, feet = p.body.y * CELL, cy = feet - A.orbUp * CELL;
    fx.light(x, cy, A.burstR, 0xffc890, A.burstI, 0.45);
    fx.ring(x, cy, A.ring, A.core, 0.35, 0.9);
    fx.ring(x, feet - 4, A.ring * 0.7, A.rim, 0.3, 0.6);
    fx.glow(x, cy, A.orbScale * 2.2, A.core, 0.22, 0.9);
    fx.sparks(x, cy, 0, -1, A.sparks, 0xffd9a0, 1.1);
    fx.dust(x - 10, feet, 5, -1, 1.2, 0xd8b090);
    fx.dust(x + 10, feet, 5, 1, 1.2, 0xd8b090);
    for (let i = 0; i < 14; i++) fx.ember(x + rnd(-18, 18), cy + rnd(-20, 20), rnd(-40, 40), rnd(-120, -40), rnd(0.8, 1.5), Math.random() < 0.5 ? A.core : A.rim, 0.9);
    fx.shake(A.shake);
    w.sfx.play('tele', 0.55, 1.15);
    w.sfx.play('land', 0.4, 0.9);
  }

  private end() {
    this.done = true;
    const p = this.w.player;
    p.appear = 1;
    p.appearSy = 1;
    this.orb.destroy();
    this.halo.destroy();
    this.beam.destroy();
  }

  destroy() {
    if (!this.done) this.end();
  }
}
