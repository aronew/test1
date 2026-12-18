// The Clinker: what a furnace leaves when nobody rakes it out. One to an arena, at every fourth door.
//
// It fights from a small deck of blows, each announced before it lands:
//   rake    a long sweep in front of it. Roll through it, or be elsewhere. A parry turns it and leaves the thing reeling.
//   pound   both fists on the floor: a blast close by, and a wave along the deck each way. Jump the wave.
//   charge  shoulder down, wall to wall. Roll through it or get up on a ledge; it stuns itself on the far wall.
//   hurl    cinders lobbed at where the hero stands (the floor shows where). They burst and leave it burning.
// Under half its life it burns hotter: everything comes sooner, the pound sends a second wave, and more cinders fly.
// All of its numbers are BOSS in config.ts.

import * as Phaser from 'phaser';
import { BOSS, CELL, DEPTH, MARKS } from '../config';
import type { MobSpawn } from '../level/Level';
import { approach, clamp, clamp01, rnd } from '../core/util';
import { RigEnemy } from './enemies';
import { CLINKER_SPEC } from '../render/rig';
import * as poses from './poses';
import type { Hit, HitResult, World } from './world';

type Move = 'rake' | 'pound' | 'charge' | 'hurl';
type Img = Phaser.GameObjects.Image;
/** A wall of fire running along the deck from a pound. */
interface Wave { x: number; dir: number; hit: boolean; t: number; flame: Img; core: Img }
/** A thrown cinder, and the mark on the floor where it will come down. */
interface Glob { x: number; y: number; vx: number; vy: number; tx: number; ty: number; t: number; img: Img; glow: Img; mark: Img }

/** Seconds of warning before each blow, how long the blow itself lasts, and the pause after it. */
const WIND: Record<Move, number> = { rake: 0.6, pound: 0.8, charge: 0.92, hurl: 0.64 };
const ACT: Record<Move, number> = { rake: 0.24, pound: 0.32, charge: 2.6, hurl: 0.3 };
const AFTER: Record<Move, number> = { rake: 0.62, pound: 0.9, charge: 0.4, hurl: 0.5 };
const RISE = 1.5, ROAR = 1.15, DYING = 1.7;
const GLOB_G = 26;
const EMBER = 0xff8a30;

export class Clinker extends RigEnemy {
  boss = true;
  protected spec = CLINKER_SPEC;
  protected kbRes = 0;
  protected shardsDrop = 0;
  /** The blow in hand, and the one before it (the same blow never comes twice running). */
  move: Move = 'rake';
  private lastMove: Move | '' = '';
  /** Past half its life. */
  hot = false;
  private over = false;
  private killHit: Hit | null = null;
  private queue: Move[] = [];
  private waves: Wave[] = [];
  private globs: Glob[] = [];
  private second = false;
  private burstT = 0;
  private core: Img | null = null;
  private eye: Img | null = null;
  private depth = DEPTH.enemies;

  constructor(s: MobSpawn, depth: number) {
    super(s, 2.2, 3.6, 100);
    this.maxHp = this.hp = Math.round(BOSS.hp * Math.pow(MARKS.foeHpPerDepth, Math.max(0, depth - (BOSS.every - 1))));
    this.state = 'dormant';
    this.stunDur = 1.7;
    this.aware = true;
  }

  /** The fight is on: it has risen and is not yet beaten. */
  get fighting() { return this.state !== 'dormant' && !this.dead; }

  // ---- the puppet ------------------------------------------------------------------------------------------------------

  protected build(scene: Phaser.Scene) {
    super.build(scene);
    this.rig.setDepth(this.depth);
    const add = (scale: number) => scene.add.image(0, 0, 'glow').setDepth(DEPTH.glow).setBlendMode(Phaser.BlendModes.ADD).setTint(EMBER).setScale(scale).setAlpha(0);
    this.core = add(1.6);
    this.eye = add(0.4);
  }

  private dur(): number {
    const quick = this.hot ? 0.82 : 1;
    switch (this.state) {
      case 'rise': return RISE;
      case 'roar': return ROAR;
      case 'dying': return DYING;
      case 'stun': return this.stunDur;
      case 'wind': return WIND[this.move] * quick;
      case 'strike': return this.move === 'pound' && this.hot ? ACT.pound + 0.42 : ACT[this.move];
      case 'recover': return AFTER[this.move] * quick;
    }
    return 1;
  }

  protected pose() {
    return poses.clinkerPose(this.state, this.move, this.phase, clamp01(Math.abs(this.body.vx) / 2.6), this.animT, clamp01(this.stateT / this.dur()));
  }

  protected draw(dt: number, x: number, y: number, w: World) {
    const rig = this.rig, st = this.state;
    const target = this.pose();
    const rate = st === 'strike' ? (this.move === 'charge' ? 16 : 38) : st === 'wind' ? 12 : 9;
    for (const key of Object.keys(target) as (keyof typeof target)[]) rig.pose[key] += (target[key] - rig.pose[key]) * (1 - Math.exp(-rate * dt));
    const shiver = st === 'roar' || st === 'dying' ? rnd(-2.5, 2.5) : st === 'wind' && this.move === 'charge' ? rnd(-1, 1) : 0;
    rig.apply(x + shiver, y, this.facing, dt);
    // the fire inside shows through: banked while it sleeps, brighter as a blow gathers, brightest once it burns hot
    const u = clamp01(this.stateT / this.dur());
    const heat = st === 'dormant' ? 0.12 : st === 'rise' ? 0.12 + 0.5 * u : st === 'dying' ? 1.2 + u : (this.hot ? 0.95 : 0.6) + (st === 'wind' || st === 'roar' ? 0.5 * u : 0);
    const flick = 0.86 + 0.14 * Math.sin(this.animT * 11) * Math.sin(this.animT * 4.3 + 1);
    const cx = (rig.hip.x + rig.neck.x) / 2 + this.facing * 16, cy = rig.hip.y * 0.42 + rig.neck.y * 0.58;
    this.core?.setPosition(cx, cy).setScale(1.2 + heat * 0.9).setAlpha(clamp01(0.16 + heat * 0.42) * flick);
    this.eye?.setPosition(rig.headPos.x + this.facing * 14, rig.headPos.y - 3).setScale(0.3 + heat * 0.22).setAlpha(st === 'dormant' ? 0 : clamp01(heat) * 0.95);
    w.lighting.add(cx, cy, 240 + heat * 170, EMBER, clamp01(0.2 + heat * 0.5) * flick);
    // the things it has let loose
    for (const v of this.waves) {
      const px = v.x * CELL, py = w.level.arena!.y * CELL, k = 0.8 + 0.2 * Math.sin(this.animT * 31 + v.x);
      v.flame.setPosition(px, py).setScale(0.8, 2.0 * k);
      v.core.setPosition(px, py).setScale(0.36, 1.2 * k);
      w.lighting.add(px, py - 40, 260, EMBER, 0.8);
    }
    for (const g of this.globs) {
      g.img.setPosition(g.x * CELL, g.y * CELL).setRotation(Math.atan2(g.vy, g.vx));
      g.glow.setPosition(g.x * CELL, g.y * CELL);
      const near = clamp01(g.t / 0.85);
      g.mark.setPosition(g.tx * CELL, g.ty * CELL - 3).setScale(0.5 + near * 0.75, 0.16 + near * 0.1).setAlpha(0.35 + 0.45 * near * (0.7 + 0.3 * Math.sin(this.animT * 26)));
      w.lighting.add(g.x * CELL, g.y * CELL, 170, EMBER, 0.6);
    }
  }

  protected show(v: boolean) {
    super.show(v);
    this.core?.setVisible(v);
    this.eye?.setVisible(v);
  }

  protected dispose() {
    super.dispose();
    this.core?.destroy();
    this.eye?.destroy();
    this.clearHazards();
  }

  private clearHazards() {
    for (const v of this.waves) { v.flame.destroy(); v.core.destroy(); }
    for (const g of this.globs) { g.img.destroy(); g.glow.destroy(); g.mark.destroy(); }
    this.waves.length = 0;
    this.globs.length = 0;
  }

  // ---- being hit ---------------------------------------------------------------------------------------------------------

  /** Asleep, rising, roaring or coming apart, nothing bites: blows ring off the crust. */
  protected blocks(_hit: Hit) {
    return this.state === 'dormant' || this.state === 'rise' || this.state === 'roar' || this.state === 'dying';
  }

  protected onBlock(hit: Hit, w: World) {
    const px = hit.x * CELL, py = hit.y * CELL;
    w.fx.sparks(px, py, -hit.dirX, -0.5, 8, 0xffd9a0, 0.8);
    w.fx.light(px, py, 180, 0xffd9a0, 0.6, 0.1);
    w.sfx.play('clang', 0.5, 0.6);
  }

  protected staggers(_hit: Hit) { return false; }

  /** No fire, venom or bleeding takes hold while nothing else can bite. */
  afflict(kind: Parameters<RigEnemy['afflict']>[0], w: World, power = 1) {
    if (this.over || this.state === 'dormant' || this.state === 'rise' || this.state === 'roar') return;
    super.afflict(kind, w, power);
  }

  hurt(hit: Hit, w: World): HitResult {
    if (this.over) return 'miss';
    // nothing the hero carries moves it
    const b = this.body, vx = b.vx, vy = b.vy;
    const r = super.hurt(hit, w);
    b.vx = vx;
    b.vy = vy;
    if (r === 'hit') w.fx.sparks(hit.x * CELL, hit.y * CELL, hit.dirX, -0.6, hit.heavy ? 9 : 5, 0xffa040, 0.9);
    return r;
  }

  /** Only the rake can be turned aside, and it costs the thing a breath, not its footing for long. */
  parried(w: World) {
    if (this.over || this.state !== 'strike' || this.move !== 'rake') return;
    const b = this.body;
    this.stunDur = 1.0;
    this.set('stun');
    b.vx = -this.facing * 3;
    w.fx.impact(b.x * CELL, (b.y - b.h - 0.4) * CELL, 0, 1.1, 0xffe08a);
  }

  protected die(hit: Hit, w: World) {
    if (this.over) return;
    // it does not fall at once: it stands a moment, coming apart, and then it goes
    this.over = true;
    this.killHit = hit;
    this.hp = 0;
    this.clearHazards();
    this.set('dying');
    this.burstT = 0;
    w.fx.slowmo(0.9, 0.28);
    w.fx.shake(0.6);
    w.sfx.play('growl', 1.1, 0.35);
    w.sfx.play('hitHeavy', 1, 0.6);
  }

  private finish(w: World) {
    const b = this.body, A = w.level.arena!, fx = w.fx;
    const px = b.x * CELL, py = (b.y - b.h / 2) * CELL;
    for (const [r, life] of [[190, 0.35], [330, 0.5], [520, 0.7]]) fx.ring(px, py, r, 0xffb060, life, 0.9);
    for (let i = 0; i < 46; i++) fx.ember(px + rnd(-50, 50), py + rnd(-70, 60), rnd(-340, 340), -rnd(80, 520), rnd(0.7, 1.7), Math.random() < 0.3 ? 0xffe8b0 : EMBER, rnd(1.6, 3.2));
    fx.debris(px, py, 18, 0x4a4448, 1.8);
    fx.light(px, py, 900, 0xffc080, 1.6, 0.6);
    fx.glow(px, py, 6, 0xffb060, 0.5, 1);
    fx.shake(0.9);
    fx.punch(0.05, 1.2);
    fx.hitstop(0.14);
    w.sfx.play('explode', 1.2, 0.6);
    w.sfx.play('slam', 1, 0.6);
    const hit = this.killHit ?? { dmg: 1, dirX: this.facing, dirY: -0.3, knock: 6, breach: 0, kind: 'sword' as const, x: b.x, y: b.y - b.h / 2 };
    super.die({ ...hit, knock: Math.max(hit.knock, 9) }, w);
    w.boss = null;
    w.pickups.arena(false);
    w.pickups.bossSpoils(clamp(b.x, A.x0 + 4, A.x1 - 4), A.y);
    w.hud.banner(`${BOSS.name} is raked out`, 'The doors stand open');
  }

  // ---- the fight ---------------------------------------------------------------------------------------------------------

  update(dt: number, w: World) {
    // what it has let loose runs on whatever it is doing, even while it reels
    if (!this.over) this.hazards(dt, w);
    super.update(dt, w);
  }

  private begin(w: World) {
    const b = this.body;
    this.set('rise');
    this.facing = Math.sign(w.player.body.x - b.x) || 1;
    w.boss = this;
    w.pickups.arena(true);
    w.fx.shake(0.5);
    w.fx.dust(b.x * CELL, b.y * CELL, 14, 0, 1.6, 0x5a5258);
    w.sfx.play('growl', 1.2, 0.4);
    w.sfx.play('slam', 0.6, 0.7);
    w.hud.banner(BOSS.name, BOSS.line);
  }

  protected think(dt: number, w: World) {
    const b = this.body, p = w.player, pb = p.body, A = w.level.arena!, fx = w.fx;
    const dx = pb.x - b.x, adx = Math.abs(dx), dir = Math.sign(dx) || this.facing, f = this.facing;
    const quick = this.hot ? 0.82 : 1;
    const st = this.state;
    // half its life gone: whatever it was doing stops, and it roars
    if (!this.hot && !this.over && st !== 'dormant' && st !== 'rise' && this.hp <= this.maxHp * BOSS.phaseAt) {
      this.hot = true;
      this.set('roar');
      this.queue = ['pound', 'hurl'];
      this.rig?.setTintNow(0xffd2b8);
      const px = b.x * CELL, py = (b.y - b.h / 2) * CELL;
      fx.ring(px, py, 300, 0xff9040, 0.45, 0.9);
      fx.ring(px, py, 460, 0xff6a28, 0.6, 0.7);
      fx.shake(0.7);
      fx.punch(0.03, 0.9);
      for (let i = 0; i < 26; i++) fx.ember(px + rnd(-40, 40), py + rnd(-60, 40), rnd(-260, 260), -rnd(60, 380), rnd(0.6, 1.3), EMBER, rnd(1.4, 2.6));
      w.sfx.play('growl', 1.3, 0.32);
      w.sfx.play('explode', 0.7, 0.5);
      fx.number(px, (b.y - b.h - 0.6) * CELL, 'IT BURNS HOTTER', '#ffb060', 1.15);
      // the blast of it throws the hero back, unhurt
      if (!p.dead && adx < 7 && Math.abs(pb.y - b.y) < 5) { pb.vx = (Math.sign(dx) || 1) * 15; pb.vy = Math.min(pb.vy, -7); }
      return;
    }
    switch (this.state) {
      case 'dormant':
        b.vx = 0;
        // it wakes once the hero is well inside the doors, so they can shut behind
        if (!p.dead && pb.x > A.x0 + 6 && pb.x < A.x1 - 6 && pb.y > A.top && pb.y < A.y + 0.5) this.begin(w);
        break;
      case 'rise':
        b.vx = 0;
        if (Math.random() < 0.5) fx.ember((b.x + rnd(-1, 1)) * CELL, (b.y - rnd(0.2, 2.6)) * CELL, rnd(-40, 40), -rnd(60, 220), rnd(0.5, 1), EMBER, rnd(1.2, 2.2));
        if (this.stateT >= RISE) { this.set('chase'); this.cd = 0.45; }
        break;
      case 'roar':
        b.vx = 0;
        if (Math.random() < 0.6) fx.ember((b.x + rnd(-1.2, 1.2)) * CELL, (b.y - rnd(0.2, 3)) * CELL, rnd(-90, 90), -rnd(120, 360), rnd(0.5, 1), EMBER, rnd(1.4, 2.6));
        if (this.stateT >= ROAR) { this.set('chase'); this.cd = 0.15; }
        break;
      case 'dying': {
        b.vx = 0;
        this.burstT -= dt;
        if (this.burstT <= 0) {
          this.burstT = Math.max(0.07, 0.24 - this.stateT * 0.1);
          const px = (b.x + rnd(-0.9, 0.9)) * CELL, py = (b.y - rnd(0.3, 3)) * CELL;
          fx.ring(px, py, rnd(50, 110), 0xffb060, 0.22, 0.8);
          fx.light(px, py, 300, 0xffa050, 1, 0.14);
          for (let i = 0; i < 6; i++) fx.ember(px, py, rnd(-220, 220), -rnd(40, 320), rnd(0.4, 0.9), EMBER, rnd(1.4, 2.4));
          fx.shake(0.12);
          w.sfx.play('hit', 0.5, 0.5 + this.stateT * 0.3);
        }
        if (this.stateT >= DYING) { this.finish(w); return; }
        break;
      }
      case 'chase': {
        if (p.dead) { b.vx = approach(b.vx, 0, 30 * dt); break; }
        this.face(dir, dt, this.hot ? 0.4 : 0.55);
        if (this.cd <= 0 && this.facing === dir) { this.choose(w, adx, pb.y < b.y - 2.2); break; }
        const want = adx > 2.7 && this.facing === dir ? dir * (this.hot ? 3.3 : 2.6) : 0;
        b.vx = approach(b.vx, want, 14 * dt);
        break;
      }
      case 'wind':
        b.vx = approach(b.vx, 0, 30 * dt);
        if (this.move === 'charge') {
          if (Math.random() < 0.7) fx.dust((b.x - f * 0.8) * CELL, b.y * CELL, 1, -f, 1.5, 0x6a6268);
          if (Math.random() < 0.5) fx.ember((b.x + f * rnd(0.5, 5)) * CELL, b.y * CELL - 3, f * rnd(40, 160), -rnd(10, 60), 0.35, 0xff5a40, 1.4);
        } else if (this.move === 'pound') {
          if (Math.random() < 0.6) fx.ember((b.x + rnd(-1.6, 1.6)) * CELL, (b.y - rnd(2.6, 4.4)) * CELL, rnd(-30, 30), -rnd(20, 90), 0.4, EMBER, rnd(1.2, 2));
        } else if (this.move === 'rake' && this.rig) {
          if (Math.random() < 0.6) fx.ember(this.rig.weaponTip.x, this.rig.weaponTip.y, rnd(-40, 40), -rnd(20, 120), 0.35, 0xffc070, rnd(1.2, 2));
        }
        if (this.stateT >= WIND[this.move] * quick) this.loose(w);
        break;
      case 'strike':
        this.strike(dt, w);
        break;
      case 'recover':
        b.vx = approach(b.vx, 0, 30 * dt);
        if (this.stateT >= AFTER[this.move] * quick) { this.set('chase'); this.cd = rnd(0.35, 0.7) * quick; }
        break;
    }
    this.stride(dt, this.state === 'strike' && this.move === 'charge' ? 0.5 : 0.75);
  }

  /** Draws the next blow: by how far off the hero is and whether they are up on a ledge, never the same twice running. */
  private choose(w: World, adx: number, up: boolean) {
    let m = this.queue.shift();
    if (!m) {
      const opts: [Move, number][] = up ? [['hurl', 4], ['pound', 1], ['rake', adx < 4.2 ? 2 : 0]]
        : adx < 4.4 ? [['rake', 4], ['pound', 2], ['hurl', this.hot ? 1 : 0]]
          : adx < 9 ? [['pound', 3], ['charge', 2], ['hurl', this.hot ? 2 : 1], ['rake', adx < 6 ? 1 : 0]]
            : [['charge', 3], ['hurl', 2], ['pound', 1]];
      const live = opts.filter(o => o[1] > 0), fresh = live.filter(o => o[0] !== this.lastMove), from = fresh.length ? fresh : live;
      let roll = Math.random() * from.reduce((a, o) => a + o[1], 0);
      m = from[from.length - 1][0];
      for (const [name, wt] of from) { roll -= wt; if (roll <= 0) { m = name; break; } }
    }
    this.start(w, m);
  }

  /** Begins the warning for a blow. From here the thing is committed: where it faces now is where the blow goes. */
  start(w: World, m: Move) {
    const b = this.body, f = this.facing;
    this.move = this.lastMove = m;
    this.set('wind');
    if (m === 'rake') this.telegraph(w, b.x + f * 1.4, b.y - 3.3);
    else if (m === 'pound') this.telegraph(w, b.x, b.y - 4.1);
    else if (m === 'hurl') this.telegraph(w, b.x - f * 0.6, b.y - 3.6);
    else {
      this.telegraph(w, b.x + f * 1.6, b.y - 1.5);
      w.sfx.play('growl', 1, 0.5);
    }
  }

  /** The warning is over: the blow goes. */
  private loose(w: World) {
    const b = this.body, f = this.facing, A = w.level.arena!;
    this.set('strike');
    this.second = this.hot;
    if (this.move === 'rake') {
      b.vx = f * 9;
      w.sfx.play('swingHeavy', 1.1, 0.6);
    } else if (this.move === 'charge') {
      w.sfx.play('swingHeavy', 0.9, 0.45);
    } else if (this.move === 'hurl') {
      // cinders at where the hero stands now, and either side of it
      const pb = w.player.body, hx = b.x + f * 1.2, hy = b.y - 3.4, T = this.hot ? 0.86 : 0.98;
      const lead = Math.sign(pb.vx) || (Math.random() < 0.5 ? -1 : 1);
      const offs = this.hot ? [0, 3 * lead, -3 * lead, 6 * lead] : [0, 3 * lead];
      // on a ledge the cinders come down on the ledge; otherwise on the arena floor
      const ty = pb.onGround && pb.y < A.y - 1.5 ? pb.y : A.y;
      offs.forEach((o, i) => {
        const tx = clamp(pb.x + o + rnd(-0.3, 0.3), A.x0 + 0.8, A.x1 - 0.8), tt = T + i * 0.12;
        const row = Math.abs(tx - pb.x) < 2.5 ? ty : A.y;
        const s = w.scene;
        const img = s.add.image(hx * CELL, hy * CELL, 'orb').setDepth(DEPTH.emissive).setBlendMode(Phaser.BlendModes.ADD).setTint(0xffa050).setScale(1.05);
        const glow = s.add.image(hx * CELL, hy * CELL, 'glow').setDepth(DEPTH.glow).setBlendMode(Phaser.BlendModes.ADD).setTint(EMBER).setScale(1.1).setAlpha(0.8);
        const mark = s.add.image(tx * CELL, row * CELL, 'glow').setDepth(DEPTH.glow).setBlendMode(Phaser.BlendModes.ADD).setTint(0xff3a20).setScale(0.5, 0.16).setAlpha(0.3);
        this.globs.push({ x: hx, y: hy, vx: (tx - hx) / tt, vy: (row - hy - 0.5 * GLOB_G * tt * tt) / tt, tx, ty: row, t: 0, img, glow, mark });
      });
      w.fx.glow(hx * CELL, hy * CELL, 1.6, EMBER, 0.2, 1);
      w.sfx.play('cast', 0.9, 0.5);
    }
  }

  private strike(dt: number, w: World) {
    const b = this.body, f = this.facing, p = w.player, pb = p.body, fx = w.fx, A = w.level.arena!;
    const D = BOSS.dmg, mul = this.dmgMul;
    switch (this.move) {
      case 'rake':
        b.vx = approach(b.vx, 0, 36 * dt);
        if (this.stateT < 0.05) fx.slash((b.x + f * 1.4) * CELL, (b.y - 1.6) * CELL, f > 0 ? -0.1 : 0.1, 250, f < 0, false, true, 0xffa060, 0.24);
        if (this.stateT >= 0.05 && this.stateT <= 0.2 && !this.struck && this.strikeBox(w, 4.7, 4.4, 0.4, D.rake, 13)) this.struck = true;
        if (this.stateT >= 0.1 && this.stateT - dt < 0.1) {
          const px = (b.x + f * 3.4) * CELL, py = b.y * CELL;
          fx.dust(px, py, 10, f, 2, 0x6a6268);
          fx.sparks(px, py - 6, f, -0.8, 14, 0xffb060, 1);
          fx.shake(0.34);
          w.sfx.play('slam', 0.6, 0.9);
        }
        if (this.stateT >= ACT.rake) this.set('recover');
        break;
      case 'pound': {
        b.vx = 0;
        const send = (first: boolean) => {
          const px = b.x * CELL, py = b.y * CELL;
          fx.dust(px, py, 16, 0, 2.2, 0x6a6268);
          fx.debris(px, py - 4, first ? 12 : 7, 0x4a4448, 1.4);
          fx.ring(px, py - 10, first ? 260 : 190, 0xffa050, 0.3, 0.8);
          fx.light(px, py - 30, 520, 0xffa050, 1.2, 0.2);
          fx.shake(first ? 0.6 : 0.4);
          fx.kick(0, first ? 20 : 12);
          w.sfx.play('slam', first ? 1.1 : 0.8, first ? 0.6 : 0.75);
          // close by, the floor itself hits; further off, the wave does
          if (first && !p.dead && Math.abs(pb.x - b.x) < 3.1 && pb.y > b.y - 1.5 && pb.y < b.y + 0.5) p.damage(Math.round(D.pound * mul), b.x, w, 14, this);
          for (const d of [-1, 1]) {
            const s = w.scene, x = b.x + d * 1.5;
            const flame = s.add.image(x * CELL, py, 'glow').setOrigin(0.5, 0.82).setDepth(DEPTH.glow).setBlendMode(Phaser.BlendModes.ADD).setTint(EMBER).setScale(0.55, 1.5);
            const core = s.add.image(x * CELL, py, 'glow').setOrigin(0.5, 0.8).setDepth(DEPTH.emissive).setBlendMode(Phaser.BlendModes.ADD).setTint(0xfff0c0).setScale(0.26, 0.8);
            this.waves.push({ x, dir: d, hit: false, t: 0, flame, core });
          }
        };
        if (!this.struck && this.stateT >= 0.1) { this.struck = true; send(true); }
        if (this.second && this.stateT >= 0.52) { this.second = false; send(false); }
        if (this.stateT >= (this.hot ? ACT.pound + 0.42 : ACT.pound)) this.set('recover');
        break;
      }
      case 'charge': {
        b.vx = f * (this.hot ? 17.5 : 15);
        if (Math.random() < 0.8) fx.dust((b.x - f * 0.9) * CELL, b.y * CELL, 1, -f, 2, 0x6a6268);
        if (Math.random() < 0.6) fx.ember((b.x - f * rnd(0.4, 1.4)) * CELL, (b.y - rnd(0.3, 2.4)) * CELL, -f * rnd(60, 200), -rnd(10, 90), 0.4, EMBER, rnd(1.2, 2));
        // only what is in its road is run down: a hero up on a ledge is over its shoulder
        if (!this.struck && !p.dead && Math.abs(pb.x - b.x) < b.w / 2 + pb.w / 2 + 0.1 && pb.y > b.y - 2.7 && pb.y - pb.h < b.y) {
          if (p.damage(Math.round(D.charge * mul), b.x - f, w, 15, this)) this.struck = true;
        }
        const wall = b.wallDir === f || (f > 0 ? b.x >= A.x1 - b.w / 2 - 0.05 : b.x <= A.x0 + b.w / 2 + 0.05);
        if (wall) {
          // into the wall: it stands there shaking its head, wide open
          const px = (b.x + f * 1.1) * CELL, py = (b.y - 1.6) * CELL;
          this.stunDur = this.hot ? 1.35 : 1.7;
          this.set('stun');
          b.vx = -f * 3.5;
          fx.debris(px, py, 14, 0x4a4448, 1.6);
          fx.dust(px, b.y * CELL, 12, -f, 2, 0x6a6268);
          fx.sparks(px, py, -f, -0.6, 18, 0xffb060, 1.2);
          fx.ring(px, py, 200, 0xffd0a0, 0.3, 0.8);
          fx.shake(0.75);
          fx.kick(f * 16, 0);
          fx.number(b.x * CELL, (b.y - b.h - 0.5) * CELL, 'STAGGERED', '#ffd24a', 1.1);
          w.sfx.play('slam', 1.1, 0.5);
          w.sfx.play('clang', 0.9, 0.5);
        } else if (this.stateT >= ACT.charge) this.set('recover');
        break;
      }
      case 'hurl':
        b.vx = approach(b.vx, 0, 30 * dt);
        if (this.stateT >= ACT.hurl) this.set('recover');
        break;
    }
  }

  /** Waves run along the deck until they meet a wall; cinders fall, burst, and leave their fire. */
  private hazards(dt: number, w: World) {
    const p = w.player, pb = p.body, fx = w.fx, A = w.level.arena!, L = w.level, D = BOSS.dmg, mul = this.dmgMul;
    const speed = this.hot ? 13.5 : 11.5;
    for (let i = this.waves.length - 1; i >= 0; i--) {
      const v = this.waves[i];
      v.x += v.dir * speed * dt;
      v.t += dt;
      const px = v.x * CELL, py = A.y * CELL;
      if (Math.random() < 0.7) fx.ember(px + rnd(-8, 8), py - rnd(0, 50), -v.dir * rnd(20, 120), -rnd(60, 240), rnd(0.25, 0.5), Math.random() < 0.3 ? 0xffe8b0 : EMBER, rnd(1.2, 2.2));
      if (Math.random() < 0.3) fx.dust(px, py, 1, -v.dir, 1.2, 0x6a6268);
      // it runs along the floor: a hero in the air above it, or up on a ledge, is clear
      if (!v.hit && !p.dead && Math.abs(pb.x - v.x) < 0.7 && pb.y > A.y - 1.15 && pb.y < A.y + 0.5 && p.damage(Math.round(D.wave * mul), v.x - v.dir, w, 10, null)) v.hit = true;
      if (v.x < A.x0 + 0.3 || v.x > A.x1 - 0.3 || L.solid(Math.floor(v.x), Math.floor(A.y - 0.5))) {
        fx.sparks(px, py - 20, -v.dir, -1, 10, 0xffb060, 0.9);
        v.flame.destroy();
        v.core.destroy();
        this.waves.splice(i, 1);
      }
    }
    for (let i = this.globs.length - 1; i >= 0; i--) {
      const g = this.globs[i];
      g.t += dt;
      g.vy += GLOB_G * dt;
      g.x += g.vx * dt;
      g.y += g.vy * dt;
      if (Math.random() < 0.6) fx.ember(g.x * CELL, g.y * CELL, rnd(-30, 30), rnd(-30, 30), 0.3, EMBER, rnd(1, 1.8));
      if ((g.vy > 0 && g.y >= g.ty - 0.15) || g.t > 2.5) {
        const px = g.tx * CELL, py = g.ty * CELL;
        fx.ring(px, py - 10, 130, 0xffa050, 0.25, 0.9);
        fx.glow(px, py - 14, 2.2, EMBER, 0.22, 1);
        fx.light(px, py - 20, 420, 0xffa050, 1.1, 0.2);
        fx.sparks(px, py - 8, 0, -1, 12, 0xffb060, 1);
        fx.shake(0.18);
        w.sfx.play('explode', 0.55, 1.2);
        if (!p.dead && Math.abs(pb.x - g.tx) < 1.3 && pb.y > g.ty - 1.9 && pb.y < g.ty + 0.6) p.damage(Math.round(D.glob * mul), g.tx, w, 8, null);
        w.pools.spawn(g.tx, g.ty, 1.25, 'burn', this.hot ? 3.2 : 2.5, 1, Math.max(1, Math.round(D.pool * mul)));
        g.img.destroy();
        g.glow.destroy();
        g.mark.destroy();
        this.globs.splice(i, 1);
      }
    }
  }
}
