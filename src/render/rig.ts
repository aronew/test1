// Characters are painted cut-out puppets: a handful of brushed body parts on a small skeleton, posed in code.
// Legs use two-bone IK to foot targets; arms use shoulder/elbow angles (or IK to a hand target when aiming).
// Angles: 0 points forward, +PI/2 points down, -PI/2 points up (screen space, facing right).

import * as Phaser from 'phaser';
import { Rng, RGB, TAU, lerp, rgbCss, shade } from '../core/util';
import { Ctx, MOSS, TexMap, WOOD, ctxOf, makeCanvas, painted, roundRect } from './paint';
import { rimGlow } from './rimglow';
import { DEPTH } from '../config';

const SS = 2; // parts are painted at twice their on-screen size

export interface Pose {
  rootX: number;
  /** Hip drop below standing height (px). */
  rootY: number;
  lean: number;
  head: number;
  armF: number;
  elbowF: number;
  armB: number;
  elbowB: number;
  footFx: number;
  footFy: number;
  footBx: number;
  footBy: number;
  /** Weapon angle relative to the forearm that holds it. */
  weapon: number;
  /** Off-hand item angle relative to its forearm. */
  offhand: number;
  /** Whole-body rotation about the hips. */
  spin: number;
  squash: number;
}

export const basePose = (): Pose => ({
  rootX: 0, rootY: 0, lean: 0.04, head: 0, armF: 1.75, elbowF: -0.25, armB: 1.45, elbowB: -0.2,
  footFx: 6, footFy: 0, footBx: -6, footBy: 0, weapon: -0.9, offhand: 0, spin: 0, squash: 1,
});

const POSE_KEYS = Object.keys(basePose()) as (keyof Pose)[];
export function blendPose(out: Pose, target: Pose, k: number) {
  for (const key of POSE_KEYS) out[key] = lerp(out[key], target[key], k);
}
export function copyPose(out: Pose, src: Pose) {
  for (const key of POSE_KEYS) out[key] = src[key];
}
export function mixPose(a: Pose, b: Pose, t: number): Pose {
  const o = basePose();
  for (const key of POSE_KEYS) o[key] = lerp(a[key], b[key], t);
  return o;
}

export interface RigSpec {
  key: string;
  scale: number;
  hipH: number;
  torso: number;
  thigh: number;
  shin: number;
  upper: number;
  fore: number;
  headR: number;
  /** Where the shoulder sits back from the neck along the spine. */
  shoulderDrop: number;
  weaponKey?: string;
  offhandKey?: string;
  /** Part of the weapon that is the business end, measured from the hand (px). */
  weaponLen: number;
  backTint: number;
}

export interface PartSnap { key: string; frame?: number; x: number; y: number; rot: number; sx: number; sy: number; ox: number; oy: number; tint?: number }
export type PartName = 'armB' | 'foreB' | 'thighB' | 'shinB' | 'offhand' | 'torso' | 'thighF' | 'shinF' | 'head' | 'weapon' | 'armF' | 'foreF';
const ORDER: PartName[] = ['offhand', 'armB', 'foreB', 'thighB', 'shinB', 'torso', 'thighF', 'shinF', 'head', 'weapon', 'armF', 'foreF'];

export class Rig {
  parts = {} as Record<PartName, Phaser.GameObjects.Image>;
  pose: Pose = basePose();
  x = 0;
  y = 0;
  facing = 1;
  /** World-space points of interest, refreshed by `apply`. */
  hand = { x: 0, y: 0, ang: 0 };
  handB = { x: 0, y: 0, ang: 0 };
  shoulder = { x: 0, y: 0 };
  headPos = { x: 0, y: 0 };
  hip = { x: 0, y: 0 };
  neck = { x: 0, y: 0 };
  weaponTip = { x: 0, y: 0 };
  weaponAng = 0;
  /** When set, the arm reaches for this local point instead of using its angles. */
  ikF: { x: number; y: number } | null = null;
  ikB: { x: number; y: number } | null = null;
  /** Absolute (local, facing-right) angles that override the pose's hand-relative ones while set. */
  weaponAbs: number | null = null;
  offhandAbs: number | null = null;
  hideWeapon = false;
  hideOffhand = false;
  /** When set, only these parts are drawn (the Cat's drawn frames stand in for the rest). */
  only: ReadonlySet<PartName> | null = null;
  alpha = 1;
  visible = true;
  /** Seconds left of the white-out from `flash`. */
  flashT = 0;
  private tintNow = 0xffffff;

  constructor(private scene: Phaser.Scene, public spec: RigSpec, depth: number) {
    ORDER.forEach((name, i) => {
      let key = `${spec.key}_${name}`;
      if (name === 'weapon') key = spec.weaponKey ?? key;
      if (name === 'offhand') key = spec.offhandKey ?? key;
      const tex = scene.textures.exists(key) ? key : 'white';
      const img = scene.add.image(0, 0, tex).setDepth(depth + i * 0.01);
      const meta = PART_ORIGIN[key];
      if (meta) img.setOrigin(meta[0], meta[1]);
      if (tex === 'white') img.setVisible(false);
      this.parts[name] = img;
    });
    rimGlow(scene, depth >= DEPTH.hero ? 'hero' : 'foe', ...Object.values(this.parts) as Phaser.GameObjects.Image[]);
    for (const n of ['armB', 'foreB', 'thighB', 'shinB'] as PartName[]) this.parts[n].setTint(spec.backTint);
  }

  setDepth(depth: number) {
    ORDER.forEach((name, i) => this.parts[name].setDepth(depth + i * 0.01));
  }

  setPartTexture(name: PartName, key: string | null) {
    const img = this.parts[name];
    if (!key) { img.setVisible(false); (img as any)._hidden = true; return; }
    (img as any)._hidden = false;
    img.setTexture(key);
    const meta = PART_ORIGIN[key];
    if (meta) img.setOrigin(meta[0], meta[1]);
  }

  /** White-out for a moment when struck. */
  flash(t = 0.07) {
    this.flashT = t;
  }

  tint(color: number) {
    this.tintNow = color;
  }

  /** Solves the skeleton for the current pose and places every part. */
  apply(x: number, y: number, facing: number, dt: number) {
    this.x = x;
    this.y = y;
    this.facing = facing;
    const s = this.spec, p = this.pose, sc = s.scale;
    const hx = p.rootX, hy = -(s.hipH - p.rootY) * p.squash;
    const spine = -Math.PI / 2 + p.lean;
    const nx = hx + Math.cos(spine) * s.torso * p.squash, ny = hy + Math.sin(spine) * s.torso * p.squash;
    const shx = nx - Math.cos(spine) * s.shoulderDrop, shy = ny - Math.sin(spine) * s.shoulderDrop;
    const headAng = spine + p.head;
    const hdx = nx + Math.cos(headAng) * s.headR * 0.95, hdy = ny + Math.sin(headAng) * s.headR * 0.95;

    const cs = Math.cos(p.spin), sn = Math.sin(p.spin);
    // spin about a point a little above the hips so rolls look like a tuck, not a cartwheel
    const pvx = hx, pvy = hy - 4;
    const place = (name: PartName, lx: number, ly: number, ang: number, flipBack = false) => {
      const img = this.parts[name];
      if ((img as any)._hidden) return;
      let rx = lx, ry = ly, ra = ang;
      if (p.spin !== 0) {
        const dx = lx - pvx, dy = ly - pvy;
        rx = pvx + dx * cs - dy * sn;
        ry = pvy + dx * sn + dy * cs;
        ra = ang + p.spin;
      }
      img.setPosition(x + facing * rx * sc, y + ry * sc);
      img.setRotation(facing > 0 ? ra : Math.PI - ra);
      img.setScale(sc / SS, (facing > 0 ? 1 : -1) * sc / SS * (flipBack ? -1 : 1));
    };
    const world = (out: { x: number; y: number }, lx: number, ly: number) => {
      let rx = lx, ry = ly;
      if (p.spin !== 0) {
        const dx = lx - pvx, dy = ly - pvy;
        rx = pvx + dx * cs - dy * sn;
        ry = pvy + dx * sn + dy * cs;
      }
      out.x = x + facing * rx * sc;
      out.y = y + ry * sc;
    };

    place('torso', hx, hy, spine);
    place('head', hdx, hdy, headAng + Math.PI / 2);

    // legs
    const leg = (thigh: PartName, shin: PartName, ox: number, fx: number, fy: number) => {
      const ax = hx + ox, ay = hy + 1;
      const [a1, a2, kx, ky] = ik2(ax, ay, fx, fy, s.thigh, s.shin, -1);
      place(thigh, ax, ay, a1);
      place(shin, kx, ky, a2);
    };
    leg('thighB', 'shinB', -1.5, p.footBx, p.footBy - 2);
    leg('thighF', 'shinF', 1.5, p.footFx, p.footFy - 2);

    // arms
    const arm = (upper: PartName, fore: PartName, a: number, bend: number, target: { x: number; y: number } | null, out: { x: number; y: number; ang: number }) => {
      let a1 = a, a2 = a + bend, ex: number, ey: number;
      if (target) {
        [a1, a2, ex, ey] = ik2(shx, shy, target.x, target.y, s.upper, s.fore, 1);
      } else {
        ex = shx + Math.cos(a1) * s.upper;
        ey = shy + Math.sin(a1) * s.upper;
      }
      place(upper, shx, shy, a1);
      place(fore, ex, ey, a2);
      const hxp = ex + Math.cos(a2) * s.fore, hyp = ey + Math.sin(a2) * s.fore;
      world(out, hxp, hyp);
      out.ang = a2;
      return [hxp, hyp, a2];
    };
    const [bx, by, ba] = arm('armB', 'foreB', p.armB, p.elbowB, this.ikB, this.handB);
    const [fx, fy, fa] = arm('armF', 'foreF', p.armF, p.elbowF, this.ikF, this.hand);
    const wa = this.weaponAbs ?? fa + p.weapon;
    place('weapon', fx, fy, wa);
    place('offhand', bx, by, this.offhandAbs ?? ba + p.offhand);
    this.weaponAng = (facing > 0 ? wa : Math.PI - wa) + (facing > 0 ? p.spin : -p.spin);
    world(this.weaponTip, fx + Math.cos(wa) * s.weaponLen, fy + Math.sin(wa) * s.weaponLen);
    world(this.shoulder, shx, shy);
    world(this.headPos, hdx, hdy);
    world(this.hip, hx, hy);
    world(this.neck, nx, ny);

    // flash and tint
    if (this.flashT > 0) {
      this.flashT -= dt;
      for (const n of ORDER) this.parts[n].setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
      if (this.flashT <= 0) this.refreshTint();
    }
    for (const n of ORDER) {
      const img = this.parts[n];
      img.setAlpha(this.alpha);
      if (!(img as any)._hidden && img.texture.key !== 'white') {
        img.setVisible(this.visible && !(n === 'weapon' && this.hideWeapon) && !(n === 'offhand' && this.hideOffhand) && (!this.only || this.only.has(n)));
      }
    }
  }

  private refreshTint() {
    const back: PartName[] = ['armB', 'foreB', 'thighB', 'shinB'];
    for (const n of ORDER) {
      const img = this.parts[n];
      img.setTintMode(Phaser.TintModes.MULTIPLY);
      img.setTint(back.includes(n) ? mulTint(this.spec.backTint, this.tintNow) : this.tintNow);
    }
  }

  setTintNow(color: number) {
    this.tintNow = color;
    if (this.flashT <= 0) this.refreshTint();
  }

  /** Snapshot of the visible parts, for turning the puppet into flying pieces. */
  snapshot(): PartSnap[] {
    const out: PartSnap[] = [];
    for (const n of ORDER) {
      const img = this.parts[n];
      if (!img.visible || img.texture.key === 'white') continue;
      out.push({ key: img.texture.key, x: img.x, y: img.y, rot: img.rotation, sx: img.scaleX, sy: img.scaleY, ox: img.originX, oy: img.originY });
    }
    return out;
  }

  destroy() {
    for (const n of ORDER) this.parts[n].destroy();
  }
}

function mulTint(a: number, b: number) {
  const r = ((a >> 16) & 255) * ((b >> 16) & 255) / 255, g = ((a >> 8) & 255) * ((b >> 8) & 255) / 255, bl = (a & 255) * (b & 255) / 255;
  return (r << 16) | (g << 8) | bl;
}

/** Two-bone IK. Returns [upper angle, lower angle, joint x, joint y]. `bend` picks which way the joint folds. */
export function ik2(ax: number, ay: number, tx: number, ty: number, l1: number, l2: number, bend: number): [number, number, number, number] {
  let dx = tx - ax, dy = ty - ay;
  let d = Math.hypot(dx, dy);
  const max = l1 + l2 - 0.01, min = Math.abs(l1 - l2) + 0.01;
  if (d < 1e-4) { dx = 0; dy = 1; d = 1; }
  const dd = d > max ? max : d < min ? min : d;
  const base = Math.atan2(dy, dx);
  const cosA = (l1 * l1 + dd * dd - l2 * l2) / (2 * l1 * dd);
  const a = Math.acos(Math.max(-1, Math.min(1, cosA)));
  const a1 = base + a * bend;
  const jx = ax + Math.cos(a1) * l1, jy = ay + Math.sin(a1) * l1;
  const ex = ax + (dx / d) * dd, ey = ay + (dy / d) * dd;
  const a2 = Math.atan2(ey - jy, ex - jx);
  return [a1, a2, jx, jy];
}

// ---- part painting ---------------------------------------------------------------------------------------------------------------

/** Origin (0..1) of each part texture: the joint it hangs from. */
const PART_ORIGIN: Record<string, [number, number]> = {};

function part(tex: TexMap, key: string, w: number, h: number, ox: number, oy: number, fn: (ctx: Ctx) => void) {
  const c = makeCanvas(w * SS, h * SS), ctx = ctxOf(c);
  ctx.scale(SS, SS);
  fn(ctx);
  tex[key] = c;
  PART_ORIGIN[key] = [ox / w, oy / h];
}

/** A tapered limb pointing along +x with its joint at the origin. */
function limb(tex: TexMap, key: string, len: number, w0: number, w1: number, col: RGB, rng: Rng, extra?: (ctx: Ctx, pad: number, mid: number) => void) {
  const pad = Math.ceil(Math.max(w0, w1) / 2) + 2, H = Math.max(w0, w1) + 6, mid = H / 2;
  part(tex, key, len + pad * 2, H, pad, mid, ctx => {
    const path = (c: Ctx) => {
      c.moveTo(pad, mid - w0 / 2);
      c.lineTo(pad + len, mid - w1 / 2);
      c.arc(pad + len, mid, w1 / 2, -Math.PI / 2, Math.PI / 2);
      c.lineTo(pad, mid + w0 / 2);
      c.arc(pad, mid, w0 / 2, Math.PI / 2, -Math.PI / 2);
      c.closePath();
    };
    painted(ctx, path, pad - w0 / 2, mid - H / 2, len + w0, H, col, rng, { strokes: Math.round(len / 2.2), dir: 0.05, spread: 0.45, strokeLen: len * 0.5, strokeWid: 4, edge: 0.75, rim: 0.25 });
    extra?.(ctx, pad, mid);
  });
}

const cuff = (ctx: Ctx, x: number, mid: number, w: number, col: RGB, t = 3.5) => {
  ctx.fillStyle = rgbCss(col);
  ctx.fillRect(x, mid - w / 2, t, w);
  ctx.fillStyle = 'rgba(255,236,200,0.3)';
  ctx.fillRect(x, mid - w / 2, t, 1.2);
};

function buildHero(tex: TexMap, rng: Rng) {
  const cloth: RGB = [44, 62, 84], clothDark: RGB = [30, 40, 58], leather: RGB = [84, 58, 42], skin: RGB = [196, 160, 132];
  const ember: RGB = [232, 124, 44], steel: RGB = [190, 198, 214], hood: RGB = [36, 46, 70];
  // torso: +x runs hip to neck, +y is the chest side
  part(tex, 'hero_torso', 48, 30, 8, 15, ctx => {
    const path = (c: Ctx) => {
      c.moveTo(1, 5);           // skirt, back
      c.lineTo(10, 6);
      c.quadraticCurveTo(22, 4, 34, 4.5); // back up to the shoulder
      c.quadraticCurveTo(40, 6, 39, 14);
      c.quadraticCurveTo(40, 23, 34, 25.5); // chest
      c.quadraticCurveTo(22, 26, 10, 24);
      c.lineTo(0, 27);          // skirt, front
      c.closePath();
    };
    painted(ctx, path, 0, 3, 40, 25, cloth, rng, { strokes: 30, dir: 0.1, spread: 0.6, strokeLen: 16, strokeWid: 5, edge: 0.8, rim: 0.25 });
    // belt and ember sash
    ctx.fillStyle = rgbCss(leather);
    ctx.fillRect(9, 5.5, 4, 19);
    ctx.fillStyle = rgbCss(ember);
    ctx.fillRect(13.5, 6, 2.2, 18.5);
    ctx.fillStyle = 'rgba(255,220,150,0.9)';
    ctx.fillRect(9.5, 19, 3, 3);
    // chest strap
    ctx.strokeStyle = rgbCss(shade(leather, 0.8));
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(15, 24);
    ctx.lineTo(36, 7);
    ctx.stroke();
  });
  // head: a deep hood, face lost in shadow, two coals for eyes. Drawn upright, facing +x, origin at the skull centre.
  part(tex, 'hero_head', 34, 30, 15, 17, ctx => {
    const path = (c: Ctx) => {
      c.moveTo(24, 22);
      c.quadraticCurveTo(27, 14, 23, 7);
      c.quadraticCurveTo(17, 1, 9, 4);
      c.quadraticCurveTo(1, 8, 2, 15);  // peak trailing back
      c.quadraticCurveTo(4, 24, 12, 27);
      c.quadraticCurveTo(20, 28, 24, 22);
      c.closePath();
    };
    painted(ctx, path, 1, 1, 27, 27, hood, rng, { strokes: 26, dir: 0.9, spread: 0.7, strokeLen: 14, strokeWid: 5, edge: 0.85, rim: 0.3 });
    // the opening
    ctx.fillStyle = 'rgb(8,9,16)';
    ctx.beginPath();
    ctx.moveTo(24.5, 21.5);
    ctx.quadraticCurveTo(27, 14, 23.5, 8.5);
    ctx.quadraticCurveTo(15, 10, 15.5, 17);
    ctx.quadraticCurveTo(17, 23, 24.5, 21.5);
    ctx.fill();
    ctx.fillStyle = rgbCss(ember);
    ctx.beginPath();
    ctx.ellipse(22.2, 14.4, 2.3, 1.3, -0.15, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgb(255,236,180)';
    ctx.beginPath();
    ctx.ellipse(22.6, 14.3, 1.1, 0.7, -0.15, 0, TAU);
    ctx.fill();
    // hood trim
    ctx.strokeStyle = rgbCss(ember, 0.75);
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(24.5, 21.5);
    ctx.quadraticCurveTo(27.5, 14, 23.5, 8);
    ctx.stroke();
  });
  for (const side of ['F', 'B']) {
    limb(tex, `hero_arm${side}`, 15, 9, 7.5, cloth, rng);
    limb(tex, `hero_fore${side}`, 15, 7.5, 6, leather, rng, (ctx, pad, mid) => {
      cuff(ctx, pad + 1, mid, 8, shade(leather, 0.7));
      ctx.fillStyle = rgbCss(skin);
      ctx.beginPath();
      ctx.arc(pad + 15, mid, 3.4, 0, TAU);
      ctx.fill();
    });
    limb(tex, `hero_thigh${side}`, 21, 11, 8.5, clothDark, rng);
    limb(tex, `hero_shin${side}`, 21, 8.5, 7, shade(leather, 0.75), rng, (ctx, pad, mid) => {
      cuff(ctx, pad + 2, mid, 10, leather, 4);
      // the boot's toe
      ctx.fillStyle = rgbCss(shade(leather, 0.6));
      ctx.beginPath();
      ctx.ellipse(pad + 20, mid + 3.2, 4.2, 5.6, 0, 0, TAU);
      ctx.fill();
    });
  }
  // sword: origin at the grip
  part(tex, 'hero_sword', 64, 14, 8, 7, ctx => {
    // blade
    const blade = (c: Ctx) => { c.moveTo(13, 4.2); c.lineTo(54, 5); c.lineTo(63, 7.2); c.lineTo(54, 9.6); c.lineTo(13, 9.8); c.closePath(); };
    painted(ctx, blade, 13, 4, 50, 6, steel, rng, { strokes: 12, dir: 0.02, spread: 0.08, strokeLen: 30, strokeWid: 2.5, contrast: 0.6, edge: 0.7 });
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.moveTo(14, 4.6); ctx.lineTo(54, 5.3); ctx.lineTo(62, 7.1); ctx.lineTo(54, 6.1); ctx.lineTo(14, 5.6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(40,50,70,0.5)';
    ctx.fillRect(15, 6.8, 34, 0.9);
    // guard, grip, pommel
    ctx.fillStyle = 'rgb(20,18,20)';
    roundRectFill(ctx, 10, 0.8, 4.4, 12.4, 1.5);
    ctx.fillStyle = rgbCss([206, 160, 80]);
    roundRectFill(ctx, 10.7, 1.6, 3, 10.8, 1.2);
    ctx.fillStyle = rgbCss(leather);
    ctx.fillRect(2.5, 5.2, 8, 3.8);
    ctx.fillStyle = rgbCss([206, 160, 80]);
    ctx.beginPath(); ctx.arc(2.4, 7.1, 2.3, 0, TAU); ctx.fill();
  });
  // off-hand weapons, origin at the hand
  part(tex, 'hero_bow', 30, 76, 20, 38, ctx => {
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgb(12,12,18)'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(8, 3); ctx.quadraticCurveTo(32, 38, 8, 73); ctx.stroke();
    ctx.strokeStyle = rgbCss(WOOD[3]); ctx.lineWidth = 3.6; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,224,176,0.5)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(9, 6); ctx.quadraticCurveTo(29, 38, 9, 70); ctx.stroke();
    ctx.fillStyle = rgbCss(ember);
    ctx.fillRect(17, 33, 5, 10);
  });
  part(tex, 'hero_gun', 36, 20, 6, 9, ctx => {
    painted(ctx, c => { c.moveTo(4, 4); c.lineTo(34, 5); c.lineTo(34, 10); c.lineTo(8, 11); c.closePath(); }, 4, 4, 30, 7, [80, 84, 98], rng, { strokes: 8, dir: 0, spread: 0.1, edge: 0.85, rim: 0.5 });
    painted(ctx, c => { c.moveTo(2, 5); c.lineTo(11, 6); c.quadraticCurveTo(9, 14, 6, 19); c.lineTo(0, 17); c.quadraticCurveTo(3, 11, 2, 5); c.closePath(); }, 0, 5, 11, 14, WOOD[3], rng, { strokes: 6, dir: 1.2, edge: 0.85 });
    ctx.fillStyle = rgbCss([206, 160, 80]);
    ctx.fillRect(31, 3.6, 3, 7.2);
    ctx.fillRect(10, 3.4, 3, 8);
  });
  // the shield: a hatch cover on a grip, seen nearly edge-on. Drawn upright, its face toward +x.
  part(tex, 'hero_shield', 18, 44, 6, 22, ctx => {
    ctx.fillStyle = 'rgb(10,14,18)';
    roundRectFill(ctx, 3, 1, 13, 42, 5);
    const g = ctx.createLinearGradient(4, 0, 15, 0);
    g.addColorStop(0, 'rgb(38,62,64)'); g.addColorStop(0.55, 'rgb(74,112,108)'); g.addColorStop(1, 'rgb(150,196,184)');
    ctx.fillStyle = g;
    roundRectFill(ctx, 4.6, 2.6, 9.8, 38.8, 4);
    ctx.fillStyle = 'rgb(22,34,38)';
    ctx.fillRect(5, 13, 9, 2); ctx.fillRect(5, 29, 9, 2);
    ctx.fillStyle = 'rgb(255,190,96)';
    ctx.fillRect(12.4, 18, 1.6, 8);
    ctx.fillStyle = 'rgb(214,240,228)';
    ctx.fillRect(13.2, 5, 1, 7); ctx.fillRect(13.2, 33, 1, 5);
    // the grip behind it
    ctx.fillStyle = 'rgb(10,14,18)';
    ctx.fillRect(0, 19, 5, 6);
  });
  part(tex, 'hero_focus', 26, 26, 8, 13, ctx => {
    ctx.lineCap = 'round';
    for (const dy of [-7, 0, 7]) {
      ctx.strokeStyle = 'rgb(12,12,18)'; ctx.lineWidth = 4.4;
      ctx.beginPath(); ctx.moveTo(4, 13); ctx.quadraticCurveTo(12, 13 + dy * 1.4, 19, 13 + dy * 0.7); ctx.stroke();
      ctx.strokeStyle = rgbCss(WOOD[2]); ctx.lineWidth = 2.6; ctx.stroke();
    }
    const g = ctx.createRadialGradient(18, 13, 0, 18, 13, 7);
    g.addColorStop(0, 'rgba(255,250,220,1)'); g.addColorStop(0.5, 'rgba(255,160,60,1)'); g.addColorStop(1, 'rgba(230,70,20,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(18, 13, 7, 0, TAU); ctx.fill();
  });
}

function roundRectFill(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  roundRect(ctx, x, y, w, h, r);
  ctx.fill();
}

function buildHusk(tex: TexMap, rng: Rng) {
  // a prisoner the keep's roots grew through: grey flesh, bark plating, a lantern-green stare
  const flesh: RGB = [112, 122, 108], bark: RGB = [64, 50, 42], rag: RGB = [84, 44, 40], eye: RGB = [150, 240, 120];
  part(tex, 'husk_torso', 52, 38, 8, 19, ctx => {
    const path = (c: Ctx) => {
      c.moveTo(2, 8); c.quadraticCurveTo(18, 3, 36, 4); c.quadraticCurveTo(46, 8, 44, 19);
      c.quadraticCurveTo(45, 31, 34, 33); c.quadraticCurveTo(18, 35, 0, 31); c.closePath();
    };
    painted(ctx, path, 0, 3, 46, 32, flesh, rng, { strokes: 40, dir: 0.2, spread: 0.9, strokeLen: 16, strokeWid: 6, edge: 0.85, rim: 0.2 });
    // bark plates across the back and ribs showing at the front
    for (let i = 0; i < 4; i++) painted(ctx, c => roundRect(c, 14 + i * 7, 4 + (i % 2), 7, 10, 2), 14 + i * 7, 4, 7, 10, shade(bark, 0.9 + i * 0.08), rng, { strokes: 4, dir: 1.3, edge: 0.8 });
    ctx.strokeStyle = 'rgba(30,36,30,0.6)'; ctx.lineWidth = 1.4;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(18 + i * 5, 30); ctx.quadraticCurveTo(21 + i * 5, 24, 19 + i * 5, 19); ctx.stroke(); }
    painted(ctx, c => { c.moveTo(0, 7); c.lineTo(11, 6); c.lineTo(12, 33); c.lineTo(5, 31); c.lineTo(3, 36); c.lineTo(0, 30); c.closePath(); }, 0, 6, 12, 30, rag, rng, { strokes: 12, dir: 1.5, spread: 0.3, edge: 0.8 });
  });
  part(tex, 'husk_head', 30, 30, 14, 16, ctx => {
    painted(ctx, c => { c.moveTo(22, 23); c.quadraticCurveTo(27, 15, 22, 8); c.quadraticCurveTo(14, 2, 7, 7); c.quadraticCurveTo(2, 14, 6, 22); c.quadraticCurveTo(13, 28, 22, 23); c.closePath(); },
      2, 2, 25, 26, flesh, rng, { strokes: 22, dir: 0.8, spread: 0.8, strokeLen: 12, strokeWid: 5, edge: 0.85, rim: 0.2 });
    // roots breaking through the skull
    ctx.lineCap = 'round';
    for (const [x, y, ex, ey] of [[9, 6, 3, 0], [13, 5, 12, -1], [7, 10, 0, 6]] as number[][]) {
      ctx.strokeStyle = 'rgb(14,12,12)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(ex, ey); ctx.stroke();
      ctx.strokeStyle = rgbCss(bark); ctx.lineWidth = 2.4; ctx.stroke();
    }
    ctx.fillStyle = 'rgb(10,12,10)';
    ctx.beginPath(); ctx.ellipse(19.5, 13, 3.4, 2.8, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = rgbCss(eye);
    ctx.beginPath(); ctx.arc(20, 13, 1.7, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgb(10,12,10)';
    ctx.beginPath(); ctx.moveTo(17, 20); ctx.lineTo(25, 19); ctx.lineTo(23, 23.5); ctx.lineTo(18, 23); ctx.closePath(); ctx.fill();
  });
  for (const side of ['F', 'B']) {
    limb(tex, `husk_arm${side}`, 17, 10, 8, flesh, rng);
    limb(tex, `husk_fore${side}`, 19, 8, 9, shade(bark, 1.05), rng, (ctx, pad, mid) => {
      // claws
      ctx.fillStyle = 'rgb(206,196,170)';
      for (const dy of [-3.4, 0, 3.4]) { ctx.beginPath(); ctx.moveTo(pad + 18, mid + dy - 1.4); ctx.lineTo(pad + 27, mid + dy * 1.3); ctx.lineTo(pad + 18, mid + dy + 1.4); ctx.closePath(); ctx.fill(); }
    });
    limb(tex, `husk_thigh${side}`, 18, 11, 9, rag, rng);
    limb(tex, `husk_shin${side}`, 18, 8.5, 7.5, flesh, rng, (ctx, pad, mid) => {
      ctx.fillStyle = rgbCss(shade(flesh, 0.7));
      ctx.beginPath(); ctx.ellipse(pad + 17, mid + 3, 4, 5.5, 0, 0, TAU); ctx.fill();
    });
  }
}

function buildArcher(tex: TexMap, rng: Rng) {
  // a gaunt sentry in a briar cowl
  const cowl: RGB = [70, 84, 56], wrap: RGB = [96, 88, 70], dark: RGB = [38, 42, 36], eye: RGB = [255, 196, 90];
  part(tex, 'archer_torso', 46, 26, 8, 13, ctx => {
    const path = (c: Ctx) => { c.moveTo(0, 4); c.quadraticCurveTo(20, 3, 33, 4); c.quadraticCurveTo(38, 6, 37, 13); c.quadraticCurveTo(38, 20, 33, 22); c.quadraticCurveTo(20, 23, 9, 21); c.lineTo(6, 25); c.lineTo(3, 21); c.lineTo(0, 24); c.closePath(); };
    painted(ctx, path, 0, 3, 38, 22, cowl, rng, { strokes: 30, dir: 0.1, spread: 0.6, strokeLen: 14, strokeWid: 5, edge: 0.85, rim: 0.2 });
    // quiver on the back
    painted(ctx, c => roundRect(c, 14, 0.5, 20, 5, 2), 14, 0, 20, 6, [70, 50, 36], rng, { strokes: 5, dir: 0, edge: 0.85 });
    ctx.strokeStyle = 'rgb(180,60,50)'; ctx.lineWidth = 1.2;
    for (const x of [33, 35.5, 38]) { ctx.beginPath(); ctx.moveTo(x - 3, 3); ctx.lineTo(x + 4, 1.5); ctx.stroke(); }
  });
  part(tex, 'archer_head', 30, 28, 14, 16, ctx => {
    painted(ctx, c => { c.moveTo(22, 22); c.quadraticCurveTo(26, 14, 22, 8); c.quadraticCurveTo(13, -1, 4, 6); c.quadraticCurveTo(1, 16, 7, 23); c.quadraticCurveTo(14, 27, 22, 22); c.closePath(); },
      1, 1, 25, 25, cowl, rng, { strokes: 22, dir: 1, spread: 0.7, strokeLen: 12, strokeWid: 5, edge: 0.85, rim: 0.2 });
    ctx.fillStyle = 'rgb(9,10,10)';
    ctx.beginPath(); ctx.moveTo(23, 21); ctx.quadraticCurveTo(26, 14, 22.5, 9.5); ctx.quadraticCurveTo(15, 11, 15.5, 16); ctx.quadraticCurveTo(17, 22, 23, 21); ctx.fill();
    ctx.fillStyle = rgbCss(eye);
    ctx.beginPath(); ctx.ellipse(21.5, 14.6, 1.6, 1, 0, 0, TAU); ctx.fill();
    // thorns on the cowl
    ctx.fillStyle = rgbCss(dark);
    for (const [x, y, a] of [[10, 3, -1.9], [4, 9, -2.6], [16, 2, -1.3]] as number[][]) { ctx.beginPath(); ctx.moveTo(x - 1.6, y); ctx.lineTo(x + Math.cos(a) * 6, y + Math.sin(a) * 6); ctx.lineTo(x + 1.6, y); ctx.closePath(); ctx.fill(); }
  });
  for (const side of ['F', 'B']) {
    limb(tex, `archer_arm${side}`, 15, 7.5, 6, cowl, rng);
    limb(tex, `archer_fore${side}`, 15, 6, 5, wrap, rng);
    limb(tex, `archer_thigh${side}`, 20, 9, 7, dark, rng);
    limb(tex, `archer_shin${side}`, 20, 7, 6, wrap, rng, (ctx, pad, mid) => {
      ctx.fillStyle = rgbCss(shade(dark, 0.8));
      ctx.beginPath(); ctx.ellipse(pad + 19, mid + 2.6, 3.6, 5, 0, 0, TAU); ctx.fill();
    });
  }
  part(tex, 'archer_bow', 30, 84, 20, 42, ctx => {
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgb(10,10,12)'; ctx.lineWidth = 6.4;
    ctx.beginPath(); ctx.moveTo(7, 3); ctx.quadraticCurveTo(34, 42, 7, 81); ctx.stroke();
    ctx.strokeStyle = rgbCss([58, 70, 48]); ctx.lineWidth = 4; ctx.stroke();
    ctx.strokeStyle = 'rgba(220,226,236,0.7)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(7, 3); ctx.lineTo(7, 81); ctx.stroke();
    ctx.fillStyle = rgbCss(dark);
    for (const y of [20, 62]) { ctx.beginPath(); ctx.moveTo(18, y - 2); ctx.lineTo(27, y); ctx.lineTo(18, y + 2); ctx.closePath(); ctx.fill(); }
  });
}

function buildWarden(tex: TexMap, rng: Rng) {
  // the keep's last garrison: rusted plate over nothing much, a slab of a shield
  const plate: RGB = [96, 100, 112], rust: RGB = [124, 78, 52], cloth: RGB = [104, 36, 36], dark: RGB = [34, 36, 44], eye: RGB = [255, 90, 60];
  part(tex, 'warden_torso', 58, 44, 9, 22, ctx => {
    const path = (c: Ctx) => { c.moveTo(1, 8); c.quadraticCurveTo(22, 2, 42, 3); c.quadraticCurveTo(52, 8, 50, 22); c.quadraticCurveTo(52, 36, 42, 40); c.quadraticCurveTo(22, 42, 1, 36); c.closePath(); };
    painted(ctx, path, 0, 2, 52, 40, plate, rng, { strokes: 46, dir: 0.3, spread: 0.9, strokeLen: 18, strokeWid: 6, edge: 0.9, rim: 0.35 });
    ctx.strokeStyle = 'rgba(16,16,22,0.7)'; ctx.lineWidth = 1.6;
    for (const x of [14, 24, 34]) { ctx.beginPath(); ctx.moveTo(x, 5); ctx.quadraticCurveTo(x + 3, 22, x, 39); ctx.stroke(); }
    for (let i = 0; i < 9; i++) { ctx.fillStyle = rgbCss(rust, rng.range(0.3, 0.6)); ctx.beginPath(); ctx.ellipse(rng.range(6, 46), rng.range(8, 36), rng.range(2, 6), rng.range(1.5, 4), rng.range(0, 3), 0, TAU); ctx.fill(); }
    painted(ctx, c => { c.moveTo(0, 7); c.lineTo(12, 5); c.lineTo(13, 40); c.lineTo(8, 37); c.lineTo(5, 43); c.lineTo(0, 37); c.closePath(); }, 0, 5, 13, 38, cloth, rng, { strokes: 12, dir: 1.5, spread: 0.3, edge: 0.85 });
    // pauldron
    painted(ctx, c => { c.ellipse(42, 20, 9, 13, 0, 0, TAU); }, 33, 7, 18, 26, shade(plate, 1.15), rng, { strokes: 12, edge: 0.9, rim: 0.5 });
  });
  part(tex, 'warden_head', 34, 34, 16, 19, ctx => {
    painted(ctx, c => { c.moveTo(26, 27); c.lineTo(28, 12); c.quadraticCurveTo(22, 2, 12, 4); c.quadraticCurveTo(3, 9, 4, 20); c.lineTo(6, 28); c.closePath(); },
      3, 3, 26, 26, plate, rng, { strokes: 26, dir: 1.2, spread: 0.7, strokeLen: 12, strokeWid: 5, edge: 0.9, rim: 0.45 });
    ctx.fillStyle = 'rgb(8,8,12)';
    ctx.fillRect(17, 13.5, 12, 3.6);
    ctx.fillRect(21, 13.5, 2.2, 11);
    ctx.fillStyle = rgbCss(eye);
    ctx.fillRect(22.5, 14.2, 4.6, 2);
    // crest
    painted(ctx, c => { c.moveTo(8, 6); c.quadraticCurveTo(10, -3, 22, 2); c.quadraticCurveTo(14, 2, 12, 8); c.closePath(); }, 8, 0, 14, 8, cloth, rng, { strokes: 6, edge: 0.85 });
  });
  for (const side of ['F', 'B']) {
    limb(tex, `warden_arm${side}`, 17, 12, 10, plate, rng);
    limb(tex, `warden_fore${side}`, 17, 10, 9, dark, rng, (ctx, pad, mid) => cuff(ctx, pad + 2, mid, 11, rust, 5));
    limb(tex, `warden_thigh${side}`, 19, 13, 10, cloth, rng);
    limb(tex, `warden_shin${side}`, 19, 10, 9, plate, rng, (ctx, pad, mid) => {
      ctx.fillStyle = rgbCss(dark);
      ctx.beginPath(); ctx.ellipse(pad + 18, mid + 3.4, 5, 6.6, 0, 0, TAU); ctx.fill();
    });
  }
  // mace: origin at the grip
  part(tex, 'warden_mace', 60, 26, 6, 13, ctx => {
    ctx.fillStyle = 'rgb(12,12,16)'; ctx.fillRect(2, 10, 42, 6);
    ctx.fillStyle = rgbCss(WOOD[2]); ctx.fillRect(3, 11, 40, 4);
    painted(ctx, c => { c.arc(47, 13, 10, 0, TAU); }, 37, 3, 20, 20, shade(plate, 0.9), rng, { strokes: 12, edge: 0.9, rim: 0.5 });
    ctx.fillStyle = rgbCss(shade(plate, 1.2));
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.3; ctx.beginPath(); ctx.moveTo(47 + Math.cos(a - 0.3) * 9, 13 + Math.sin(a - 0.3) * 9); ctx.lineTo(47 + Math.cos(a) * 13.5, 13 + Math.sin(a) * 13.5); ctx.lineTo(47 + Math.cos(a + 0.3) * 9, 13 + Math.sin(a + 0.3) * 9); ctx.closePath(); ctx.fill(); }
  });
  // tower shield, held across the forearm: origin at the hand, long axis along the texture's y
  part(tex, 'warden_shield', 24, 74, 12, 37, ctx => {
    const path = (c: Ctx) => { c.moveTo(6, 2); c.lineTo(18, 2); c.quadraticCurveTo(23, 37, 18, 68); c.lineTo(12, 73); c.lineTo(6, 68); c.quadraticCurveTo(1, 37, 6, 2); c.closePath(); };
    painted(ctx, path, 1, 2, 22, 71, shade(plate, 1.1), rng, { strokes: 40, dir: 1.5, spread: 0.3, strokeLen: 26, strokeWid: 5, edge: 0.9, rim: 0.5 });
    ctx.fillStyle = rgbCss(cloth);
    ctx.fillRect(9, 8, 6, 54);
    ctx.fillStyle = rgbCss(rust, 0.6);
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.ellipse(rng.range(5, 19), rng.range(8, 66), rng.range(2, 5), rng.range(2, 4), 0, 0, TAU); ctx.fill(); }
    ctx.fillStyle = 'rgba(230,236,250,0.6)';
    for (const y of [6, 36, 64]) { ctx.beginPath(); ctx.arc(12, y, 1.6, 0, TAU); ctx.fill(); }
  });
}

function buildMoth(tex: TexMap, rng: Rng) {
  // a pale thing that roosts in the vaults: fat body, ragged wings, a furnace mouth
  const fur: RGB = [86, 78, 96], wing: RGB = [118, 104, 128], glow: RGB = [255, 150, 70];
  part(tex, 'moth_body', 44, 30, 22, 15, ctx => {
    painted(ctx, c => { c.ellipse(22, 15, 17, 11, 0, 0, TAU); }, 5, 4, 34, 22, fur, rng, { strokes: 40, dir: 0.2, spread: 1.4, strokeLen: 9, strokeWid: 4, edge: 0.85, rim: 0.25 });
    ctx.fillStyle = 'rgb(10,8,12)';
    ctx.beginPath(); ctx.ellipse(32, 17, 5.5, 4.5, 0.2, 0, TAU); ctx.fill();
    ctx.fillStyle = rgbCss(glow);
    ctx.beginPath(); ctx.ellipse(32.5, 17.3, 3.4, 2.6, 0.2, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgb(255,236,190)';
    ctx.beginPath(); ctx.arc(30, 10.5, 1.8, 0, TAU); ctx.arc(35, 11.5, 1.5, 0, TAU); ctx.fill();
    // legs
    ctx.strokeStyle = 'rgb(14,12,16)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    for (const x of [16, 22, 28]) { ctx.beginPath(); ctx.moveTo(x, 24); ctx.lineTo(x - 2, 29); ctx.stroke(); }
  });
  part(tex, 'moth_wing', 52, 40, 4, 34, ctx => {
    const path = (c: Ctx) => { c.moveTo(3, 35); c.quadraticCurveTo(10, 4, 44, 2); c.quadraticCurveTo(51, 10, 43, 18); c.lineTo(46, 22); c.lineTo(36, 24); c.lineTo(38, 30); c.lineTo(26, 30); c.lineTo(25, 36); c.closePath(); };
    painted(ctx, path, 3, 2, 48, 34, wing, rng, { strokes: 36, dir: -0.6, spread: 0.4, strokeLen: 22, strokeWid: 5, edge: 0.8, rim: 0.3 });
    ctx.strokeStyle = 'rgba(30,24,36,0.55)'; ctx.lineWidth = 1.2;
    for (const [ex, ey] of [[44, 6], [42, 18], [34, 26]]) { ctx.beginPath(); ctx.moveTo(4, 34); ctx.quadraticCurveTo(20, 18, ex, ey); ctx.stroke(); }
    ctx.fillStyle = rgbCss(glow, 0.5);
    ctx.beginPath(); ctx.ellipse(36, 11, 4, 3, 0, 0, TAU); ctx.fill();
  });
}

function buildClinker(tex: TexMap, rng: Rng) {
  // what a furnace leaves when nobody rakes it out: a walking heap of fused slag, banded with old iron, still alight inside
  const slag: RGB = [62, 56, 62], crust: RGB = [98, 88, 84], iron: RGB = [76, 80, 92], dark: RGB = [22, 20, 24];
  const hot: RGB = [255, 138, 48], white: RGB = [255, 234, 176];
  // a seam of fire through the crust: a wide dull glow under a thin bright line
  const seam = (ctx: Ctx, pts: number[][], wid = 1.5) => {
    for (const [lw, col, a] of [[wid * 3.4, [200, 60, 20], 0.38], [wid * 1.7, hot, 0.8], [wid * 0.7, white, 0.9]] as [number, RGB, number][]) {
      ctx.strokeStyle = rgbCss(col, a); ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
    }
  };
  const rivets = (ctx: Ctx, pts: number[][]) => { ctx.fillStyle = 'rgba(214,220,236,0.55)'; for (const [x, y] of pts) { ctx.beginPath(); ctx.arc(x, y, 1.3, 0, TAU); ctx.fill(); } };
  // origin at the hips; +x runs up the spine, +y is the chest side
  part(tex, 'clinker_torso', 78, 70, 12, 35, ctx => {
    const path = (c: Ctx) => { c.moveTo(2, 16); c.quadraticCurveTo(22, 1, 50, 2); c.quadraticCurveTo(74, 6, 75, 32); c.quadraticCurveTo(75, 58, 56, 66); c.quadraticCurveTo(28, 70, 3, 56); c.quadraticCurveTo(-1, 36, 2, 16); c.closePath(); };
    painted(ctx, path, 0, 1, 76, 68, slag, rng, { strokes: 90, dir: 0.5, spread: 1.4, strokeLen: 16, strokeWid: 7, edge: 0.92, rim: 0.3 });
    // plates of paler crust, like a cooled skin
    for (let i = 0; i < 11; i++) {
      const cx = rng.range(8, 66), cy = rng.range(8, 60);
      painted(ctx, c => { c.ellipse(cx, cy, rng.range(5, 10), rng.range(3, 6), rng.range(0, 3), 0, TAU); }, cx - 10, cy - 7, 20, 14, shade(crust, rng.range(0.8, 1.1)), rng, { strokes: 7, edge: 0.6 });
    }
    seam(ctx, [[8, 20], [18, 26], [24, 20], [36, 28], [44, 22], [56, 30]], 1.4);
    seam(ctx, [[10, 48], [20, 44], [26, 52], [34, 47]], 1.2);
    seam(ctx, [[58, 12], [62, 22], [70, 26]], 1.1);
    // the firebox in its chest, behind bars
    const g = ctx.createRadialGradient(46, 50, 1, 46, 50, 15);
    g.addColorStop(0, rgbCss(white)); g.addColorStop(0.45, rgbCss(hot)); g.addColorStop(1, 'rgba(160,40,10,0.9)');
    ctx.fillStyle = rgbCss(dark); ctx.beginPath(); ctx.ellipse(46, 50, 16, 12, 0.1, 0, TAU); ctx.fill();
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(46, 50, 13.5, 9.5, 0.1, 0, TAU); ctx.fill();
    ctx.strokeStyle = rgbCss(dark); ctx.lineWidth = 2.4;
    for (const x of [37, 43, 49, 55]) { ctx.beginPath(); ctx.moveTo(x, 40); ctx.lineTo(x + 1, 60); ctx.stroke(); }
    // an iron band from a boiler that is no longer there
    painted(ctx, c => { c.moveTo(27, 3); c.lineTo(33, 3); c.lineTo(31, 67); c.lineTo(25, 67); c.closePath(); }, 25, 3, 8, 64, iron, rng, { strokes: 14, dir: 1.5, spread: 0.2, edge: 0.9, rim: 0.4 });
    rivets(ctx, [[29, 9], [29, 22], [28.5, 35], [28, 48], [28, 61]]);
  });
  // an iron cowl with one slot to see by, and a stub of flue
  part(tex, 'clinker_head', 44, 40, 19, 25, ctx => {
    painted(ctx, c => { c.moveTo(7, 34); c.lineTo(5, 16); c.quadraticCurveTo(10, 4, 25, 5); c.quadraticCurveTo(39, 9, 38, 23); c.lineTo(36, 34); c.closePath(); },
      4, 4, 36, 31, iron, rng, { strokes: 34, dir: 1.2, spread: 0.7, strokeLen: 13, strokeWid: 6, edge: 0.92, rim: 0.45 });
    painted(ctx, c => { c.rect(9, 0, 8, 9); }, 9, 0, 8, 9, shade(iron, 0.8), rng, { strokes: 5, edge: 0.9 });
    ctx.fillStyle = rgbCss(dark); ctx.fillRect(21, 16, 17, 6.5);
    ctx.fillStyle = rgbCss(hot); ctx.fillRect(23, 17.4, 14, 3.6);
    ctx.fillStyle = rgbCss(white); ctx.fillRect(27, 18.2, 8, 2);
    rivets(ctx, [[9, 14], [9, 28], [33, 30], [30, 9]]);
    for (let i = 0; i < 5; i++) { ctx.fillStyle = rgbCss(shade(crust, 0.8), rng.range(0.4, 0.7)); ctx.beginPath(); ctx.ellipse(rng.range(8, 32), rng.range(24, 33), rng.range(2, 5), rng.range(1.5, 3), 0, 0, TAU); ctx.fill(); }
  });
  for (const side of ['F', 'B']) {
    limb(tex, `clinker_arm${side}`, 24, 21, 18, slag, rng, (ctx, pad, mid) => seam(ctx, [[pad + 3, mid - 3], [pad + 10, mid + 2], [pad + 18, mid - 2]], 1));
    // forearms like clubs: thicker at the fist, shod in iron
    limb(tex, `clinker_fore${side}`, 28, 18, 25, crust, rng, (ctx, pad, mid) => {
      cuff(ctx, pad + 15, mid, 23, iron, 6);
      ctx.fillStyle = rgbCss(dark, 0.7);
      for (const dy of [-7, 0, 7]) { ctx.beginPath(); ctx.arc(pad + 32, mid + dy, 3.2, 0, TAU); ctx.fill(); }
      seam(ctx, [[pad + 2, mid + 4], [pad + 9, mid - 1]], 0.9);
    });
    limb(tex, `clinker_thigh${side}`, 20, 21, 17, slag, rng);
    limb(tex, `clinker_shin${side}`, 20, 17, 20, iron, rng, (ctx, pad, mid) => {
      ctx.fillStyle = rgbCss(dark);
      ctx.beginPath(); ctx.ellipse(pad + 19, mid + 4.5, 7, 10, 0, 0, TAU); ctx.fill();
    });
  }
  // a stoker's rake, long as a man: origin at the grip, the blade at the far end still glowing from the bed
  part(tex, 'clinker_rake', 116, 50, 8, 12, ctx => {
    ctx.fillStyle = 'rgb(10,10,14)'; ctx.fillRect(2, 9, 98, 6.5);
    painted(ctx, c => { c.rect(3, 10, 96, 4.5); }, 3, 10, 96, 5, iron, rng, { strokes: 22, dir: 0, spread: 0.2, strokeLen: 30, strokeWid: 3, edge: 0.8, rim: 0.5 });
    painted(ctx, c => { c.moveTo(94, 4); c.lineTo(104, 4); c.lineTo(106, 46); c.lineTo(95, 46); c.closePath(); }, 94, 4, 12, 42, shade(iron, 0.85), rng, { strokes: 16, dir: 1.5, spread: 0.3, edge: 0.92, rim: 0.4 });
    const g = ctx.createLinearGradient(100, 0, 112, 0);
    g.addColorStop(0, 'rgba(255,120,40,0)'); g.addColorStop(0.45, rgbCss(hot, 0.95)); g.addColorStop(1, rgbCss(white));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(102, 4); ctx.lineTo(108, 6); ctx.lineTo(110, 44); ctx.lineTo(103, 46); ctx.closePath(); ctx.fill();
    rivets(ctx, [[97, 10], [97, 14]]);
  });
}

export function buildRigTextures(seed: number): TexMap {
  const tex: TexMap = {};
  const rng = new Rng(seed);
  buildHero(tex, rng);
  buildHusk(tex, rng);
  buildArcher(tex, rng);
  buildWarden(tex, rng);
  buildMoth(tex, rng);
  // the boss is painted from a stream of its own, so the rest of the cast keeps the faces it had
  buildClinker(tex, new Rng(seed * 31 + 977));
  return tex;
}

export const HERO_SPEC: RigSpec = {
  key: 'hero', scale: 1, hipH: 40, torso: 27, thigh: 21, shin: 21, upper: 15, fore: 15, headR: 10, shoulderDrop: 3,
  weaponKey: 'hero_sword', weaponLen: 54, backTint: 0x8d94ac,
};
export const HUSK_SPEC: RigSpec = {
  key: 'husk', scale: 1.06, hipH: 34, torso: 30, thigh: 18, shin: 18, upper: 17, fore: 19, headR: 9, shoulderDrop: 2,
  weaponLen: 10, backTint: 0x8a909c,
};
export const ARCHER_SPEC: RigSpec = {
  key: 'archer', scale: 1, hipH: 38, torso: 26, thigh: 20, shin: 20, upper: 15, fore: 15, headR: 9, shoulderDrop: 3,
  offhandKey: 'archer_bow', weaponLen: 0, backTint: 0x8a909c,
};
export const WARDEN_SPEC: RigSpec = {
  key: 'warden', scale: 1.18, hipH: 36, torso: 34, thigh: 19, shin: 19, upper: 17, fore: 17, headR: 10, shoulderDrop: 3,
  weaponKey: 'warden_mace', offhandKey: 'warden_shield', weaponLen: 44, backTint: 0x8a909c,
};
export const CLINKER_SPEC: RigSpec = {
  key: 'clinker', scale: 1.7, hipH: 47, torso: 46, thigh: 26, shin: 26, upper: 24, fore: 28, headR: 11, shoulderDrop: 8,
  weaponKey: 'clinker_rake', weaponLen: 96, backTint: 0x8a8490,
};
export { MOSS };
