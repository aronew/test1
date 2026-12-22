// The keep's garrison. One shared brain shape (notice, close in, telegraph, strike, recover) with four bodies:
// the husk claws, the archer keeps its distance, the warden hides behind a shield, the moth spits from the air.

import { CORNERED_AT, KNACKS, LONGSHOT_AT, TAILWIND_SECS } from './perks';
import * as Phaser from 'phaser';
import { CELL, DEPTH, FIGHTER_LIGHT, LOADOUT, MARKS, META } from '../config';
import { Level, MobSpawn } from '../level/Level';
import { approach, clamp, clamp01, lerp, rnd, rndInt, TAU } from '../core/util';
import { Body, boxBlocked, makeBody, stepBody } from './body';
import { GRAV, DRAG } from './player';
import { ARCHER_SPEC, HUSK_SPEC, PartSnap, Pose, Rig, RigSpec, WARDEN_SPEC, blendPose, copyPose } from '../render/rig';
import * as poses from './poses';
import { rimGlow } from '../render/rimglow';
import { FOE_ART, FoeSprite, foeArtOn, hasFoeArt } from '../render/foeart';
import { EFFECT, EFFECTS, Effect } from './gear';
import type { Hit, HitResult, World } from './world';

/** How far apart (cells) the hero's floor and a mob's may be for both to count as on one level. */
/** How much harder a foe that is open to harm (exposedT) is hit. */
const EXPOSED = 1.25;

export const LEVEL_STEP = 1.1;

export abstract class Enemy {
  body: Body;
  kind: string;
  hp = 1;
  maxHp = 1;
  facing = 1;
  dead = false;
  awake = false;
  elite: boolean;
  /** One to a level, with its life in a bar across the screen instead of over its head. */
  boss = false;
  tier: number;
  dmgMul: number;
  state = 'patrol';
  stateT = 0;
  cd = 0;
  aware = false;
  protected turnT = 0;
  protected lostT = 0;
  /** The height (cells, at the feet) of the floor the mob last stood on. */
  protected floorY: number | null = null;
  protected hurtDur = 0.2;
  protected stunDur = 1.5;
  protected kbRes = 1;
  protected shardsDrop = 5;
  flying = false;
  protected prevX = 0;
  protected prevY = 0;
  protected animT = Math.random() * 10;
  protected phase = Math.random() * 6;
  protected struck = false;
  private hpBg: Phaser.GameObjects.Image | null = null;
  private hpFill: Phaser.GameObjects.Image | null = null;
  protected hpShow = 0;
  protected built = false;
  /** Lasting effects: seconds left, stacks and strength of each. */
  private ailT: Record<Effect, number> = { bleed: 0, poison: 0, burn: 0 };
  private ailN: Record<Effect, number> = { bleed: 0, poison: 0, burn: 0 };
  private ailP: Record<Effect, number> = { bleed: 1, poison: 1, burn: 1 };
  private ailTick = 0;

  constructor(spawn: MobSpawn, w: number, h: number, baseHp: number) {
    this.kind = spawn.kind;
    this.elite = spawn.elite;
    this.tier = spawn.tier;
    this.body = makeBody(spawn.x + 0.5, spawn.y + 1, w, h);
    this.prevX = this.body.x;
    this.prevY = this.body.y;
    this.maxHp = this.hp = Math.round(baseHp * (1 + 0.16 * (spawn.tier - 1)) * (spawn.elite ? 2.2 : 1));
    this.dmgMul = (1 + 0.12 * (spawn.tier - 1)) * (spawn.elite ? 1.35 : 1);
    this.facing = Math.random() < 0.5 ? -1 : 1;
  }

  protected abstract think(dt: number, w: World): void;
  protected abstract build(scene: Phaser.Scene): void;
  protected abstract draw(dt: number, x: number, y: number, w: World): void;
  protected abstract parts(): PartSnap[];
  protected abstract flash(): void;
  protected abstract dispose(): void;
  protected abstract show(v: boolean): void;
  protected blocks(_hit: Hit): boolean { return false; }
  /** Held in the sigil's rift (seconds): it hangs where the cut caught it until the rift bursts. */
  pinT = 0;
  /** Open to harm (seconds): a Ward Lantern's light or a Jaw Snare. Blows do EXPOSED times their damage. */
  exposedT = 0;
  /** A stun longer than its own (a Clapper's), in seconds; 0 for its own. */
  private stunFor = 0;
  protected onBlock(_hit: Hit, _w: World) {}

  protected set(state: string) {
    this.state = state;
    this.stateT = 0;
    this.struck = false;
  }

  wake(w: World) {
    if (this.awake) return;
    this.awake = true;
    if (!this.built) {
      this.build(w.scene);
      this.built = true;
      this.hpBg = w.scene.add.image(0, 0, 'white').setDepth(DEPTH.numbers - 1).setTint(0x0a0608).setVisible(false).setOrigin(0, 0.5);
      this.hpFill = w.scene.add.image(0, 0, 'white').setDepth(DEPTH.numbers - 0.9).setTint(this.elite ? 0xffb054 : 0xd8303a).setVisible(false).setOrigin(0, 0.5);
    }
    this.show(true);
  }

  sleep() {
    if (!this.awake) return;
    this.awake = false;
    this.show(false);
    this.hpBg?.setVisible(false);
    this.hpFill?.setVisible(false);
  }

  // ---- senses and legs -------------------------------------------------------------------------------------------------

  /**
   * Whether the hero is on this mob's own level: off the ladders, not pulling up onto a ledge, and last standing on the
   * floor the mob stands on (within `LEVEL_STEP`, so a step or a crate still counts). A mob on one deck does not know of
   * the hero on another, or on the ladder between them: it neither notices, nor strikes, nor keeps after the hero there.
   * Fliers go by sight alone.
   */
  protected onLevel(w: World): boolean {
    if (this.flying) return true;
    const p = w.player;
    if (p.state === 'ladder' || p.state === 'mantle') return false;
    return Math.abs((p.groundY ?? p.body.y) - (this.floorY ?? this.body.y)) <= LEVEL_STEP;
  }

  protected sees(w: World, ahead = 12, behind = 5, tall = 4.5): boolean {
    const p = w.player;
    if (p.dead || !this.onLevel(w)) return false;
    const b = this.body, dx = p.body.x - b.x, dy = p.body.y - b.y;
    if (Math.abs(dy) > tall) return false;
    const lim = Math.sign(dx) === this.facing || this.aware ? ahead : behind;
    if (Math.abs(dx) > lim) return false;
    return w.level.lineOfSight(b.x, b.y - b.h * 0.75, p.body.x, p.body.y - 0.9);
  }

  /** Ground ahead and nothing in the way: walkers never leave their platform. */
  protected canWalk(w: World, dir: number): boolean {
    const b = this.body, L = w.level;
    const ax = Math.floor(b.x + dir * (b.w / 2 + 0.3)), fy = Math.floor(b.y - 0.5);
    if (L.solid(ax, fy) || L.solid(ax, Math.floor(b.y - b.h + 0.1))) return false;
    const gy = Math.floor(b.y + 0.1);
    return L.solid(ax, gy) || L.oneWayTop(ax, gy);
  }

  protected face(dir: number, dt: number, delay = 0.28) {
    if (!dir || dir === this.facing) { this.turnT = 0; return; }
    this.turnT += dt;
    if (this.turnT >= delay) { this.facing = dir; this.turnT = 0; }
  }

  protected notice(w: World) {
    this.aware = true;
    this.set('alert');
    const b = this.body;
    w.fx.impact(b.x * CELL, (b.y - b.h - 0.5) * CELL, 0, 0.6, 0xffe08a);
    w.sfx.play(this.kind === 'moth' ? 'alert' : 'growl', 0.8, this.kind === 'warden' ? 0.7 : 1);
  }

  protected telegraph(w: World, x: number, y: number) {
    w.fx.impact(x * CELL, y * CELL, 0.4, 0.95, 0xff5a40);
    w.fx.light(x * CELL, y * CELL, 220, 0xff4a30, 0.8, 0.3);
    w.sfx.play('telegraph', 0.8, this.kind === 'warden' ? 0.7 : 1);
  }

  /** Did a box in front of the mob (cells) catch the hero? */
  protected strikeBox(w: World, reach: number, up: number, down: number, dmg: number, knock = 8): boolean {
    const p = w.player, b = this.body, pb = p.body;
    const x0 = this.facing > 0 ? b.x - 0.2 : b.x - reach, x1 = this.facing > 0 ? b.x + reach : b.x + 0.2;
    if (pb.x + pb.w / 2 < x0 || pb.x - pb.w / 2 > x1 || pb.y < b.y - up || pb.y - pb.h > b.y + down) return false;
    return p.damage(Math.round(dmg * this.dmgMul), b.x, w, knock, this);
  }

  // ---- being hit ---------------------------------------------------------------------------------------------------------

  /** The hero's shield turned this mob's blow aside: it reels, open to a counter. */
  parried(w: World) {
    if (this.dead) return;
    const b = this.body;
    b.vx = -this.facing * (this.flying ? 9 : 5) * this.kbRes;
    this.cd = Math.max(this.cd, 1);
    this.set('stun');
    w.fx.impact(b.x * CELL, (b.y - b.h - 0.4) * CELL, 0, 0.8, 0xffe08a);
  }

  /** Stunned for `secs` (a Clapper's flash): it reels where it stands. Bosses shrug it off. */
  stun(secs: number, w: World) {
    if (this.dead || this.boss) return;
    this.stunFor = secs;
    this.set('stun');
    const b = this.body;
    w.fx.impact(b.x * CELL, (b.y - b.h - 0.4) * CELL, 0, 0.6, 0xffe08a);
  }

  /** Is this lasting effect on the mob right now? */
  has(kind: Effect): boolean { return this.ailT[kind] > 0; }
  stacks(kind: Effect): number { return this.ailT[kind] > 0 ? this.ailN[kind] : 0; }

  /** Leaves a lasting effect on the mob. Bleed builds up to its stack limit; the others are topped up. */
  afflict(kind: Effect, w: World, power = 1) {
    if (this.dead) return;
    const E = EFFECT[kind], fresh = this.ailT[kind] <= 0;
    this.ailT[kind] = E.secs * (w.player.has('fuse') ? KNACKS.fuse.n : 1);
    this.ailN[kind] = fresh ? 1 : Math.min(E.stacks, this.ailN[kind] + 1);
    this.ailP[kind] = fresh ? power : Math.max(this.ailP[kind], power);
    this.aware = true;
    if (fresh) {
      const b = this.body;
      w.fx.number(b.x * CELL, (b.y - b.h - 0.75) * CELL, kind, E.css, 0.8);
      w.fx.glow(b.x * CELL, (b.y - b.h * 0.5) * CELL, 0.9, E.color, 0.25, 0.6);
    }
  }

  /** Lasting effects wear the mob down twice a second, guard or no guard. */
  private ail(dt: number, w: World) {
    const b = this.body, fx = w.fx;
    this.ailTick -= dt;
    const tick = this.ailTick <= 0;
    if (tick) this.ailTick = 0.5;
    for (const k of EFFECTS) {
      if (this.ailT[k] <= 0) continue;
      this.ailT[k] -= dt;
      const E = EFFECT[k], px = (b.x + rnd(-b.w, b.w) * 0.5) * CELL, py = (b.y - b.h * rnd(0.15, 0.9)) * CELL;
      if (k === 'burn') { if (Math.random() < dt * 30) fx.ember(px, py, rnd(-20, 20), -rnd(70, 190), rnd(0.3, 0.55), Math.random() < 0.3 ? 0xffe0a0 : E.color, rnd(1.2, 2)); }
      else if (k === 'poison') { if (Math.random() < dt * 12) fx.ember(px, py, rnd(-10, 10), -rnd(20, 60), rnd(0.5, 0.9), E.color, rnd(1, 1.6)); }
      else if (Math.random() < dt * 5 * this.ailN[k]) fx.bleed(px, py, 1, 70);
      if (tick) {
        const dmg = Math.max(1, Math.round(E.dps * 0.5 * this.ailN[k] * this.ailP[k]));
        this.hp -= dmg;
        this.hpShow = 3;
        fx.number(b.x * CELL + rnd(-18, 18), (b.y - b.h - 0.3) * CELL, String(dmg), E.css, 0.78);
        if (k === 'burn') fx.light(b.x * CELL, (b.y - b.h * 0.5) * CELL, 200, E.color, 0.6, 0.2);
        if (this.hp <= 0) {
          this.die({ dmg, dirX: -this.facing * 0.4, dirY: -0.4, knock: 3, breach: 0, kind: 'blast', x: b.x, y: b.y - b.h / 2 }, w);
          return;
        }
      }
      if (this.ailT[k] <= 0) this.ailN[k] = 0;
    }
  }

  hurt(hit: Hit, w: World): HitResult {
    if (this.dead) return 'miss';
    const b = this.body, fx = w.fx;
    const px = hit.x * CELL, py = hit.y * CELL;
    if (!this.aware) { this.aware = true; this.facing = hit.dirX > 0 ? -1 : 1; }
    if (this.blocks(hit)) {
      this.onBlock(hit, w);
      return 'blocked';
    }
    const stunned = this.state === 'stun';
    // knacks: the first blow on an unhurt foe, and any blow from a hero with their back to the wall
    const p = w.player;
    const ailing = this.ailT.bleed > 0 || this.ailT.poison > 0 || this.ailT.burn > 0;
    const far = hit.kind !== 'sword' && hit.kind !== 'slam' && Math.hypot(b.x - p.body.x, b.y - p.body.y) > LONGSHOT_AT;
    const knack = (this.hp >= this.maxHp && p.has('first') ? KNACKS.first.n : 1) * (p.hp < p.maxHp * CORNERED_AT && p.has('cornered') ? KNACKS.cornered.n : 1)
      * (hit.kind === 'sword' && ailing && p.has('wounds') ? KNACKS.wounds.n : 1) * (far && p.has('longshot') ? KNACKS.longshot.n : 1);
    const dmg = Math.max(1, Math.round(hit.dmg * (stunned ? 1.5 : 1) * knack * (this.exposedT > 0 ? EXPOSED : 1)));
    this.hp -= dmg;
    this.hpShow = 3;
    this.flash();
    fx.blood(px, py, hit.dirX, hit.dirY - 0.12, hit.heavy ? 1.6 : 1, hit.kind === 'blast' ? 1.4 : 0.55);
    fx.number(px, (b.y - b.h - 0.3) * CELL, String(dmg), hit.crit ? '#e0b8ff' : stunned ? '#ffd24a' : hit.heavy ? '#ffb86a' : '#ffffff', hit.crit ? 1.4 : hit.heavy || stunned ? 1.25 : 1);
    w.sfx.play(hit.heavy ? 'hitHeavy' : 'hit', 1, this.kind === 'moth' ? 1.5 : this.kind === 'warden' ? 0.8 : 1);
    w.sfx.play('squelch', 0.8);
    if (this.hp <= 0) {
      this.die(hit, w);
      return 'dead';
    }
    b.vx = hit.dirX * hit.knock * this.kbRes;
    if (hit.dirY < -0.3 || this.flying) b.vy = Math.min(b.vy, hit.dirY * hit.knock * 0.9 * this.kbRes - (this.flying ? 0 : 3));
    if (!stunned && this.staggers(hit)) this.set('hurt');
    return 'hit';
  }

  /** Light blows do not interrupt a mob that is already committed to a swing. */
  protected staggers(hit: Hit): boolean {
    return hit.heavy || (this.state !== 'wind' && this.state !== 'strike');
  }

  protected die(hit: Hit, w: World) {
    const b = this.body, fx = w.fx;
    this.dead = true;
    const px = b.x * CELL, py = (b.y - b.h / 2) * CELL;
    fx.blood(px, py, hit.dirX, hit.dirY - 0.3, 2.6, 0.9);
    fx.blood(px, py, -hit.dirX * 0.3, -1, 1.4, 1.3);
    fx.gib(this.parts(), hit.dirX * hit.knock * 34, -260 + hit.dirY * 200);
    fx.dust(px, py, 4, hit.dirX, 1.2, 0x6a3038);
    fx.light(px, py, 420, 0xffe0d0, 1.1, 0.2);
    fx.ring(px, py, 120, 0xff8a70, 0.25, 0.6);
    w.sfx.play('kill', 1, this.kind === 'moth' ? 1.4 : 1);
    w.pickups.dropShards(b.x, b.y - b.h / 2, Math.round(this.shardsDrop * rnd(0.8, 1.25) * (this.elite ? 3 : 1) * (w.player.has('magpie') ? KNACKS.magpie.n : 1)), hit.dirX);
    if (this.elite && Math.random() < LOADOUT.eliteGearChance) w.pickups.dropLoot(b.x, b.y, 1);
    if (this.elite) w.pickups.dropSlivers(b.x, b.y, MARKS.eliteSlivers);
    // kindling for the fire: now and then from anyone, always from an elite
    if (META.enabled) {
      const n = this.elite ? META.eliteDrop : Math.random() < META.dropChance ? 1 : 0;
      if (n) w.pickups.dropKindling(b.x, b.y, n);
    }
    if (this.ailT.burn > 0 && w.player.has('wildfire')) w.pools.spawn(b.x, b.y, 1.7, 'burn', KNACKS.wildfire.n, Math.max(1, this.ailP.burn));
    if (w.player.has('tailwind')) w.player.hasteT = TAILWIND_SECS;
    w.kills++;
    w.streak++;
    if (w.streak > w.bestStreak) w.bestStreak = w.streak;
    this.dispose();
    this.hpBg?.destroy();
    this.hpFill?.destroy();
  }

  // ---- frame ---------------------------------------------------------------------------------------------------------------

  update(dt: number, w: World) {
    const b = this.body;
    this.prevX = b.x;
    this.prevY = b.y;
    this.stateT += dt;
    this.cd -= dt;
    this.hpShow -= dt;
    this.exposedT -= dt;
    if (this.ailT.bleed > 0 || this.ailT.poison > 0 || this.ailT.burn > 0) {
      this.ail(dt, w);
      if (this.dead) return;
    }
    if (this.pinT > 0) {
      // held in the rift: no thought, no fall, until it lets go
      this.pinT -= dt;
      b.vx = 0; b.vy = 0;
      return;
    }
    if (this.state === 'hurt') {
      b.vx = approach(b.vx, 0, (this.flying ? 14 : 34) * dt);
      if (this.flying) b.vy = approach(b.vy, 0, 14 * dt);
      if (this.stateT >= this.hurtDur) this.set('chase');
    } else if (this.state === 'stun') {
      b.vx = approach(b.vx, 0, 30 * dt);
      if (Math.random() < 0.2) w.fx.ember(b.x * CELL + rnd(-16, 16), (b.y - b.h - 0.2) * CELL, 0, -40, 0.5, 0xffe08a, 1.2);
      if (this.stateT >= Math.max(this.stunDur, this.stunFor)) { this.stunFor = 0; this.set('chase'); }
    } else this.think(dt, w);
    if (!this.flying) b.vy += (GRAV - DRAG * b.vy) * dt;
    stepBody(w.level, b, dt);
    if (b.onGround || this.floorY === null) this.floorY = b.y;
  }

  render(dt: number, alpha: number, w: World) {
    const b = this.body;
    this.animT += dt;
    const x = lerp(this.prevX, b.x, alpha) * CELL, y = lerp(this.prevY, b.y, alpha) * CELL;
    this.draw(dt, x, y, w);
    // a soft light on its body, so it reads in the dark (FIGHTER_LIGHT), as big as it is
    const FL = FIGHTER_LIGHT;
    if (FL.on) w.lighting.add(x, y - b.h * CELL * 0.5, FL.foe.r * Math.max(1, b.h / 1.9), FL.color, FL.foe.i);
    const show = !this.boss && this.hpShow > 0 && this.hp < this.maxHp;
    if (this.hpBg && this.hpFill) {
      this.hpBg.setVisible(show);
      this.hpFill.setVisible(show);
      if (show) {
        const wpx = this.elite ? 64 : 46, by = y - b.h * CELL - 16;
        this.hpBg.setPosition(x - wpx / 2 - 1.5, by).setDisplaySize(wpx + 3, 7).setAlpha(clamp01(this.hpShow));
        this.hpFill.setPosition(x - wpx / 2, by).setDisplaySize(wpx * clamp01(this.hp / this.maxHp), 4).setAlpha(clamp01(this.hpShow));
      }
    }
  }

  destroy() {
    if (this.built && !this.dead) this.dispose();
    this.hpBg?.destroy();
    this.hpFill?.destroy();
  }
}

// ---- puppets on the shared skeleton ------------------------------------------------------------------------------------

/** Which drawn frames a foe shows: a sheet, how far in (s), looping or held, over its frames first..last (0: all). */
export interface ArtPick { anim: string; t: number; loop?: boolean; first?: number; last?: number }

export abstract class RigEnemy extends Enemy {
  rig!: Rig;
  protected abstract spec: RigSpec;
  protected abstract pose(): Pose;
  protected poseRate = 22;
  /** Its drawn frames (render/foeart.ts), when it has them: G swaps them with the puppet. */
  protected art: FoeSprite | null = null;
  private drawnLast: boolean | null = null;
  /** World px walked the way it faces (backward counts down), for the drawn walk. */
  protected walked = 0;
  /** The rest of a sheet still playing after its state ended (the block's settle, the Moth's recoil). */
  protected tail: ArtPick | null = null;
  private artState = '';

  protected build(scene: Phaser.Scene) {
    const spec = this.elite ? { ...this.spec, scale: this.spec.scale * 1.14 } : this.spec;
    const depth = DEPTH.enemies + Math.random() * 0.8;
    this.rig = new Rig(scene, spec, depth);
    if (this.elite) this.rig.setTintNow(0xffc8a0);
    if (hasFoeArt(this.kind)) this.art = new FoeSprite(scene, this.kind, depth, this.elite);
  }
  protected get drawn() { return !!this.art && foeArtOn(); }
  /** The drawn frames for the moment; the shared states here, the rest in each foe. */
  protected artPick(): ArtPick {
    const st = this.state, t = this.stateT;
    if (st === 'hurt') return { anim: 'hurt', t, first: 1, last: 4 };
    if (st === 'stun') return { anim: 'hurt', t, loop: true, first: 5, last: 8 };
    if (st === 'alert') return { anim: 'alert', t };
    return { anim: 'idle', t: this.animT, loop: true };
  }
  /** Called when its state changes while drawn: where a foe starts a tail. */
  protected artStateChanged(_from: string, _to: string) {}
  private drawArt(dt: number, x: number, y: number) {
    const art = this.art!;
    if (this.state !== this.artState) { this.tail = null; this.artStateChanged(this.artState, this.state); this.artState = this.state; }
    this.walked += this.body.vx * this.facing * dt * CELL;
    let pick: ArtPick | null = null;
    if (this.tail) {
      this.tail.t += dt;
      if (this.tail.t < art.length(this.tail.anim, this.tail.first, this.tail.last)) pick = this.tail;
      else this.tail = null;
    }
    if (!pick) {
      const moving = Math.abs(this.body.vx) > FOE_ART.walkAbove && this.body.onGround;
      const st = this.state;
      if (moving && (st === 'patrol' || st === 'chase')) {
        const run = st === 'chase' && art.has('chase');
        art.stride(run ? 'chase' : 'walk', this.walked, run ? FOE_ART.chaseCyclePx : FOE_ART.walkCyclePx[this.kind] ?? 90, x, y, this.facing);
        art.update(dt);
        return;
      }
      pick = this.artPick();
    }
    art.show(pick.anim, pick.t, x, y, this.facing, !!pick.loop, pick.first ?? 1, pick.last ?? 0);
    art.update(dt);
  }
  protected draw(dt: number, x: number, y: number, _w: World) {
    const drawn = this.drawn;
    if (drawn !== this.drawnLast) {
      this.drawnLast = drawn;
      this.rig.visible = !drawn;
      this.rig.apply(x, y, this.facing, 0);
      this.art?.setVisible(drawn);
    }
    if (drawn) { this.drawArt(dt, x, y); return; }
    const target = this.pose();
    if (this.state === 'strike') copyPose(this.rig.pose, target);
    else blendPose(this.rig.pose, target, 1 - Math.exp(-this.poseRate * dt));
    this.rig.apply(x, y, this.facing, dt);
  }
  protected parts() { return this.drawn ? this.art!.pieces(this.body.x * CELL, this.body.y * CELL, this.facing) : this.rig.snapshot(); }
  protected flash() { this.rig.flash(0.08); this.art?.flash(0.08); }
  protected dispose() { this.rig.destroy(); this.art?.destroy(); }
  protected show(v: boolean) {
    const drawn = this.drawn;
    this.rig.visible = v && !drawn;
    this.rig.apply(this.body.x * CELL, this.body.y * CELL, this.facing, 0);
    this.art?.setVisible(v && drawn);
    this.drawnLast = v ? drawn : null;
  }
  protected stride(dt: number, k = 1) {
    this.phase += Math.abs(this.body.vx) * dt * 2.3 * k;
  }
}

class Husk extends RigEnemy {
  protected spec = HUSK_SPEC;
  protected shardsDrop = 5;
  constructor(s: MobSpawn) { super(s, 0.72, 1.6, 88); }

  protected think(dt: number, w: World) {
    const b = this.body, p = w.player, dx = p.body.x - b.x, dy = p.body.y - b.y, adx = Math.abs(dx);
    switch (this.state) {
      case 'patrol':
        if (this.canWalk(w, this.facing)) b.vx = approach(b.vx, this.facing * 2.1, 20 * dt);
        else { b.vx = 0; this.turnT += dt; if (this.turnT > 0.6) { this.facing = -this.facing; this.turnT = 0; } }
        if (this.sees(w, 11, 5)) this.notice(w);
        break;
      case 'alert':
        b.vx = approach(b.vx, 0, 40 * dt);
        this.facing = Math.sign(dx) || this.facing;
        if (this.stateT > 0.34) this.set('chase');
        break;
      case 'chase': {
        const dir = Math.sign(dx) || this.facing;
        this.face(dir, dt);
        if (adx < 2.05 && Math.abs(dy) < 1.7 && this.cd <= 0 && this.facing === dir && !p.dead && this.onLevel(w)) {
          this.set('wind');
          this.telegraph(w, b.x + this.facing * 0.5, b.y - 1.7);
          break;
        }
        const want = adx > 1.5 && this.facing === dir && this.canWalk(w, dir) ? dir * 5.7 : 0;
        b.vx = approach(b.vx, want, 34 * dt);
        if (adx > 22 || Math.abs(dy) > 8 || p.dead || !this.onLevel(w)) { this.lostT += dt; if (this.lostT > 2.5) { this.aware = false; this.set('patrol'); } } else this.lostT = 0;
        break;
      }
      case 'wind':
        b.vx = approach(b.vx, 0, 40 * dt);
        if (this.stateT >= 0.44) { this.set('strike'); b.vx = this.facing * 12; w.sfx.play('swing', 0.8, 0.7); }
        break;
      case 'strike':
        b.vx = approach(b.vx, 0, 50 * dt);
        if (!this.struck && this.strikeBox(w, 2.25, 2, 0.3, 12)) this.struck = true;
        if (this.stateT < 0.05) w.fx.slash((b.x + this.facing * 0.5) * CELL, (b.y - 1) * CELL, this.facing > 0 ? 0.2 : -0.2, 100, this.facing < 0, false, false, 0xff9a80, 0.14);
        if (this.stateT >= 0.17) this.set('recover');
        break;
      case 'recover':
        b.vx = approach(b.vx, 0, 40 * dt);
        if (this.stateT >= 0.52) { this.set('chase'); this.cd = 0.5; }
        break;
    }
    this.stride(dt);
  }

  protected pose() {
    const dur = this.state === 'wind' ? 0.44 : this.state === 'strike' ? 0.17 : this.state === 'recover' ? 0.52 : this.hurtDur;
    return poses.huskPose(this.state, this.phase, clamp01(Math.abs(this.body.vx) / 3), this.animT, clamp01(this.stateT / dur));
  }

  // the claw lunge (HK6): frames 1-5 the wind-up, 6-8 the lunge, 9-12 the recovery, each as long as the state
  protected artPick(): ArtPick {
    const t = this.stateT;
    if (this.state === 'wind') return { anim: 'lunge', t, first: 1, last: 5 };
    if (this.state === 'strike') return { anim: 'lunge', t, first: 6, last: 8 };
    if (this.state === 'recover') return { anim: 'lunge', t, first: 9, last: 12 };
    return super.artPick();
  }
}

class Archer extends RigEnemy {
  protected spec = ARCHER_SPEC;
  protected shardsDrop = 5;
  private aimX = 1;
  private aimY = 0;
  private laser: Phaser.GameObjects.Image | null = null;
  /** The drawn shot it is in (level, up or down), chosen when its aim locks. */
  private shotAnim = 'shot';
  constructor(s: MobSpawn) { super(s, 0.62, 1.65, 62); }

  // the shot (AR5 to AR7): frames 1-8 the draw to the release, 9-12 the recovery
  protected artPick(): ArtPick {
    const t = this.stateT;
    if (this.state === 'wind') {
      const la = Math.atan2(this.aimY, this.aimX * this.facing);
      this.shotAnim = la < -FOE_ART.aimSteep ? 'shot_up' : la > FOE_ART.aimSteep ? 'shot_down' : 'shot';
      return { anim: this.shotAnim, t, first: 1, last: 8 };
    }
    if (this.state === 'recover') return { anim: this.shotAnim, t, first: 9, last: 12 };
    return super.artPick();
  }

  protected build(scene: Phaser.Scene) {
    super.build(scene);
    this.laser = scene.add.image(0, 0, 'white').setOrigin(0, 0.5).setDepth(DEPTH.emissive).setBlendMode(Phaser.BlendModes.ADD).setTint(0xff3a2a).setVisible(false);
  }
  protected dispose() { super.dispose(); this.laser?.destroy(); }
  protected show(v: boolean) { super.show(v); if (!v) this.laser?.setVisible(false); }

  protected think(dt: number, w: World) {
    const b = this.body, p = w.player, dx = p.body.x - b.x, dy = p.body.y - 0.9 - (b.y - 1.25), adx = Math.abs(dx);
    const dir = Math.sign(dx) || this.facing;
    switch (this.state) {
      case 'patrol':
        b.vx = approach(b.vx, 0, 30 * dt);
        if (Math.sin(this.animT * 0.4) > 0.97) this.facing = -this.facing;
        if (this.sees(w, 14, 6, 7)) this.notice(w);
        break;
      case 'alert':
        this.facing = dir;
        if (this.stateT > 0.3) this.set('chase');
        break;
      case 'chase': {
        this.face(dir, dt, 0.2);
        const los = !p.dead && w.level.lineOfSight(b.x, b.y - 1.25, p.body.x, p.body.y - 0.9);
        let want = 0;
        if (adx < 4.2 && this.canWalk(w, -dir)) want = -dir * 4.4; // back off
        else if ((!los || adx > 13) && adx > 2 && this.canWalk(w, dir)) want = dir * 3.6;
        b.vx = approach(b.vx, want, 30 * dt);
        if (los && adx < 15 && Math.abs(dy) < 8 && this.cd <= 0 && this.facing === dir && Math.abs(want) < 0.1 && this.onLevel(w)) {
          this.set('wind');
          w.sfx.play('draw', 1.4, 0.8);
        }
        if (adx > 26 || p.dead || !this.onLevel(w)) { this.lostT += dt; if (this.lostT > 3) { this.aware = false; this.set('patrol'); } } else this.lostT = 0;
        break;
      }
      case 'wind': {
        b.vx = approach(b.vx, 0, 40 * dt);
        // tracks the hero, then commits for the last stretch so a late dodge works
        if (this.stateT < 0.58) {
          const l = Math.hypot(dx, dy) || 1;
          this.aimX = dx / l; this.aimY = dy / l;
          this.facing = dir;
        } else if (this.stateT - dt < 0.58) this.telegraph(w, b.x + this.aimX * 0.9, b.y - 1.25 + this.aimY * 0.9);
        if (this.stateT >= 0.84) {
          w.shots.spawn('earrow', b.x + this.aimX * 0.9, b.y - 1.25 + this.aimY * 0.9, this.aimX * 27, this.aimY * 27, Math.round(10 * this.dmgMul));
          w.sfx.play('bow', 0.8, 0.8);
          this.set('recover');
        }
        break;
      }
      case 'recover':
        if (this.stateT >= 0.45) { this.set('chase'); this.cd = 1.5; }
        break;
    }
    this.stride(dt);
  }

  protected pose() {
    return poses.archerPose(this.state, this.phase, clamp01(Math.abs(this.body.vx) / 3), this.animT, clamp01(this.stateT / this.hurtDur));
  }

  protected draw(dt: number, x: number, y: number, w: World) {
    const rig = this.rig, aiming = this.state === 'wind';
    if (this.drawn) { super.draw(dt, x, y, w); this.drawLaser(aiming, w); return; }
    rig.ikB = rig.ikF = null;
    rig.offhandAbs = null;
    if (aiming || this.state === 'recover') {
      const la = Math.atan2(this.aimY, this.aimX * this.facing);
      const ux = Math.cos(la), uy = Math.sin(la);
      const shx = (rig.shoulder.x - x) * this.facing / rig.spec.scale, shy = (rig.shoulder.y - y) / rig.spec.scale;
      const pull = aiming ? clamp01(this.stateT / 0.5) : 0;
      rig.ikB = { x: shx + ux * 27, y: shy + uy * 27 };
      rig.ikF = { x: shx + ux * (20 - pull * 14), y: shy + uy * (20 - pull * 14) };
      rig.offhandAbs = la;
    }
    super.draw(dt, x, y, w);
    this.drawLaser(aiming, w);
  }

  private drawLaser(aiming: boolean, w: World) {
    const laser = this.laser!;
    if (aiming) {
      const ox = (this.body.x + this.aimX * 0.9) * CELL, oy = (this.body.y - 1.25 + this.aimY * 0.9) * CELL;
      const len = w.level.raycast(this.body.x, this.body.y - 1.25, this.aimX, this.aimY, 18) * CELL;
      const locked = this.stateT >= 0.58;
      laser.setVisible(true).setPosition(ox, oy).setRotation(Math.atan2(this.aimY, this.aimX))
        .setDisplaySize(len, locked ? 3.5 : 1.5).setAlpha(locked ? 0.85 : 0.25 + 0.2 * Math.sin(this.animT * 30));
    } else laser.setVisible(false);
  }
}

class Warden extends RigEnemy {
  protected spec = WARDEN_SPEC;
  protected shardsDrop = 11;
  protected kbRes = 0.4;
  private guard = 0;
  /** Its guard was just broken: the stun opens with the drawn break (WD8). */
  private broke = false;
  constructor(s: MobSpawn) { super(s, 0.95, 1.95, 185); this.hurtDur = 0.16; this.stunDur = 1.7; }

  // the slam (WD6): frames 1-7 the wind-up, 8-10 the blow, 11-16 the recovery; the block (WD5) takes the blow in
  // frames 1-4 and settles in 5-8 after it
  protected artPick(): ArtPick {
    const t = this.stateT, art = this.art!;
    if (this.state === 'wind') return { anim: 'slam', t, first: 1, last: 7 };
    if (this.state === 'strike') return { anim: 'slam', t, first: 8, last: 10 };
    if (this.state === 'recover') return { anim: 'slam', t, first: 11, last: 16 };
    if (this.state === 'block') return { anim: 'block', t, first: 1, last: 4 };
    if (this.state === 'stun' && this.broke && t < art.length('break')) return { anim: 'break', t };
    return super.artPick();
  }
  protected artStateChanged(from: string, to: string) {
    if (from === 'block' && to !== 'stun') this.tail = { anim: 'block', t: 0, first: 5, last: 8 };
    if (to !== 'stun') this.broke = false;
  }

  protected blocks(hit: Hit) {
    if (hit.kind === 'slam' || hit.kind === 'rift') return false;
    if (hit.dirX * this.facing >= 0) return false; // from behind
    return this.state === 'patrol' || this.state === 'alert' || this.state === 'chase' || this.state === 'block';
  }

  protected onBlock(hit: Hit, w: World) {
    const b = this.body, fx = w.fx;
    const px = (b.x + this.facing * 0.7) * CELL, py = clamp(hit.y, b.y - 1.9, b.y - 0.3) * CELL;
    this.guard += hit.breach;
    fx.sparks(px, py, -hit.dirX, -0.5, 14, 0xffe0b0);
    fx.impact(px, py, rnd(0, TAU), 0.9, 0xfff2d0);
    fx.light(px, py, 240, 0xffe0b0, 0.9, 0.12);
    b.vx = hit.dirX * 2.4;
    if (this.guard >= 3) {
      // guard broken: the shield arm is thrown wide and it stands open
      this.guard = 0;
      this.set('stun');
      this.broke = true;
      fx.ring(px, py, 150, 0xffe08a, 0.3, 0.9);
      fx.sparks(px, py, -hit.dirX, -1, 20, 0xffd060, 1.2);
      fx.shake(0.3);
      fx.number(px, (b.y - b.h - 0.3) * CELL, 'BREAK', '#ffd24a', 1.1);
      w.sfx.play('clang', 1.1, 0.7);
      w.sfx.play('hitHeavy', 0.7);
      if (hit.kind === 'blast') {
        this.hp -= Math.round(hit.dmg * 0.5);
        this.hpShow = 3;
        if (this.hp <= 0) this.die(hit, w);
      }
    } else {
      this.set('block');
      w.sfx.play('clang', 0.8);
    }
  }

  protected staggers(hit: Hit) {
    return !!hit.heavy && this.state !== 'wind' && this.state !== 'strike';
  }

  protected think(dt: number, w: World) {
    const b = this.body, p = w.player, dx = p.body.x - b.x, dy = p.body.y - b.y, adx = Math.abs(dx);
    const dir = Math.sign(dx) || this.facing;
    this.guard = Math.max(0, this.guard - dt * 0.35);
    switch (this.state) {
      case 'patrol':
        if (this.canWalk(w, this.facing)) b.vx = approach(b.vx, this.facing * 1.4, 12 * dt);
        else { b.vx = 0; this.turnT += dt; if (this.turnT > 1) { this.facing = -this.facing; this.turnT = 0; } }
        if (this.sees(w, 11, 4)) this.notice(w);
        break;
      case 'alert':
        b.vx = approach(b.vx, 0, 30 * dt);
        this.facing = dir;
        if (this.stateT > 0.45) this.set('chase');
        break;
      case 'block':
        b.vx = approach(b.vx, 0, 26 * dt);
        if (this.stateT > 0.22) this.set('chase');
        break;
      case 'chase': {
        this.face(dir, dt, 0.5);
        if (adx < 2.7 && Math.abs(dy) < 2 && this.cd <= 0 && this.facing === dir && !p.dead && this.onLevel(w)) {
          this.set('wind');
          this.telegraph(w, b.x + this.facing * 0.2, b.y - 2.6);
          break;
        }
        const want = adx > 2.1 && this.facing === dir && this.canWalk(w, dir) ? dir * 2.6 : 0;
        b.vx = approach(b.vx, want, 16 * dt);
        if (adx > 22 || Math.abs(dy) > 8 || p.dead || !this.onLevel(w)) { this.lostT += dt; if (this.lostT > 2.5) { this.aware = false; this.set('patrol'); } } else this.lostT = 0;
        break;
      }
      case 'wind':
        b.vx = approach(b.vx, 0, 30 * dt);
        if (this.stateT >= 0.64) { this.set('strike'); b.vx = this.facing * 5; w.sfx.play('swingHeavy', 1, 0.8); }
        break;
      case 'strike':
        b.vx = approach(b.vx, 0, 40 * dt);
        if (this.stateT >= 0.1 && !this.struck) {
          this.struck = true;
          this.strikeBox(w, 3.1, 2.8, 0.4, 22, 12);
          const px = (b.x + this.facing * 2.1) * CELL, py = b.y * CELL;
          w.fx.dust(px, py, 9, this.facing, 1.8);
          w.fx.debris(px, py - 4, 7);
          w.fx.ring(px, py - 8, 150, 0xffd0a0, 0.28, 0.7);
          w.fx.sparks(px, py - 6, this.facing, -1, 10, 0xffd9a0, 0.8);
          w.fx.shake(0.36);
          w.fx.kick(0, 14);
          w.sfx.play('slam', 0.7);
        }
        if (this.stateT < 0.05) w.fx.slash((b.x + this.facing * 0.6) * CELL, (b.y - 1.3) * CELL, this.facing > 0 ? -0.1 : 0.1, 150, this.facing < 0, false, true, 0xffb090, 0.2);
        if (this.stateT >= 0.18) this.set('recover');
        break;
      case 'recover':
        b.vx = approach(b.vx, 0, 40 * dt);
        if (this.stateT >= 0.95) { this.set('chase'); this.cd = 0.9; }
        break;
    }
    this.stride(dt, 1.4);
  }

  protected pose() {
    const dur = this.state === 'wind' ? 0.64 : this.state === 'strike' ? 0.12 : this.state === 'recover' ? 0.95 : this.state === 'block' ? 0.22 : this.hurtDur;
    return poses.wardenPose(this.state, this.phase, clamp01(Math.abs(this.body.vx) / 2), this.animT, clamp01(this.stateT / dur));
  }
}

// ---- the way through the air -------------------------------------------------------------------------------------------
// Steps to the hero through open cells, in a window around the hero. Refreshed a few times a second and shared by
// everything that flies, so a flier with masonry between it and its perch comes round instead of pressing on the stone.
const NAV_R = 18, NAV_N = NAV_R * 2 + 1;
const nav = { level: null as Level | null, t: -9, x0: 0, y0: 0, d: new Int16Array(NAV_N * NAV_N), q: new Int32Array(NAV_N * NAV_N) };

function navRefresh(w: World) {
  if (nav.level === w.level && Math.abs(w.time - nav.t) < 0.25) return;
  const L = w.level, p = w.player.body;
  nav.level = L;
  nav.t = w.time;
  const cx = Math.floor(p.x), cy = Math.floor(p.y - 0.9);
  nav.x0 = cx - NAV_R;
  nav.y0 = cy - NAV_R;
  const d = nav.d, q = nav.q;
  d.fill(-1);
  if (L.solid(cx, cy)) return;
  let head = 0, tail = 0;
  q[tail++] = NAV_R * NAV_N + NAV_R;
  d[NAV_R * NAV_N + NAV_R] = 0;
  while (head < tail) {
    const i = q[head++], ix = i % NAV_N, iy = (i / NAV_N) | 0, nd = d[i] + 1;
    for (let k = 0; k < 4; k++) {
      const jx = ix + (k === 0 ? 1 : k === 1 ? -1 : 0), jy = iy + (k === 2 ? 1 : k === 3 ? -1 : 0);
      if (jx < 0 || jy < 0 || jx >= NAV_N || jy >= NAV_N) continue;
      const j = jy * NAV_N + jx;
      if (d[j] >= 0 || L.solid(nav.x0 + jx, nav.y0 + jy)) continue;
      d[j] = nd;
      q[tail++] = j;
    }
  }
}

const navAt = (x: number, y: number) => {
  const ix = x - nav.x0, iy = y - nav.y0;
  return ix < 0 || iy < 0 || ix >= NAV_N || iy >= NAV_N ? -1 : nav.d[iy * NAV_N + ix];
};

/** The middle of the next open cell on the way from (x, y) to the hero, or null when there is no way inside the window. */
function navNext(w: World, x: number, y: number): { x: number; y: number } | null {
  navRefresh(w);
  const cx = Math.floor(x), cy = Math.floor(y), here = navAt(cx, cy);
  let best = here < 0 ? 0x7fff : here, bx = 0, by = 0;
  for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
    if (!ox && !oy) continue;
    const v = navAt(cx + ox, cy + oy);
    if (v < 0 || v >= best) continue;
    // no cutting a corner of the masonry
    if (ox && oy && (navAt(cx + ox, cy) < 0 || navAt(cx, cy + oy) < 0)) continue;
    best = v; bx = ox; by = oy;
  }
  return bx || by ? { x: cx + bx + 0.5, y: cy + by + 0.5 } : null;
}

class Moth extends Enemy {
  flying = true;
  protected shardsDrop = 3;
  private img!: Phaser.GameObjects.Image;
  private wingA!: Phaser.GameObjects.Image;
  private wingB!: Phaser.GameObjects.Image;
  private glow!: Phaser.GameObjects.Image;
  private side = Math.random() < 0.5 ? -1 : 1;
  private sideT = 3;
  private flashT = 0;
  private homeX: number;
  private homeY: number;
  private settled = false;
  private stuckT = 0;
  private stuckX = 0;
  private stuckY = 0;
  /** While above zero the flier feels its way cell by cell instead of trusting a clear line. */
  private feelT = 0;
  /** Its drawn frames (render/foeart.ts), when it has them: G swaps them with the puppet. */
  private art: FoeSprite | null = null;
  private drawnLast: boolean | null = null;
  private artState = '';
  /** Seconds into the recoil after a spit (MO3 frames 6-8), while it plays. */
  private recoilT = -1;
  constructor(s: MobSpawn) {
    super(s, 0.8, 0.8, 34);
    this.body.y -= 2.2;
    this.homeX = this.body.x;
    this.homeY = this.body.y;
    this.hurtDur = 0.28;
    this.kbRes = 1.5;
  }

  protected build(scene: Phaser.Scene) {
    const d = DEPTH.enemies + 0.9;
    this.wingB = scene.add.image(0, 0, 'moth_wing').setOrigin(4 / 52, 34 / 40).setDepth(d - 0.02).setTint(0x8088a0);
    this.img = scene.add.image(0, 0, 'moth_body').setDepth(d);
    this.wingA = scene.add.image(0, 0, 'moth_wing').setOrigin(4 / 52, 34 / 40).setDepth(d + 0.02);
    this.glow = scene.add.image(0, 0, 'glow').setDepth(DEPTH.glow).setBlendMode(Phaser.BlendModes.ADD).setTint(0xff8a40).setScale(0.3);
    rimGlow(scene, 'foe', this.wingB, this.img, this.wingA);
    if (hasFoeArt('moth')) this.art = new FoeSprite(scene, 'moth', d, this.elite);
  }
  private get drawn() { return !!this.art && foeArtOn(); }

  /** The drawn Moth: hovering (MO2), the spit's wind-up and its recoil (MO3), hurt and dazed (MO4). */
  private drawArt(dt: number, x: number, cy: number) {
    const art = this.art!, t = this.stateT, f = this.facing;
    if (this.state !== this.artState) {
      this.recoilT = this.artState === 'wind' && this.state === 'chase' ? 0 : -1;
      this.artState = this.state;
    }
    const lean = clamp(this.body.vx * FOE_ART.mothTilt * f, -FOE_ART.mothLean, FOE_ART.mothLean) * f;
    const bob = Math.sin(this.animT * 5) * 2;
    if (this.recoilT >= 0) {
      this.recoilT += dt;
      if (this.recoilT >= art.length('spit', 6, 8)) this.recoilT = -1;
    }
    if (this.state === 'wind') art.show('spit', t, x, cy, f, false, 1, 5);
    else if (this.recoilT >= 0) art.show('spit', this.recoilT, x, cy + bob, f, false, 6, 8, lean);
    else if (this.state === 'hurt') art.show('hurt', t, x, cy, f, false, 1, 4);
    else if (this.state === 'stun') art.show('hurt', t, x, cy, f, true, 5, 8);
    else art.show('hover', this.animT, x, cy + bob, f, true, 1, 0, lean);
    art.update(dt);
    // the lamp mouth's light, at the drawn mouth
    const charge = this.state === 'wind' ? t / 0.5 : 0;
    this.glow.setPosition(x + f * 18, cy + 2).setScale(0.22 + charge * 0.6).setAlpha(0.6 + charge * 0.4);
  }

  /**
   * Where to hang while hunting: up from the hero's chest and out to one side, but only as far as the air goes, so the
   * perch is never inside the masonry or beyond it. Returns the middle of the body.
   */
  private perch(w: World, px: number, py: number) {
    const L = w.level;
    const open = (x: number, y: number) => !L.solid(Math.floor(x), Math.floor(y));
    let up = 0;
    while (up < 3.3 && open(px, py - up - 0.9)) up += 0.3;
    const hy = py - Math.max(0, up - 0.3);
    const reach = (side: number) => { let out = 0; while (out < 5.2 && open(px + side * (out + 0.9), hy) && open(px + side * (out + 0.9), hy + 0.45)) out += 0.4; return out; };
    let out = reach(this.side);
    if (out < 2.4) { const other = reach(-this.side); if (other > out) { this.side = -this.side; out = other; } }
    return { x: px + this.side * out, y: hy, elbowX: px };
  }

  protected think(dt: number, w: World) {
    const b = this.body, p = w.player;
    if (!this.settled) {
      // hatch in open air: come down out of a low ceiling rather than start the fight walled in
      this.settled = true;
      for (let i = 0; i < 12 && boxBlocked(w.level, b.x, b.y, b.w, b.h); i++) b.y += 0.2;
      this.homeY = b.y;
    }
    const tx0 = p.body.x, ty0 = p.body.y - 0.9;
    const dx = tx0 - b.x, dy = ty0 - (b.y - 0.4), dist = Math.hypot(dx, dy);
    const steer = (tx: number, ty: number, acc: number, max: number) => {
      const ax = tx - b.x, ay = ty - b.y, l = Math.hypot(ax, ay) || 1;
      b.vx = approach(b.vx, (ax / l) * Math.min(max, l * 2.4), acc * dt);
      b.vy = approach(b.vy, (ay / l) * Math.min(max, l * 2.4), acc * dt);
    };
    switch (this.state) {
      case 'patrol':
        steer(this.homeX + Math.sin(this.animT * 0.7) * 2.2, this.homeY + Math.sin(this.animT * 1.3) * 0.6, 7, 2);
        if (!p.dead && dist < 10 && w.level.lineOfSight(b.x, b.y - 0.4, tx0, ty0)) this.notice(w);
        break;
      case 'alert':
        b.vx = approach(b.vx, 0, 12 * dt);
        b.vy = approach(b.vy, -1.5, 12 * dt);
        if (this.stateT > 0.3) this.set('chase');
        break;
      case 'chase': {
        this.sideT -= dt;
        if (this.sideT <= 0) { this.sideT = rnd(2.4, 4.2); this.side = -this.side; }
        // hang at the perch when it is in plain view; otherwise come round the masonry toward the hero
        const perch = this.perch(w, tx0, ty0), L = w.level, my = b.y - 0.4;
        // pressed against something and getting nowhere: try the other side, and feel the way round for a moment
        this.stuckT += dt;
        if (this.stuckT >= 1) {
          if (Math.hypot(b.x - this.stuckX, b.y - this.stuckY) < 0.5 && Math.hypot(perch.x - b.x, perch.y - my) > 2) { this.side = -this.side; this.feelT = 1.5; }
          this.stuckT = 0; this.stuckX = b.x; this.stuckY = b.y;
        }
        this.feelT -= dt;
        if (this.feelT <= 0 && L.lineOfSight(b.x, my, perch.x, perch.y)) {
          steer(perch.x + Math.sin(this.animT * 1.7) * 1.2, perch.y + 0.4 + Math.sin(this.animT * 2.6) * 0.7, 20, 6.6);
        } else if (this.feelT <= 0 && L.lineOfSight(b.x, my, perch.elbowX, perch.y)) {
          // over the hero's head first; the perch is in plain view from there
          steer(perch.elbowX, perch.y + 0.4, 20, 6.6);
        } else {
          const step = navNext(w, b.x, my);
          if (step) {
            const sx = step.x - b.x, sy = step.y - my, sl = Math.hypot(sx, sy) || 1;
            steer(b.x + (sx / sl) * 3, b.y + (sy / sl) * 3, 30, 6.6);
          } else steer(perch.x, perch.y + 0.4, 20, 6.6);
        }
        this.facing = dx >= 0 ? 1 : -1;
        if (!p.dead && this.cd <= 0 && dist < 9.5 && dist > 2.5 && w.level.lineOfSight(b.x, b.y - 0.4, tx0, ty0)) {
          this.set('wind');
          this.telegraph(w, b.x + this.facing * 0.4, b.y - 0.3);
        }
        // gives up where it is: the old roost may be behind a wall by now
        if (dist > 24 || p.dead) { this.lostT += dt; if (this.lostT > 3) { this.aware = false; this.homeX = b.x; this.homeY = b.y; this.set('patrol'); } } else this.lostT = 0;
        break;
      }
      case 'wind':
        b.vx = approach(b.vx, 0, 16 * dt);
        b.vy = approach(b.vy, 0, 16 * dt);
        this.facing = dx >= 0 ? 1 : -1;
        if (this.stateT >= 0.5) {
          const l = dist || 1;
          w.shots.spawn('spit', b.x + (dx / l) * 0.5, b.y - 0.4 + (dy / l) * 0.5, (dx / l) * 13.5, (dy / l) * 13.5, Math.round(8 * this.dmgMul));
          w.fx.glow(b.x * CELL, (b.y - 0.4) * CELL, 1, 0xff8a40, 0.18, 1);
          w.sfx.play('cast', 0.45, 1.7);
          b.vx = -(dx / l) * 6;
          b.vy = -(dy / l) * 6;
          this.cd = rnd(1.9, 2.6);
          this.set('chase');
        }
        break;
    }
    // bounce off the masonry instead of scraping along it
    if (b.wallDir) b.vx = -b.wallDir * 3;
    if (b.hitCeil) b.vy = 2.5;
    if (b.onGround) b.vy = -3.5;
  }

  protected draw(dt: number, x: number, y: number, _w: World) {
    const f = this.facing, cy = y - 0.4 * CELL;
    const drawn = this.drawn;
    if (drawn !== this.drawnLast) {
      this.drawnLast = drawn;
      for (const o of [this.img, this.wingA, this.wingB]) o.setVisible(!drawn);
      this.art?.setVisible(drawn);
    }
    if (drawn) { this.drawArt(dt, x, cy); return; }
    const s = this.elite ? 1.2 : 1;
    const flap = Math.sin(this.animT * (this.state === 'wind' ? 46 : 30));
    const bob = Math.sin(this.animT * 5) * 2;
    this.img.setPosition(x, cy + bob).setScale(f * 0.5 * s, 0.5 * s).setRotation(clamp(this.body.vx * 0.04, -0.4, 0.4));
    const wa = -0.5 + flap * 0.75;
    for (const [wing, k] of [[this.wingA, 1], [this.wingB, 0.8]] as [Phaser.GameObjects.Image, number][]) {
      wing.setPosition(x - f * 3, cy + bob - 3).setScale(-f * 0.5 * s * k, 0.5 * s * (0.55 + 0.45 * Math.abs(flap)) * k).setRotation(-f * wa * (k === 1 ? 1 : 0.8));
    }
    const charge = this.state === 'wind' ? this.stateT / 0.5 : 0;
    this.glow.setPosition(x + f * 5, cy + bob + 1).setScale(0.26 + charge * 0.6).setAlpha(0.7 + charge * 0.3);
    if (this.flashT > 0) {
      this.flashT -= dt;
      const on = this.flashT > 0;
      for (const o of [this.img, this.wingA, this.wingB]) {
        if (on) o.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
        else o.setTintMode(Phaser.TintModes.MULTIPLY).setTint(o === this.wingB ? 0x8088a0 : 0xffffff);
      }
    }
  }
  protected parts(): PartSnap[] {
    if (this.drawn) return this.art!.pieces(this.body.x * CELL, (this.body.y - 0.4) * CELL, this.facing);
    return [this.img, this.wingA, this.wingB].map(i => ({ key: i.texture.key, x: i.x, y: i.y, rot: i.rotation, sx: i.scaleX, sy: i.scaleY, ox: i.originX, oy: i.originY }));
  }
  protected flash() { this.flashT = 0.08; this.art?.flash(0.08); }
  protected dispose() { this.img.destroy(); this.wingA.destroy(); this.wingB.destroy(); this.glow.destroy(); this.art?.destroy(); }
  protected show(v: boolean) {
    const drawn = this.drawn;
    for (const o of [this.img, this.wingA, this.wingB]) o.setVisible(v && !drawn);
    this.glow.setVisible(v);
    this.art?.setVisible(v && drawn);
    this.drawnLast = v ? drawn : null;
  }
}

/** Builds a mob. Foes on deeper levels have more life, to keep pace with a hero who has gathered Marks. */
export function makeEnemy(s: MobSpawn, depth = 0): Enemy {
  const e = s.kind === 'archer' ? new Archer(s) : s.kind === 'warden' ? new Warden(s) : s.kind === 'moth' ? new Moth(s) : new Husk(s);
  e.maxHp = e.hp = Math.round(e.maxHp * Math.pow(MARKS.foeHpPerDepth, depth));
  return e;
}

export function updateEnemies(w: World, dt: number) {
  const p = w.player.body, list = w.enemies;
  for (let i = 0; i < list.length; i++) {
    const e = list[i];
    if (e.dead) continue;
    const near = Math.abs(e.body.x - p.x) < 36 && Math.abs(e.body.y - p.y) < 24;
    if (near) e.wake(w); else e.sleep();
    if (!e.awake) continue;
    e.update(dt, w);
    // mobs shoulder each other apart rather than stacking into one
    for (let j = i + 1; j < list.length; j++) {
      const o = list[j];
      if (o.dead || !o.awake || o.kind === 'moth' || e.kind === 'moth') continue;
      const dx = o.body.x - e.body.x;
      if (Math.abs(dx) < 0.85 && Math.abs(o.body.y - e.body.y) < 1) {
        const push = (0.85 - Math.abs(dx)) * 6 * (dx >= 0 ? 1 : -1);
        if (e.state !== 'strike') e.body.vx -= push * dt * 10;
        if (o.state !== 'strike') o.body.vx += push * dt * 10;
      }
    }
  }
}

export { rndInt };
