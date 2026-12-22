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
  const gold: RGB = [196, 150, 70];
  const mk = (key: string, w: number, h: number, fn: (ctx: Ctx, r: Rng) => void) => {
    const c = makeCanvas(w, h), ctx = ctxOf(c);
    fn(ctx, new Rng(rng.int(1, 1e9)));
    tex[key] = c;
  };

  // ---- the two who keep the rest stop ----
  mk('npc_smith', 220, 200, (ctx, r) => {
    // the Temperer: broad, aproned, a welder's visor lit from inside, a hammer resting on the anvil beside
    const ink = '#0d0e14';
    // anvil on its block, to the right
    painted(ctx, c => { c.moveTo(128, 196); c.lineTo(134, 150); c.lineTo(186, 150); c.lineTo(192, 196); c.closePath(); }, 128, 150, 64, 46, [58, 46, 38], r, { edge: 0.8 });
    painted(ctx, c => { c.moveTo(112, 128); c.lineTo(204, 128); c.lineTo(214, 136); c.lineTo(190, 140); c.lineTo(182, 152); c.lineTo(138, 152); c.lineTo(132, 140); c.lineTo(112, 136); c.closePath(); }, 112, 128, 102, 24, [92, 100, 116], r, { edge: 0.9, rim: 0.5 });
    // a bar on the anvil, hot at one end
    const hot = ctx.createLinearGradient(140, 0, 200, 0);
    hot.addColorStop(0, '#5a5f6e'); hot.addColorStop(0.55, '#ff8a3a'); hot.addColorStop(1, '#fff0b0');
    ctx.fillStyle = ink; ctx.fillRect(138, 119, 64, 10);
    ctx.fillStyle = hot; ctx.fillRect(140, 121, 60, 6);
    // legs and boots
    painted(ctx, c => { c.moveTo(44, 132); c.lineTo(104, 132); c.lineTo(108, 196); c.lineTo(80, 196); c.lineTo(75, 156); c.lineTo(70, 196); c.lineTo(40, 196); c.closePath(); }, 40, 132, 68, 64, [46, 50, 62], r, { edge: 0.8 });
    // far arm, reaching down to the hammer's haft
    painted(ctx, c => { c.moveTo(96, 62); c.lineTo(118, 70); c.lineTo(134, 112); c.lineTo(120, 120); c.lineTo(100, 92); c.closePath(); }, 96, 62, 38, 58, [70, 76, 90], r, { edge: 0.8 });
    // hammer
    ctx.fillStyle = ink; ctx.fillRect(120, 96, 12, 34); ctx.fillRect(108, 84, 38, 20);
    ctx.fillStyle = '#8a6a48'; ctx.fillRect(123, 102, 6, 26);
    ctx.fillStyle = '#9aa4b8'; ctx.fillRect(111, 87, 32, 14);
    // body: a barrel of a torso under a long leather apron
    painted(ctx, c => { c.moveTo(34, 60); c.quadraticCurveTo(74, 40, 114, 60); c.lineTo(110, 140); c.lineTo(40, 140); c.closePath(); }, 34, 46, 80, 94, [78, 84, 98], r, { edge: 0.8, rim: 0.35 });
    painted(ctx, c => { c.moveTo(52, 62); c.lineTo(96, 62); c.lineTo(102, 168); c.lineTo(46, 168); c.closePath(); }, 46, 62, 56, 106, [122, 78, 46], r, { edge: 0.7, rim: 0.3 });
    ctx.fillStyle = ink; ctx.fillRect(44, 112, 60, 6);
    // near arm, hanging
    painted(ctx, c => { c.moveTo(28, 64); c.lineTo(50, 60); c.lineTo(50, 120); c.lineTo(42, 138); c.lineTo(26, 136); c.lineTo(24, 110); c.closePath(); }, 24, 60, 26, 78, [78, 84, 98], r, { edge: 0.8, rim: 0.3 });
    painted(ctx, c => { c.moveTo(22, 118); c.lineTo(46, 118); c.lineTo(46, 146); c.lineTo(24, 146); c.closePath(); }, 22, 118, 24, 28, [122, 78, 46], r, { edge: 0.8 });
    // head: a visor with a lit slit
    painted(ctx, c => { c.moveTo(52, 20); c.quadraticCurveTo(74, 4, 96, 20); c.lineTo(98, 52); c.quadraticCurveTo(74, 64, 50, 52); c.closePath(); }, 50, 8, 48, 54, [64, 70, 84], r, { edge: 0.9, rim: 0.5 });
    ctx.fillStyle = ink; ctx.fillRect(58, 28, 36, 14);
    const slit = ctx.createLinearGradient(60, 0, 92, 0);
    slit.addColorStop(0, '#ff9a40'); slit.addColorStop(1, '#ffe6a0');
    ctx.fillStyle = slit; ctx.fillRect(61, 31, 30, 8);
  });
  mk('npc_tutor', 150, 230, (ctx, r) => {
    // the Old Hand: tall and thin in a long coat and a deep hood, leaning on a pole that carries a lamp
    const ink = '#0d0e14';
    // pole and lamp
    ctx.fillStyle = ink; ctx.fillRect(112, 14, 9, 214);
    ctx.fillStyle = '#6c5a44'; ctx.fillRect(114, 16, 5, 210);
    ctx.fillStyle = ink; ctx.fillRect(86, 14, 34, 7); ctx.fillRect(90, 20, 4, 14);
    ctx.fillStyle = ink; ctx.beginPath(); ctx.moveTo(80, 34); ctx.lineTo(104, 34); ctx.lineTo(108, 64); ctx.lineTo(76, 64); ctx.closePath(); ctx.fill();
    const lamp = ctx.createLinearGradient(0, 36, 0, 62);
    lamp.addColorStop(0, '#d8fff4'); lamp.addColorStop(1, '#58d8c0');
    ctx.fillStyle = lamp; ctx.beginPath(); ctx.moveTo(84, 38); ctx.lineTo(100, 38); ctx.lineTo(103, 60); ctx.lineTo(81, 60); ctx.closePath(); ctx.fill();
    // coat: narrow at the shoulder, wide at the hem
    painted(ctx, c => { c.moveTo(38, 70); c.quadraticCurveTo(62, 58, 86, 70); c.lineTo(100, 222); c.lineTo(72, 226); c.lineTo(62, 190); c.lineTo(54, 226); c.lineTo(22, 222); c.closePath(); }, 22, 60, 78, 166, [54, 62, 78], r, { edge: 0.85, rim: 0.4 });
    // the coat's opening and a sash across it
    ctx.fillStyle = 'rgba(8,9,16,0.6)'; ctx.beginPath(); ctx.moveTo(60, 74); ctx.lineTo(66, 74); ctx.lineTo(64, 186); ctx.lineTo(60, 186); ctx.closePath(); ctx.fill();
    painted(ctx, c => { c.moveTo(34, 118); c.lineTo(92, 108); c.lineTo(94, 122); c.lineTo(34, 132); c.closePath(); }, 34, 108, 60, 24, [150, 60, 48], r, { edge: 0.7 });
    // the arm that holds the pole
    painted(ctx, c => { c.moveTo(78, 74); c.lineTo(96, 78); c.lineTo(122, 104); c.lineTo(114, 118); c.lineTo(84, 104); c.closePath(); }, 78, 74, 44, 44, [62, 70, 88], r, { edge: 0.8, rim: 0.3 });
    ctx.fillStyle = ink; ctx.fillRect(108, 100, 18, 16);
    ctx.fillStyle = '#c9b89a'; ctx.fillRect(111, 103, 12, 10);
    // hood, with a face lost in it but for two points of light
    painted(ctx, c => { c.moveTo(40, 72); c.quadraticCurveTo(34, 22, 62, 14); c.quadraticCurveTo(92, 22, 86, 72); c.quadraticCurveTo(62, 84, 40, 72); c.closePath(); }, 36, 14, 54, 68, [70, 78, 96], r, { edge: 0.9, rim: 0.55 });
    ctx.fillStyle = '#07080c'; ctx.beginPath(); ctx.ellipse(64, 48, 15, 20, 0.1, 0, TAU); ctx.fill();
    ctx.fillStyle = '#9ff5e0'; ctx.beginPath(); ctx.arc(59, 46, 2.2, 0, TAU); ctx.arc(70, 46, 2.2, 0, TAU); ctx.fill();
  });

  mk('npc_stoker', 200, 190, (ctx, r) => {
    // the Stoker: short and wide under a broad hat, bent by the furnace carried on the back, a poker in hand
    const ink = '#0d0e14';
    // the furnace: an iron drum on a frame, its fire showing pale through the slats
    painted(ctx, c => { roundRect(c, 18, 34, 74, 118, 14); }, 18, 34, 74, 118, [52, 56, 68], r, { edge: 0.9, rim: 0.4 });
    ctx.fillStyle = ink; ctx.fillRect(12, 150, 86, 8); ctx.fillRect(22, 158, 8, 30); ctx.fillRect(80, 158, 8, 30);
    const fire = ctx.createLinearGradient(0, 60, 0, 130);
    fire.addColorStop(0, '#f4fbff'); fire.addColorStop(0.5, '#a8d0ff'); fire.addColorStop(1, '#5a86d8');
    ctx.fillStyle = ink; ctx.fillRect(30, 56, 50, 76);
    ctx.fillStyle = fire; for (let i = 0; i < 5; i++) ctx.fillRect(34, 60 + i * 14, 42, 8);
    ctx.fillStyle = ink; ctx.fillRect(44, 10, 14, 26); ctx.fillRect(38, 6, 26, 8);
    // straps over the shoulder
    ctx.fillStyle = '#6c5a44'; ctx.fillRect(86, 84, 34, 7);
    // robe
    painted(ctx, c => { c.moveTo(92, 82); c.quadraticCurveTo(124, 66, 156, 84); c.lineTo(166, 186); c.lineTo(84, 186); c.closePath(); }, 84, 70, 82, 116, [74, 62, 54], r, { edge: 0.85, rim: 0.35 });
    painted(ctx, c => { c.moveTo(94, 126); c.lineTo(160, 126); c.lineTo(162, 140); c.lineTo(92, 140); c.closePath(); }, 92, 126, 70, 14, [58, 84, 132], r, { edge: 0.7 });
    // the arm and the poker, held out in front
    painted(ctx, c => { c.moveTo(140, 90); c.lineTo(158, 92); c.lineTo(176, 118); c.lineTo(166, 128); c.lineTo(142, 110); c.closePath(); }, 140, 90, 36, 38, [84, 72, 62], r, { edge: 0.8, rim: 0.3 });
    ctx.save(); ctx.translate(170, 122); ctx.rotate(0.5);
    ctx.fillStyle = ink; ctx.fillRect(-4, -52, 8, 112);
    ctx.fillStyle = '#8a92a6'; ctx.fillRect(-2, -50, 4, 108);
    ctx.fillStyle = '#d8ecff'; ctx.fillRect(-2, 46, 4, 12);
    ctx.restore();
    // head: a wide hat pulled low, a pale light under the brim
    ctx.fillStyle = '#07080c'; ctx.beginPath(); ctx.ellipse(126, 66, 17, 13, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#cfe6ff'; ctx.beginPath(); ctx.arc(131, 68, 2.2, 0, TAU); ctx.arc(139, 68, 2.2, 0, TAU); ctx.fill();
    painted(ctx, c => { c.moveTo(84, 60); c.quadraticCurveTo(126, 40, 170, 60); c.quadraticCurveTo(126, 68, 84, 60); c.closePath(); }, 84, 44, 86, 22, [92, 80, 68], r, { edge: 0.9, rim: 0.5 });
    painted(ctx, c => { c.moveTo(106, 54); c.quadraticCurveTo(126, 22, 146, 54); c.closePath(); }, 106, 30, 40, 26, [92, 80, 68], r, { edge: 0.9, rim: 0.5 });
  });
  mk('kindle', 40, 52, ctx => {
    // kindling: a tongue of pale flame, white so the game can tint it
    const tongue = (s: number) => { ctx.beginPath(); ctx.moveTo(20, 26 - 24 * s); ctx.bezierCurveTo(20 + 16 * s, 26 - 6 * s, 20 + 15 * s, 26 + 22 * s, 20, 26 + 22 * s); ctx.bezierCurveTo(20 - 15 * s, 26 + 22 * s, 20 - 13 * s, 26 + 2 * s, 20 - 5 * s, 26 - 4 * s); ctx.bezierCurveTo(20 - 3 * s, 26 - 12 * s, 20 - 1 * s, 26 - 16 * s, 20, 26 - 24 * s); ctx.closePath(); ctx.fill(); };
    ctx.fillStyle = '#0d0e14'; tongue(1);
    ctx.fillStyle = '#c8c8c8'; tongue(0.82);
    ctx.fillStyle = '#ffffff'; ctx.save(); ctx.translate(0, 7); tongue(0.5); ctx.restore();
  });

  // ---- weapons (pickups and HUD icons) ----
  mk('w_sword', 72, 72, ctx => {
    // a plain blade, point up and to the right
    ctx.save(); ctx.translate(36, 36); ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#0d0e14';
    ctx.beginPath(); ctx.moveTo(0, -36); ctx.lineTo(7.5, -26); ctx.lineTo(7.5, 13); ctx.lineTo(-7.5, 13); ctx.lineTo(-7.5, -26); ctx.closePath(); ctx.fill();
    const g = ctx.createLinearGradient(-5, 0, 5, 0);
    g.addColorStop(0, '#f4f7ff'); g.addColorStop(0.5, '#b8c2d8'); g.addColorStop(0.52, '#8490ac'); g.addColorStop(1, '#5c6884');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(0, -31); ctx.lineTo(4.5, -24); ctx.lineTo(4.5, 11); ctx.lineTo(-4.5, 11); ctx.lineTo(-4.5, -24); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#0d0e14'; ctx.fillRect(-15, 10, 30, 9); ctx.fillRect(-5.5, 17, 11, 19);
    ctx.fillStyle = rgbCss(gold); ctx.fillRect(-12.5, 12.5, 25, 4);
    ctx.fillStyle = rgbCss(WOOD[2]); ctx.fillRect(-3, 18.5, 6, 13);
    ctx.fillStyle = rgbCss(gold); ctx.beginPath(); ctx.arc(0, 33, 3.4, 0, TAU); ctx.fill();
    ctx.restore();
  });
  mk('mark', 72, 88, ctx => {
    // a Mark: an ember crystal, a tall faceted stone lit white-gold from within (it used to be a stamped plate,
    // which read as a shield)
    ctx.lineJoin = 'round';
    const gem = (i: number) => { ctx.beginPath(); ctx.moveTo(36, 3 + i); ctx.lineTo(58 - i, 34); ctx.lineTo(46 - i * 0.5, 82 - i); ctx.lineTo(26 + i * 0.5, 82 - i); ctx.lineTo(14 + i, 34); ctx.closePath(); ctx.fill(); };
    ctx.fillStyle = '#0d0e14'; gem(0);
    const g = ctx.createLinearGradient(14, 3, 58, 82);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, '#fff0c0'); g.addColorStop(0.75, '#ffb24a'); g.addColorStop(1, '#c4561e');
    ctx.fillStyle = g; gem(4);
    // the facets
    ctx.strokeStyle = 'rgba(120,60,20,0.55)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(36, 8); ctx.lineTo(30, 36); ctx.lineTo(36, 78); ctx.moveTo(36, 8); ctx.lineTo(43, 36); ctx.lineTo(36, 78); ctx.moveTo(18, 35); ctx.lineTo(30, 36); ctx.lineTo(43, 36); ctx.lineTo(54, 35); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.moveTo(34, 12); ctx.lineTo(29, 33); ctx.lineTo(22, 34); ctx.closePath(); ctx.fill();
  });
  mk('mark_brazier', 96, 76, ctx => {
    // the iron brazier a Mark burns over: a riveted bowl of live coals on three splayed legs, with two horns at the rim
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.strokeStyle = '#0d0e14'; ctx.lineWidth = 8;
    for (const [x0, x1] of [[30, 16], [48, 48], [66, 80]]) { ctx.beginPath(); ctx.moveTo(x0, 44); ctx.lineTo(x1, 72); ctx.stroke(); }
    ctx.strokeStyle = '#3b3f48'; ctx.lineWidth = 3.5;
    for (const [x0, x1] of [[30, 16], [48, 48], [66, 80]]) { ctx.beginPath(); ctx.moveTo(x0, 44); ctx.lineTo(x1, 71); ctx.stroke(); }
    ctx.fillStyle = '#0d0e14'; ctx.fillRect(10, 68, 14, 6); ctx.fillRect(41, 68, 14, 6); ctx.fillRect(72, 68, 14, 6);
    // the bowl
    const bowl = (i: number) => { ctx.beginPath(); ctx.moveTo(6 + i, 22 + i * 0.4); ctx.lineTo(90 - i, 22 + i * 0.4); ctx.quadraticCurveTo(84 - i, 52 - i, 48, 54 - i); ctx.quadraticCurveTo(12 + i, 52 - i, 6 + i, 22 + i * 0.4); ctx.closePath(); ctx.fill(); };
    ctx.fillStyle = '#0d0e14'; bowl(0);
    const g = ctx.createLinearGradient(0, 22, 0, 54);
    g.addColorStop(0, '#5a5f6b'); g.addColorStop(0.45, '#33363e'); g.addColorStop(1, '#1c1e24');
    ctx.fillStyle = g; bowl(3.5);
    // a band of rivets, and the horns at either end of the rim
    ctx.fillStyle = '#b08a4a';
    for (let x = 18; x <= 78; x += 12) { ctx.beginPath(); ctx.arc(x, 34, 2.2, 0, TAU); ctx.fill(); }
    ctx.strokeStyle = '#0d0e14'; ctx.lineWidth = 7;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(48 + s * 40, 22); ctx.quadraticCurveTo(48 + s * 46, 12, 48 + s * 40, 4); ctx.stroke(); }
    ctx.strokeStyle = '#4a4e58'; ctx.lineWidth = 3;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(48 + s * 40, 22); ctx.quadraticCurveTo(48 + s * 46, 12, 48 + s * 40, 5); ctx.stroke(); }
    // the coals heaped in it, lit from within
    ctx.fillStyle = '#0d0e14'; ctx.fillRect(6, 17, 84, 7);
    const c = ctx.createLinearGradient(0, 10, 0, 24);
    c.addColorStop(0, '#fff2c8'); c.addColorStop(0.5, '#ffb050'); c.addColorStop(1, '#a8401c');
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.moveTo(10, 21); ctx.quadraticCurveTo(20, 10, 32, 15); ctx.quadraticCurveTo(42, 7, 54, 13); ctx.quadraticCurveTo(68, 8, 76, 15); ctx.quadraticCurveTo(84, 13, 86, 21); ctx.closePath(); ctx.fill();
  });
  mk('sliver', 40, 40, ctx => {
    // a chip broken off a Mark
    ctx.fillStyle = '#0d0e14';
    ctx.beginPath(); ctx.moveTo(20, 2); ctx.lineTo(33, 24); ctx.lineTo(15, 38); ctx.lineTo(6, 18); ctx.closePath(); ctx.fill();
    const g = ctx.createLinearGradient(6, 2, 33, 38);
    g.addColorStop(0, '#fff6e0'); g.addColorStop(1, '#a89470');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(20, 7); ctx.lineTo(29, 23); ctx.lineTo(16, 33); ctx.lineTo(10, 18); ctx.closePath(); ctx.fill();
  });
  mk('w_brand', 72, 72, ctx => {
    // a branding iron's head, white so the game can tint it: a ring with a falling wedge inside
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const [col, lw] of [['#0d0e14', 10], ['#f6f6f6', 5.5]] as [string, number][]) {
      ctx.strokeStyle = col; ctx.lineWidth = lw;
      ctx.beginPath(); ctx.arc(36, 36, 25, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(22, 26); ctx.lineTo(36, 50); ctx.lineTo(50, 26); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(36, 18); ctx.lineTo(36, 46); ctx.stroke();
    }
  });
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
  mk('w_shield', 72, 72, ctx => {
    // a hatch cover with a brace across it
    const plate = (inset: number) => { ctx.beginPath(); ctx.roundRect(14 + inset, 8 + inset, 44 - inset * 2, 56 - inset * 2, 12 - inset); ctx.fill(); };
    ctx.fillStyle = '#0d0e14'; plate(0);
    const g = ctx.createLinearGradient(14, 8, 58, 64);
    g.addColorStop(0, '#9cc8bc'); g.addColorStop(0.45, '#4a726c'); g.addColorStop(1, '#22383a');
    ctx.fillStyle = g; plate(3.5);
    ctx.fillStyle = '#16262a';
    ctx.fillRect(18, 24, 36, 4); ctx.fillRect(18, 44, 36, 4);
    ctx.fillStyle = '#ffbe60';
    ctx.fillRect(32, 30, 8, 12);
    ctx.fillStyle = '#d6f0e4';
    for (const [x, y] of [[21, 15], [51, 15], [21, 57], [51, 57]]) { ctx.beginPath(); ctx.arc(x, y, 1.8, 0, Math.PI * 2); ctx.fill(); }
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

