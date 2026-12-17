// Procedural painting: every texture in the game is brushed onto a canvas at boot.
// The recipe everywhere is the same as a painter's: block in a silhouette, glaze light and shadow over it,
// then drag loose bristle strokes across it so no surface is ever a flat fill.

import { PAL } from '../config';
import { Rng, RGB, TAU, clamp, hexToRgb, lerp, mixRgb, rgbCss, shade } from '../core/util';

export type Ctx = CanvasRenderingContext2D;

export function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return c;
}
export const ctxOf = (c: HTMLCanvasElement) => c.getContext('2d')!;

/** A dry-brush stroke: a handful of thin parallel lines with ragged ends. */
export function bristle(ctx: Ctx, x: number, y: number, len: number, wid: number, ang: number, col: RGB, alpha: number, rng: Rng) {
  const n = Math.max(2, Math.round(wid / 2.2));
  const cs = Math.cos(ang), sn = Math.sin(ang);
  ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const o = (i / (n - 1) - 0.5) * wid;
    const a0 = rng.range(-0.5, -0.3) * len, a1 = rng.range(0.3, 0.5) * len;
    const k = rng.range(0.82, 1.18);
    ctx.strokeStyle = rgbCss(shade(col, k), alpha * rng.range(0.45, 1));
    ctx.lineWidth = rng.range(1.2, 2.6);
    ctx.beginPath();
    ctx.moveTo(x + cs * a0 - sn * o, y + sn * a0 + cs * o);
    const bend = rng.range(-0.08, 0.08) * len;
    ctx.quadraticCurveTo(x - sn * (o + bend), y + cs * (o + bend), x + cs * a1 - sn * o, y + sn * a1 + cs * o);
    ctx.stroke();
  }
}

/** A flat elliptical dab. */
export function dab(ctx: Ctx, x: number, y: number, rx: number, ry: number, ang: number, col: RGB, alpha: number) {
  ctx.fillStyle = rgbCss(col, alpha);
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, ang, 0, TAU);
  ctx.fill();
}

/** An irregular blob with a wobbling outline. */
export function blobPath(ctx: Ctx, x: number, y: number, r: number, rng: Rng, wobble = 0.3, points = 9, squash = 1) {
  ctx.beginPath();
  const offs: number[] = [];
  for (let i = 0; i < points; i++) offs.push(1 + rng.range(-wobble, wobble));
  for (let i = 0; i <= points; i++) {
    const a = (i / points) * TAU;
    const rr = r * offs[i % points];
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr * squash;
    if (i === 0) ctx.moveTo(px, py);
    else {
      const am = ((i - 0.5) / points) * TAU;
      const rm = r * (offs[i % points] + offs[(i - 1) % points]) * 0.54;
      ctx.quadraticCurveTo(x + Math.cos(am) * rm, y + Math.sin(am) * rm * squash, px, py);
    }
  }
  ctx.closePath();
}

export interface PaintOpts {
  /** Number of loose strokes. */
  strokes?: number;
  /** Stroke direction (radians) and how far strokes may stray from it. */
  dir?: number;
  spread?: number;
  /** Light/shadow glaze strength. */
  contrast?: number;
  strokeLen?: number;
  strokeWid?: number;
  /** Outline darkness (0 = none). */
  edge?: number;
  /** Rim light on the upper left. */
  rim?: number;
}

/** Fills `path` with `base`, glazes a top-left light over it and scumbles strokes inside the silhouette. */
export function painted(ctx: Ctx, path: (c: Ctx) => void, bx: number, by: number, bw: number, bh: number, base: RGB, rng: Rng, o: PaintOpts = {}) {
  const contrast = o.contrast ?? 1;
  ctx.save();
  ctx.beginPath();
  path(ctx);
  ctx.fillStyle = rgbCss(base);
  ctx.fill();
  ctx.clip();
  const g = ctx.createLinearGradient(bx, by, bx + bw * 0.55, by + bh);
  g.addColorStop(0, `rgba(255,236,210,${0.2 * contrast})`);
  g.addColorStop(0.45, 'rgba(255,236,210,0)');
  g.addColorStop(0.55, 'rgba(6,10,24,0)');
  g.addColorStop(1, `rgba(6,10,24,${0.5 * contrast})`);
  ctx.fillStyle = g;
  ctx.fillRect(bx - 2, by - 2, bw + 4, bh + 4);
  const n = o.strokes ?? Math.round((bw * bh) / 90);
  const dir = o.dir ?? 0.4, spread = o.spread ?? 0.7;
  const sl = o.strokeLen ?? Math.max(8, Math.min(bw, bh) * 0.55), sw = o.strokeWid ?? Math.max(3, Math.min(bw, bh) * 0.16);
  const warm: RGB = [255, 214, 170], cool: RGB = [20, 30, 60];
  for (let i = 0; i < n; i++) {
    const px = bx + rng.next() * bw, py = by + rng.next() * bh;
    // lighter, warmer strokes toward the top left; darker, cooler ones toward the bottom right
    const lit = 1 - ((px - bx) / bw * 0.45 + (py - by) / bh * 0.55);
    const k = lerp(0.62, 1.42, clamp(lit + rng.range(-0.3, 0.3), 0, 1));
    let c = shade(base, k);
    c = mixRgb(c, k > 1 ? warm : cool, 0.1 * contrast);
    bristle(ctx, px, py, sl * rng.range(0.5, 1.2), sw * rng.range(0.6, 1.3), dir + rng.range(-spread, spread), c, rng.range(0.25, 0.55), rng);
  }
  ctx.restore();
  if (o.edge ?? 0.5) {
    ctx.save();
    ctx.beginPath();
    path(ctx);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = `rgba(8,9,16,${o.edge ?? 0.5})`;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
  if (o.rim) {
    ctx.save();
    ctx.beginPath();
    path(ctx);
    ctx.clip();
    ctx.beginPath();
    path(ctx);
    ctx.translate(1.5, 2);
    ctx.strokeStyle = `rgba(255,240,215,${o.rim})`;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
}

export function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

const P = (list: string[]) => list.map(hexToRgb);
export const ROCK = P(PAL.rock);
export const ROCK_WARM = P(PAL.rockWarm);
export const MOSS = P(PAL.moss);
export const BACK = P(PAL.back);
export const WOOD = P(PAL.wood);
export const BLOOD = P(PAL.blood);

/** Draws `fn` again at wrapped offsets so the texture tiles seamlessly. */
function wrapDraw(size: number, x: number, y: number, r: number, fn: (ox: number, oy: number) => void) {
  for (const ox of x < r ? [0, size] : x > size - r ? [0, -size] : [0]) {
    for (const oy of y < r ? [0, size] : y > size - r ? [0, -size] : [0]) fn(ox, oy);
  }
}

export const MACRO = 576; // 12 cells: masonry courses line up with the collision grid

/** Rough-hewn stone blocks in cell-high courses, scumbled so the courses read as painted rather than tiled. */
export function buildRockMacro(seed: number): HTMLCanvasElement {
  const S = MACRO, c = makeCanvas(S, S), ctx = ctxOf(c), rng = new Rng(seed);
  ctx.fillStyle = rgbCss(ROCK[1]);
  ctx.fillRect(0, 0, S, S);
  // underpainting: big soft value patches
  for (let i = 0; i < 260; i++) {
    const x = rng.next() * S, y = rng.next() * S, r = rng.range(30, 90);
    const col = rng.chance(0.14) ? rng.pick(ROCK_WARM) : rng.pick(ROCK);
    wrapDraw(S, x, y, r * 1.2, (ox, oy) => dab(ctx, x + ox, y + oy, r, r * rng.range(0.4, 0.9), rng.range(-0.4, 0.4), col, 0.22));
  }
  // courses of blocks
  const rowH = 48;
  for (let row = 0; row < S / rowH; row++) {
    let x = row % 2 ? -rng.int(12, 40) : 0;
    while (x < S) {
      const bw = rng.pick([48, 64, 72, 96, 96, 120, 144]);
      const y = row * rowH;
      const base = shade(rng.chance(0.18) ? rng.pick(ROCK_WARM) : rng.pick(ROCK), rng.range(0.85, 1.2));
      const inset = rng.range(1.5, 3);
      for (const ox of [0, x + bw > S ? -S : null]) {
        if (ox === null) continue;
        const X = x + ox;
        painted(ctx, cc => roundRect(cc, X + inset, y + inset, bw - inset * 2, rowH - inset * 2, rng.range(3, 9)), X, y, bw, rowH, base, new Rng(seed + row * 131 + x), {
          strokes: Math.round(bw / 5), dir: rng.range(-0.25, 0.25), spread: 0.5, contrast: 0.75, strokeLen: 34, strokeWid: 9, edge: 0.55,
        });
        // chipped top highlight
        ctx.strokeStyle = 'rgba(210,214,230,0.16)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(X + inset + 5, y + inset + 1.5);
        ctx.lineTo(X + bw - inset - rng.range(6, 20), y + inset + 1.5);
        ctx.stroke();
      }
      x += bw;
    }
  }
  // cracks and pits
  for (let i = 0; i < 46; i++) {
    let x = rng.next() * S, y = rng.next() * S, a = rng.range(0, TAU);
    ctx.strokeStyle = 'rgba(8,10,18,0.55)';
    ctx.lineWidth = rng.range(0.8, 1.8);
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let k = 0; k < rng.int(3, 7); k++) {
      a += rng.range(-0.8, 0.8);
      x += Math.cos(a) * rng.range(5, 14);
      y += Math.sin(a) * rng.range(5, 14);
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  for (let i = 0; i < 500; i++) {
    const x = rng.next() * S, y = rng.next() * S;
    dab(ctx, x, y, rng.range(0.6, 2), rng.range(0.6, 1.6), 0, rng.chance(0.5) ? [200, 205, 220] : [10, 12, 20], rng.range(0.08, 0.22));
  }
  return c;
}

/** The back wall: big quiet ashlar that sits well behind the action. Low contrast on purpose, so figures read against it. */
export function buildBackMacro(seed: number): HTMLCanvasElement {
  const S = MACRO, c = makeCanvas(S, S), ctx = ctxOf(c), rng = new Rng(seed);
  ctx.fillStyle = rgbCss(BACK[1]);
  ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 200; i++) {
    const x = rng.next() * S, y = rng.next() * S, r = rng.range(40, 110);
    const col = rng.pick(BACK);
    wrapDraw(S, x, y, r * 1.2, (ox, oy) => dab(ctx, x + ox, y + oy, r, r * rng.range(0.5, 1), rng.range(-0.5, 0.5), col, 0.3));
  }
  const rowH = 48;
  for (let row = 0; row < S / rowH; row++) {
    let x = -rng.int(0, 5) * 24;
    while (x < S) {
      const bw = rng.pick([96, 120, 144, 144, 168, 192]);
      const y = row * rowH;
      const missing = rng.chance(0.05);
      const base = shade(rng.pick(BACK), missing ? 0.62 : rng.range(0.9, 1.14));
      const inset = rng.range(1, 2.2);
      for (const ox of [0, x + bw > S ? -S : null, x < 0 ? S : null]) {
        if (ox === null) continue;
        const X = x + ox;
        painted(ctx, cc => roundRect(cc, X + inset, y + inset, bw - inset * 2, rowH - inset * 2, rng.range(2, 7)), X, y, bw, rowH, base, new Rng(seed + row * 977 + x), {
          strokes: Math.round(bw / 6), dir: rng.range(-0.3, 0.3), spread: 0.7, contrast: missing ? 0.2 : 0.42, strokeLen: 46, strokeWid: 13, edge: 0.3,
        });
      }
      x += bw;
    }
  }
  // scumble over the joints so the courses dissolve in places
  for (let i = 0; i < 150; i++) {
    const x = rng.next() * S, y = rng.next() * S, r = rng.range(26, 80);
    const col = shade(rng.pick(BACK), rng.range(0.8, 1.15));
    const ang = rng.range(-0.5, 0.5), ry = r * rng.range(0.35, 0.8), al = rng.range(0.1, 0.24);
    wrapDraw(S, x, y, r * 1.2, (ox, oy) => dab(ctx, x + ox, y + oy, r, ry, ang, col, al));
  }
  for (let i = 0; i < 420; i++) {
    const x = rng.next() * S, y = rng.next() * S;
    bristle(ctx, x, y, rng.range(18, 60), rng.range(3, 9), rng.range(-0.5, 0.5), shade(rng.pick(BACK), rng.range(0.85, 1.2)), rng.range(0.06, 0.16), rng);
  }
  // damp streaks running down the wall
  for (let i = 0; i < 22; i++) {
    const x = rng.next() * S, y = rng.next() * S, len = rng.range(40, 150);
    const g = ctx.createLinearGradient(0, y, 0, y + len);
    g.addColorStop(0, 'rgba(6,8,16,0.26)');
    g.addColorStop(1, 'rgba(6,8,16,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x, y, rng.range(3, 9), len);
  }
  return c;
}

export function buildWoodMacro(seed: number): HTMLCanvasElement {
  const S = 256, c = makeCanvas(S, S), ctx = ctxOf(c), rng = new Rng(seed);
  ctx.fillStyle = rgbCss(WOOD[1]);
  ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 900; i++) {
    const y = rng.next() * S, x = rng.next() * S;
    bristle(ctx, x, y, rng.range(30, 110), rng.range(2, 6), rng.range(-0.04, 0.04), shade(rng.pick(WOOD), rng.range(0.8, 1.3)), rng.range(0.2, 0.5), rng);
  }
  return c;
}

// ---- VFX shapes -----------------------------------------------------------------------------------------------------------------

function radial(size: number, stops: [number, number][], col = '255,255,255'): HTMLCanvasElement {
  const c = makeCanvas(size, size), ctx = ctxOf(c);
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [t, a] of stops) g.addColorStop(t, `rgba(${col},${a})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return c;
}

/** A crescent of motion: bright along its leading outer edge, feathered to nothing at the tail. */
function slashArc(size: number, span: number, thick: number, seed: number): HTMLCanvasElement {
  const c = makeCanvas(size, size), ctx = ctxOf(c), rng = new Rng(seed);
  const cx = size / 2, cy = size / 2, R = size / 2 - 6;
  const N = 64;
  ctx.globalCompositeOperation = 'lighter';
  for (let layer = 0; layer < 3; layer++) {
    const th = thick * [1, 0.55, 0.22][layer];
    const alpha = [0.3, 0.55, 1][layer];
    for (let i = 0; i < N; i++) {
      const t0 = i / N, t1 = (i + 1) / N;
      const a0 = (t0 - 0.5) * span, a1 = (t1 - 0.5) * span;
      // thickness swells toward the leading end, alpha fades at the tail
      const w0 = th * Math.pow(Math.sin(Math.PI * Math.pow(t0, 0.75)), 0.8), w1 = th * Math.pow(Math.sin(Math.PI * Math.pow(t1, 0.75)), 0.8);
      const fade = Math.pow(t0, 1.4);
      ctx.fillStyle = `rgba(255,255,255,${alpha * fade})`;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a0) * R, cy + Math.sin(a0) * R);
      ctx.lineTo(cx + Math.cos(a1) * R, cy + Math.sin(a1) * R);
      ctx.lineTo(cx + Math.cos(a1) * (R - w1), cy + Math.sin(a1) * (R - w1));
      ctx.lineTo(cx + Math.cos(a0) * (R - w0), cy + Math.sin(a0) * (R - w0));
      ctx.closePath();
      ctx.fill();
    }
  }
  // dry-brush streaks trailing inside the arc
  for (let i = 0; i < 26; i++) {
    const r = R - rng.range(2, thick * 0.9);
    const a0 = rng.range(-0.5, 0.3) * span, len = rng.range(0.1, 0.4) * span;
    ctx.strokeStyle = `rgba(255,255,255,${rng.range(0.1, 0.35)})`;
    ctx.lineWidth = rng.range(0.8, 2.4);
    ctx.beginPath();
    ctx.arc(cx, cy, r, a0, Math.min(span / 2, a0 + len));
    ctx.stroke();
  }
  return c;
}

function flame(seed: number): HTMLCanvasElement {
  const w = 40, h = 64, c = makeCanvas(w, h), ctx = ctxOf(c), rng = new Rng(seed);
  const lick = (cx: number, base: number, tip: number, wid: number, col: string, a: number) => {
    const sway = rng.range(-6, 6);
    ctx.fillStyle = col;
    ctx.globalAlpha = a;
    ctx.beginPath();
    ctx.moveTo(cx - wid, base);
    ctx.bezierCurveTo(cx - wid * 1.3, base - (base - tip) * 0.45, cx + sway * 0.4 - wid * 0.3, base - (base - tip) * 0.7, cx + sway, tip);
    ctx.bezierCurveTo(cx + sway * 0.4 + wid * 0.3, base - (base - tip) * 0.7, cx + wid * 1.3, base - (base - tip) * 0.45, cx + wid, base);
    ctx.quadraticCurveTo(cx, base + wid * 0.8, cx - wid, base);
    ctx.fill();
  };
  lick(20, 54, rng.range(4, 12), 13, 'rgb(255,96,24)', 0.75);
  lick(20 + rng.range(-3, 3), 55, rng.range(16, 24), 9.5, 'rgb(255,160,40)', 0.9);
  lick(20 + rng.range(-2, 2), 56, rng.range(28, 36), 6, 'rgb(255,226,120)', 1);
  lick(20, 57, rng.range(40, 46), 3.2, 'rgb(255,252,230)', 1);
  ctx.globalAlpha = 1;
  return c;
}

function smoke(seed: number): HTMLCanvasElement {
  const s = 96, c = makeCanvas(s, s), ctx = ctxOf(c), rng = new Rng(seed);
  for (let i = 0; i < 9; i++) {
    const x = s / 2 + rng.range(-20, 20), y = s / 2 + rng.range(-20, 20), r = rng.range(14, 28);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(255,255,255,0.5)');
    g.addColorStop(0.6, 'rgba(255,255,255,0.22)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  }
  return c;
}

/** Tileable soft cloud noise for drifting fog. */
function fogNoise(seed: number): HTMLCanvasElement {
  const S = 256, small = makeCanvas(S, S), sctx = ctxOf(small);
  const img = sctx.createImageData(S, S);
  const rng = new Rng(seed);
  const octs = [4, 8, 16, 32].map(f => {
    const g = new Float32Array(f * f);
    for (let i = 0; i < g.length; i++) g[i] = rng.next();
    return { f, g };
  });
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      let v = 0, amp = 0.5, tot = 0;
      for (const { f, g } of octs) {
        const fx = (x / S) * f, fy = (y / S) * f;
        const x0 = Math.floor(fx), y0 = Math.floor(fy);
        const tx = fx - x0, ty = fy - y0;
        const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
        const a = g[(y0 % f) * f + (x0 % f)], b = g[(y0 % f) * f + ((x0 + 1) % f)];
        const cc = g[((y0 + 1) % f) * f + (x0 % f)], d = g[((y0 + 1) % f) * f + ((x0 + 1) % f)];
        v += lerp(lerp(a, b, sx), lerp(cc, d, sx), sy) * amp;
        tot += amp;
        amp *= 0.5;
      }
      v /= tot;
      const a = clamp((v - 0.42) * 3.2, 0, 1);
      const i = (y * S + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = 255;
      img.data[i + 3] = a * a * 255;
    }
  }
  sctx.putImageData(img, 0, 0);
  const c = makeCanvas(512, 512), ctx = ctxOf(c);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(small, 0, 0, 512, 512);
  return c;
}

/** Blood splat stamps used for decals (painted straight into the level's wall textures). */
export function buildSplats(seed: number): { splats: HTMLCanvasElement[]; pools: HTMLCanvasElement[]; drips: HTMLCanvasElement[] } {
  const rng = new Rng(seed);
  const splats: HTMLCanvasElement[] = [], pools: HTMLCanvasElement[] = [], drips: HTMLCanvasElement[] = [];
  for (let v = 0; v < 8; v++) {
    const s = 96, c = makeCanvas(s, s), ctx = ctxOf(c);
    const base = rng.pick(BLOOD);
    ctx.fillStyle = rgbCss(base);
    blobPath(ctx, s / 2, s / 2, rng.range(12, 20), rng, 0.45, 11);
    ctx.fill();
    // thrown droplets and spokes
    const n = rng.int(9, 20);
    for (let i = 0; i < n; i++) {
      const a = rng.range(0, TAU), d = rng.range(14, 44), r = rng.range(1.2, 5) * (1 - d / 70);
      ctx.fillStyle = rgbCss(shade(base, rng.range(0.75, 1.15)));
      ctx.beginPath();
      ctx.ellipse(s / 2 + Math.cos(a) * d, s / 2 + Math.sin(a) * d, r * rng.range(1.2, 2.6), r, a, 0, TAU);
      ctx.fill();
      if (rng.chance(0.4)) {
        ctx.strokeStyle = rgbCss(base, 0.85);
        ctx.lineWidth = rng.range(1, 2.4);
        ctx.beginPath();
        ctx.moveTo(s / 2 + Math.cos(a) * 8, s / 2 + Math.sin(a) * 8);
        ctx.lineTo(s / 2 + Math.cos(a) * d, s / 2 + Math.sin(a) * d);
        ctx.stroke();
      }
    }
    // wet highlight and dark core
    ctx.globalCompositeOperation = 'source-atop';
    dab(ctx, s / 2 + 3, s / 2 + 4, 12, 9, 0, [40, 0, 4], 0.45);
    dab(ctx, s / 2 - 5, s / 2 - 5, 5, 2.5, -0.6, [255, 150, 140], 0.28);
    splats.push(c);
  }
  for (let v = 0; v < 4; v++) {
    const w = 120, h = 28, c = makeCanvas(w, h), ctx = ctxOf(c);
    const base = rng.pick(BLOOD);
    ctx.fillStyle = rgbCss(base);
    ctx.beginPath();
    ctx.moveTo(8, 4);
    let x = 8;
    ctx.lineTo(w - 8, 4);
    // ragged lower edge that soaks down into the stone
    x = w - 8;
    while (x > 8) {
      const step = rng.range(6, 16);
      ctx.quadraticCurveTo(x - step / 2, rng.range(8, 24), x - step, rng.range(6, 12));
      x -= step;
    }
    ctx.closePath();
    ctx.fill();
    ctx.globalCompositeOperation = 'source-atop';
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, 'rgba(0,0,0,0.9)');
    g.addColorStop(0.2, 'rgba(0,0,0,0)');
    g.addColorStop(0.8, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.9)');
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = 'rgba(255,140,130,0.22)';
    ctx.fillRect(14, 4, w - 28, 2);
    pools.push(c);
  }
  for (let v = 0; v < 4; v++) {
    const w = 28, h = 110, c = makeCanvas(w, h), ctx = ctxOf(c);
    const base = rng.pick(BLOOD);
    const n = rng.int(2, 4);
    for (let i = 0; i < n; i++) {
      const x = rng.range(6, w - 6), len = rng.range(30, h - 10), wd = rng.range(1.8, 4.5);
      const g = ctx.createLinearGradient(0, 0, 0, len);
      g.addColorStop(0, rgbCss(base, 0.95));
      g.addColorStop(0.8, rgbCss(base, 0.7));
      g.addColorStop(1, rgbCss(base, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x - wd, 0);
      ctx.lineTo(x + wd, 0);
      ctx.lineTo(x + wd * 0.5, len - 6);
      ctx.quadraticCurveTo(x, len + 2, x - wd * 0.5, len - 6);
      ctx.closePath();
      ctx.fill();
      dab(ctx, x, len - 5, wd * 0.9, wd * 1.3, 0, base, 0.9);
    }
    drips.push(c);
  }
  return { splats, pools, drips };
}

export type TexMap = Record<string, HTMLCanvasElement>;

/** Everything drawn as sprites: particles, glows, slashes, props, interactables, projectiles. */
export function buildSpriteTextures(seed: number): TexMap {
  const tex: TexMap = {};
  const rng = new Rng(seed);

  tex.white = makeCanvas(4, 4);
  ctxOf(tex.white).fillStyle = '#fff';
  ctxOf(tex.white).fillRect(0, 0, 4, 4);
  tex.soft = radial(64, [[0, 1], [0.3, 0.62], [0.62, 0.2], [1, 0]]);
  tex.glow = radial(128, [[0, 0.9], [0.18, 0.5], [0.45, 0.17], [0.75, 0.04], [1, 0]]);
  tex.light = radial(256, [[0, 1], [0.2, 0.8], [0.42, 0.46], [0.65, 0.19], [0.85, 0.05], [1, 0]]);
  tex.dot = radial(16, [[0, 1], [0.7, 1], [1, 0]]);

  // spark: a hot streak, bright head and tapering tail
  {
    const c = makeCanvas(64, 10), ctx = ctxOf(c);
    const g = ctx.createLinearGradient(0, 0, 64, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.75, 'rgba(255,255,255,0.9)');
    g.addColorStop(1, 'rgba(255,255,255,1)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, 5);
    ctx.quadraticCurveTo(40, 1, 62, 3);
    ctx.quadraticCurveTo(65, 5, 62, 7);
    ctx.quadraticCurveTo(40, 9, 0, 5);
    ctx.fill();
    tex.spark = c;
  }
  // droplet: teardrop, round head leading
  {
    const c = makeCanvas(24, 12), ctx = ctxOf(c);
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(1, 6);
    ctx.quadraticCurveTo(12, 1, 18, 1.5);
    ctx.arc(18, 6, 4.5, -Math.PI / 2, Math.PI / 2);
    ctx.quadraticCurveTo(12, 11, 1, 6);
    ctx.fill();
    tex.drop = c;
  }
  // shard: debris chip
  {
    const c = makeCanvas(16, 16), ctx = ctxOf(c);
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(2, 9);
    ctx.lineTo(7, 1);
    ctx.lineTo(14, 5);
    ctx.lineTo(12, 13);
    ctx.lineTo(5, 15);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.moveTo(7, 8);
    ctx.lineTo(12, 13);
    ctx.lineTo(5, 15);
    ctx.lineTo(2, 9);
    ctx.closePath();
    ctx.fill();
    tex.shard = c;
  }
  // ring: shockwave
  {
    const s = 256, c = makeCanvas(s, s), ctx = ctxOf(c);
    for (let i = 0; i < 6; i++) {
      ctx.strokeStyle = `rgba(255,255,255,${[0.08, 0.14, 0.22, 0.4, 0.7, 1][i]})`;
      ctx.lineWidth = [26, 18, 12, 7, 4, 1.6][i];
      ctx.beginPath();
      ctx.arc(s / 2, s / 2, s / 2 - 18, 0, TAU);
      ctx.stroke();
    }
    tex.ring = c;
  }
  tex.smoke = smoke(seed + 3);
  tex.slash = slashArc(320, 2.6, 62, seed + 5);
  tex.slashHeavy = slashArc(384, 3.3, 104, seed + 6);
  for (let i = 0; i < 4; i++) tex['flame' + i] = flame(seed + 20 + i);
  tex.fog = fogNoise(seed + 9);

  // light shaft: bright at the top, feathered down and to the sides
  {
    const w = 160, h = 512, c = makeCanvas(w, h), ctx = ctxOf(c);
    const img = ctx.createImageData(w, h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const u = x / (w - 1), v = y / (h - 1);
        const side = Math.pow(Math.sin(Math.PI * u), 1.4);
        const streak = 0.75 + 0.25 * Math.sin(u * 23) * Math.sin(u * 7.3 + 1);
        const a = side * streak * Math.pow(1 - v, 1.5) * Math.min(1, v * 14);
        const i = (y * w + x) * 4;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = 255;
        img.data[i + 3] = a * 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    tex.shaft = c;
  }
  // ground mist
  {
    const w = 256, h = 64, c = makeCanvas(w, h), ctx = ctxOf(c);
    for (let i = 0; i < 16; i++) {
      const x = rng.range(30, w - 30), y = rng.range(30, 46), rx = rng.range(26, 60), ry = rng.range(10, 18);
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, ry / rx);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
      g.addColorStop(0, 'rgba(255,255,255,0.3)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
      ctx.restore();
    }
    tex.mist = c;
  }

  buildProjectiles(tex, rng);
  buildProps(tex, rng);
  return tex;
}

function buildProjectiles(tex: TexMap, rng: Rng) {
  // arrow, pointing right
  {
    const c = makeCanvas(64, 14), ctx = ctxOf(c);
    ctx.strokeStyle = '#6b4a30';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(6, 7);
    ctx.lineTo(54, 7);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,230,190,0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(8, 6);
    ctx.lineTo(52, 6);
    ctx.stroke();
    ctx.fillStyle = '#d9dee8';
    ctx.beginPath();
    ctx.moveTo(63, 7);
    ctx.lineTo(51, 2.5);
    ctx.lineTo(54, 7);
    ctx.lineTo(51, 11.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#b8443a';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(2, 7);
      ctx.lineTo(0, 7 + s * 6);
      ctx.lineTo(12, 7 + s * 5);
      ctx.lineTo(16, 7);
      ctx.closePath();
      ctx.fill();
    }
    tex.arrow = c;
  }
  // enemy bolt: darker, thorned
  {
    const c = makeCanvas(56, 12), ctx = ctxOf(c);
    ctx.strokeStyle = '#2b2a24';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(4, 6);
    ctx.lineTo(46, 6);
    ctx.stroke();
    ctx.fillStyle = '#e8c070';
    ctx.beginPath();
    ctx.moveTo(56, 6);
    ctx.lineTo(42, 1);
    ctx.lineTo(46, 6);
    ctx.lineTo(42, 11);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#6f8a3a';
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.lineTo(8, 0);
    ctx.lineTo(14, 6);
    ctx.lineTo(8, 12);
    ctx.closePath();
    ctx.fill();
    tex.bolt = c;
  }
  // bullet: a white-hot slug with a tail
  {
    const c = makeCanvas(96, 12), ctx = ctxOf(c);
    const g = ctx.createLinearGradient(0, 0, 96, 0);
    g.addColorStop(0, 'rgba(255,200,120,0)');
    g.addColorStop(0.7, 'rgba(255,220,160,0.7)');
    g.addColorStop(1, 'rgba(255,255,255,1)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.quadraticCurveTo(70, 1, 92, 3);
    ctx.quadraticCurveTo(97, 6, 92, 9);
    ctx.quadraticCurveTo(70, 11, 0, 6);
    ctx.fill();
    tex.bullet = c;
  }
  // orb: a knot of energy
  {
    const s = 64, c = makeCanvas(s, s), ctx = ctxOf(c);
    const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.25, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.45)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 7; i++) {
      ctx.strokeStyle = `rgba(255,255,255,${rng.range(0.25, 0.6)})`;
      ctx.lineWidth = rng.range(1, 2.5);
      ctx.beginPath();
      const a = rng.range(0, TAU);
      ctx.ellipse(s / 2, s / 2, rng.range(10, 20), rng.range(5, 12), a, 0, rng.range(2, 5));
      ctx.stroke();
    }
    tex.orb = c;
  }
}

function buildProps(tex: TexMap, rng: Rng) {
  const iron: RGB = [58, 60, 70], wood = WOOD[2], gold: RGB = [196, 150, 70];
  const mk = (key: string, w: number, h: number, fn: (ctx: Ctx, r: Rng) => void) => {
    const c = makeCanvas(w, h), ctx = ctxOf(c);
    fn(ctx, new Rng(rng.int(1, 1e9)));
    tex[key] = c;
  };

  // wall sconce (the flame is a separate, animated sprite)
  mk('p_torch', 36, 56, (ctx, r) => {
    painted(ctx, c => { c.moveTo(15, 54); c.lineTo(21, 54); c.lineTo(20, 22); c.lineTo(16, 22); c.closePath(); }, 14, 20, 8, 36, WOOD[1], r, { strokes: 8, dir: 1.5, edge: 0.7 });
    painted(ctx, c => { c.moveTo(6, 12); c.lineTo(30, 12); c.lineTo(25, 26); c.lineTo(11, 26); c.closePath(); }, 6, 12, 24, 14, iron, r, { strokes: 12, edge: 0.8, rim: 0.4 });
    ctx.fillStyle = 'rgba(255,170,70,0.5)';
    ctx.fillRect(9, 12, 18, 2);
  });
  // chain: two links, tiled vertically
  mk('p_chain', 16, 48, (ctx, r) => {
    for (let i = 0; i < 2; i++) {
      const y = i * 24;
      ctx.strokeStyle = '#191b22';
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.ellipse(8, y + 8, 3.4, 7, 0, 0, TAU);
      ctx.stroke();
      ctx.strokeStyle = rgbCss(shade(iron, 1.25));
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.strokeStyle = '#191b22';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(8, y + 13);
      ctx.lineTo(8, y + 27);
      ctx.stroke();
      ctx.strokeStyle = rgbCss(shade(iron, 0.95));
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(200,210,235,0.4)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(8, y + 8, 5.5, Math.PI * 1.1, Math.PI * 1.6);
      ctx.stroke();
    }
  });
  // hanging lantern cage for chain ends
  mk('p_lantern', 30, 40, (ctx, r) => {
    painted(ctx, c => { c.moveTo(8, 8); c.lineTo(22, 8); c.lineTo(26, 32); c.lineTo(15, 38); c.lineTo(4, 32); c.closePath(); }, 4, 8, 22, 30, iron, r, { strokes: 10, edge: 0.8 });
    ctx.fillStyle = 'rgba(255,190,90,0.95)';
    ctx.beginPath();
    ctx.ellipse(15, 22, 6, 9, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,245,210,0.95)';
    ctx.beginPath();
    ctx.ellipse(15, 23, 3, 5, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#14151b';
    ctx.lineWidth = 2;
    for (const x of [10, 15, 20]) { ctx.beginPath(); ctx.moveTo(x, 9); ctx.lineTo(x + (x - 15) * 0.4, 33); ctx.stroke(); }
    ctx.fillStyle = '#14151b';
    ctx.fillRect(11, 2, 8, 7);
  });
  // banners
  const bannerCols: RGB[] = [[122, 30, 34], [30, 86, 96], [96, 70, 30]];
  bannerCols.forEach((col, i) => mk('p_banner' + i, 60, 150, (ctx, r) => {
    ctx.fillStyle = '#17181f';
    ctx.fillRect(2, 2, 56, 6);
    const path = (c: Ctx) => {
      c.moveTo(7, 6);
      c.lineTo(53, 6);
      c.lineTo(52, 118);
      // tattered hem
      c.lineTo(46, 132); c.lineTo(41, 120); c.lineTo(35, 144); c.lineTo(29, 124); c.lineTo(22, 138); c.lineTo(16, 121); c.lineTo(9, 130);
      c.closePath();
    };
    painted(ctx, path, 7, 6, 46, 140, col, r, { strokes: 90, dir: 1.52, spread: 0.2, contrast: 0.9, strokeLen: 44, strokeWid: 9, edge: 0.6 });
    // sigil: a rising ember inside a ring
    ctx.strokeStyle = rgbCss(gold, 0.85);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(30, 56, 14, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = rgbCss(gold, 0.9);
    ctx.beginPath();
    ctx.moveTo(30, 40);
    ctx.quadraticCurveTo(40, 56, 30, 68);
    ctx.quadraticCurveTo(20, 56, 30, 40);
    ctx.fill();
    ctx.fillStyle = rgbCss(gold, 0.7);
    ctx.fillRect(10, 12, 40, 3);
    // folds
    for (const x of [18, 31, 43]) {
      const g = ctx.createLinearGradient(x - 5, 0, x + 5, 0);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(0.5, 'rgba(0,0,0,0.25)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = g;
      ctx.fillRect(x - 5, 8, 10, 136);
      ctx.globalCompositeOperation = 'source-over';
    }
  }));
  mk('p_crate', 50, 48, (ctx, r) => {
    painted(ctx, c => roundRect(c, 3, 4, 44, 43, 3), 3, 4, 44, 43, wood, r, { strokes: 46, dir: 0.02, spread: 0.12, strokeLen: 34, strokeWid: 7, edge: 0.8, rim: 0.25 });
    ctx.strokeStyle = 'rgba(14,10,8,0.75)';
    ctx.lineWidth = 3;
    ctx.strokeRect(8, 9, 34, 33);
    ctx.beginPath();
    ctx.moveTo(8, 9);
    ctx.lineTo(42, 42);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,220,170,0.18)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(10, 10);
    ctx.lineTo(41, 40);
    ctx.stroke();
  });
  mk('p_barrel', 40, 52, (ctx, r) => {
    const path = (c: Ctx) => { c.moveTo(8, 4); c.lineTo(32, 4); c.quadraticCurveTo(40, 27, 32, 51); c.lineTo(8, 51); c.quadraticCurveTo(0, 27, 8, 4); c.closePath(); };
    painted(ctx, path, 2, 4, 36, 47, WOOD[3], r, { strokes: 40, dir: 1.55, spread: 0.12, strokeLen: 32, strokeWid: 6, edge: 0.8, rim: 0.25 });
    ctx.save();
    ctx.beginPath();
    path(ctx);
    ctx.clip();
    for (const y of [12, 40]) {
      ctx.fillStyle = rgbCss(shade(iron, 0.9));
      ctx.fillRect(0, y, 40, 5);
      ctx.fillStyle = 'rgba(210,220,240,0.3)';
      ctx.fillRect(4, y, 12, 1.5);
    }
    ctx.restore();
  });
  mk('p_urn', 32, 44, (ctx, r) => {
    const path = (c: Ctx) => { c.moveTo(11, 3); c.lineTo(21, 3); c.lineTo(20, 10); c.quadraticCurveTo(32, 20, 24, 42); c.lineTo(8, 42); c.quadraticCurveTo(0, 20, 12, 10); c.closePath(); };
    painted(ctx, path, 2, 3, 28, 40, [92, 74, 62], r, { strokes: 30, dir: 1.2, spread: 0.6, edge: 0.8, rim: 0.3 });
    ctx.strokeStyle = 'rgba(40,28,24,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(6, 22);
    ctx.quadraticCurveTo(16, 26, 27, 22);
    ctx.stroke();
  });
  mk('p_bones', 60, 26, (ctx, r) => {
    const bone: RGB = [176, 168, 148];
    for (let i = 0; i < 7; i++) {
      const x = r.range(8, 50), y = r.range(14, 22), a = r.range(-0.6, 0.6), len = r.range(10, 22);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a);
      ctx.strokeStyle = '#15151a';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-len / 2, 0); ctx.lineTo(len / 2, 0); ctx.stroke();
      ctx.strokeStyle = rgbCss(shade(bone, r.range(0.7, 1.1)));
      ctx.lineWidth = 3.4;
      ctx.stroke();
      ctx.restore();
    }
    // a skull
    painted(ctx, c => { c.ellipse(22, 14, 8, 7.5, 0, 0, TAU); }, 14, 6, 16, 16, bone, r, { strokes: 8, edge: 0.8, rim: 0.3 });
    ctx.fillStyle = '#0c0c10';
    ctx.beginPath(); ctx.ellipse(19.5, 14, 2, 2.6, 0, 0, TAU); ctx.ellipse(25, 14.5, 2, 2.6, 0, 0, TAU); ctx.fill();
    ctx.fillRect(20, 19, 5, 2.5);
  });
  mk('p_rubble', 60, 22, (ctx, r) => {
    for (let i = 0; i < 8; i++) {
      const x = r.range(6, 54), rad = r.range(4, 9);
      painted(ctx, c => blobPath(c, x, 21 - rad * 0.7, rad, r, 0.3, 6, 0.75), x - rad, 21 - rad * 1.6, rad * 2, rad * 1.8, shade(r.pick(ROCK), 1.25), r, { strokes: 4, edge: 0.7, rim: 0.25 });
    }
  });
  mk('p_candles', 44, 36, (ctx, r) => {
    for (const [x, h] of [[10, 16], [21, 24], [32, 12]] as [number, number][]) {
      painted(ctx, c => roundRect(c, x - 3.5, 34 - h, 7, h, 2), x - 4, 34 - h, 8, h, [206, 190, 160], r, { strokes: 4, dir: 1.5, edge: 0.7 });
      ctx.fillStyle = 'rgba(206,190,160,0.9)';
      ctx.beginPath(); ctx.ellipse(x, 34, 6, 2, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,200,90,1)';
      ctx.beginPath(); ctx.ellipse(x, 34 - h - 4, 2.2, 4.4, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,250,220,1)';
      ctx.beginPath(); ctx.ellipse(x, 34 - h - 3, 1, 2.2, 0, 0, TAU); ctx.fill();
    }
  });
  mk('p_roots', 56, 96, (ctx, r) => {
    for (let i = 0; i < 6; i++) {
      let x = r.range(8, 48), y = 0;
      const len = r.range(30, 90), wd = r.range(1.5, 4);
      ctx.strokeStyle = rgbCss(shade(r.pick([WOOD[0], MOSS[0], MOSS[1]]), r.range(0.7, 1.1)));
      ctx.lineWidth = wd;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, y);
      while (y < len) {
        x += r.range(-5, 5);
        y += r.range(8, 16);
        ctx.lineTo(x, Math.min(y, len));
      }
      ctx.stroke();
      if (r.chance(0.6)) dab(ctx, x, Math.min(y, len), 3, 5, 0, r.pick(MOSS), 0.9);
    }
  });
  mk('p_spikes', 48, 30, (ctx, r) => {
    for (let i = 0; i < 4; i++) {
      const x = 6 + i * 12 + r.range(-1.5, 1.5), h = r.range(20, 27);
      painted(ctx, c => { c.moveTo(x - 5.5, 30); c.lineTo(x, 30 - h); c.lineTo(x + 5.5, 30); c.closePath(); }, x - 6, 30 - h, 12, h, [120, 124, 136], r, { strokes: 4, dir: 1.3, edge: 0.85, rim: 0.5 });
      ctx.fillStyle = 'rgba(120,12,18,0.6)';
      ctx.beginPath(); ctx.moveTo(x - 1.6, 30 - h + 7); ctx.lineTo(x, 30 - h); ctx.lineTo(x + 1.6, 30 - h + 7); ctx.fill();
    }
  });

  // ---- interactables ----
  const chest = (key: string, open: boolean) => mk(key, 84, 68, (ctx, r) => {
    if (open) {
      painted(ctx, c => { c.moveTo(10, 30); c.lineTo(74, 30); c.lineTo(70, 6); c.lineTo(14, 6); c.closePath(); }, 10, 6, 64, 24, shade(WOOD[1], 0.8), r, { strokes: 24, dir: 0, spread: 0.2, edge: 0.8 });
      ctx.fillStyle = 'rgba(255,214,120,0.9)';
      ctx.beginPath(); ctx.ellipse(42, 36, 26, 7, 0, 0, TAU); ctx.fill();
    } else {
      painted(ctx, c => { c.moveTo(8, 38); c.quadraticCurveTo(8, 12, 42, 12); c.quadraticCurveTo(76, 12, 76, 38); c.closePath(); }, 8, 12, 68, 26, WOOD[3], r, { strokes: 36, dir: 0, spread: 0.2, edge: 0.8, rim: 0.3 });
    }
    painted(ctx, c => roundRect(c, 8, 36, 68, 30, 3), 8, 36, 68, 30, WOOD[2], r, { strokes: 44, dir: 0, spread: 0.15, strokeLen: 40, edge: 0.85, rim: 0.2 });
    for (const x of [14, 62]) painted(ctx, c => c.rect(x, open ? 36 : 14, 8, open ? 30 : 52), x, 14, 8, 52, gold, r, { strokes: 8, dir: 1.5, edge: 0.7, rim: 0.5 });
    if (!open) {
      painted(ctx, c => roundRect(c, 35, 32, 14, 16, 3), 35, 32, 14, 16, gold, r, { strokes: 6, edge: 0.8, rim: 0.6 });
      ctx.fillStyle = '#16120c';
      ctx.beginPath(); ctx.arc(42, 39, 2.4, 0, TAU); ctx.fill();
      ctx.fillRect(41, 39, 2, 6);
    }
  });
  chest('p_chest', false);
  chest('p_chestOpen', true);

  // exit: a stone arch; the glowing breach inside is a separate emissive sprite
  mk('p_door', 132, 180, (ctx, r) => {
    const outer = (c: Ctx) => { c.moveTo(4, 180); c.lineTo(4, 70); c.quadraticCurveTo(4, 4, 66, 4); c.quadraticCurveTo(128, 4, 128, 70); c.lineTo(128, 180); c.closePath(); };
    painted(ctx, outer, 4, 4, 124, 176, shade(ROCK[4], 1.15), r, { strokes: 150, dir: 1.3, spread: 1.2, strokeLen: 30, strokeWid: 9, edge: 0.85, rim: 0.3 });
    // voussoirs
    ctx.strokeStyle = 'rgba(10,12,20,0.6)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI + (i / 10) * Math.PI;
      ctx.beginPath();
      ctx.moveTo(66 + Math.cos(a) * 40, 70 + Math.sin(a) * 44);
      ctx.lineTo(66 + Math.cos(a) * 62, 70 + Math.sin(a) * 66);
      ctx.stroke();
    }
    for (const y of [100, 130, 158]) { ctx.beginPath(); ctx.moveTo(4, y); ctx.lineTo(26, y); ctx.moveTo(106, y); ctx.lineTo(128, y); ctx.stroke(); }
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.moveTo(26, 180); ctx.lineTo(26, 72); ctx.quadraticCurveTo(26, 26, 66, 26); ctx.quadraticCurveTo(106, 26, 106, 72); ctx.lineTo(106, 180);
    ctx.closePath();
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  });
  mk('p_doorGlow', 96, 160, (ctx) => {
    const path = (c: Ctx) => { c.moveTo(8, 160); c.lineTo(8, 54); c.quadraticCurveTo(8, 8, 48, 8); c.quadraticCurveTo(88, 8, 88, 54); c.lineTo(88, 160); c.closePath(); };
    ctx.save();
    ctx.beginPath();
    path(ctx);
    ctx.clip();
    const g = ctx.createLinearGradient(0, 0, 0, 160);
    g.addColorStop(0, 'rgba(160,255,230,0.95)');
    g.addColorStop(0.6, 'rgba(90,220,200,0.7)');
    g.addColorStop(1, 'rgba(40,120,140,0.5)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 96, 160);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 26; i++) {
      ctx.strokeStyle = `rgba(230,255,250,${rng.range(0.1, 0.4)})`;
      ctx.lineWidth = rng.range(1, 4);
      const x = rng.range(10, 86);
      ctx.beginPath();
      ctx.moveTo(x, 160);
      ctx.bezierCurveTo(x + rng.range(-20, 20), 110, x + rng.range(-20, 20), 60, x + rng.range(-10, 10), rng.range(0, 50));
      ctx.stroke();
    }
    ctx.restore();
  });
  // waystone (teleporter)
  mk('p_tele', 76, 132, (ctx, r) => {
    painted(ctx, c => { c.moveTo(22, 130); c.lineTo(16, 40); c.lineTo(38, 4); c.lineTo(60, 40); c.lineTo(54, 130); c.closePath(); }, 16, 4, 44, 126, shade(ROCK[3], 1.1), r, { strokes: 70, dir: 1.4, spread: 0.5, strokeLen: 30, edge: 0.85, rim: 0.35 });
    painted(ctx, c => roundRect(c, 6, 118, 64, 14, 3), 6, 118, 64, 14, shade(ROCK[4], 1.1), r, { strokes: 14, edge: 0.85, rim: 0.3 });
  });
  mk('p_teleRune', 40, 90, (ctx) => {
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(20, 6); ctx.lineTo(20, 84);
    ctx.moveTo(8, 26); ctx.lineTo(20, 14); ctx.lineTo(32, 26);
    ctx.moveTo(8, 50); ctx.lineTo(32, 50);
    ctx.moveTo(10, 72); ctx.lineTo(20, 62); ctx.lineTo(30, 72);
    ctx.stroke();
  });
  // fountain basin
  mk('p_fountain', 120, 84, (ctx, r) => {
    painted(ctx, c => { c.moveTo(48, 82); c.lineTo(52, 46); c.lineTo(68, 46); c.lineTo(72, 82); c.closePath(); }, 48, 46, 24, 36, shade(ROCK[4], 1.1), r, { strokes: 14, dir: 1.5, edge: 0.85 });
    painted(ctx, c => { c.moveTo(6, 30); c.lineTo(114, 30); c.quadraticCurveTo(104, 56, 60, 56); c.quadraticCurveTo(16, 56, 6, 30); c.closePath(); }, 6, 30, 108, 26, shade(ROCK[4], 1.25), r, { strokes: 46, dir: 0.1, spread: 0.5, edge: 0.85, rim: 0.4 });
    painted(ctx, c => roundRect(c, 30, 74, 60, 10, 3), 30, 74, 60, 10, shade(ROCK[3], 1.1), r, { strokes: 10, edge: 0.85 });
  });
  mk('p_fountainWater', 104, 16, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 16);
    g.addColorStop(0, 'rgba(190,255,220,1)');
    g.addColorStop(1, 'rgba(70,220,150,0.7)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(52, 8, 50, 6.5, 0, 0, TAU); ctx.fill();
  });
  mk('p_pedestal', 60, 34, (ctx, r) => {
    painted(ctx, c => { c.moveTo(4, 4); c.lineTo(56, 4); c.lineTo(50, 14); c.lineTo(52, 32); c.lineTo(8, 32); c.lineTo(10, 14); c.closePath(); }, 4, 4, 52, 28, shade(ROCK[2], 0.92), r, { strokes: 26, dir: 0.1, spread: 0.5, edge: 0.85, rim: 0.4 });
  });

  // ---- ranged weapons (pickups and HUD icons) ----
  mk('w_bow', 72, 72, (ctx, r) => {
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#0d0e14';
    ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(50, 6); ctx.quadraticCurveTo(6, 36, 50, 66); ctx.stroke();
    ctx.strokeStyle = rgbCss(WOOD[3]);
    ctx.lineWidth = 5.5;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,220,170,0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(47, 9); ctx.quadraticCurveTo(12, 36, 47, 63); ctx.stroke();
    ctx.strokeStyle = 'rgba(230,236,250,0.85)';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(50, 6); ctx.lineTo(50, 66); ctx.stroke();
    ctx.fillStyle = rgbCss(gold);
    ctx.fillRect(23, 31, 8, 10);
    // nocked arrow
    ctx.strokeStyle = '#7b5636'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(8, 36); ctx.lineTo(60, 36); ctx.stroke();
    ctx.fillStyle = '#d9dee8';
    ctx.beginPath(); ctx.moveTo(2, 36); ctx.lineTo(12, 31); ctx.lineTo(10, 36); ctx.lineTo(12, 41); ctx.closePath(); ctx.fill();
  });
  mk('w_gun', 72, 72, (ctx, r) => {
    painted(ctx, c => { c.moveTo(6, 26); c.lineTo(52, 24); c.lineTo(54, 34); c.lineTo(8, 36); c.closePath(); }, 6, 24, 48, 12, [78, 82, 96], r, { strokes: 18, dir: 0, spread: 0.2, edge: 0.9, rim: 0.5 });
    painted(ctx, c => { c.moveTo(40, 30); c.lineTo(58, 28); c.quadraticCurveTo(70, 40, 62, 62); c.lineTo(50, 60); c.quadraticCurveTo(54, 44, 40, 40); c.closePath(); }, 40, 28, 30, 34, WOOD[3], r, { strokes: 26, dir: 1, spread: 0.5, edge: 0.9, rim: 0.3 });
    ctx.fillStyle = rgbCss(gold);
    ctx.fillRect(36, 23, 8, 14);
    ctx.fillRect(4, 24, 5, 13);
    ctx.strokeStyle = rgbCss(gold); ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(45, 44, 6, 0.2, Math.PI); ctx.stroke();
  });
  mk('w_cast', 72, 72, (ctx, r) => {
    // a focus: a claw of roots cradling a coal
    ctx.lineCap = 'round';
    for (const [x0, bend] of [[24, -14], [36, 0], [48, 14]] as [number, number][]) {
      ctx.strokeStyle = '#0d0e14'; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(36, 68); ctx.quadraticCurveTo(x0 + bend, 48, x0 + bend * 0.2, 26); ctx.stroke();
      ctx.strokeStyle = rgbCss(WOOD[2]); ctx.lineWidth = 5;
      ctx.stroke();
    }
    const g = ctx.createRadialGradient(36, 24, 0, 36, 24, 18);
    g.addColorStop(0, 'rgba(255,250,220,1)');
    g.addColorStop(0.4, 'rgba(255,170,70,1)');
    g.addColorStop(1, 'rgba(220,60,20,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(36, 24, 18, 0, TAU); ctx.fill();
  });
}

// ---- parallax backdrop ---------------------------------------------------------------------------------------------------------------

/** Far ruin silhouettes, hazed toward the sky colour. `near` 0 = farthest. */
export function buildParallaxLayer(seed: number, near: number): HTMLCanvasElement {
  const W = 1536, H = 900, c = makeCanvas(W, H), ctx = ctxOf(c), rng = new Rng(seed);
  const sky = hexToRgb(PAL.sky[3]);
  const ink: RGB = [10, 14, 26];
  const tone = mixRgb(sky, ink, lerp(0.3, 0.82, near));
  const lit = mixRgb(tone, [150, 190, 215], 0.22);
  // colossal broken arcade: piers joined by arches, some fallen
  const pierW = lerp(70, 130, near), gap = lerp(190, 300, near);
  let x = -rng.range(0, 60);
  const baseY = H;
  const piers: { x: number; top: number; broken: boolean }[] = [];
  while (x < W + pierW) {
    const top = rng.range(H * 0.08, H * 0.36) + (1 - near) * 60;
    piers.push({ x, top, broken: rng.chance(0.3) });
    x += gap * rng.range(0.8, 1.25);
  }
  const drawWrapped = (fn: (ox: number) => void) => { fn(0); fn(-W); fn(W); };
  for (let i = 0; i < piers.length; i++) {
    const p = piers[i];
    drawWrapped(ox => {
      const X = p.x + ox;
      const top = p.broken ? p.top + rng.range(120, 300) : p.top;
      const path = (cc: Ctx) => {
        cc.moveTo(X - pierW * 0.08, baseY);
        cc.lineTo(X, top + 30);
        if (p.broken) { cc.lineTo(X + pierW * 0.2, top); cc.lineTo(X + pierW * 0.45, top + 26); cc.lineTo(X + pierW * 0.7, top + 6); cc.lineTo(X + pierW, top + 40); }
        else { cc.lineTo(X - pierW * 0.12, top + 30); cc.lineTo(X - pierW * 0.12, top); cc.lineTo(X + pierW * 1.12, top); cc.lineTo(X + pierW * 1.12, top + 30); cc.lineTo(X + pierW, top + 30); }
        cc.lineTo(X + pierW * 1.08, baseY);
        cc.closePath();
      };
      painted(ctx, path, X - 10, top, pierW + 20, baseY - top, tone, new Rng(seed + i * 71), { strokes: Math.round(120 * (0.5 + near)), dir: 1.5, spread: 0.35, contrast: 0.5 + near * 0.3, strokeLen: 70, strokeWid: 16, edge: 0 });
      // lit left edge
      ctx.fillStyle = rgbCss(lit, 0.35);
      ctx.fillRect(X, top + 30, 5, baseY - top);
    });
    // arch to the next pier
    const q = piers[(i + 1) % piers.length];
    if (!p.broken && !q.broken && i + 1 < piers.length) {
      const x0 = p.x + pierW, x1 = q.x, y = Math.max(p.top, q.top) + 30;
      drawWrapped(ox => {
        ctx.fillStyle = rgbCss(tone);
        ctx.beginPath();
        ctx.moveTo(x0 + ox, y - 30);
        ctx.lineTo(x1 + ox, y - 30);
        ctx.lineTo(x1 + ox, y + 70);
        ctx.quadraticCurveTo((x0 + x1) / 2 + ox, y - 26, x0 + ox, y + 70);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = rgbCss(lit, 0.3);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x1 + ox, y + 70);
        ctx.quadraticCurveTo((x0 + x1) / 2 + ox, y - 26, x0 + ox, y + 70);
        ctx.stroke();
      });
    }
  }
  // hanging chains and roots between piers
  for (let i = 0; i < 16; i++) {
    const cx = rng.next() * W, len = rng.range(80, 420);
    ctx.strokeStyle = rgbCss(mixRgb(tone, ink, 0.4), 0.9);
    ctx.lineWidth = rng.range(1.5, 4) * (0.6 + near);
    ctx.beginPath();
    ctx.moveTo(cx, 0);
    ctx.quadraticCurveTo(cx + rng.range(-30, 30), len * 0.5, cx + rng.range(-12, 12), len);
    ctx.stroke();
  }
  // mist pooling at the base so layers melt into each other
  const g = ctx.createLinearGradient(0, H * 0.45, 0, H);
  g.addColorStop(0, rgbCss(sky, 0));
  g.addColorStop(1, rgbCss(mixRgb(sky, [120, 170, 190], 0.25), lerp(0.75, 0.3, near)));
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  return c;
}

/** The sky behind everything: a cold glow low on the horizon under a dark vault. */
export function buildSky(seed: number): HTMLCanvasElement {
  const W = 512, H = 512, c = makeCanvas(W, H), ctx = ctxOf(c), rng = new Rng(seed);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, PAL.sky[0]);
  g.addColorStop(0.35, PAL.sky[1]);
  g.addColorStop(0.62, PAL.sky[2]);
  g.addColorStop(0.85, PAL.sky[3]);
  g.addColorStop(1, PAL.sky[4]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 140; i++) {
    const y = rng.range(H * 0.25, H), x = rng.next() * W;
    bristle(ctx, x, y, rng.range(80, 240), rng.range(10, 34), rng.range(-0.08, 0.08), hexToRgb(rng.pick(PAL.sky.slice(1))), rng.range(0.1, 0.25), rng);
  }
  const moon = ctx.createRadialGradient(W * 0.68, H * 0.6, 0, W * 0.68, H * 0.6, 260);
  moon.addColorStop(0, 'rgba(150,220,230,0.42)');
  moon.addColorStop(0.4, 'rgba(90,160,190,0.16)');
  moon.addColorStop(1, 'rgba(60,120,160,0)');
  ctx.fillStyle = moon;
  ctx.fillRect(0, 0, W, H);
  return c;
}
