// Kinematic box-versus-grid movement. Positions and sizes are in cells: x is the centre, y is the feet.

import { Level } from '../level/Level';

export interface Body {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  onGround: boolean;
  /** -1 or 1 when the last step pushed against a wall on that side. */
  wallDir: number;
  hitCeil: boolean;
  /** While above zero, one-way platforms are ignored (dropping through). */
  dropT: number;
  /** Lets the body through roll-only gaps. */
  rolling: boolean;
  /** Speed it was falling at when it last landed (cells/s). */
  landSpeed: number;
  /** Walks up onto low steps (Level.steps). Only the hero does: foes keep to the grid their footing is read from. */
  steps: boolean;
}

export const makeBody = (x: number, y: number, w: number, h: number): Body => ({
  x, y, vx: 0, vy: 0, w, h, onGround: false, wallDir: 0, hitCeil: false, dropT: 0, rolling: false, landSpeed: 0, steps: false,
});

const EPS = 1e-4;

export function boxBlocked(L: Level, x: number, y: number, w: number, h: number, rolling = false): boolean {
  const x0 = Math.floor(x - w / 2 + EPS), x1 = Math.floor(x + w / 2 - EPS);
  const y0 = Math.floor(y - h + EPS), y1 = Math.floor(y - EPS);
  for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) if (L.solid(cx, cy, rolling)) return true;
  return false;
}

/** Is there something to stand on right under the body? */
export function groundBelow(L: Level, b: Body): boolean {
  const x0 = Math.floor(b.x - b.w / 2 + EPS), x1 = Math.floor(b.x + b.w / 2 - EPS);
  const cy = Math.floor(b.y + 0.02);
  if (Math.abs(b.y - Math.round(b.y)) > 0.03) return false;
  for (let cx = x0; cx <= x1; cx++) if (L.solid(cx, cy, b.rolling) || L.oneWayTop(cx, cy)) return true;
  return false;
}

export function stepBody(L: Level, b: Body, dt: number) {
  b.wallDir = 0;
  b.hitCeil = false;
  if (b.dropT > 0) b.dropT -= dt;
  const wasGround = b.onGround;
  const dist = Math.max(Math.abs(b.vx), Math.abs(b.vy)) * dt;
  const n = Math.max(1, Math.ceil(dist / 0.35));
  const sdt = dt / n;
  let grounded = false;
  for (let i = 0; i < n; i++) {
    // ---- horizontal
    if (b.vx !== 0) {
      let nx = b.x + b.vx * sdt;
      const dir = b.vx > 0 ? 1 : -1;
      const cx = Math.floor(nx + dir * (b.w / 2));
      const y0 = Math.floor(b.y - b.h + EPS), y1 = Math.floor(b.y - EPS);
      for (let cy = y0; cy <= y1; cy++) {
        if (L.solid(cx, cy, b.rolling)) {
          nx = dir > 0 ? cx - b.w / 2 - EPS : cx + 1 + b.w / 2 + EPS;
          b.vx = 0;
          b.wallDir = dir;
          break;
        }
      }
      b.x = nx;
    }
    // ---- vertical
    if (b.vy > 0) {
      const prev = b.y;
      let ny = b.y + b.vy * sdt;
      const x0 = Math.floor(b.x - b.w / 2 + EPS), x1 = Math.floor(b.x + b.w / 2 - EPS);
      const r0 = Math.floor(prev + EPS), r1 = Math.floor(ny - EPS);
      let landed = false;
      for (let cy = r0; cy <= r1 && !landed; cy++) {
        for (let cx = x0; cx <= x1; cx++) {
          const hard = L.solid(cx, cy, b.rolling);
          if (hard || (b.dropT <= 0 && prev <= cy + 0.001 && L.oneWayTop(cx, cy))) {
            if (hard && prev > cy + 0.001) continue; // already inside this row sideways; the horizontal pass handles it
            ny = cy;
            landed = true;
            break;
          }
        }
      }
      if (landed) {
        if (!wasGround && !grounded) b.landSpeed = b.vy;
        b.vy = 0;
        grounded = true;
      }
      b.y = ny;
    } else if (b.vy < 0) {
      let ny = b.y + b.vy * sdt;
      const row = Math.floor(ny - b.h + EPS);
      let x0 = Math.floor(b.x - b.w / 2 + EPS), x1 = Math.floor(b.x + b.w / 2 - EPS);
      let blocked = false;
      for (let cx = x0; cx <= x1; cx++) if (L.solid(cx, row, b.rolling)) blocked = true;
      if (blocked) {
        // clipped a corner with the head: slide sideways around it instead of stopping dead
        let nudged = false;
        for (const dx of [0.12, -0.12, 0.24, -0.24, 0.36, -0.36]) {
          if (!boxBlocked(L, b.x + dx, ny, b.w, b.h, b.rolling)) {
            b.x += dx;
            nudged = true;
            break;
          }
        }
        if (!nudged) {
          ny = row + 1 + b.h + EPS;
          b.vy = 0;
          b.hitCeil = true;
        }
      }
      b.y = ny;
    }
    // ---- low steps: up the slope from the floor, down onto the top from above, and down the slope without leaving it
    if (b.steps && b.vy >= 0 && b.dropT <= 0) {
      const s = L.stepAt(b.x, b.y);
      if (s && (b.y >= s.top || grounded || wasGround)) {
        if (!wasGround && !grounded) b.landSpeed = b.vy;
        b.y = s.top;
        b.vy = 0;
        grounded = true;
      }
    }
  }
  b.onGround = grounded;
}
