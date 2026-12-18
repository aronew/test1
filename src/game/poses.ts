// Procedural animation: every pose is a pure function of time or phase. The rig blends toward whatever pose is asked for,
// so transitions between actions come for free.

import { Pose, basePose } from '../render/rig';
import { clamp01, easeInCubic, easeOutCubic, easeOutQuint, lerp, smooth } from '../core/util';

const sin = Math.sin, cos = Math.cos, PI = Math.PI;

// ---- hero ----------------------------------------------------------------------------------------------------------------------

export function heroIdle(t: number): Pose {
  const p = basePose(), b = sin(t * 2.3);
  p.rootY = 1.6 + b * 0.9;
  p.lean = 0.05 + b * 0.01;
  p.head = 0.03 * sin(t * 1.1);
  p.armF = 1.82 + b * 0.03; p.elbowF = -0.36;
  p.armB = 1.36 - b * 0.03; p.elbowB = -0.3;
  p.footFx = 8; p.footBx = -7;
  p.weapon = -0.86 + b * 0.02;
  return p;
}

export function heroRun(phase: number, speedK: number): Pose {
  const p = basePose(), s = sin(phase), c = cos(phase);
  const S = 17 * speedK, lift = 13 * speedK;
  p.rootY = 3.2 - Math.abs(c) * 2.6 * speedK;
  p.rootX = 1.5 * speedK;
  p.lean = 0.1 + 0.22 * speedK;
  p.head = -0.14 * speedK;
  p.footFx = -c * S + 3; p.footFy = -Math.max(0, s) * lift;
  p.footBx = c * S + 1; p.footBy = -Math.max(0, -s) * lift;
  // sword trails behind, off-hand pumps
  p.armF = 2.3 + c * 0.22; p.elbowF = -0.5;
  p.weapon = 1.05 + c * 0.08;
  p.armB = 1.3 - c * 0.95 * speedK; p.elbowB = -1.0;
  return p;
}

export function heroJump(vy: number): Pose {
  const p = basePose();
  // vy in cells/s: negative rising, positive falling
  const k = clamp01((vy + 14) / 30); // 0 rising hard .. 1 falling hard
  p.lean = lerp(0.16, -0.02, k);
  p.head = lerp(-0.2, 0.18, k);
  p.rootY = lerp(-2, 1, k);
  p.footFx = lerp(9, 12, k); p.footFy = lerp(-15, -5, k);
  p.footBx = lerp(-4, -11, k); p.footBy = lerp(-4, -12, k);
  p.armF = lerp(2.25, 2.75, k); p.elbowF = lerp(-0.6, -0.3, k);
  p.weapon = lerp(0.9, 0.5, k);
  p.armB = lerp(0.4, -1.1, k); p.elbowB = lerp(-1.0, -0.5, k);
  return p;
}

export function heroLand(k: number): Pose {
  // k 1 at touchdown -> 0
  const p = heroIdle(0);
  p.rootY += 11 * k;
  p.lean += 0.22 * k;
  p.footFx += 4 * k; p.footBx -= 4 * k;
  p.armB = lerp(p.armB, 0.9, k);
  p.squash = 1 - 0.06 * k;
  return p;
}

export function heroRoll(t: number): Pose {
  // t 0..1 through the roll: one full forward turn, tucked
  const p = basePose();
  const tuck = sin(clamp01(t) * PI);
  const e = easeOutCubic(clamp01(t * 1.05));
  p.spin = e * PI * 2;
  p.rootY = 4 + 15 * tuck;
  p.lean = 0.2 + 0.75 * tuck;
  p.head = 0.5 * tuck;
  p.footFx = lerp(8, 7, tuck); p.footFy = -13 * tuck;
  p.footBx = lerp(-7, -3, tuck); p.footBy = -10 * tuck;
  p.armF = 1.9 - 0.9 * tuck; p.elbowF = -0.4 - 1.2 * tuck;
  p.armB = 1.3 - 0.7 * tuck; p.elbowB = -0.3 - 1.3 * tuck;
  p.weapon = 0.9;
  return p;
}

export function heroLadder(phase: number): Pose {
  const p = basePose(), s = sin(phase);
  p.lean = 0.02;
  p.rootX = -2;
  p.rootY = 2 + Math.abs(s) * 1.5;
  p.footFx = 5; p.footFy = -6 - s * 8;
  p.footBx = 1; p.footBy = -6 + s * 8;
  p.armF = -1.25 + s * 0.4; p.elbowF = -0.5;
  p.armB = -1.25 - s * 0.4; p.elbowB = -0.5;
  p.weapon = 2.4;
  p.head = -0.25;
  return p;
}

export function heroMantle(t: number): Pose {
  const p = basePose(), e = smooth(clamp01(t));
  p.lean = lerp(0.5, 0.15, e);
  p.rootY = lerp(14, 3, e);
  p.footFx = lerp(4, 9, e); p.footFy = lerp(-16, 0, e);
  p.footBx = lerp(-10, -6, e); p.footBy = lerp(4, 0, e);
  p.armF = lerp(-0.9, 1.6, e); p.elbowF = -0.7;
  p.armB = lerp(-0.7, 1.3, e); p.elbowB = -0.7;
  p.weapon = 1.2;
  return p;
}

export function heroHurt(k: number): Pose {
  const p = basePose();
  p.lean = -0.4 * k;
  p.head = -0.4 * k;
  p.rootY = 4 * k;
  p.footFx = 11; p.footFy = -6 * k;
  p.footBx = -8;
  p.armF = 1.2 - 1.6 * k; p.elbowF = -0.6;
  p.armB = 0.6 - 1.5 * k; p.elbowB = -0.8;
  p.weapon = 0.3;
  return p;
}

export function heroDead(t: number): Pose {
  const p = basePose(), e = easeInCubic(clamp01(t / 0.55));
  p.lean = lerp(-0.3, -1.45, e);
  p.head = lerp(-0.3, -0.5, e);
  p.rootY = lerp(3, 33, e);
  p.rootX = -6 * e;
  p.footFx = 12 + 8 * e; p.footFy = 0;
  p.footBx = 4 + 6 * e; p.footBy = 0;
  p.armF = lerp(1, 2.9, e); p.elbowF = -0.2;
  p.armB = lerp(0.8, 3.1, e); p.elbowB = -0.3;
  p.weapon = 0.4;
  return p;
}

export function heroFlask(t: number): Pose {
  const p = heroIdle(0), k = sin(clamp01(t) * PI);
  p.lean = 0.05 - 0.22 * k;
  p.head = -0.5 * k;
  p.armB = lerp(1.36, -0.9, k); p.elbowB = lerp(-0.3, -1.9, k);
  return p;
}

export function heroSlam(): Pose {
  const p = basePose();
  p.lean = 0.25;
  p.rootY = 2;
  p.footFx = 2; p.footFy = -14;
  p.footBx = -9; p.footBy = -16;
  p.armF = 1.2; p.elbowF = 0.2;
  p.armB = 1.0; p.elbowB = 0.3;
  p.weapon = 0.2;
  p.head = 0.3;
  return p;
}

/** Sword strokes. `u` runs 0 (start of wind-up) to 1 (end of the cut), then `r` 0..1 through recovery. */
export function heroSwing(index: number, wind: number, u: number, r: number, airborne: boolean): Pose {
  const p = basePose();
  // w: how far the cut has travelled. The wind-up creeps back, the cut itself is nearly instant.
  const w = u < wind ? -easeOutCubic(u / wind) * 0.12 : easeOutQuint((u - wind) / (1 - wind));
  let sword: number;
  if (index === 0) {
    // forehand: from behind the shoulder, down across the front
    p.armF = lerp(-2.05, 0.75, w); p.elbowF = lerp(-0.75, -0.12, w);
    sword = lerp(-2.25, 1.05, w);
    p.lean = lerp(-0.08, 0.36, w);
    p.rootX = lerp(-3, 7, w);
    p.rootY = lerp(1, 6, w);
    p.armB = lerp(0.3, 2.3, w); p.elbowB = -0.7;
    p.footFx = lerp(6, 16, w); p.footBx = lerp(-8, -12, w);
    p.head = lerp(-0.1, 0.12, w);
  } else if (index === 1) {
    // backhand: low behind, rising up through the front
    p.armF = lerp(2.25, -0.95, w); p.elbowF = lerp(-0.2, -0.3, w);
    sword = lerp(2.75, -1.15, w);
    p.lean = lerp(0.34, 0.02, w);
    p.rootX = lerp(2, 8, w);
    p.rootY = lerp(7, 0, w);
    p.armB = lerp(2.2, 0.6, w); p.elbowB = -0.9;
    p.footFx = lerp(14, 17, w); p.footBx = lerp(-12, -8, w);
    p.head = lerp(0.1, -0.18, w);
  } else {
    // heavy: both hands, straight over the top and into the floor
    p.armF = lerp(-2.45, 1.02, w); p.elbowF = lerp(-0.5, -0.05, w);
    sword = lerp(-2.75, 1.28, w);
    p.lean = lerp(-0.3, 0.62, w);
    p.rootX = lerp(-5, 11, w);
    p.rootY = lerp(-3, 12, w);
    p.armB = lerp(-2.3, 0.9, w); p.elbowB = lerp(-0.6, -0.2, w);
    p.footFx = lerp(4, 19, w); p.footBx = lerp(-7, -15, w);
    p.head = lerp(-0.35, 0.28, w);
    p.squash = lerp(1.05, 0.96, w);
  }
  if (airborne) {
    p.footFx = 9; p.footFy = -12 + 4 * w;
    p.footBx = -8; p.footBy = -6 - 4 * w;
    p.rootY = 0;
  }
  p.weapon = sword - (p.armF + p.elbowF);
  if (r > 0) {
    // settle a little while recovering, so chained strokes still start from a readable pose
    const k = smooth(r) * 0.35;
    p.lean = lerp(p.lean, 0.08, k);
    p.rootY = lerp(p.rootY, 2, k);
  }
  return p;
}

/** Legs and body for standing or moving while the arms aim. */
export function heroAimBase(phase: number, speedK: number, vy: number, onGround: boolean, t: number): Pose {
  const p = !onGround ? heroJump(vy) : speedK > 0.08 ? heroRun(phase, speedK * 0.75) : heroIdle(t);
  p.lean *= 0.4;
  return p;
}

// ---- enemies -----------------------------------------------------------------------------------------------------------------

export function walk(phase: number, k: number, stride = 11, lift = 6): Pose {
  const p = basePose(), s = sin(phase), c = cos(phase);
  p.rootY = 2 + Math.abs(c) * 1.6 * k;
  p.footFx = -c * stride * k + 4; p.footFy = -Math.max(0, s) * lift * k;
  p.footBx = c * stride * k - 3; p.footBy = -Math.max(0, -s) * lift * k;
  return p;
}

export function huskPose(state: string, phase: number, k: number, t: number, u: number): Pose {
  // hunched, arms dangling forward, claws ready
  const p = walk(phase, k, 12, 7);
  const b = sin(t * 2.7);
  p.lean = 0.42 + 0.05 * b;
  p.head = -0.25;
  p.rootY += 4;
  p.armF = 1.0 + 0.2 * sin(phase) * k + 0.04 * b; p.elbowF = -0.55;
  p.armB = 1.25 - 0.2 * sin(phase) * k; p.elbowB = -0.5;
  if (state === 'wind') {
    const e = easeOutCubic(u);
    p.lean = lerp(0.42, -0.12, e);
    p.rootY += 5 * e;
    p.rootX = -5 * e;
    p.armF = lerp(1.0, -2.3, e); p.elbowF = lerp(-0.55, -0.9, e);
    p.armB = lerp(1.25, -1.9, e); p.elbowB = -0.9;
    p.head = -0.25 - 0.25 * e;
  } else if (state === 'strike') {
    const e = easeOutQuint(u);
    p.lean = lerp(-0.12, 0.75, e);
    p.rootX = lerp(-5, 12, e);
    p.rootY += 6;
    p.armF = lerp(-2.3, 0.75, e); p.elbowF = lerp(-0.9, 0.05, e);
    p.armB = lerp(-1.9, 0.45, e); p.elbowB = -0.1;
    p.footFx = 16; p.footBx = -14;
  } else if (state === 'recover') {
    p.lean = lerp(0.75, 0.42, smooth(u));
    p.rootX = lerp(12, 0, smooth(u));
    p.armF = lerp(0.75, 1.0, u); p.elbowF = lerp(0.05, -0.55, u);
    p.armB = lerp(0.45, 1.25, u);
  } else if (state === 'hurt' || state === 'stun') {
    reel(p, state === 'stun' ? 0.6 + 0.1 * sin(t * 9) : 1 - u);
  }
  return p;
}

function reel(p: Pose, k: number) {
  p.lean = lerp(p.lean, -0.5, k);
  p.head = lerp(p.head, -0.5, k);
  p.armF = lerp(p.armF, 0.2, k);
  p.armB = lerp(p.armB, -0.3, k);
  p.rootY += 3 * k;
}

export function archerPose(state: string, phase: number, k: number, t: number, u: number): Pose {
  const p = walk(phase, k, 10, 6);
  const b = sin(t * 2.1);
  p.lean = 0.1 + 0.02 * b;
  p.armF = 1.7; p.elbowF = -0.3;
  p.armB = 1.3; p.elbowB = -0.6;
  p.offhand = 0.3;
  if (state === 'hurt' || state === 'stun') reel(p, state === 'stun' ? 0.6 : 1 - u);
  return p;
}

export function wardenPose(state: string, phase: number, k: number, t: number, u: number): Pose {
  const p = walk(phase, k, 9, 4);
  const b = sin(t * 1.8);
  p.lean = 0.12 + 0.015 * b;
  p.rootY += 1 + b * 0.6;
  // mace low at the side, shield held out front
  p.armF = 1.95; p.elbowF = -0.3; p.weapon = -0.5;
  p.armB = 0.55; p.elbowB = -0.5; p.offhand = PI / 2 - 0.05 - (0.55 - 0.5);
  if (state === 'wind') {
    const e = easeOutCubic(u);
    p.lean = lerp(0.12, -0.22, e);
    p.armF = lerp(1.95, -2.35, e); p.elbowF = lerp(-0.3, -0.6, e);
    p.weapon = lerp(-0.5, -0.2, e);
    p.armB = lerp(0.55, 1.2, e);
    p.rootY += 3 * e;
  } else if (state === 'strike') {
    const e = easeOutQuint(u);
    p.lean = lerp(-0.22, 0.6, e);
    p.rootX = 9 * e;
    p.rootY += 8 * e;
    p.armF = lerp(-2.35, 0.95, e); p.elbowF = lerp(-0.6, 0, e); p.weapon = lerp(-0.2, 0.25, e);
    p.armB = 1.6; p.elbowB = -0.3;
    p.footFx = 15; p.footBx = -13;
  } else if (state === 'recover') {
    const e = smooth(clamp01((u - 0.55) / 0.45));
    p.lean = lerp(0.6, 0.12, e);
    p.rootX = lerp(9, 0, e);
    p.rootY += 8 * (1 - e);
    p.armF = lerp(0.95, 1.95, e); p.elbowF = lerp(0, -0.3, e); p.weapon = lerp(0.25, -0.5, e);
    p.armB = lerp(1.6, 0.55, e);
  } else if (state === 'stun') {
    p.lean = -0.3 + 0.05 * sin(t * 8);
    p.head = 0.4;
    p.armB = 2.4; p.elbowB = 0.2;
    p.armF = 2.2; p.weapon = 0.2;
    p.rootY += 7;
  } else if (state === 'hurt') {
    reel(p, (1 - u) * 0.6);
  } else if (state === 'block') {
    p.lean = 0.02;
    p.rootX = -3 * (1 - u);
    p.armB = 0.3;
  }
  return p;
}

/** Folds a big body down into a heap: asleep, or done. */
function slump(p: Pose, e: number) {
  p.rootY += 21 * e;
  p.lean = lerp(p.lean, 1.0, e);
  p.head = lerp(p.head, 0.75, e);
  p.armF = lerp(p.armF, 1.15, e); p.elbowF = lerp(p.elbowF, -0.1, e);
  p.armB = lerp(p.armB, 1.3, e); p.elbowB = lerp(p.elbowB, -0.1, e);
  p.weapon = lerp(p.weapon, 0.5, e);
  p.squash = lerp(1, 0.94, e);
}

/**
 * The Clinker. `move` is the blow it is winding up, striking or recovering from: 'rake' (a sweep with the rake),
 * 'pound' (both fists on the floor), 'charge' (shoulder down, across the room) or 'hurl' (cinders thrown from its chest).
 */
export function clinkerPose(state: string, move: string, phase: number, k: number, t: number, u: number): Pose {
  const charging = state === 'strike' && move === 'charge';
  const p = charging ? walk(phase, 1, 20, 9) : walk(phase, k, 13, 5);
  const b = sin(t * 1.5);
  // hunched over its own fire, the rake trailing from the front hand
  const L0 = 0.3, AF = 1.35, AB = 1.75;
  p.lean = L0 + 0.02 * b; p.rootY += 4 + b * 1.2; p.head = 0.25;
  p.armF = AF; p.elbowF = -0.25; p.weapon = 0.15;
  p.armB = AB; p.elbowB = -0.35;
  p.footFx += 4; p.footBx -= 4;
  if (state === 'dormant') slump(p, 1);
  else if (state === 'rise') slump(p, 1 - smooth(clamp01(u * 1.25)));
  else if (state === 'roar') {
    const e = easeOutCubic(clamp01(u * 3.5));
    p.lean = lerp(L0, -0.38, e); p.head = lerp(0.25, -0.55, e);
    p.armF = lerp(AF, -0.5, e); p.elbowF = -0.5; p.weapon = lerp(0.15, -0.6, e);
    p.armB = lerp(AB, 3.7, e); p.elbowB = -0.5;
    p.rootY += 5 * e; p.footFx += 6 * e; p.footBx -= 6 * e;
  } else if (state === 'dying') {
    const e = easeOutCubic(u);
    p.lean = lerp(L0, -0.42, e); p.head = lerp(0.25, 0.9, e);
    p.armF = lerp(AF, 2.2, e); p.armB = lerp(AB, 2.5, e); p.weapon = 0.7;
    p.rootY += 15 * easeInCubic(u);
  } else if (state === 'stun') {
    p.lean = -0.28 + 0.06 * sin(t * 7); p.head = 0.55;
    p.armF = 2.1; p.elbowF = -0.1; p.weapon = 0.7;
    p.armB = 2.3; p.elbowB = -0.1;
    p.rootY += 10;
  } else if (move === 'rake' && (state === 'wind' || state === 'strike' || state === 'recover')) {
    if (state === 'wind') {
      const e = easeOutCubic(u);
      p.lean = lerp(L0, -0.12, e); p.armF = lerp(AF, -2.65, e); p.elbowF = lerp(-0.25, -0.45, e); p.weapon = lerp(0.15, -0.35, e);
      p.armB = lerp(AB, 0.9, e); p.rootY += 3 * e;
    } else if (state === 'strike') {
      const e = easeOutQuint(u);
      p.lean = lerp(-0.12, 0.66, e); p.armF = lerp(-2.65, 0.5, e); p.elbowF = lerp(-0.45, 0.05, e); p.weapon = lerp(-0.35, -0.2, e);
      p.armB = 2.0; p.rootX = 16 * e; p.rootY += 9 * e; p.footFx = 23; p.footBx = -16;
    } else {
      const e = smooth(clamp01((u - 0.4) / 0.6));
      p.lean = lerp(0.66, L0, e); p.armF = lerp(0.5, AF, e); p.elbowF = lerp(0.05, -0.25, e); p.weapon = lerp(-0.2, 0.15, e);
      p.armB = lerp(2.0, AB, e); p.rootX = 16 * (1 - e); p.rootY += 9 * (1 - e);
    }
  } else if (move === 'pound' && (state === 'wind' || state === 'strike' || state === 'recover')) {
    if (state === 'wind') {
      const e = easeOutCubic(u);
      p.lean = lerp(L0, -0.2, e); p.head = lerp(0.25, -0.2, e);
      p.armF = lerp(AF, -1.8, e); p.elbowF = -0.2; p.weapon = lerp(0.15, -0.2, e);
      p.armB = lerp(AB, -1.45, e); p.elbowB = -0.2; p.rootY -= 5 * e;
    } else if (state === 'strike') {
      const e = easeOutQuint(clamp01(u * 2.4));
      p.lean = lerp(-0.2, 0.78, e); p.head = 0.3;
      p.armF = lerp(-1.8, 1.2, e); p.elbowF = -0.05; p.weapon = 0.25;
      p.armB = lerp(-1.45, 1.05, e); p.elbowB = -0.05; p.rootY += 17 * e - 5 * (1 - e);
    } else {
      const e = smooth(clamp01((u - 0.45) / 0.55));
      p.lean = lerp(0.78, L0, e); p.armF = lerp(1.2, AF, e); p.armB = lerp(1.05, AB, e); p.rootY += 17 * (1 - e);
    }
  } else if (move === 'charge' && (state === 'wind' || state === 'strike' || state === 'recover')) {
    if (state === 'wind') {
      const e = easeOutCubic(u);
      p.lean = lerp(L0, 0.62, e); p.head = lerp(0.25, -0.05, e); p.rootY += 12 * e;
      p.armF = lerp(AF, 2.6, e); p.weapon = lerp(0.15, 0.5, e);
      p.armB = lerp(AB, 0.45, e); p.elbowB = lerp(-0.35, -1.5, e);
      // paws the deck
      p.footBx -= 5 + 6 * Math.max(0, sin(t * 17)); p.footBy = -4 * Math.max(0, sin(t * 17 + 1.2));
    } else if (state === 'strike') {
      p.lean = 0.78; p.head = -0.1; p.rootY += 6;
      p.armF = 2.6; p.weapon = 0.5; p.armB = 0.4; p.elbowB = -1.5;
    } else {
      const e = smooth(u);
      p.lean = lerp(0.78, L0, e); p.armF = lerp(2.6, AF, e); p.armB = lerp(0.4, AB, e); p.elbowB = lerp(-1.5, -0.35, e); p.rootY += 6 * (1 - e);
    }
  } else if (move === 'hurl' && (state === 'wind' || state === 'strike' || state === 'recover')) {
    if (state === 'wind') {
      const e = easeOutCubic(u);
      p.lean = lerp(L0, -0.14, e); p.armB = lerp(AB, -2.35, e); p.elbowB = lerp(-0.35, -0.8, e); p.rootY += 2 * e;
    } else if (state === 'strike') {
      const e = easeOutQuint(clamp01(u * 1.6));
      p.lean = lerp(-0.14, 0.45, e); p.armB = lerp(-2.35, 0.3, e); p.elbowB = lerp(-0.8, 0, e); p.rootX = 6 * e;
    } else {
      const e = smooth(u);
      p.lean = lerp(0.45, L0, e); p.armB = lerp(0.3, AB, e); p.elbowB = lerp(0, -0.35, e); p.rootX = 6 * (1 - e);
    }
  }
  return p;
}
