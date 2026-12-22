// The wanderer: movement, the three-stroke sword, the ranged off-hand, and the puppet that shows it all.

import * as Phaser from 'phaser';
import { CELL, DEPTH, FIGHTER_LIGHT, LOADOUT, RangedKind } from '../config';
import { approach, clamp, clamp01, damp, lerp, rnd } from '../core/util';
import { Body, boxBlocked, makeBody, stepBody } from './body';
import { HERO_SPEC, Rig, Pose, PartName, blendPose, copyPose } from '../render/rig';
import { CAT_FX, CAT_GEAR, CAT_GEAR_SCALE, CAT_HERO, CAT_SHOULDER, CAT_TRAILS, CatSprite, catAim, catGearKey, catLoaded, catWanted, clipTicks, type CatAnim } from '../render/cat';
import * as poses from './poses';
import { KNACKS, RIPOSTE_SECS } from './perks';
import { GEAR, TIER_MULT } from './gear';
import { Stat, hpGain, statMul } from './stats';
import type { ShotMod } from './shots';
import type { Enemy } from './enemies';
import type { World } from './world';
import { RiftFx } from '../render/rift';
import { rimGlow } from '../render/rimglow';
import { SKILL } from './skills';

/** The puppet's parts still drawn while the Cat is shown: his weapons, until their own sheets arrive. */
const CAT_PARTS: ReadonlySet<PartName> = new Set<PartName>(['weapon']);

// ---- tuning (cells, seconds) ---------------------------------------------------------------------------------------------
const RUN = 9.86;
const ACC_G = 130, DEC_G = 150, ACC_A = 85, DEC_A = 40;
export const GRAV = 61.6, DRAG = 3.16;
// Stepped at 60 Hz this gives a jump of 1.74 cells; the second jump is a little stronger (JUMP2) for 3.8 in all. The rooms
// hang catwalks 4 cells up and ledges 5 up, so the last stretch is a pull-up: see CATCH_REACH and MANTLE_REACH.
const JUMP_V = 19.86, JUMP2 = 1.1;
const COYOTE = 0.12, JUMP_BUF = 0.13;
const ROLL_T = 0.4, ROLL_V0 = 19.5, ROLL_V1 = 11, ROLL_CD = 0.37;
const DASH_T = 0.2, DASH_V0 = 21, DASH_V1 = 13;
const H_STAND = 1.7, H_ROLL = 0.86, W_BODY = 0.62;
/** How far under a catwalk's top the feet may be for the hero to catch its lip, and under a solid ledge to grab it (cells). */
const CATCH_REACH = 1.0, MANTLE_REACH = 1.6;
// Off-hand shots leave the way the hero faces. A foe ahead, inside this range (cells) and this angle either side of level,
// bends the shot toward it; LEAD is how much of the foe's own movement the shot allows for.
/** With the drawn gun, how far from his middle (cells, along the aim) a shot starts: close, so a foe at his elbow
 *  is still hit, on the line through the drawn muzzle. */
const GUN_FROM = 0.5;
const ASSIST_RANGE = 15, ASSIST_CONE = 0.78, ASSIST_LEAD = 0.8;

interface Swing {
  wind: number; active: number; rec: number;
  dmg: number; reach: number; up: number; down: number;
  lunge: number; stop: number; shake: number; knock: number; breach: number;
  heavy: boolean; flipY: boolean; rot: number;
}
/** A sword lunge stops this close to a foe in front (cells) instead of sliding through it. 0 turns that off. */
const LUNGE_STOP = 0.9;
const SWINGS: Swing[] = [
  { wind: 0.05, active: 0.08, rec: 0.2, dmg: 24, reach: 2.5, up: 2.5, down: 0.35, lunge: 7.5, stop: 0.05, shake: 0.16, knock: 5, breach: 1, heavy: false, flipY: false, rot: -0.3 },
  { wind: 0.06, active: 0.08, rec: 0.22, dmg: 28, reach: 2.6, up: 2.8, down: 0.3, lunge: 6.5, stop: 0.06, shake: 0.2, knock: 6, breach: 1, heavy: false, flipY: true, rot: 0.3 },
  { wind: 0.15, active: 0.1, rec: 0.36, dmg: 54, reach: 3.05, up: 3.3, down: 0.55, lunge: 11, stop: 0.12, shake: 0.46, knock: 13, breach: 3, heavy: true, flipY: false, rot: -0.2 },
];

export const RANGED: Record<RangedKind, { name: string; blurb: string; ammo: number; part: string }> = {
  bow: { name: 'Thornbow', blurb: 'Hold to draw. A full draw pierces.', ammo: 6, part: 'hero_bow' },
  gun: { name: 'Emberlock', blurb: 'Two barrels. Loud. Kicks like a mule.', ammo: 2, part: 'hero_gun' },
  cast: { name: 'Cinder Sigil', blurb: 'Opens a rift that holds every foe in front, then bursts.', ammo: 0, part: 'hero_focus' },
  shield: { name: 'Hatchplate', blurb: 'Hold to guard your front. Raise it just as a blow lands to turn it aside.', ammo: 0, part: 'hero_shield' },
};

/** Where on a foe a shot from height `sy` should land: as near its own height as the body allows, so a foe already in the line of fire bends nothing. */
const aimHeight = (eb: Body, sy: number) => {
  const m = Math.min(0.25, eb.h * 0.3);
  return clamp(sy, eb.y - eb.h + m, eb.y - m);
};

type State = 'normal' | 'roll' | 'attack' | 'ladder' | 'mantle' | 'hurt' | 'flask' | 'slam' | 'recover' | 'cast';

/**
 * The sigil's rift, after the Hit Lab prototype's spell. Times are 60 Hz ticks from the cast; lengths are cells.
 * The world stops for `freeze` as the circle opens, power gathers until `windup`, then one cut crosses the room at
 * `cutY` above his feet, from his fingertips (`handX` ahead of him, where H27 draws them), as far as the next wall (traced at `traceY`, up to `reach`): it strikes everything in a band
 * `up` above and `down` below it, through any guard, and holds it until `burstAt`, when the rift bursts and throws
 * them. He hangs where he is and nothing touches him until it ends at `end`; a roll, a jump or a strike may cut the
 * end short from `burstAt + cancelAfter`. Damage is the sigil's shot damage times `cut` and `burst`.
 */
export const RIFT = {
  cooldown: 2.6, freeze: 7, windup: 13, burstAt: 37, end: 56, cancelAfter: 6,
  reach: 12.5, cutY: 1.1, handX: 0.68, traceY: 1.55, up: 3.7, down: 1.5, margin: 0.55,
  cut: 12, burst: 34, knock: 13, kickBack: 5, slowmo: 0.24, slowRate: 0.35,
  /** How far up or down the cut may tilt toward a foe (radians), and below what tilt it stays level. */
  aimCone: 0.9, aimSnap: 0.1,
};

const SCARF_N = 9, SCARF_SEG = 6.5;

export class Player {
  body: Body;
  facing = 1;
  hp = 100;
  maxHp = 100;
  rally = 0;
  private rallyT = 0;
  flasks = 2;
  maxFlasks = 2;
  shards = 0;
  /** Keys in hand: one opens one locked gate. */
  keys = 0;
  /** Sword damage multiplier (whetstones raise it). */
  edge = 1;
  /** How the off-hand handles (bow, gun, sigil, shield), and which piece of gear it is. */
  ranged: RangedKind | null = null;
  off: string | null = null;
  offTier = 0;
  /** The blade in the main hand, and the brand (if any) that changes what a slam leaves behind. */
  blade = 'sword';
  bladeTier = 0;
  slam: string | null = null;
  /** The two skill slots, Q and E: a grenade or a deployable each (SKILL in skills.ts), its tier and its cooldown. */
  skills: (string | null)[] = [null, null];
  skillTier = [0, 0];
  skillCd = [0, 0];
  /** Points in each stat, and loose slivers of a Mark. */
  stats: Record<Stat, number> = { ire: 0, guile: 0, grit: 0 };
  slivers = 0;
  /** Knacks learned at rest stops (ids in KNACKS). */
  knacks: string[] = [];
  /** Kindling carried: lost with the hero unless it reaches the Stoker. */
  kindling = 0;
  /** Seconds left in which Riposte doubles a blade hit, and in which Tailwind quickens the run. */
  riposteT = 0;
  hasteT = 0;
  private windUsed = false;
  ammo = 0;
  ammoMax = 0;
  /** 0..1 progress of whatever the off-hand is waiting on (reload, cooldown); 1 when ready. */
  rangedReady = 1;
  private reloadT = 0;
  private regenT = 0;
  private rangedCd = 0;
  private shootBuf = 0;
  drawing = false;
  drawT = 0;
  /** The shield is up. */
  guarding = false;
  private guardT = 0;
  private guardDownT = 9;
  private parryArmed = false;
  private guardInv = 0;
  /** What the shield did with the last blow offered to `damage`: nothing, soaked it, or turned it aside. */
  guardHit: '' | 'block' | 'parry' = '';
  casting = false;
  private castT = 0;
  /** The sigil's rift while it is cast: its effects, the cut, and whoever it holds. */
  riftFx: RiftFx | null = null;
  private rift = { dir: 1, ux: 1, uy: 0, len: RIFT.reach, dmg: 1, effect: '' as string, power: 1, pool: false };
  private riftHeld: Enemy[] = [];
  private aimShowT = 0;
  /** How far the off-hand is tipped off level, in the puppet's own frame (negative is up), and the eased value the arm shows. */
  private aimTilt = 0;
  private aimTiltS = 0;
  /** The foe the last shot was bent toward; it keeps a little preference so the aim does not flicker between two. */
  private assistFoe: Enemy | null = null;

  state: State = 'normal';
  private stateT = 0;
  /** The height (cells, at the feet) of the floor the hero last stood on, off any ladder. Mobs on decks go by it. */
  groundY: number | null = null;
  dead = false;
  deadT = 0;
  invuln = 0;
  hurtFlash = 0;

  private coyote = 0;
  private jumpBuf = 0;
  private airJumps = 1;
  private airDash = 1;
  private jumpT = 9;
  private jumpCut = true;
  private rollBuf = 0;
  private rollCd = 0;
  private rollDir = 1;
  private rollAir = false;
  private rollLen = ROLL_T;

  private atk = 0;
  private nextAtk = 0;
  private atkBuf = 0;
  private comboT = 0;
  private swung = false;
  private atkHit = new Set<Enemy>();
  private wallSpark = false;
  private airSwings = 0;

  private mant = { sx: 0, sy: 0, tx: 0, ty: 0 };
  private recoverT = 0;

  // ---- presentation
  rig: Rig;
  private scarf: Phaser.GameObjects.Graphics;
  private sx = new Float32Array(SCARF_N);
  private sy = new Float32Array(SCARF_N);
  private spx = new Float32Array(SCARF_N);
  private spy = new Float32Array(SCARF_N);
  private eye: Phaser.GameObjects.Image;
  private target: Pose = poses.heroIdle(0);
  private runPhase = 0;
  private ladderPhase = 0;
  private landK = 0;
  private stepAcc = 0;
  private prevX = 0;
  private prevY = 0;
  private trailT = 0;
  private animT = 0;
  /** The Cat's drawn frames, when loaded; `catOn` says whether they or the puppet are shown. */
  private cat: CatSprite | null = null;
  /** His upper body with the off-hand weapon (H24 to H28), laid over the legs' frame. */
  private catUp: CatSprite | null = null;
  /** Seconds since the off-hand last went off (an arrow loosed, a shot, a throw, a parry), and which way it was aimed
   *  (-1 up, 0 level, 1 down). */
  private offT = 9;
  private offDir = 0;
  /** Whether his frame holds a sword, and where its grip was and which way it pointed when it last showed. */
  private catArmed = false;
  private catBladeAt = { x: 0, y: 0, a: 0, f: 1 };
  catOn = false;
  private catRun = false;
  private stillT = 0;
  private breakAt = rnd(CAT_HERO.breakAfter[0], CAT_HERO.breakAfter[1]);
  /** The one-off move the Cat is playing between loops (a landing, the run's start, stop or turn), if any. */
  private catOnce: '' | 'land' | 'land_hard' | 'start' | 'stop' | 'turn' | 'join' = '';
  private catOnceF = 1;
  private catGround = true;
  private catSpeed = 0;
  private catFacing = 1;
  private catDeadT = 0;
  /** When the last air jump began (on the render clock), for its flip. */
  private airJumpAt = -9;
  /** The strike began in the air (so it plays the air strikes' sheets to its end). */
  private atkAir = false;
  private catWas: State = 'normal';
  private catJoin = 0;
  /** Armed: which frame of the walk or run his legs are on (0 to 16), and whether he was moving on the ground. */
  private armStep = 0;
  private armMoving = false;
  /** He is pushing left or right (a slide from the gun's kick is not a step). */
  private stepping = false;
  /** Where the puppet was last drawn (px). */
  rx = 0;
  /** The arrival (game/arrival.ts): seconds he still stands where he lands, taking no input; how much of him is there (0 to 1); how tall he is drawn. */
  arriving = 0;
  appear = 1;
  appearSy = 1;
  ry = 0;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.body = makeBody(x, y, W_BODY, H_STAND);
    this.body.steps = true;
    this.prevX = x;
    this.prevY = y;
    this.rig = new Rig(scene, HERO_SPEC, DEPTH.hero);
    this.rig.hideOffhand = true;
    this.scarf = scene.add.graphics().setDepth(DEPTH.hero - 0.02);
    this.eye = scene.add.image(0, 0, 'glow').setDepth(DEPTH.glow).setBlendMode(Phaser.BlendModes.ADD).setTint(0xff9a40).setScale(0.2).setAlpha(0.85);
    if (catLoaded(scene)) {
      this.cat = new CatSprite(scene, DEPTH.hero + 0.055);
      this.catUp = new CatSprite(scene, DEPTH.hero + 0.057);
      this.catUp.img.setVisible(false);
      this.setCat(catWanted());
      rimGlow(scene, 'hero', this.cat.img, this.catUp.img);
    }
    rimGlow(scene, 'hero', this.scarf);
    for (let i = 0; i < SCARF_N; i++) {
      this.sx[i] = this.spx[i] = x * CELL - i * SCARF_SEG;
      this.sy[i] = this.spy[i] = (y - 1.4) * CELL;
    }
  }

  // ---- helpers ---------------------------------------------------------------------------------------------------------

  /** How far below (or above) his feet he is still drawn after a low step, in cells; and a logic step ago. */
  private stepLag = 0;
  private prevLag = 0;

  get rolling() { return this.state === 'roll'; }
  get centerY() { return this.body.y - this.body.h / 2; }

  teleport(x: number, y: number) {
    this.body.x = this.prevX = x;
    this.body.y = this.prevY = y;
    this.stepLag = this.prevLag = 0;
    this.body.vx = this.body.vy = 0;
    this.groundY = y;
  }

  /** What the hero's stats multiply a piece's damage by: the highest of the stats it follows counts. */
  gearMul(id: string | null): number {
    if (!id) return 1;
    let n = 0;
    for (const s of GEAR[id].stats) n = Math.max(n, this.stats[s]);
    return statMul(n);
  }

  has(knack: string): boolean { return this.knacks.includes(knack); }

  /** Learns a knack; the one that deepens the flask does so on the spot. */
  learn(knack: string) {
    if (this.has(knack)) return;
    this.knacks.push(knack);
    if (knack === 'draught') { this.maxFlasks++; this.flasks++; }
  }

  /** Drops a knack, to make room for another. */
  forget(knack: string) {
    const i = this.knacks.indexOf(knack);
    if (i < 0) return;
    this.knacks.splice(i, 1);
    if (knack === 'draught') { this.maxFlasks = Math.max(1, this.maxFlasks - 1); this.flasks = Math.min(this.flasks, this.maxFlasks); }
  }

  /** A point in a stat: more damage from what follows it, and more life. Returns the life gained. */
  gain(s: Stat): number {
    const hp = hpGain(s, this.stats[s]);
    this.stats[s]++;
    this.maxHp += hp;
    this.hp = Math.min(this.maxHp, this.hp + hp);
    return hp;
  }

  /** Takes up a piece of gear by id: a blade, an off-hand piece or a slam brand. */
  equip(id: string, tier = 0, slot?: number) {
    const g = GEAR[id];
    if (g.slot === 'main') { this.blade = id; this.bladeTier = tier; return; }
    if (g.slot === 'slam') { this.slam = id; return; }
    if (g.slot === 'skill') {
      const i = slot ?? this.skillSlotFor(id);
      this.skills[i] = id; this.skillTier[i] = tier; this.skillCd[i] = Math.min(this.skillCd[i], 1);
      return;
    }
    const kind = g.kind as RangedKind;
    this.ranged = kind;
    this.off = id;
    this.offTier = tier;
    this.ammoMax = RANGED[kind].ammo;
    this.ammo = this.ammoMax;
    this.reloadT = 0;
    this.rangedCd = 0.3;
    this.drawing = this.casting = false;
    this.rig.setPartTexture('offhand', RANGED[kind].part);
    this.aimShowT = 1.2;
  }

  heal(amount: number) {
    this.hp = Math.min(this.maxHp, this.hp + amount);
    this.rally = 0;
  }

  /** Something hit the hero. Returns false if it was dodged. */
  /** A blow from `fromX`. True when it wounds; a raised shield may soak it or turn it aside instead (see guardHit). */
  damage(amount: number, fromX: number, w: World, knock = 8, src: Enemy | null = null): boolean {
    this.guardHit = '';
    if (this.dead || this.invuln > 0 || this.guardInv > 0 || this.state === 'cast') return false;
    if (this.state === 'roll' && this.stateT < this.rollLen * 0.85) { if (this.has('riposte')) this.riposteT = RIPOSTE_SECS; return false; }
    const b = this.body;
    if (this.guarding && (fromX - b.x) * this.facing > 0) {
      const f = this.facing, gx = (b.x + f * 0.65) * CELL, gy = (b.y - 1.1) * CELL, fx = w.fx;
      this.guardInv = 0.25;
      if (this.parryArmed && this.guardT <= LOADOUT.parryWindow) {
        // turned aside: nothing gets through, and whoever swung is left reeling
        this.guardHit = 'parry';
        this.offT = 0;
        if (this.has('riposte')) this.riposteT = RIPOSTE_SECS;
        src?.parried(w);
        if (src && this.off && GEAR[this.off].rule === 'thorns') { const pw = TIER_MULT[this.offTier] * this.gearMul(this.off); src.afflict('bleed', w, pw); src.afflict('bleed', w, pw); }
        fx.hitstop(0.12);
        fx.shake(0.32);
        fx.punch(0.02, 0.9);
        fx.ring(gx, gy, 110, 0xfff0c8, 0.22, 0.9);
        fx.sparks(gx, gy, f, -0.4, 16, 0xffe9b0, 1.1);
        fx.light(gx, gy, 420, 0xfff0d0, 1.3, 0.2);
        w.sfx.play('clang', 1, 1.7);
        return false;
      }
      // soaked: most of it stops on the plate, the rest shoves the hero back
      this.guardHit = 'block';
      this.hp = Math.max(1, this.hp - Math.round(amount * LOADOUT.blockChip));
      b.vx = -f * Math.min(7, knock * 0.7);
      fx.hitstop(0.04);
      fx.shake(0.2);
      fx.sparks(gx, gy, f, -0.3, 7, 0xffd9a0, 0.7);
      fx.light(gx, gy, 200, 0xffd9a0, 0.6, 0.12);
      w.sfx.play('clang', 0.6, 0.9);
      return false;
    }
    if (this.has('hide')) amount = Math.max(1, Math.round(amount * KNACKS.hide.n));
    // a wound ends the run of clean kills the unscathed door counts
    w.streak = 0;
    w.wounds++;
    this.hp -= amount;
    this.rally = Math.min(this.maxHp - Math.max(0, this.hp), this.rally + amount * 0.65);
    this.rallyT = 2.4 * (this.has('grudge') ? KNACKS.grudge.n : 1);
    this.invuln = 0.75;
    if (this.hp <= 0 && this.has('second') && !this.windUsed) {
      // Second Wind: once a level the killing blow is survived, and nothing lands for a moment after
      this.windUsed = true;
      this.hp = 1;
      this.rally = 0;
      this.invuln = KNACKS.second.n;
      w.fx.ring(b.x * CELL, this.centerY * CELL, 220, 0x7dffb0, 0.5, 0.9);
      w.fx.slowmo(0.3, 0.35);
      w.hud.toast('Second Wind. Not yet.', 2.4);
    }
    this.hurtFlash = 1;
    const dir = b.x >= fromX ? 1 : -1;
    const px = b.x * CELL, py = this.centerY * CELL;
    w.fx.blood(px, py, dir, -0.35, 1, 0.8);
    w.fx.hitstop(0.1);
    w.fx.shake(0.55);
    w.fx.kick(dir * 16, -6);
    w.fx.punch(0.02, 1.2);
    w.fx.light(px, py, 300, 0xff4040, 0.9, 0.2);
    this.rig.flash(0.09);
    this.drawing = this.casting = this.guarding = false;
    if (this.hp <= 0) {
      this.hp = 0;
      this.dead = true;
      this.deadT = 0;
      this.state = 'hurt';
      b.vx = dir * 9;
      b.vy = -11;
      b.h = H_STAND;
      b.rolling = false;
      w.fx.blood(px, py, dir, -0.6, 2.6, 1.2);
      w.fx.slowmo(1.1, 0.22);
      w.fx.shake(0.9);
      w.sfx.play('die');
      w.hud.hurt(1);
      return true;
    }
    w.sfx.play('hurt');
    w.hud.hurt(amount / this.maxHp);
    if (this.state !== 'roll') {
      if (this.state === 'ladder' || this.state === 'mantle' || this.state === 'slam') b.vy = 0;
      this.setState('hurt');
      b.vx = dir * knock;
      b.vy = Math.min(b.vy, -7);
    }
    return true;
  }

  private setState(s: State) {
    this.state = s;
    this.stateT = 0;
  }

  private stand(w: World): boolean {
    const b = this.body;
    if (b.h >= H_STAND) return true;
    if (boxBlocked(w.level, b.x, b.y, b.w, H_STAND, false)) return false;
    b.h = H_STAND;
    b.rolling = false;
    return true;
  }

  // ---- actions -----------------------------------------------------------------------------------------------------------

  private jump(w: World, second: boolean) {
    const b = this.body, px = b.x * CELL, py = b.y * CELL;
    b.vy = -JUMP_V * (second ? JUMP2 : 1);
    b.onGround = false;
    this.coyote = 0;
    this.jumpBuf = 0;
    this.jumpT = 0;
    this.jumpCut = false;
    if (second) {
      this.airJumps--;
      this.airJumpAt = this.animT;
      w.fx.ring(px, py, 60, 0xffd9a8, 0.25, 0.5);
      for (let i = 0; i < 8; i++) w.fx.ember(px + rnd(-14, 14), py, rnd(-90, 90), rnd(40, 160), 0.5, 0xffc080, 1.2);
      w.sfx.play('jump2');
    } else {
      w.fx.dust(px, py, 4, -Math.sign(b.vx) * 0.4, 0.8);
      w.sfx.play('jump');
    }
  }

  private startRoll(w: World, dir: number, air: boolean) {
    const b = this.body;
    this.setState('roll');
    this.rollBuf = 0;
    this.rollDir = dir;
    this.rollAir = air;
    this.rollLen = air ? DASH_T : ROLL_T;
    this.facing = dir;
    this.drawing = this.casting = false;
    b.h = H_ROLL;
    b.rolling = true;
    if (air) { this.airDash--; b.vy = Math.min(b.vy, 0) * 0.2; }
    w.fx.dust(b.x * CELL, b.y * CELL, air ? 2 : 6, -dir, 1.2);
    w.sfx.play('roll');
  }

  private startAttack(w: World) {
    const b = this.body;
    this.setState('attack');
    this.atk = this.nextAtk;
    this.atkBuf = 0;
    this.swung = false;
    this.wallSpark = false;
    this.atkHit.clear();
    this.drawing = this.casting = false;
    // strike the way the hero faces; a held direction turns the blow
    if (w.input.axisX) this.facing = w.input.axisX;
    if (!b.onGround) this.airSwings++;
    this.atkAir = !b.onGround;
  }

  private swingHits(w: World, s: Swing) {
    const b = this.body, f = this.facing, fx = w.fx;
    // tier and the stat the blade follows both scale its damage and whatever it leaves on a foe
    const g = GEAR[this.blade], tm = TIER_MULT[this.bladeTier] * this.gearMul(this.blade), reach = s.reach * this.reachMul();
    const x0 = f > 0 ? b.x - 0.35 : b.x - reach, x1 = f > 0 ? b.x + reach : b.x + 0.35;
    const y0 = b.y - s.up, y1 = b.y + s.down;
    let landed = false;
    for (const e of w.enemies) {
      if (e.dead || !e.awake || this.atkHit.has(e)) continue;
      const eb = e.body;
      if (eb.x + eb.w / 2 < x0 || eb.x - eb.w / 2 > x1 || eb.y < y0 || eb.y - eb.h > y1) continue;
      this.atkHit.add(e);
      const cx = clamp(b.x + f * reach * 0.6, eb.x - eb.w / 2, eb.x + eb.w / 2), cy = clamp(b.y - 1.1, eb.y - eb.h, eb.y) - 0.15;
      const dirY = s.heavy ? 0.5 : s.flipY ? -0.55 : 0.25;
      // what the blade in hand adds: a stab in the back, a deeper cut into the poisoned
      const back = g.rule === 'backstab' && e.facing === f && e.state !== 'stun';
      const venom = g.rule === 'venom' && e.has('poison');
      const rip = this.riposteT > 0 && this.has('riposte');
      const dmg = s.dmg * this.edge * g.dmg * tm * (back ? 2 / g.dmg : 1) * (venom ? 1.5 : 1) * (rip ? KNACKS.riposte.n : 1) * rnd(0.92, 1.08);
      const res = e.hurt({ dmg, dirX: f, dirY, knock: s.knock, breach: s.breach, kind: 'sword', heavy: s.heavy, x: cx, y: cy, crit: back || venom || rip }, w);
      if (res === 'miss') continue;
      if (rip && res !== 'blocked') this.riposteT = 0;
      if (res === 'hit') {
        if (g.effect) e.afflict(g.effect, w, tm);
        if (g.rule === 'slag' && s.heavy) e.afflict('burn', w, tm);
      }
      landed = true;
      const px = cx * CELL, py = cy * CELL;
      if (res === 'blocked') {
        fx.hitstop(0.07);
        fx.shake(0.22);
        // the blade bounces off the guard
        b.vx = -f * 6;
      } else {
        fx.hitstop(res === 'dead' ? s.stop + 0.05 : s.stop);
        fx.shake(res === 'dead' ? s.shake + 0.14 : s.shake);
        fx.kick(f * (s.heavy ? 22 : 9), dirY * 10);
        fx.impact(px, py, Math.atan2(dirY, f), s.heavy ? 1.5 : 1);
        fx.light(px, py, s.heavy ? 380 : 250, 0xfff0d8, s.heavy ? 1.2 : 0.8, 0.14);
        if (s.heavy) { fx.punch(0.035, 1); fx.ring(px, py, 130, 0xffe6c8, 0.22, 0.7); }
        if (res === 'dead' && s.heavy) fx.slowmo(0.16, 0.3);
        if (res === 'dead' && this.has('harvest')) { this.hp = Math.min(this.maxHp, this.hp + this.maxHp * KNACKS.harvest.n); fx.glow(b.x * CELL, this.centerY * CELL, 1.1, 0x7dffb0, 0.3, 0.6); }
        if (this.rally > 0) {
          const back = Math.min(this.rally, dmg * 0.14);
          this.rally -= back;
          this.hp = Math.min(this.maxHp, this.hp + back);
        }
      }
    }
    if (w.shots.deflect(x0, y0, x1, y1) > 0) { w.sfx.play('clang', 0.7, 1.3); fx.hitstop(0.04); landed = true; }
    if (w.pickups.smash(x0, y0, x1, y1, f)) landed = true;
    if (!landed && !this.wallSpark) {
      // steel on stone
      const d = w.level.raycast(b.x, b.y - 1.0, f, 0, reach - 0.2);
      if (d < reach - 0.25) {
        this.wallSpark = true;
        const px = (b.x + f * d) * CELL, py = (b.y - 1.0) * CELL;
        fx.sparks(px, py, -f, -0.6, s.heavy ? 14 : 7, 0xffe0b0, 0.7);
        fx.light(px, py, 160, 0xffd9a0, 0.5, 0.1);
        w.sfx.play('clang', s.heavy ? 0.4 : 0.22, 1.5);
        if (s.heavy) { fx.debris(px, py, 4); fx.shake(0.12); }
      }
    }
  }

  /** Is a foe standing within `gap` cells in front of the hero, at the hero's height? */
  private foeAhead(w: World, gap: number): boolean {
    if (gap <= 0) return false;
    const b = this.body, f = this.facing;
    for (const e of w.enemies) {
      if (e.dead || !e.awake) continue;
      const eb = e.body, d = (eb.x - b.x) * f;
      if (d > -0.2 && d < gap + eb.w / 2 && eb.y > b.y - b.h && eb.y - eb.h < b.y) return true;
    }
    return false;
  }

  private reachMul(): number { return GEAR[this.blade].rule === 'reach' ? 1.33 : 1; }

  /** The foe an off-hand shot from (sx, sy) should bend toward: ahead, near level, in plain sight. */
  private assistTarget(w: World, sx: number, sy: number): Enemy | null {
    const f = this.facing;
    let best: Enemy | null = null, bestScore = Infinity;
    for (const e of w.enemies) {
      if (e.dead || !e.awake) continue;
      const eb = e.body;
      const dx = (eb.x - sx) * f;
      if (dx < 0.5 || dx > ASSIST_RANGE) continue;
      const dy = aimHeight(eb, sy) - sy;
      const ang = Math.abs(Math.atan2(dy, dx));
      if (ang > ASSIST_CONE) continue;
      if (!w.level.lineOfSight(sx, sy, sx + f * dx, sy + dy)) continue;
      // near and level wins: a foe straight ahead is preferred to one well above or below it
      const score = Math.hypot(dx, dy) + ang * 9 - (e === this.assistFoe ? 2.5 : 0);
      if (score < bestScore) { bestScore = score; best = e; }
    }
    return best;
  }

  /**
   * Direction and velocity for an off-hand shot. With nobody to bend toward it flies level, with `lift` taking the edge off
   * its fall; otherwise it leads the foe and allows for how far a shot of this speed and weight drops on the way.
   */
  private aimShot(w: World, sx: number, sy: number, speed: number, grav: number, lift: number) {
    const f = this.facing, e = this.assistFoe = this.assistTarget(w, sx, sy);
    if (!e) return { ux: f, uy: 0, vx: f * speed, vy: -lift, tilt: 0 };
    const eb = e.body;
    let tx = eb.x, ty = aimHeight(eb, sy);
    const t = Math.hypot(tx - sx, ty - sy) / speed;
    tx += eb.vx * t * ASSIST_LEAD;
    if (e.flying) ty += eb.vy * t * ASSIST_LEAD;
    const dx = Math.max(0.4, (tx - sx) * f), dy = ty - 0.5 * grav * t * t - sy;
    const tilt = clamp(Math.atan2(dy, dx), -ASSIST_CONE - 0.12, ASSIST_CONE + 0.12);
    const ux = f * Math.cos(tilt), uy = Math.sin(tilt);
    return { ux, uy, vx: ux * speed, vy: uy * speed, tilt };
  }

  /** The shield: up while the off-hand button is held, and for a moment after it comes up it turns blows aside. */
  private guard(w: World, dt: number) {
    const up = this.state === 'normal' && w.input.held('shoot') && !this.dead;
    this.shootBuf = 0;
    if (up && !this.guarding) {
      this.guardT = 0;
      // lowering and raising it at once is not a second parry
      this.parryArmed = this.guardDownT >= 0.3;
      w.sfx.play('draw', 0.5, 0.7);
    }
    if (!up && this.guarding) this.guardDownT = 0;
    this.guarding = up;
    if (up) { this.guardT += dt; this.aimShowT = 0.2; } else this.guardDownT += dt;
    this.aimTilt = 0;
    this.rangedReady = 1;
  }

  /** The off-hand just went off, aimed at `tilt`: the Cat's upper body plays the shot from here. */
  private offWent(tilt: number) {
    this.offT = 0;
    this.offDir = this.aimDir(tilt);
  }

  private aimDir(tilt: number) { return tilt < -CAT_HERO.aimSteep ? -1 : tilt > CAT_HERO.aimSteep ? 1 : 0; }

  private fireRanged(w: World, dt: number) {
    const b = this.body, inp = w.input, fx = w.fx;
    if (inp.hit('shoot')) this.shootBuf = 0.18;
    if (!this.ranged) {
      if (this.shootBuf > 0) { this.shootBuf = 0; w.hud.toast('No off-hand weapon yet'); w.sfx.play('deny'); }
      return;
    }
    if (this.ranged === 'shield') { this.guard(w, dt); return; }
    this.guarding = false;
    const sx = b.x, sy = b.y - 1.28;
    const busy = this.state !== 'normal';
    // Quick Hands: every wait on the off-hand runs faster
    const dt0 = dt;
    dt = this.has('quick') ? dt * KNACKS.quick.n : dt;
    this.rangedCd -= dt - dt0;
    // how fast and how heavy the shot in hand is, for the aim
    const power = this.ranged === 'bow' ? clamp01(((this.drawing ? this.drawT + dt : 0) - 0.06) / 0.56) : 1;
    const speed = this.ranged === 'bow' ? lerp(30, 56, power) : this.ranged === 'gun' ? 96 : 22;
    const grav = this.ranged === 'bow' ? 9 * (1.25 - power * 0.6) : this.ranged === 'gun' ? 0 : 3;
    const lift = this.ranged === 'bow' ? (1 - power) * 2 : this.ranged === 'gun' ? 0 : 1.2;
    const wants = !busy && (this.drawing || this.casting || this.shootBuf > 0 || this.aimShowT > 0);
    const aim = wants ? this.aimShot(w, sx, sy, speed, grav, lift) : { ux: this.facing, uy: 0, vx: this.facing * speed, vy: -lift, tilt: 0 };
    const ax = aim.ux, ay = aim.uy;
    this.aimTilt = aim.tilt;
    const mx = sx + ax * 1.15, my = sy + ay * 1.15; // muzzle
    // what the piece in hand does to the shot
    const og = GEAR[this.off ?? this.ranged], otm = TIER_MULT[this.offTier] * this.gearMul(this.off ?? this.ranged), odmg = og.dmg * otm;
    const mod: ShotMod | null = og.effect ? (og.rule === 'pool' ? { effect: og.effect, pool: og.effect, power: otm } : { effect: og.effect, power: otm }) : null;

    if (this.ranged === 'bow') {
      if (this.ammo < this.ammoMax) {
        this.regenT += dt;
        if (this.regenT >= 1.1) { this.regenT = 0; this.ammo++; }
      }
      this.rangedReady = this.ammo > 0 ? 1 : this.regenT / 1.1;
      if (busy) { this.drawing = false; return; }
      if (this.shootBuf > 0 && !this.drawing && this.rangedCd <= 0) {
        this.shootBuf = 0;
        if (this.ammo > 0) { this.drawing = true; this.drawT = 0; w.sfx.play('draw'); } else w.sfx.play('deny');
      }
      if (this.drawing) {
        this.drawT += dt;
        this.aimShowT = 0.45;
        if (this.drawT > 0.62 && this.drawT - dt <= 0.62) { fx.glow(mx * CELL, my * CELL, 0.5, 0xffd9a0, 0.2, 0.9); w.sfx.play('ui', 0.6, 1.6); }
        if (!inp.held('shoot')) {
          if (og.rule === 'twin') {
            // two arrows, a hand apart
            for (const k of [-1, 1]) {
              const c = Math.cos(k * 0.045), sn = Math.sin(k * 0.045);
              w.shots.spawn('arrow', mx, my + k * 0.16, aim.vx * c - aim.vy * sn, aim.vx * sn + aim.vy * c, lerp(16, 48, power) * odmg, power, mod);
            }
          } else w.shots.spawn('arrow', mx, my, aim.vx, aim.vy, lerp(16, 48, power) * odmg, power, mod);
          this.ammo--;
          this.regenT = 0;
          this.drawing = false;
          this.offWent(aim.tilt);
          this.rangedCd = 0.14;
          fx.kick(-ax * (3 + power * 6), -ay * (3 + power * 6));
          if (power >= 0.98) { fx.ring(mx * CELL, my * CELL, 50, 0xffd9a0, 0.18, 0.6); fx.shake(0.12); }
          w.sfx.play('bow', 0.7 + power * 0.4, 0.9 + power * 0.25);
        }
      }
    } else if (this.ranged === 'gun') {
      if (this.reloadT > 0) {
        this.reloadT -= dt;
        this.rangedReady = 1 - this.reloadT / 1.15;
        if (this.reloadT <= 0) { this.ammo = this.ammoMax; w.sfx.play('reload'); }
      } else this.rangedReady = 1;
      if (busy) return;
      if (this.shootBuf > 0 && this.rangedCd <= 0 && this.ammo > 0) {
        this.shootBuf = 0;
        this.aimShowT = 0.6;
        // with the drawn gun, the shot leaves along the line through its muzzle, still from close to his body
        const mz = this.gunMuzzle(this.aimDir(aim.tilt));
        let bx = mx, by = my;
        if (mz) {
          const along = (mz.x / CELL - sx) * ax + (mz.y / CELL - sy) * ay - GUN_FROM;
          bx = mz.x / CELL - ax * along; by = mz.y / CELL - ay * along;
        }
        w.shots.spawn('bullet', bx, by, aim.vx, aim.vy, 38 * odmg, 1, mod);
        this.offWent(aim.tilt);
        this.ammo--;
        this.rangedCd = 0.26;
        if (this.ammo <= 0) this.reloadT = 1.15;
        // recoil: a shove on the ground, a real push in the air
        b.vx -= ax * (b.onGround ? 6 : 8.5);
        if (!b.onGround) b.vy = Math.min(b.vy, b.vy * 0.4) - ay * 9;
        const px = mz ? mz.x : mx * CELL, py = mz ? mz.y : my * CELL;
        fx.glow(px + ax * 20, py + ay * 20, 1.5, 0xffc880, 0.12, 1);
        fx.glow(px, py, 0.8, 0xffffff, 0.08, 1);
        fx.trail('spark', px + ax * 44, py + ay * 44, Math.atan2(ay, ax), 2.4, 2.2, 0xffe0b0, 0.09, 1);
        fx.sparks(px, py, ax, ay, 12, 0xffc070, 1.2);
        fx.dust(px, py, 4, ax, 1.2, 0x8a8890);
        fx.light(px, py, 520, 0xffc080, 1.5, 0.16);
        fx.shake(0.34);
        fx.kick(-ax * 20, -ay * 20);
        fx.punch(0.015, 0.7);
        w.sfx.play('gun');
      }
    } else {
      // the sigil: the rift (see RIFT), cast from standing, running, the air or the middle of a strike
      this.casting = false;
      this.rangedReady = this.rangedCd > 0 ? 1 - this.rangedCd / RIFT.cooldown : 1;
      if (this.shootBuf > 0 && this.rangedCd <= 0 && (this.state === 'normal' || this.state === 'attack')) {
        this.shootBuf = 0;
        this.startRift(w, odmg, og.effect ?? '', otm, og.rule === 'pool');
      }
    }
  }

  /** Which skill slot a found skill goes into: an empty one, else the one holding the same kind, else Q. */
  skillSlotFor(id: string): number {
    const e = this.skills.indexOf(null);
    if (e >= 0) return e;
    const same = this.skills.findIndex(s => s && GEAR[s].kind === GEAR[id].kind);
    return same >= 0 ? same : 0;
  }

  /** Q and E: throws or sets down what is in that slot, if it is ready. */
  private useSkills(w: World) {
    const b = this.body;
    for (let i = 0; i < 2; i++) {
      if (!w.input.hit(i ? 'skill2' : 'skill1')) continue;
      const id = this.skills[i];
      if (!id) { w.hud.toast(`Nothing in ${i ? 'E' : 'Q'} yet: grenades and deployables are found in chests and on elites`, 2.4); w.sfx.play('deny'); continue; }
      if (this.skillCd[i] > 0) { w.sfx.play('deny', 0.6); continue; }
      const ax = w.input.axisX;
      if (ax) this.facing = ax;
      this.skillCd[i] = SKILL[id].cd;
      w.skills.use(id, this.skillTier[i], this.gearMul(id), b.x + this.facing * 0.45, b.y - 1.35, this.facing, b.vx, b.y);
    }
  }

  private startRift(w: World, dmg: number, effect: string, power: number, pool: boolean) {
    const b = this.body, ax = w.input.axisX;
    if (ax) this.facing = ax;
    this.setState('cast');
    this.rangedCd = RIFT.cooldown;
    this.rift = { dir: this.facing, ux: this.facing, uy: 0, len: RIFT.reach, dmg, effect, power, pool };
    this.riftHeld = [];
    this.jumpBuf = this.rollBuf = this.atkBuf = 0;
    b.vx = 0; b.vy = 0;
    this.riftFx ??= new RiftFx(this.eye.scene, w.fx);
    this.riftFx.palette(this.off ?? 'cast');
    this.riftFx.start(b.x * CELL, b.y * CELL, this.facing);
    w.fx.hitstop(RIFT.freeze / 60);
    w.sfx.play('charge', 1, 0.8);
  }

  /**
   * The cut: from his hand toward the foe the aim bends to (level when there is none, as the bow and gun aim), as far
   * as the next wall, striking and holding everything in the band along it. The band is `up` on the upper side of the
   * line and `down` on the lower, measured square to it.
   */
  private riftCut(w: World) {
    const b = this.body, S = RIFT, R = this.rift, L = w.level, fx = w.fx;
    const hx = b.x + S.handX * R.dir, hy = b.y - S.cutY;
    // the aim: toward the chosen foe's middle, within the bow's cone; level when nobody is there
    const e0 = this.assistFoe = this.assistTarget(w, hx, hy);
    let tilt = 0;
    if (e0) tilt = clamp(Math.atan2(e0.body.y - e0.body.h / 2 - hy, Math.max(0.4, (e0.body.x - hx) * R.dir)), -S.aimCone, S.aimCone);
    if (Math.abs(tilt) < S.aimSnap) tilt = 0;
    const ux = R.dir * Math.cos(tilt), uy = Math.sin(tilt);
    R.ux = ux; R.uy = uy;
    // as far as the next wall: level cuts trace a little higher, so a bump in the floor does not stop them
    const lift = tilt === 0 ? S.traceY - S.cutY : 0;
    let len = 0.3;
    while (len < S.reach && !L.solid(Math.floor(hx + ux * (len + 0.5)), Math.floor(hy - lift + uy * (len + 0.5)))) len += 0.25;
    R.len = len;
    // square to the line, the upper side first
    const nx = R.dir * uy, ny = -Math.cos(tilt);
    for (const e of w.enemies) {
      if (e.dead || !e.awake) continue;
      const eb = e.body, ey = eb.y - eb.h / 2, dx = eb.x - hx, dy = ey - hy;
      const along = dx * ux + dy * uy, side = dx * nx + dy * ny;
      if (along < -S.margin - eb.w / 2 - S.handX || along > len + eb.w / 2 + S.margin) continue;
      if (side > S.up || side < -S.down - eb.h / 2) continue;
      const res = e.hurt({ dmg: S.cut * R.dmg, dirX: R.dir, dirY: 0, knock: 0, breach: 9, kind: 'rift', x: eb.x, y: ey }, w);
      if (res !== 'hit' && res !== 'dead') continue;
      this.riftFx!.mark(eb.x * CELL, ey * CELL);
      if (res === 'dead') continue;
      if (!e.boss) e.pinT = (S.burstAt - S.windup + 2) / 60;
      eb.vx = 0; eb.vy = 0;
      this.riftHeld.push(e);
    }
    const ex = hx + ux * len, ey = hy + uy * len;
    w.pickups.smash(Math.min(hx, ex), Math.min(hy, ey) - 0.6, Math.max(hx, ex), Math.max(hy, ey) + 0.6, R.dir);
    fx.hitstop((this.riftHeld.length ? 9 : 5) / 60);
    this.riftFx!.cut(this.riftLine());
    w.sfx.play('cast', 1.1, 0.7);
    w.sfx.play('swingHeavy', 0.8, 1.3);
  }

  /** The cut as the effects draw it, in pixels: from his hand along the aim. */
  private riftLine() {
    const b = this.body, R = this.rift, S = RIFT;
    return { dir: R.dir, ux: R.ux, uy: R.uy, x: (b.x + S.handX * R.dir) * CELL, y: (b.y - S.cutY) * CELL, len: Math.max(0.5, R.len) * CELL };
  }

  /** The burst: everyone the cut still holds is let go at once, thrown away from him. */
  private riftBurst(w: World) {
    const b = this.body, S = RIFT, R = this.rift, fx = w.fx;
    let n = 0;
    for (const e of this.riftHeld) {
      if (e.dead) continue;
      e.pinT = 0;
      n++;
      const eb = e.body, ey = eb.y - eb.h / 2, dir = Math.sign(eb.x - b.x) || R.dir;
      this.riftFx!.burst(eb.x * CELL, ey * CELL, 1);
      const res = e.hurt({ dmg: S.burst * R.dmg, dirX: dir, dirY: -0.45, knock: S.knock, breach: 9, kind: 'rift', heavy: true, x: eb.x, y: ey }, w);
      if (res === 'hit' && R.effect) e.afflict(R.effect as never, w, R.power);
      if (R.pool && R.effect) w.pools.spawn(eb.x, eb.y, 2.3, R.effect as never, 5, R.power);
    }
    this.riftHeld = [];
    this.riftFx!.release(this.riftLine(), n);
    w.sfx.play(n ? 'explode' : 'cast', n ? 0.9 : 0.6, n ? 1.25 : 1.5);
    if (n) { fx.hitstop(13 / 60); fx.punch(0.04, 1); fx.slowmo(S.slowmo, S.slowRate); }
    // the release kicks him back a step
    b.vx = -R.dir * S.kickBack;
  }

  // ---- simulation --------------------------------------------------------------------------------------------------------

  update(dt: number, w: World) {
    const b = this.body, inp = w.input, L = w.level, fx = w.fx;
    this.prevX = b.x;
    this.prevY = b.y;
    if (this.arriving > 0) {
      this.arriving = Math.max(0, this.arriving - dt);
      b.vx = 0;
      this.invuln = Math.max(this.invuln, 0.6);
      return;
    }
    this.stateT += dt;
    this.invuln -= dt;
    this.rollCd -= dt;
    this.rangedCd -= dt;
    for (let i = 0; i < 2; i++) this.skillCd[i] = Math.max(0, this.skillCd[i] - dt * (this.has('quick') ? KNACKS.quick.n : 1));
    if (!this.dead && (this.state === 'normal' || this.state === 'attack')) this.useSkills(w);
    this.jumpBuf -= dt;
    this.rollBuf -= dt;
    this.atkBuf -= dt;
    this.shootBuf -= dt;
    this.coyote -= dt;
    this.jumpT += dt;
    this.aimShowT -= dt;
    this.offT += dt;
    this.guardInv -= dt;
    this.riposteT -= dt;
    this.hasteT -= dt;
    this.prevLag = this.stepLag;
    this.stepLag *= Math.exp(-20 * dt);
    this.hurtFlash = Math.max(0, this.hurtFlash - dt * 2.2);
    if (this.rally > 0) {
      this.rallyT -= dt;
      if (this.rallyT <= 0) this.rally = Math.max(0, this.rally - 30 * dt);
    }

    if (this.dead) {
      this.deadT += dt;
      b.vx = approach(b.vx, 0, (b.onGround ? 40 : 4) * dt);
      b.vy += (GRAV - DRAG * b.vy) * dt;
      stepBody(L, b, dt);
      if (this.deadT < 1 && Math.random() < 0.3) fx.bleed(b.x * CELL, (b.y - 0.4) * CELL, 1, 90);
      return;
    }

    const ax = inp.axisX, ay = inp.axisY;
    if (inp.hit('jump')) this.jumpBuf = JUMP_BUF;
    if (inp.hit('roll')) this.rollBuf = 0.3;
    if (inp.hit('attack')) this.atkBuf = 0.28;
    const wasGround = b.onGround;
    if (b.onGround && this.state !== 'ladder') this.groundY = b.y;
    if (b.onGround) { this.coyote = COYOTE; this.airJumps = 1; this.airDash = 1; this.airSwings = 0; }

    switch (this.state) {
      case 'normal': {
        const aiming = this.drawing || this.casting || this.guarding;
        const slow = aiming ? 0.5 : 1;
        b.vx = approach(b.vx, ax * RUN * slow * (this.hasteT > 0 ? KNACKS.tailwind.n : 1), (b.onGround ? (ax ? ACC_G : DEC_G) : ax ? ACC_A : DEC_A) * dt);
        if (ax) this.facing = ax;
        this.comboT -= dt;
        if (this.comboT <= 0) this.nextAtk = 0;

        // ladders
        const cx = Math.floor(b.x);
        if (ay < 0 && L.climbable(cx, Math.floor(b.y - 0.6)) && !aiming) { this.enterLadder(cx); break; }
        // (what lies under a step he stands on is a floor further down than his feet)
        const floor = L.stepAt(b.x, b.y)?.floor ?? b.y;
        if (ay > 0 && b.onGround && L.climbable(cx, Math.floor(floor + 0.1)) && this.jumpBuf <= 0) { this.enterLadder(cx); b.y = floor + 0.12; break; }

        if (this.jumpBuf > 0) {
          const onPlank = b.onGround && !this.solidUnderFeet(w);
          if (ay > 0 && onPlank) { b.y = floor; b.dropT = 0.22; b.onGround = false; this.coyote = 0; this.jumpBuf = 0; b.vy = 2; }
          else if (ay > 0 && !b.onGround && this.coyote <= 0) { this.jumpBuf = 0; this.setState('slam'); b.vx = 0; b.vy = 0; break; }
          else if (this.coyote > 0) this.jump(w, false);
          else if (this.airJumps > 0) this.jump(w, true);
        }
        if (!inp.held('jump') && b.vy < 0 && !this.jumpCut && this.jumpT > 0.05) { b.vy *= 0.5; this.jumpCut = true; }

        if (this.rollBuf > 0 && this.rollCd <= 0) {
          if (b.onGround || this.coyote > 0) { this.startRoll(w, ax || this.facing, false); break; }
          if (this.airDash > 0) { this.startRoll(w, ax || this.facing, true); break; }
        }
        if (this.atkBuf > 0) { this.startAttack(w); break; }
        if (inp.hit('flask')) {
          if (this.flasks > 0 && this.hp < this.maxHp) { this.setState('flask'); break; }
          w.sfx.play('deny');
        }
        b.vy += (GRAV - DRAG * b.vy) * dt;
        stepBody(L, b, dt);
        this.tryMantle(w, ax);
        this.tryCatch(w, ay);
        break;
      }

      case 'roll': {
        const t = this.stateT / this.rollLen;
        const sp = this.rollAir ? lerp(DASH_V0, DASH_V1, t) : lerp(ROLL_V0, ROLL_V1, t);
        b.vx = this.rollDir * sp;
        if (this.rollAir && t < 0.75) b.vy = 0;
        else b.vy += (GRAV - DRAG * b.vy) * dt;
        stepBody(L, b, dt);
        this.trailT -= dt;
        if (this.trailT <= 0) {
          this.trailT = 0.028;
          const py = (b.y - 0.45) * CELL;
          fx.trail('spark', b.x * CELL - this.rollDir * 10, py + rnd(-14, 14), this.rollDir > 0 ? 0 : Math.PI, 1.3, 0.7, this.rollAir ? 0xffc080 : 0xbfd0ff, 0.16, 0.45);
          if (b.onGround && Math.random() < 0.5) fx.dust(b.x * CELL, b.y * CELL, 1, -this.rollDir, 0.7);
        }
        // jump out of a roll keeps the speed
        if (this.jumpBuf > 0 && (b.onGround || this.coyote > 0) && this.stateT > 0.1 && this.stand(w)) {
          this.setState('normal');
          this.rollCd = ROLL_CD;
          this.jump(w, false);
          b.vx = this.rollDir * RUN * 1.25;
          break;
        }
        if (this.stateT >= this.rollLen) {
          if (this.stand(w)) {
            this.setState('normal');
            this.rollCd = this.rollAir ? 0.15 : ROLL_CD;
            b.vx = this.rollDir * RUN * (ax === this.rollDir ? 1 : 0.55);
          } else {
            // still under something low: keep going until there is room to stand
            b.vx = this.rollDir * ROLL_V1;
          }
        }
        break;
      }

      case 'attack': {
        const s = SWINGS[this.atk], t = this.stateT;
        const end = s.wind + s.active;
        if (b.onGround) {
          // the lunge closes the distance; it does not carry the hero through whoever it is aimed at
          if (t < end) b.vx = approach(b.vx, this.foeAhead(w, LUNGE_STOP) ? 0 : this.facing * s.lunge, 220 * dt);
          else b.vx = approach(b.vx, ax * RUN * 0.2, 70 * dt);
        } else {
          b.vx = approach(b.vx, ax * RUN * 0.75, ACC_A * dt);
          // the first strokes in the air hang for a moment
          if (b.vy > 0 && t < end + 0.06 && this.airSwings <= 3) b.vy *= Math.exp(-14 * dt);
        }
        b.vy += (GRAV - DRAG * b.vy) * dt;
        stepBody(L, b, dt);
        if (!this.swung && t >= s.wind) {
          this.swung = true;
          const f = this.facing;
          const g = GEAR[this.blade];
          const col = g.base ? 0xfff1d6 : g.tint;
          if (this.cat && this.catOn) {
            // his drawn trail round the shoulder, and a warm echo of it, as the old crescent had
            const T = CAT_HERO, fs = CAT_FX.sheets.slash, tr = (this.atkAir ? CAT_TRAILS.air : CAT_TRAILS.ground)[this.atk];
            const fr = [tr[0], tr[1], tr[1], tr[2], tr[2]], life = T.trailLife * (s.heavy ? 1.33 : 1), k = CAT_FX.scale * T.trailScale;
            const tx = b.x * CELL, ty = b.y * CELL - CAT_SHOULDER;
            fx.drawn('catfx_slash', fr, tx, ty, fs.px / fs.fw, fs.py / fs.fh, 0, k * 1.06, f < 0, 0xff9a4a, life * 1.5, 0.45);
            fx.drawn('catfx_slash', fr, tx, ty, fs.px / fs.fw, fs.py / fs.fh, 0, k, f < 0, col, life);
          } else fx.slash((b.x + f * 0.35) * CELL, (b.y - 1.12) * CELL, f > 0 ? s.rot : -s.rot, s.reach * this.reachMul() * CELL * 1.02, f < 0, s.flipY, s.heavy, col);
          // the Slagbrand's third stroke leaves the floor burning in front of the hero
          if (g.rule === 'slag' && s.heavy) w.pools.spawn(b.x + f * 1.7, b.y, 1.7, 'burn', 3.5, TIER_MULT[this.bladeTier] * this.gearMul(this.blade));
          fx.kick(f * (s.heavy ? 10 : 4), 0);
          w.sfx.play(s.heavy ? 'swingHeavy' : 'swing', 1, this.atk === 1 ? 1.12 : 1);
          if (s.heavy && b.onGround) fx.dust((b.x + f * 1.6) * CELL, b.y * CELL, 5, f, 1.3);
        }
        if (t >= s.wind && t < end) this.swingHits(w, s);
        if (t >= end || t < s.wind) {
          if (this.rollBuf > 0 && this.rollCd <= 0 && (b.onGround || this.airDash > 0)) { this.endAttack(); this.startRoll(w, ax || this.facing, !b.onGround); break; }
        }
        if (t >= end) {
          if (this.jumpBuf > 0 && (this.coyote > 0 || this.airJumps > 0)) { this.endAttack(); this.setState('normal'); this.jump(w, this.coyote <= 0); break; }
          if (this.atkBuf > 0 && t >= end + s.rec * (this.atk === 2 ? 0.8 : 0.42)) {
            this.nextAtk = (this.atk + 1) % SWINGS.length;
            this.startAttack(w);
            break;
          }
        }
        if (t >= end + s.rec) { this.endAttack(); this.setState('normal'); }
        break;
      }

      case 'ladder': {
        const cx = Math.floor(b.x);
        b.x = damp(b.x, cx + 0.5, 22, dt);
        b.vx = 0;
        b.vy = ay * 7.2;
        this.ladderPhase += b.vy * dt * 3.2;
        this.airJumps = 1; this.airDash = 1;
        let ny = b.y + b.vy * dt;
        if (b.vy < 0) {
          if (!L.climbable(cx, Math.floor(ny - 0.05))) {
            // over the top: step onto whatever the ladder leads to
            ny = Math.floor(ny - 0.05) + 1;
            b.y = ny; b.vy = 0; b.onGround = true;
            this.setState('normal');
            break;
          }
          if (L.solid(cx, Math.floor(ny - b.h))) ny = b.y;
        } else if (b.vy > 0) {
          if (L.solid(cx, Math.floor(ny))) { b.y = Math.floor(ny); b.vy = 0; b.onGround = true; this.setState('normal'); break; }
          if (!L.climbable(cx, Math.floor(ny - 0.05)) && !L.climbable(cx, Math.floor(ny + 0.3))) { b.y = ny; this.setState('normal'); break; }
        }
        b.y = ny;
        b.onGround = false;
        if (this.jumpBuf > 0) {
          this.setState('normal');
          if (ay > 0) { this.jumpBuf = 0; b.vy = 3; } else { this.coyote = COYOTE; this.jump(w, false); b.vx = ax * RUN * 0.8; }
          break;
        }
        if (this.rollBuf > 0 && ax) { this.setState('normal'); this.startRoll(w, ax, true); this.airDash = 0; break; }
        if (this.atkBuf > 0) { this.setState('normal'); this.startAttack(w); }
        break;
      }

      case 'mantle': {
        const t = clamp01(this.stateT / 0.15), m = this.mant;
        const ey = 1 - (1 - t) * (1 - t), ex = t * t;
        b.x = lerp(m.sx, m.tx, ex);
        b.y = lerp(m.sy, m.ty, ey);
        b.vx = b.vy = 0;
        if (t >= 1) {
          b.x = m.tx; b.y = m.ty;
          b.onGround = true;
          b.vx = this.facing * RUN * 0.7;
          this.setState('normal');
        }
        break;
      }

      case 'hurt': {
        b.vx = approach(b.vx, 0, (b.onGround ? 50 : 8) * dt);
        b.vy += (GRAV - DRAG * b.vy) * dt;
        stepBody(L, b, dt);
        if (this.stateT > 0.24) this.setState('normal');
        break;
      }

      case 'flask': {
        b.vx = approach(b.vx, ax * RUN * 0.35, ACC_G * dt);
        if (ax) this.facing = ax;
        b.vy += (GRAV - DRAG * b.vy) * dt;
        stepBody(L, b, dt);
        if (this.stateT >= 0.36 && this.stateT - dt < 0.36) {
          this.flasks--;
          this.heal(this.maxHp * 0.6 * (this.has('draught') ? KNACKS.draught.n : 1));
          const px = b.x * CELL, py = this.centerY * CELL;
          fx.ring(px, py, 110, 0x7dffb0, 0.4, 0.7);
          fx.glow(px, py, 1.8, 0x48d98c, 0.5, 0.8);
          for (let i = 0; i < 16; i++) fx.ember(px + rnd(-26, 26), py + rnd(-30, 40), 0, -120, 1, 0x7dffb0, 1.4);
          fx.light(px, py, 340, 0x60ffa0, 0.9, 0.5);
          w.sfx.play('heal');
        }
        if (this.rollBuf > 0 && this.rollCd <= 0 && b.onGround && this.stateT < 0.3) { this.startRoll(w, ax || this.facing, false); break; }
        if (this.stateT > 0.62) this.setState('normal');
        break;
      }

      case 'slam': {
        if (this.stateT < 0.09) { b.vx = 0; b.vy = 0; break; }
        b.vx = 0;
        b.vy = 40;
        stepBody(L, b, dt);
        this.trailT -= dt;
        if (this.trailT <= 0) { this.trailT = 0.02; fx.trail('spark', b.x * CELL + rnd(-12, 12), (b.y - 1.2) * CELL, Math.PI / 2, 1.6, 0.8, 0xffd9a8, 0.18, 0.6); }
        if (b.onGround) {
          const px = b.x * CELL, py = b.y * CELL;
          // the slam, and what a brand makes it leave, follow Grit
          const grit = statMul(this.stats.grit);
          for (const e of w.enemies) {
            if (e.dead || !e.awake) continue;
            const dx = e.body.x - b.x;
            if (Math.abs(dx) < 2.7 && Math.abs(e.body.y - b.y) < 1.6) {
              e.hurt({ dmg: 32 * grit * (this.has('landing') ? KNACKS.landing.n : 1), dirX: Math.sign(dx) || 1, dirY: -1, knock: 10, breach: 3, kind: 'slam', heavy: true, x: e.body.x, y: e.body.y - 0.4 }, w);
            }
          }
          w.pickups.smash(b.x - 2.4, b.y - 1.5, b.x + 2.4, b.y + 0.3, 0);
          const brand = this.slam ? GEAR[this.slam].effect : undefined;
          if (brand) {
            w.pools.spawn(b.x, b.y, 3, brand, 5, grit);
            fx.ring(px, py - 6, 230, GEAR[this.slam!].tint, 0.4, 0.8);
          }
          fx.ring(px, py - 6, 190, 0xffe6c8, 0.32, 0.8);
          fx.dust(px - 30, py, 7, -1, 2);
          fx.dust(px + 30, py, 7, 1, 2);
          fx.debris(px, py - 4, 10, 0x8a8f9f, 1.2);
          fx.sparks(px, py - 4, 0, -1, 14, 0xffe0b0, 0.8);
          fx.light(px, py, 380, 0xffe0c0, 1, 0.2);
          fx.shake(0.6);
          fx.kick(0, 26);
          fx.hitstop(0.07);
          fx.punch(0.03, 0.8);
          w.sfx.play('slam');
          this.landK = 1;
          this.recoverT = 0.2;
          this.setState('recover');
        }
        break;
      }

      case 'cast': {
        const S = RIFT, t = this.stateT * 60, t0 = t - dt * 60, at = (k: number) => t >= k && t0 < k, F = this.riftFx!;
        if (t < S.burstAt) { b.vx = 0; b.vy = 0; }
        else {
          b.vx = approach(b.vx, 0, 30 * dt);
          b.vy += (GRAV - DRAG * b.vy) * dt;
          stepBody(L, b, dt);
        }
        if (t < S.windup) F.charge(b.x * CELL, b.y * CELL, t / S.windup);
        if (at(S.windup)) this.riftCut(w);
        if (t >= S.windup && t < S.burstAt) {
          F.hold();
          // more lines cross each held foe while the rift hangs open
          if (Math.floor((t - S.windup - 2) / 5) !== Math.floor((t0 - S.windup - 2) / 5)) {
            for (const e of this.riftHeld) if (!e.dead) F.mark((e.body.x + rnd(-0.3, 0.3)) * CELL, (e.body.y - e.body.h / 2 + rnd(-0.4, 0.4)) * CELL, true);
            if (this.riftHeld.length) w.sfx.play('hit', 0.35, 1.6 + (t - S.windup) / 40);
          }
        }
        if (at(S.burstAt)) this.riftBurst(w);
        if (t >= S.burstAt + S.cancelAfter && (this.rollBuf > 0 || this.jumpBuf > 0 || this.atkBuf > 0)) { this.setState('normal'); break; }
        if (t >= S.end) this.setState('normal');
        break;
      }

      case 'recover': {
        b.vx = approach(b.vx, 0, 90 * dt);
        b.vy += (GRAV - DRAG * b.vy) * dt;
        stepBody(L, b, dt);
        if (this.stateT >= this.recoverT) this.setState('normal');
        break;
      }
    }

    // up or down a low step without leaving the ground: his feet are there at once, and the picture of him follows
    if (wasGround && b.onGround) this.stepLag += this.prevY - b.y;

    this.stepping = w.input.axisX !== 0;
    this.fireRanged(w, dt);

    // landing and footsteps
    if (!wasGround && b.onGround && this.state !== 'slam' && this.state !== 'recover') {
      const k = clamp01((b.landSpeed - 6) / 14);
      this.landK = Math.max(this.landK, 0.35 + 0.65 * k);
      fx.dust(b.x * CELL, b.y * CELL, 2 + Math.round(k * 5), 0, 0.8 + k);
      w.sfx.play('land', 0.4 + k * 0.8);
      if (k > 0.75) fx.shake(0.14);
    }
    if (b.onGround && this.state === 'normal') {
      this.stepAcc += Math.abs(b.vx) * dt;
      if (this.stepAcc > 1.55) {
        this.stepAcc = 0;
        w.sfx.play('step', 0.7 + Math.random() * 0.5);
        if (Math.random() < 0.6) fx.dust(b.x * CELL - this.facing * 10, b.y * CELL, 1, -this.facing, 0.5);
      }
    }
  }

  private endAttack() {
    this.nextAtk = (this.atk + 1) % SWINGS.length;
    this.comboT = this.atk === SWINGS.length - 1 ? 0 : 0.42;
    if (this.atk === SWINGS.length - 1) this.nextAtk = 0;
  }

  private enterLadder(cx: number) {
    this.setState('ladder');
    this.body.vx = 0;
    this.body.vy = 0;
    this.drawing = this.casting = false;
    void cx;
  }

  private solidUnderFeet(w: World) {
    const b = this.body, L = w.level;
    const x0 = Math.floor(b.x - b.w / 2 + 0.001), x1 = Math.floor(b.x + b.w / 2 - 0.001), cy = Math.floor((L.stepAt(b.x, b.y)?.floor ?? b.y) + 0.05);
    for (let cx = x0; cx <= x1; cx++) if (L.solid(cx, cy)) return true;
    return false;
  }

  /** Catches a ledge up to a cell above reach and vaults onto it. */
  private tryMantle(w: World, ax: number) {
    const b = this.body, L = w.level;
    if (b.onGround || this.state !== 'normal' || b.vy < -5) return;
    const dir = b.wallDir || 0;
    if (!dir || ax !== dir) return;
    const wx = Math.floor(b.x + dir * (b.w / 2 + 0.2));
    const hx = Math.floor(b.x);
    for (let ry = Math.floor(b.y - MANTLE_REACH); ry <= Math.floor(b.y - 0.15); ry++) {
      if (!L.solid(wx, ry) || L.solid(wx, ry - 1) || L.solid(wx, ry - 2)) continue;
      if (b.y - ry > MANTLE_REACH || b.y <= ry) continue;
      if (L.solid(hx, ry - 1) || L.solid(hx, ry - 2)) continue;
      this.mant.sx = b.x; this.mant.sy = b.y;
      this.mant.tx = wx + 0.5 - dir * 0.12; this.mant.ty = ry;
      this.facing = dir;
      this.setState('mantle');
      w.sfx.play('jump', 0.6, 0.8);
      w.fx.dust((wx + (dir > 0 ? 0 : 1)) * CELL, ry * CELL, 3, -dir, 0.7);
      return;
    }
  }

  /**
   * Catches the lip of a catwalk (or a ladder top) that a jump falls short of, and pulls up onto it.
   */
  private tryCatch(w: World, ay: number) {
    const b = this.body, L = w.level;
    if (b.onGround || this.state !== 'normal' || b.dropT > 0 || ay > 0) return;
    if (b.vy < -4 || b.vy > 7) return; // only around the top of a jump, never on a real fall
    const ry = Math.ceil(b.y - CATCH_REACH);
    if (ry >= b.y) return;
    for (const cx of [Math.floor(b.x), Math.floor(b.x + this.facing * b.w / 2), Math.floor(b.x - this.facing * b.w / 2)]) {
      if (!L.oneWayTop(cx, ry) || L.solid(cx, ry - 1) || L.solid(cx, ry - 2)) continue;
      this.mant.sx = b.x; this.mant.sy = b.y;
      this.mant.tx = clamp(b.x, cx + b.w / 2, cx + 1 - b.w / 2); this.mant.ty = ry;
      this.setState('mantle');
      w.sfx.play('jump', 0.6, 0.8);
      w.fx.dust(this.mant.tx * CELL, ry * CELL, 3, 0, 0.7);
      return;
    }
  }

  // ---- presentation ------------------------------------------------------------------------------------------------------

  render(dt: number, alpha: number, w: World) {
    const b = this.body, rig = this.rig;
    this.animT += dt;
    const x = lerp(this.prevX, b.x, alpha) * CELL, y = lerp(this.prevY + this.prevLag, b.y + this.stepLag, alpha) * CELL;
    this.rx = x; this.ry = y;
    const speedK = clamp01(Math.abs(b.vx) / RUN);
    this.runPhase += dt * (4 + 15 * speedK) * (b.onGround ? 1 : 0.4);
    this.landK = Math.max(0, this.landK - dt * 5);

    let pose: Pose, rate = 26;
    rig.ikF = rig.ikB = null;
    rig.weaponAbs = rig.offhandAbs = null;
    rig.hideWeapon = false;
    const st = this.state;
    if (this.dead) { pose = b.onGround ? poses.heroDead(this.deadT) : poses.heroHurt(1); rate = 14; }
    else if (st === 'roll') { pose = poses.heroRoll(this.stateT / this.rollLen); rate = 60; }
    else if (st === 'attack') {
      const s = SWINGS[this.atk], end = s.wind + s.active;
      pose = poses.heroSwing(this.atk, s.wind / end, clamp01(this.stateT / end), clamp01((this.stateT - end) / s.rec), !b.onGround);
      rate = this.stateT < end + 0.03 ? 90 : 22;
    }
    else if (st === 'ladder') { pose = poses.heroLadder(this.ladderPhase); rate = 30; }
    else if (st === 'mantle') { pose = poses.heroMantle(this.stateT / 0.15); rate = 50; }
    else if (st === 'hurt') { pose = poses.heroHurt(1 - this.stateT / 0.24); rate = 50; }
    else if (st === 'flask') pose = poses.heroFlask(this.stateT / 0.62);
    else if (st === 'slam') { pose = poses.heroSlam(); rate = 50; }
    else if (!b.onGround) pose = poses.heroJump(b.vy);
    else if (this.landK > 0.05 && speedK < 0.5) pose = poses.heroLand(this.landK);
    else if (speedK > 0.06) pose = poses.heroRun(this.runPhase, speedK);
    else pose = poses.heroIdle(this.animT);

    if (rate >= 90) copyPose(rig.pose, pose);
    else blendPose(rig.pose, pose, 1 - Math.exp(-rate * dt));
    // the turn in a roll must not be smoothed, or it would unwind backwards at the end
    rig.pose.spin = st === 'roll' ? pose.spin : 0;

    // off-hand aim
    const aiming = (this.drawing || this.casting || this.guarding || this.aimShowT > 0) && this.ranged && st === 'normal' && !this.dead;
    rig.hideOffhand = !aiming;
    if (aiming) {
      const la = this.aimTiltS = damp(this.aimTiltS, this.aimTilt, 22, dt); // aim in the puppet's own frame
      const reach = 28;
      const shx = (rig.shoulder.x - x) * this.facing, shy = rig.shoulder.y - y;
      const ux = Math.cos(la), uy = Math.sin(la);
      rig.pose.head = clamp(Math.atan2(uy, Math.abs(ux) + 0.4) * 0.6, -0.5, 0.5);
      if (this.ranged === 'bow') {
        const pull = this.drawing ? clamp01(this.drawT / 0.62) : 0;
        rig.ikB = { x: shx + ux * reach, y: shy + uy * reach };
        rig.ikF = { x: shx + ux * (reach - 9 - pull * 15), y: shy + uy * (reach - 9 - pull * 15) };
        rig.offhandAbs = la;
        rig.hideWeapon = true;
      } else if (this.ranged === 'shield') {
        // held out in front, upright, a little below the shoulder
        rig.ikB = { x: shx + reach * 0.62, y: shy + 7 };
        rig.offhandAbs = 0;
      } else if (this.ranged === 'gun') {
        const kickBack = clamp01((this.rangedCd - 0.1) / 0.16);
        rig.ikB = { x: shx + ux * (reach - kickBack * 10), y: shy + uy * (reach - kickBack * 10) - kickBack * 7 };
        rig.offhandAbs = la - kickBack * 0.5;
      } else {
        rig.ikB = { x: shx + ux * reach * 0.92, y: shy + uy * reach * 0.92 };
        rig.offhandAbs = la;
      }
    }

    rig.visible = !(this.invuln > 0 && !this.dead && Math.floor(this.invuln * 22) % 2 === 0);
    // he carries no sword between strikes
    if (this.cat && this.catOn && st !== 'attack' && st !== 'slam') rig.hideWeapon = true;
    rig.apply(x, y, this.facing, dt);

    if (this.cat && this.catOn) {
      this.renderCat(dt, x, y, speedK, w);
    } else {
      this.eye.setPosition(rig.headPos.x + this.facing * 7, rig.headPos.y - 1).setVisible(rig.visible && !this.dead);
      this.eye.setAlpha(0.7 + 0.2 * Math.sin(this.animT * 7));
      this.drawScarf(dt, w);
    }
    if (this.casting) {
      const k = clamp01(this.castT / 0.34);
      w.lighting.add(rig.handB.x, rig.handB.y, 150 + 180 * k, 0xff9040, 0.4 + 0.6 * k);
    }
    // the hero carries a little light so the action is never lost in the dark
    w.lighting.add(x, y - 44, 400, 0xfff0dc, this.dead ? 0.22 : 0.46);
    // and a tight one on his body, so he reads against a dark wall (FIGHTER_LIGHT)
    const FL = FIGHTER_LIGHT;
    if (FL.on && !this.dead) w.lighting.add(x, y - FL.hero.up, FL.hero.r, FL.color, FL.hero.i);
  }

  /** Shows the Cat or the old puppet. */
  setCat(on: boolean) {
    if (!this.cat) return;
    this.catOn = on;
    this.rig.only = on ? CAT_PARTS : null;
    // the old hero's sword back in his hand (the Cat's own drawing of it is put on in each strike frame)
    if (!on) this.rig.setPartTexture('weapon', 'hero_sword');
    this.cat.img.setVisible(on);
    if (!on) this.catUp?.img.setVisible(false);
    this.eye.setVisible(!on);
    if (on) this.scarf.clear();
  }

  /**
   * Picks and places the Cat's frame. Moves with a clock of their own (the roll, the air dash, the ledge pull-up,
   * a hurt, the flask, the death) are scrubbed by it, so the drawing ends when the move does; the walk, run and
   * ladder follow the ground he covers. The strikes are scrubbed by the strike's clock, with his drawing of the sword
   * he has laid on the stand-in blade; the off-hand weapons lay his upper body over the legs (renderCatUpper).
   */
  private renderCat(dt: number, x: number, y: number, speedK: number, w: World) {
    const g = this.cat!, b = this.body, st = this.state, T = CAT_HERO;
    const flash = this.rig.flashT > 0, visible = this.rig.visible;
    let f = this.facing, px = x, py = y;
    const ground = b.onGround, normal = st === 'normal' && !this.dead;
    const aiming = this.drawing || this.casting || this.guarding;
    const still = normal && ground && speedK <= 0.06;
    this.stillT = still ? this.stillT + dt : 0;

    // the one-off moves between loops: start them, and drop them when something else takes over
    if (normal && ground && !this.catGround) this.catOnce = b.landSpeed > T.hardLandSpeed ? 'land_hard' : 'land';
    // out of a strike into a run: the join from that strike's settle (H23)
    else if (normal && ground && this.catWas === 'attack' && !this.atkAir && speedK > 0.12) { this.catOnce = 'join'; this.catJoin = this.atk; }
    else if (normal && ground && T.transitions && !aiming) {
      if (f !== this.catFacing && this.catRun && speedK > 0.25) { this.catOnce = 'turn'; this.catOnceF = this.catFacing; }
      else if (!this.catOnce && this.catSpeed <= 0.06 && speedK > 0.06 && speedK > this.catSpeed) this.catOnce = 'start';
      else if (!this.catOnce && this.catRun && speedK < 0.45 && speedK < this.catSpeed - 0.01) this.catOnce = 'stop';
    }
    if (!normal || !ground) this.catOnce = '';
    else if (this.catOnce === 'land' && speedK > 0.3) this.catOnce = '';
    else if (this.catOnce === 'land_hard' && speedK > 0.5) this.catOnce = '';
    else if (this.catOnce === 'start' && speedK <= 0.06) this.catOnce = '';
    else if (this.catOnce === 'stop' && speedK > this.catSpeed + 0.02) this.catOnce = '';
    else if (this.catOnce === 'turn' && f === this.catOnceF) this.catOnce = '';
    else if (this.catOnce === 'join' && speedK < 0.08) this.catOnce = '';
    this.catWas = st;
    this.catGround = ground; this.catSpeed = speedK; this.catFacing = f;
    this.catDeadT = this.dead && ground ? this.catDeadT + dt : 0;

    if (this.dead) {
      // thrown back through the air, then the death once he lands
      if (!ground) g.hold('hurt', 7 + (this.deadT > 0.15 ? 1 : 0));
      else g.scrub('death', 0, 15, this.catDeadT / (clipTicks('death', 0, 15) / 60));
    } else if (st === 'roll') {
      if (this.rollAir) g.scrub('air', 10, 15, this.stateT / this.rollLen);
      else g.scrub('roll', 0, 15, this.stateT / this.rollLen);
    } else if (st === 'ladder') {
      // the phase falls as he climbs, and the sheet is drawn climbing up
      g.hold('ladder', -(this.ladderPhase / 3.2) * CELL / T.ladderCyclePx * 12);
    } else if (st === 'mantle') {
      // the drawing hauls him up from hanging below the lip to standing on it, so it is pinned to the ledge
      g.scrub('ladder_ends', 10, 15, this.stateT / 0.15);
      py = this.mant.ty * CELL + 150 * 0.41;
    } else if (st === 'hurt') {
      g.scrub('hurt', 0, 6, this.stateT / 0.24);
    } else if (st === 'flask') {
      g.scrub('flask', 0, 15, this.stateT / 0.62);
    } else if (st === 'recover') {
      // the slam's impact, and rising out of it (H22 frames 9 to 16)
      g.scrub('slam', 8, 15, this.stateT / Math.max(this.recoverT, 0.01));
    } else if (st === 'attack') {
      // each strike on its own sheet, scrubbed by the strike's clock so the drawn blow lands on the game's tick
      const [anim, a, z]: [CatAnim, number, number] = !this.atkAir
        ? ([['sword1', 0, 11], ['sword2', 0, 11], ['sword3', 0, 15]] as [CatAnim, number, number][])[this.atk]
        : this.atk < 2 ? ['air_sword12', this.atk * 8, this.atk * 8 + 7] : ['air_sword3', 0, 11];
      g.scrub(anim, a, z, this.stateT * 60 / clipTicks(anim, a, z));
    } else if (st === 'slam') {
      // the flip over into the plunge while he hangs, then the plunge (a loop) while he drops
      const flip = clipTicks('slam', 0, 4) / 60;
      if (this.stateT < flip) g.scrub('slam', 0, 4, this.stateT / flip);
      else g.play('slam', 5, 7, true, dt);
    } else if (st === 'cast') {
      // the rift cast (H27), on the ground or hanging in the air: its ticks are the rift's own, gathering to the
      // cut at 13, holding it to the burst at 37, the recoil and the settle to 56
      g.scrub('rift', 0, 15, this.stateT * 60 / clipTicks('rift', 0, 15));
    } else if (st !== 'normal') {
      g.hold('idle', 0);
    } else if (!ground) {
      const flip = clipTicks('air', 0, 9) / 60, takeoff = clipTicks('jump', 0, 2) / 60;
      if (this.animT - this.airJumpAt < flip) g.scrub('air', 0, 9, (this.animT - this.airJumpAt) / flip);
      else if (this.jumpT < takeoff && b.vy < 0) g.scrub('jump', 0, 2, this.jumpT / takeoff);
      else if (b.vy < -4) g.play('jump', 3, 5, true, dt);
      else if (b.vy < 5) g.scrub('jump', 6, 9, (b.vy + 4) / 9);
      else g.play('jump', 10, 12, true, dt);
      this.catRun = true;
    } else if (this.catOnce) {
      const o = this.catOnce;
      if (o === 'land') g.play('jump', 13, 15, false, dt);
      else if (o === 'land_hard') g.play('land_hard', 0, 11, false, dt);
      else if (o === 'start') g.play('run_turn', 0, 4, false, dt);
      else if (o === 'stop') g.play('run_turn', 5, 10, false, dt);
      else if (o === 'join') g.play('sword_runs', this.catJoin * 4, this.catJoin * 4 + 3, false, dt);
      else { g.play('run_turn', 11, 15, false, dt); f = this.catOnceF; }
      if (g.done) this.catOnce = '';
      if (o === 'start' || o === 'turn' || o === 'join') this.catRun = true;
      if (o === 'stop') this.catRun = false;
    } else if (speedK > 0.06) {
      const run = Math.abs(b.vx) * CELL;
      this.catRun = speedK > T.runAbove + (this.catRun ? -0.08 : 0.04);
      if (this.catRun) g.play('run', 0, 15, true, dt, run / T.runCyclePx * (32 / 60));
      else g.play('walk', 0, 15, true, dt, run / T.walkCyclePx * (48 / 60));
    } else {
      this.catRun = false;
      if (g.clip.startsWith('idle_break') && !g.done) g.play('idle_break', 0, 15, false, dt);
      else if (this.stillT > this.breakAt) {
        this.stillT = 0;
        this.breakAt = rnd(T.breakAfter[0], T.breakAfter[1]);
        g.play('idle_break', 0, 15, false, dt);
      } else g.play('idle', 0, 15, true, dt);
    }
    const whole = T.armedWhole && this.renderCatArmed(dt, speedK);
    const up = !whole && this.renderCatUpper(dt);
    // coming into the level he is drawn out of the light, tall and thin and settling into himself (game/arrival.ts)
    const ap = this.appear < 1 ? { alpha: this.appear, sy: this.appearSy, sx: 1 / this.appearSy } : {};
    g.place(px, py, f, { visible: visible && !whole && this.appear > 0, flash: flash || (this.appear > 0 && this.appear < 0.6), waist: up ? this.catUp!.sheet.waistUp : undefined, ...ap });
    // a gun shot on the move rocks the whole of him back (standing, the kick is drawn)
    const kick = whole && this.ranged === 'gun' && (!ground || this.armMoving) ? Math.max(0, 1 - this.offT / T.gunKickT) : 0;
    if (whole || up) this.catUp!.place(px - f * T.gunKickPx * kick, py, f, { visible, flash, rot: -f * T.gunKickRot * kick });
    this.catUp!.img.setVisible((whole || up) && visible);
    this.eye.setVisible(false);
    this.placeCatBlade(px, py, f, visible);
    // the sword forms out of ember-light as a strike starts, and fades back into it when he is done
    if (g.bladed !== this.catArmed) {
      this.catArmed = g.bladed;
      this.catEmber(w, g.bladed);
    }
  }

  /** The ember-light (X2) along his sword: forming it (`form`) or fading it, where the sword is or last was. */
  private catEmber(w: World, form: boolean) {
    const T = CAT_HERO, fs = CAT_FX.sheets.ember, at = this.catBladeAt, art = CAT_GEAR[this.blade];
    if (!art) return;
    // the middle of the drawn sword, and its length against the 150 px the card draws the light at
    const k = CAT_GEAR_SCALE * T.swordScale, along = (art.w / 2 - art.ox) * k + T.gripIn;
    const dx = Math.cos(at.a) * along, dy = Math.sin(at.a) * along;
    const scale = CAT_FX.scale * (art.w * k) / (150 * 0.41);
    w.fx.drawn('catfx_ember', form ? [0, 1, 2, 3] : [4, 5, 6, 7], at.x + at.f * dx, at.y + dy, fs.px / fs.fw, fs.py / fs.fh,
      at.f > 0 ? at.a : Math.PI - at.a, scale, false, T.emberTint, form ? T.emberForm : T.emberFade);
  }

  /**
   * Picks his upper body for the off-hand weapon (H24, H25, H26, H28), laid over whatever his legs are doing, or
   * returns false when the legs' frame shows the whole of him. The bow's draw follows the draw's own clock (a full
   * draw is the drawing's full draw); the shot and the parry play from the moment they go off; the shield follows the
   * button. Aimed steeply, the bow and gun show their 45-degree frames.
   */
  private renderCatUpper(dt: number): boolean {
    const u = this.catUp!, k = this.ranged;
    if (!k || this.state !== 'normal' || this.dead) return false;
    const dirNow = this.aimDir(this.aimTilt), d = this.offDir, sec = (a: CatAnim, i: number, j: number) => clipTicks(a, i, j) / 60;
    // just taken up: he shows it off for a moment
    const showing = this.aimShowT > 0.3 && this.offT > 1;
    if (k === 'bow') {
      if (this.drawing) {
        if (this.drawT < 0.62) u.scrub('bow', 0, 7, this.drawT / 0.62);
        else if (dirNow === 0) u.play('bow', 8, 11, true, dt);
        else u.play('bow_aim', dirNow < 0 ? 0 : 4, dirNow < 0 ? 1 : 5, true, dt);
        return true;
      }
      const rel = d === 0 ? sec('bow', 12, 15) : sec('bow_aim', 2, 3);
      if (this.offT < rel) {
        if (d === 0) u.scrub('bow', 12, 15, this.offT / rel);
        else u.scrub('bow_aim', d < 0 ? 2 : 6, d < 0 ? 3 : 7, this.offT / rel);
        return true;
      }
      if (showing) { u.hold('bow', 2); return true; }
      return false;
    }
    if (k === 'gun') {
      // the shot and its kick, the aim held while the gun is up, then lowering it
      const dd = this.offT < 1 ? d : dirNow;
      const [s0, s1, hold, l0, l1] = dd === 0 ? [2, 5, 5, 6, 7] : dd < 0 ? [9, 10, 8, 11, 11] : [13, 14, 12, 15, 15];
      const shotT = sec('gun', s0, s1), lowT = sec('gun', l0, l1);
      if (this.offT < shotT) u.scrub('gun', s0, s1, this.offT / shotT);
      else if (this.aimShowT > lowT) u.hold('gun', this.offT < 1 ? hold : dd === 0 ? 1 : hold);
      else if (this.aimShowT > 0) u.scrub('gun', l0, l1, 1 - this.aimShowT / lowT);
      else return false;
      return true;
    }
    // the sigil has no upper body: the rift (H27) is the whole of him, drawn as a state of its own
    if (k === 'cast') return false;
    // the shield
    const parryT = sec('shield', 8, 13), raiseT = sec('shield', 0, 3), lowerT = sec('shield', 14, 15);
    if (this.guarding) {
      if (this.offT < parryT) u.scrub('shield', 8, 13, this.offT / parryT);
      else if (this.guardT < raiseT) u.scrub('shield', 0, 3, this.guardT / raiseT);
      else u.play('shield', 4, 7, true, dt);
      return true;
    }
    if (this.guardDownT < lowerT) { u.scrub('shield', 14, 15, this.guardDownT / lowerT); return true; }
    if (showing) { u.hold('shield', 4); return true; }
    return false;
  }

  /**
   * Armed, the whole of him (H29 to H37): the sheet picked by where he is (standing, on the move, in the air) and
   * where he aims, his legs in step with the walk or run the leg sprite plays underneath. Returns false when he is
   * not showing the weapon, and the leg sprite's frame shows him unarmed. Each move plays as renderCatUpper's did.
   */
  private renderCatArmed(dt: number, speedK: number): boolean {
    const u = this.catUp!, k = this.ranged, b = this.body, g = this.cat!;
    if (!k || k === 'cast' || this.state !== 'normal' || this.dead) return false;
    const ground = b.onGround, moving = ground && speedK > 0.06 && this.stepping;
    this.armMoving = moving;
    if (g.anim === 'run' || g.anim === 'walk') this.armStep = g.frame;
    else if (moving) this.armStep = (this.armStep + Math.abs(b.vx) * CELL * dt / CAT_HERO.runCyclePx * 16) % 16;
    const step = Math.floor(this.armStep) % 16, half = step >> 1, quarter = step >> 2;
    const dirNow = this.aimDir(this.aimTilt), d = this.offDir, sec = (a: CatAnim, i: number, j: number) => clipTicks(a, i, j) / 60;
    // rising, at the top, falling, falling fast
    const air = b.vy < -3 ? 0 : b.vy < 3 ? 1 : b.vy < 10 ? 2 : 3;
    const showing = this.aimShowT > 0.3 && this.offT > 1;

    if (k === 'gun') {
      if (this.aimShowT <= 0) return false;
      const dd = this.offT < 1 ? d : dirNow, row = dd === 0 ? 0 : dd < 0 ? 1 : 2;
      if (!ground) { u.hold('gun_air', row * 4 + air); return true; }
      if (moving) { u.hold(row === 0 ? 'gun_run' : 'gun_run_ud', row === 0 ? step : (row === 1 ? 0 : 8) + half); return true; }
      if (showing) { u.hold('gun_stand', 7); return true; }
      // the shot and its kick, the aim held while the gun is up, then up onto his shoulder
      const [s0, s1, aimed] = row === 0 ? [2, 5, 1] : row === 1 ? [9, 11, 8] : [13, 15, 12];
      const shotT = sec('gun_stand', s0, s1), lowT = sec('gun_stand', 6, 7);
      if (this.offT < shotT) u.scrub('gun_stand', s0, s1, this.offT / shotT);
      else if (this.aimShowT > lowT) u.hold('gun_stand', this.offT < 1 ? s1 : aimed);
      else u.scrub('gun_stand', 6, 7, 1 - this.aimShowT / lowT);
      return true;
    }

    if (k === 'bow') {
      if (this.drawing) {
        const full = this.drawT >= 0.62, drawK = this.drawT / 0.62;
        if (!ground) { u.hold('bow_walk_ud_air', dirNow === 0 ? (b.vy < 0 ? 8 : 9) : dirNow < 0 ? 11 : 13); return true; }
        if (!full) { u.scrub(moving ? 'bow_walk' : 'bow_stand', 0, 3, drawK); return true; }
        if (moving) u.hold(dirNow === 0 ? 'bow_walk' : 'bow_walk_ud_air', dirNow === 0 ? 4 + half : (dirNow < 0 ? 0 : 4) + quarter);
        else if (dirNow === 0) u.play('bow_stand', 4, 7, true, dt);
        else u.hold('bow_stand', dirNow < 0 ? 10 : 13);
        return true;
      }
      // the loose and the recoil, from the moment the arrow goes
      if (!ground) {
        if (this.offT < 3 / 60) { u.hold('bow_walk_ud_air', d === 0 ? 10 : d < 0 ? 12 : 14); return true; }
        if (this.offT < 7 / 60) { u.hold('bow_walk_ud_air', 15); return true; }
        return false;
      }
      const [anim, a, z]: [CatAnim, number, number] = d !== 0 ? ['bow_stand', d < 0 ? 11 : 14, d < 0 ? 12 : 15]
        : moving ? ['bow_walk', 12, 15] : ['bow_stand', 8, 9];
      if (this.offT < sec(anim, a, z)) { u.scrub(anim, a, z, this.offT / sec(anim, a, z)); return true; }
      if (showing) { if (moving) u.hold('bow_walk', 4 + half); else u.hold('bow_stand', 3); return true; }
      return false;
    }

    // the shield
    const parryT = sec('shield_stand', 8, 13), raiseT = sec('shield_stand', 0, 3), lowerT = sec('shield_stand', 14, 15);
    if (this.guarding) {
      if (!ground) {
        const pT = sec('shield_walk_air', 13, 14);
        if (this.offT < pT) u.scrub('shield_walk_air', 13, 14, this.offT / pT);
        else u.hold('shield_walk_air', air < 3 ? 10 + air : 15);
        return true;
      }
      if (moving) {
        const pT = sec('shield_walk_air', 8, 9);
        if (this.offT < pT) u.scrub('shield_walk_air', 8, 9, this.offT / pT);
        else u.hold('shield_walk_air', half);
        return true;
      }
      if (this.offT < parryT) u.scrub('shield_stand', 8, 13, this.offT / parryT);
      else if (this.guardT < raiseT) u.scrub('shield_stand', 0, 3, this.guardT / raiseT);
      else u.play('shield_stand', 4, 7, true, dt);
      return true;
    }
    if (!ground || moving) return false;
    if (this.guardDownT < lowerT) { u.scrub('shield_stand', 14, 15, this.guardDownT / lowerT); return true; }
    if (showing) { u.hold('shield_stand', 4); return true; }
    return false;
  }

  /** Where the drawn gun's muzzle is (world px) as he fires it aimed `dir`, from the armed sheets, or null. */
  private gunMuzzle(dir: number): { x: number; y: number } | null {
    if (!(this.cat && this.catOn && CAT_HERO.armedWhole)) return null;
    const b = this.body, row = dir === 0 ? 0 : dir < 0 ? 1 : 2, step = Math.floor(this.armStep) % 16;
    const air = b.vy < -3 ? 0 : b.vy < 3 ? 1 : b.vy < 10 ? 2 : 3;
    const [anim, fr]: [CatAnim, number] = !b.onGround ? ['gun_air', row * 4 + air]
      : this.armMoving ? (row === 0 ? ['gun_run', step] : ['gun_run_ud', (row === 1 ? 0 : 8) + (step >> 1)])
      : ['gun_stand', [1, 8, 12][row]];
    const a = catAim(anim, fr);
    return a ? { x: b.x * CELL + this.facing * a[0], y: b.y * CELL + a[1] } : null;
  }

  /** Puts the puppet's sword on the line of the stand-in blade drawn in the Cat's frame, or hides it. */
  private placeCatBlade(x: number, y: number, f: number, visible: boolean) {
    const g = this.cat!, img = this.rig.parts.weapon, bl = g.blade;
    img.setDepth(DEPTH.hero + 0.09);
    if (!g.bladed) return;
    if (!bl || bl.k !== 'bar') { img.setVisible(false); return; }
    const a = bl.ang!, key = catGearKey(this.blade);
    let sx = Math.abs(img.scaleX), sy = Math.abs(img.scaleY), gx = bl.gx!, gy = bl.gy!;
    if (key && img.scene.textures.exists(key)) {
      // his own drawing of the sword he has, its grip in his fist
      const art = CAT_GEAR[this.blade];
      if (img.texture.key !== key) img.setTexture(key);
      img.setOrigin(art.ox / art.w, art.oy / art.h);
      sx = sy = CAT_GEAR_SCALE * CAT_HERO.swordScale;
      gx += Math.cos(a) * CAT_HERO.gripIn; gy += Math.sin(a) * CAT_HERO.gripIn;
    }
    img.setPosition(x + f * gx, y + gy);
    img.setRotation(f > 0 ? a : Math.PI - a);
    this.catBladeAt = { x: x + f * bl.gx!, y: y + bl.gy!, a, f };
    img.setScale(sx, f > 0 ? sy : -sy);
    img.setVisible(visible && !(img as any)._hidden);
    // in front of him (as drawn), or just behind his frame
    img.setDepth(DEPTH.hero + (bl.front ? 0.09 : 0.05));
  }

  private drawScarf(dt: number, w: World) {
    const rig = this.rig, g = this.scarf, f = this.facing;
    const ax = rig.neck.x - f * 3, ay = rig.neck.y + 2;
    const sx = this.sx, sy = this.sy, px = this.spx, py = this.spy;
    if (Math.hypot(sx[0] - ax, sy[0] - ay) > 300) {
      for (let i = 0; i < SCARF_N; i++) { sx[i] = px[i] = ax - f * i * SCARF_SEG; sy[i] = py[i] = ay; }
    }
    const step = Math.min(dt, 1 / 30);
    const flutter = Math.sin(this.animT * 9) * 60;
    sx[0] = ax; sy[0] = ay;
    for (let i = 1; i < SCARF_N; i++) {
      const vx = (sx[i] - px[i]) * 0.93, vy = (sy[i] - py[i]) * 0.93;
      px[i] = sx[i]; py[i] = sy[i];
      // gravity, a breeze off the back, and a flutter that grows toward the tip
      sx[i] += vx + (-f * 300 + Math.sin(this.animT * 5 + i) * 90) * step * step;
      sy[i] += vy + (420 + flutter * (i / SCARF_N)) * step * step;
    }
    for (let k = 0; k < 4; k++) {
      for (let i = 1; i < SCARF_N; i++) {
        const dx = sx[i] - sx[i - 1], dy = sy[i] - sy[i - 1];
        const d = Math.hypot(dx, dy) || 0.001;
        const diff = (d - SCARF_SEG) / d;
        if (i === 1) { sx[i] -= dx * diff; sy[i] -= dy * diff; }
        else { sx[i] -= dx * diff * 0.5; sy[i] -= dy * diff * 0.5; sx[i - 1] += dx * diff * 0.5; sy[i - 1] += dy * diff * 0.5; }
      }
      // keep it out of the floor, and out of a wall at the hero's back
      for (let i = 1; i < SCARF_N; i++) {
        const cx = Math.floor(sx[i] / CELL), cy = Math.floor(sy[i] / CELL);
        if (!w.level.solid(cx, cy)) continue;
        if (!w.level.solid(cx, cy - 1)) sy[i] = cy * CELL - 0.5;
        else sx[i] = sx[i - 1] > sx[i] ? (cx + 1) * CELL + 0.5 : cx * CELL - 0.5;
      }
    }
    g.clear();
    if (!rig.visible) return;
    const cols = [0xf07a32, 0xe8672c, 0xdc5628, 0xcc4826, 0xb83c24, 0xa23222, 0x8a2a20, 0x74231e];
    let lx = 0, ly = 0, rx = 0, ry = 0;
    for (let i = 0; i < SCARF_N; i++) {
      const i0 = Math.max(0, i - 1), i1 = Math.min(SCARF_N - 1, i + 1);
      let nx = -(sy[i1] - sy[i0]), ny = sx[i1] - sx[i0];
      const nl = Math.hypot(nx, ny) || 1;
      const wid = lerp(5.2, 1.2, i / (SCARF_N - 1)) + (i === SCARF_N - 2 ? 1.2 : 0);
      nx = (nx / nl) * wid; ny = (ny / nl) * wid;
      const clx = sx[i] + nx, cly = sy[i] + ny, crx = sx[i] - nx, cry = sy[i] - ny;
      if (i > 0) {
        g.fillStyle(cols[i - 1], 1);
        g.beginPath();
        g.moveTo(lx, ly); g.lineTo(clx, cly); g.lineTo(crx, cry); g.lineTo(rx, ry);
        g.closePath();
        g.fillPath();
      }
      lx = clx; ly = cly; rx = crx; ry = cry;
    }
  }

  destroy() {
    this.rig.destroy();
    this.scarf.destroy();
    this.eye.destroy();
    this.cat?.destroy();
    this.catUp?.destroy();
    this.riftFx?.destroy();
  }
}
