// What a place that is not the station needs besides its ground: the view behind it (sky, far country, nearer
// silhouettes, something in front of the playfield) and its own fittings in place of the station's (lamps, things that
// hang, breakables, spikes). All of it is brushed in code the first time the place is entered, and kept.

import * as Phaser from 'phaser';
import { Look } from '../level/districts';
import { Rng, RGB, TAU, hexToRgb, lerp, mixRgb, rgbCss, shade } from '../core/util';
import { Ctx, ROCK, WOOD, bristle, blobPath, ctxOf, dab, makeCanvas, painted, roundRect } from './paint';
import { GATE_SIZES, PARALLAX, TILE, U, WALL_DEBRIS, WALL_STATES, kitImage, maskCut, placeKey } from './kit';

/** How many steps a place's door is drawn in, from shut (0) to open: `<id>_door0` and on. */
export const DOOR_FRAMES = 7;

const W = PARALLAX.w, H = PARALLAX.h;

// ---- the view ------------------------------------------------------------------------------------------------------------------

/** Calls `fn` with every horizontal offset a mark `half` wide at `x` needs to wrap round the layer's seam. */
function wrapX(x: number, half: number, fn: (ox: number) => void) {
  fn(0);
  if (x - half < 0) fn(W);
  if (x + half > W) fn(-W);
}

/** A skyline that meets itself at the seam: a few sines whose periods divide the layer's width. */
function ridge(rng: Rng, base: number, amp: number): (x: number) => number {
  const parts = [1, 2, 3, 5, 8, 13].map((f, i) => ({ f, a: (amp / Math.pow(i + 1, 0.85)) * rng.range(0.5, 1), p: rng.range(0, TAU) }));
  return x => base + parts.reduce((s, q) => s + q.a * Math.sin((TAU * q.f * x) / W + q.p), 0);
}

function fillBelow(ctx: Ctx, f: (x: number) => number, col: string, flip = false) {
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(0, flip ? 0 : H);
  for (let x = 0; x <= W; x += 8) ctx.lineTo(x, f(x));
  ctx.lineTo(W, flip ? 0 : H);
  ctx.closePath();
  ctx.fill();
}

/** Tints what is already painted, more toward `y1`: distance, mist, the glow of a low sun. */
function haze(ctx: Ctx, y0: number, y1: number, col: string, a: number) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, `rgba(${col},0)`);
  g.addColorStop(1, `rgba(${col},${a})`);
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = g;
  ctx.fillRect(0, Math.min(y0, y1), W, Math.abs(y1 - y0));
  ctx.restore();
}

function sky(ctx: Ctx, stops: [number, string][]) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  for (const [t, c] of stops) g.addColorStop(t, c);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

function glowAt(ctx: Ctx, x: number, y: number, r: number, col: string, a: number) {
  wrapX(x, r, ox => {
    const g = ctx.createRadialGradient(x + ox, y, 0, x + ox, y, r);
    g.addColorStop(0, `rgba(${col},${a})`);
    g.addColorStop(1, `rgba(${col},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x + ox - r, y - r, r * 2, r * 2);
  });
}

/** A tree seen against the light: in leaf, or standing on arched roots under hanging weed. */
function silTree(ctx: Ctx, x: number, base: number, h: number, col: RGB, lit: RGB | null, seed: number, kind: 'leaf' | 'mangrove') {
  wrapX(x, h * 0.7, ox => {
    const r = new Rng(seed), X = x + ox, lean = r.range(-0.1, 0.1) * h, tw = h * 0.05 + 2;
    const css = rgbCss(col);
    ctx.strokeStyle = css;
    ctx.fillStyle = css;
    ctx.lineCap = 'round';
    const stroke = (ax: number, ay: number, bx: number, by: number, lw: number, bend = 0) => {
      ctx.lineWidth = lw;
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo((ax + bx) / 2 + bend, (ay + by) / 2, bx, by); ctx.stroke();
    };
    const knee = kind === 'mangrove' ? base - h * r.range(0.16, 0.26) : base;
    if (kind === 'mangrove') {
      for (let i = r.int(4, 6); i > 0; i--) { const s = i % 2 ? -1 : 1; stroke(X, knee, X + s * h * r.range(0.08, 0.26), base + 6, tw * 0.45, s * h * 0.05); }
    }
    const topX = X + lean, topY = base - h * (kind === 'leaf' ? 0.6 : 0.72);
    stroke(X, kind === 'mangrove' ? knee + 8 : base + 6, topX, topY, tw, r.range(-0.05, 0.05) * h);
    const tips: [number, number][] = [[topX, topY]];
    for (let i = r.int(3, 5); i > 0; i--) {
      const s = i % 2 ? -1 : 1, t = r.range(0.55, 1), bx = X + lean * t, by = knee + (topY - knee) * t;
      const ex = bx + s * h * r.range(0.14, 0.32), ey = by - h * r.range(0.08, 0.24);
      stroke(bx, by, ex, ey, tw * 0.4, 0);
      tips.push([ex, ey]);
    }
    if (kind === 'leaf') {
      const cx = topX, cy = base - h * 0.74, lumps: [number, number, number][] = [];
      for (let i = r.int(9, 13); i > 0; i--) {
        const a = r.range(0, TAU), d = Math.sqrt(r.next());
        lumps.push([cx + Math.cos(a) * h * 0.3 * d, cy + Math.sin(a) * h * 0.2 * d, h * r.range(0.09, 0.15)]);
      }
      for (const [lx, ly, lr] of lumps) { blobPath(ctx, lx, ly, lr, r, 0.25, 9); ctx.fill(); }
      // the low sun picks out leaves along the top of each clump
      if (lit) for (const [lx, ly, lr] of lumps) for (let i = 0; i < 9; i++) { const a = r.range(Math.PI * 1.05, Math.PI * 1.75); dab(ctx, lx + Math.cos(a) * lr * r.range(0.6, 0.98), ly + Math.sin(a) * lr * r.range(0.6, 0.98), lr * 0.09, lr * 0.05, r.range(-0.6, 0.6), lit, 0.3); }
    } else {
      for (const [tx, ty] of tips) {
        ctx.fillStyle = css;
        blobPath(ctx, tx, ty - h * 0.02, h * r.range(0.06, 0.11), r, 0.3, 8, 0.5); ctx.fill();
        for (let i = r.int(2, 4); i > 0; i--) {
          const sx = tx + r.range(-0.07, 0.07) * h, len = h * r.range(0.08, 0.26);
          stroke(sx, ty, sx + r.range(-4, 4), ty + len, Math.max(1.5, h * 0.008), 0);
        }
      }
    }
    if (lit) { ctx.strokeStyle = rgbCss(lit, 0.4); stroke(X - tw * 0.3, base, topX - tw * 0.3, topY, Math.max(1, tw * 0.18), 0); }
  });
}

/** A column of stone from roof to floor, pinched in the middle; or only a tooth from one of them. */
function spire(ctx: Ctx, x: number, y0: number, y1: number, w0: number, col: string, edge: string | null) {
  wrapX(x, w0, ox => {
    const X = x + ox, tipW = Math.max(1.5, w0 * 0.05);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(X - w0, y0);
    ctx.quadraticCurveTo(X - w0 * 0.3, lerp(y0, y1, 0.4), X - tipW, y1);
    ctx.lineTo(X + tipW, y1);
    ctx.quadraticCurveTo(X + w0 * 0.35, lerp(y0, y1, 0.35), X + w0, y0);
    ctx.closePath();
    ctx.fill();
    if (edge) {
      ctx.strokeStyle = edge;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(X - w0, y0); ctx.quadraticCurveTo(X - w0 * 0.3, lerp(y0, y1, 0.4), X - tipW, y1); ctx.stroke();
    }
  });
}

function crystals(ctx: Ctx, x: number, base: number, s: number, col: RGB, seed: number) {
  wrapX(x, s * 3, ox => {
    const r = new Rng(seed), X = x + ox;
    const g = ctx.createRadialGradient(X, base - s, 0, X, base - s, s * 3);
    g.addColorStop(0, rgbCss(col, 0.4));
    g.addColorStop(1, rgbCss(col, 0));
    ctx.fillStyle = g;
    ctx.fillRect(X - s * 3, base - s * 4, s * 6, s * 6);
    for (let i = 0, n = r.int(3, 6); i < n; i++) {
      const a = lerp(-0.8, 0.8, i / (n - 1)) + r.range(-0.1, 0.1), len = s * r.range(0.8, 2), wd = s * r.range(0.14, 0.24);
      ctx.save();
      ctx.translate(X + a * s * 0.3, base);
      ctx.rotate(a);
      const gr = ctx.createLinearGradient(0, 0, 0, -len);
      gr.addColorStop(0, rgbCss(shade(col, 0.35)));
      gr.addColorStop(1, rgbCss(mixRgb(col, [255, 255, 255], 0.6)));
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.moveTo(-wd, 0); ctx.lineTo(-wd, -len + wd); ctx.lineTo(0, -len); ctx.lineTo(wd, -len + wd); ctx.lineTo(wd, 0); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  });
}

type Paint = (ctx: Ctx, rng: Rng) => void;
interface Scene4 { far: Paint; mid: Paint; near: Paint; front: Paint | null }

const VIEWS: Record<string, Scene4> = {
  // open country an hour before dark: a low sun under streaked cloud, far ridges, ruins on the hills, trees close by
  heath: {
    far(ctx, rng) {
      sky(ctx, [[0, '#232c50'], [0.26, '#46507c'], [0.46, '#8f7688'], [0.58, '#d69a72'], [0.67, '#f6c890'], [1, '#a88478']]);
      glowAt(ctx, W * 0.7, H * 0.64, 520, '255,232,180', 0.8);
      glowAt(ctx, W * 0.7, H * 0.64, 70, '255,252,236', 1);
      for (let i = 0; i < 30; i++) {
        const x = rng.next() * W, y = H * rng.range(0.1, 0.56), len = rng.range(160, 520), th = rng.range(7, 26), seed = rng.int(1, 1e9);
        wrapX(x, len, ox => {
          const r = new Rng(seed);
          for (let k = 0; k < 7; k++) dab(ctx, x + ox + r.range(-0.5, 0.5) * len, y + r.range(-0.4, 0.4) * th, len * r.range(0.2, 0.42), th * r.range(0.4, 0.9), 0, [78, 70, 104], 0.3);
          // the sun is under them: their bellies are lit
          for (let k = 0; k < 5; k++) dab(ctx, x + ox + r.range(-0.45, 0.45) * len, y + th * r.range(0.45, 0.8), len * r.range(0.16, 0.3), th * 0.22, 0, [248, 176, 128], 0.32);
        });
      }
      fillBelow(ctx, ridge(rng, H * 0.6, 50), '#77648a');
      const far2 = ridge(rng, H * 0.655, 36);
      fillBelow(ctx, far2, '#5c4c6c');
      // what is left of a wall on the far hills
      for (let i = 0; i < 9; i++) {
        const x = rng.next() * W, w = rng.range(14, 30), h = rng.range(50, 130), seed = rng.int(1, 1e9);
        wrapX(x, w * 2, ox => {
          const r = new Rng(seed), X = x + ox, y = far2(x) + 10;
          ctx.fillStyle = '#524462';
          ctx.beginPath(); ctx.moveTo(X - w / 2, y); ctx.lineTo(X - w / 2, y - h); ctx.lineTo(X - w * 0.1, y - h - r.range(4, 14)); ctx.lineTo(X + w * 0.2, y - h + r.range(2, 16)); ctx.lineTo(X + w / 2, y - h + r.range(10, 30)); ctx.lineTo(X + w / 2, y); ctx.closePath(); ctx.fill();
        });
      }
      const g = ctx.createLinearGradient(0, H * 0.5, 0, H * 0.82);
      g.addColorStop(0, 'rgba(255,176,128,0)');
      g.addColorStop(1, 'rgba(248,184,140,0.36)');
      ctx.fillStyle = g;
      ctx.fillRect(0, H * 0.5, W, H * 0.5);
    },
    mid(ctx, rng) {
      const hill = ridge(rng, H * 0.71, 44);
      for (let i = 0; i < 16; i++) { const x = rng.next() * W; silTree(ctx, x, hill(x) + 8, rng.range(70, 160), [52, 48, 62], [226, 150, 110], rng.int(1, 1e9), 'leaf'); }
      // a run of broken arches along the crest
      const ax = rng.range(0.1, 0.5) * W;
      ctx.fillStyle = '#3a3644';
      for (let i = 0; i < 6; i++) {
        const x = ax + i * 96, top = hill(x) - rng.range(120, 170);
        if (i === 3) continue;
        ctx.fillRect(x - 14, top, 28, hill(x) - top + 30);
        if (i < 5 && i !== 2) { ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x + 96, top); ctx.lineTo(x + 96, top + 46); ctx.quadraticCurveTo(x + 48, top - 4, x, top + 46); ctx.closePath(); ctx.fill(); }
      }
      fillBelow(ctx, hill, '#3d3a48');
      haze(ctx, H * 0.56, H, '230,160,124', 0.36);
    },
    near(ctx, rng) {
      const hill = ridge(rng, H * 0.84, 40), col: RGB = [28, 32, 30];
      for (let i = 0; i < 8; i++) { const x = (i + rng.range(0.1, 0.9)) * (W / 8); silTree(ctx, x, hill(x) + 10, rng.range(240, 430), col, [214, 132, 92], rng.int(1, 1e9), 'leaf'); }
      for (let i = 0; i < 22; i++) {
        const x = rng.next() * W, s = rng.range(22, 54), seed = rng.int(1, 1e9);
        wrapX(x, s * 2, ox => { const r = new Rng(seed); ctx.fillStyle = rgbCss(col); for (let k = 0; k < 4; k++) { blobPath(ctx, x + ox + r.range(-s, s), hill(x) - r.range(0, s * 0.5), s * r.range(0.5, 0.9), r, 0.3, 8, 0.8); ctx.fill(); } });
      }
      fillBelow(ctx, hill, rgbCss(col));
      for (let x = 0; x < W; x += 5) bristle(ctx, x, hill(x) - 4, rng.range(10, 26), 4, -1.57 + rng.range(-0.4, 0.4), col, 0.9, rng);
      haze(ctx, H * 0.7, H, '200,120,92', 0.22);
    },
    front(ctx, rng) {
      const col: RGB = [10, 13, 11];
      ctx.lineCap = 'round';
      for (let i = 0; i < 520; i++) {
        const x = rng.next() * W, h = rng.range(26, 100) * (0.55 + 0.45 * Math.sin((x / W) * TAU * 3 + 1)), lean = rng.range(-22, 22);
        ctx.strokeStyle = rgbCss(shade(col, rng.range(0.7, 1.5)));
        ctx.lineWidth = rng.range(2, 5);
        ctx.beginPath(); ctx.moveTo(x, H + 4); ctx.quadraticCurveTo(x + lean * 0.3, H - h * 0.6, x + lean, H - h); ctx.stroke();
      }
    },
  },

  // a cavern too big to see the far side of: teeth of stone above and below, columns, and cold light from what grows
  hollow: {
    far(ctx, rng) {
      sky(ctx, [[0, '#04060b'], [0.45, '#0a1220'], [0.8, '#11293a'], [1, '#0c1c28']]);
      glowAt(ctx, W * 0.5, H * 0.8, 760, '60,170,200', 0.3);
      glowAt(ctx, W * 0.12, H * 0.55, 420, '130,90,200', 0.2);
      for (let i = 0; i < 16; i++) {
        const x = rng.next() * W, w0 = rng.range(30, 90), mid = H * rng.range(0.4, 0.6);
        spire(ctx, x, 0, mid + 30, w0, '#0f1d2c', 'rgba(90,150,180,0.25)');
        spire(ctx, x + rng.range(-10, 10), H, mid - 30, w0 * rng.range(0.9, 1.3), '#0f1d2c', 'rgba(90,150,180,0.25)');
      }
      for (let i = 0; i < 90; i++) dab(ctx, rng.next() * W, H * rng.range(0.3, 0.85), rng.range(1, 2.4), rng.range(1, 2.4), 0, rng.chance(0.6) ? [150, 235, 255] : [200, 160, 255], rng.range(0.3, 0.8));
    },
    mid(ctx, rng) {
      const col = '#0e1826', roof = ridge(rng, H * 0.16, 34), floor = ridge(rng, H * 0.79, 30);
      for (let i = 0; i < 44; i++) { const x = rng.next() * W; spire(ctx, x, roof(x) - 6, roof(x) + rng.range(40, 230), rng.range(10, 34), col, null); }
      for (let i = 0; i < 30; i++) { const x = rng.next() * W; spire(ctx, x, floor(x) + 6, floor(x) - rng.range(30, 170), rng.range(12, 38), col, null); }
      fillBelow(ctx, roof, col, true);
      fillBelow(ctx, floor, col);
      for (let i = 0; i < 11; i++) { const x = rng.next() * W; crystals(ctx, x, floor(x) + 4, rng.range(16, 30), rng.chance(0.6) ? [110, 225, 255] : [180, 130, 255], rng.int(1, 1e9)); }
      haze(ctx, H * 0.35, H * 0.8, '40,96,128', 0.3);
    },
    near(ctx, rng) {
      const col = '#080c14', roof = ridge(rng, H * 0.07, 26), floor = ridge(rng, H * 0.9, 26);
      for (let i = 0; i < 5; i++) {
        const x = (i + rng.range(0.15, 0.85)) * (W / 5), w0 = rng.range(90, 190), mid = H * rng.range(0.42, 0.58);
        spire(ctx, x, 0, mid + 60, w0, col, 'rgba(110,170,200,0.22)');
        spire(ctx, x + rng.range(-14, 14), H, mid - 60, w0 * 1.15, col, 'rgba(110,170,200,0.22)');
      }
      for (let i = 0; i < 26; i++) { const x = rng.next() * W; spire(ctx, x, roof(x) - 6, roof(x) + rng.range(60, 260), rng.range(14, 44), col, null); }
      for (let i = 0; i < 16; i++) { const x = rng.next() * W; spire(ctx, x, floor(x) + 6, floor(x) - rng.range(40, 150), rng.range(16, 44), col, null); }
      fillBelow(ctx, roof, col, true);
      fillBelow(ctx, floor, col);
      for (let i = 0; i < 6; i++) { const x = rng.next() * W; crystals(ctx, x, floor(x) + 4, rng.range(30, 52), rng.chance(0.5) ? [110, 225, 255] : [180, 130, 255], rng.int(1, 1e9)); }
    },
    front: null,
  },

  // a marsh under a drowned moon: flat water, a far line of trees in the mist, dead trees standing in it up close
  fen: {
    far(ctx, rng) {
      const water = H * 0.76;
      sky(ctx, [[0, '#070e10'], [0.34, '#10201f'], [0.58, '#203a36'], [0.7, '#3c5c50'], [0.757, '#56766a'], [0.762, '#26403a'], [1, '#0c1816']]);
      glowAt(ctx, W * 0.3, H * 0.3, 380, '196,226,190', 0.3);
      wrapX(W * 0.3, 60, ox => { ctx.fillStyle = 'rgba(236,244,200,0.92)'; ctx.beginPath(); ctx.arc(W * 0.3 + ox, H * 0.3, 44, 0, TAU); ctx.fill(); });
      for (let i = 0; i < 18; i++) {
        const x = rng.next() * W, y = H * rng.range(0.1, 0.56), len = rng.range(200, 520), th = rng.range(10, 30);
        wrapX(x, len, ox => dab(ctx, x + ox, y, len * 0.5, th, 0, [14, 26, 20], 0.42));
      }
      const line = ridge(rng, H * 0.7, 20);
      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, W, water); ctx.clip();
      fillBelow(ctx, line, '#284238');
      for (let i = 0; i < 70; i++) { const x = rng.next() * W, s = rng.range(14, 34); wrapX(x, s, ox => dab(ctx, x + ox, line(x) - s * 0.2, s, s * 0.7, 0, [40, 66, 56], 1)); }
      ctx.restore();
      ctx.fillStyle = 'rgba(40,66,56,0.3)';
      ctx.fillRect(0, water, W, H * 0.05);
      glowAt(ctx, W * 0.3, water + 30, 300, '196,226,190', 0.2);
      for (let i = 0; i < 90; i++) {
        const x = rng.next() * W, y = rng.range(water + 6, H), len = rng.range(40, 220);
        wrapX(x, len, ox => dab(ctx, x + ox, y, len * 0.5, rng.range(0.8, 2), 0, [186, 220, 196], rng.range(0.07, 0.2)));
      }
      const g = ctx.createLinearGradient(0, H * 0.6, 0, water + 30);
      g.addColorStop(0, 'rgba(170,206,186,0)');
      g.addColorStop(0.8, 'rgba(170,206,186,0.24)');
      g.addColorStop(1, 'rgba(170,206,186,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, H * 0.6, W, water + 30 - H * 0.6);
    },
    mid(ctx, rng) {
      const col: RGB = [20, 34, 30], bank = ridge(rng, H * 0.85, 10);
      for (let i = 0; i < 10; i++) { const x = (i + rng.range(0.1, 0.9)) * (W / 10); silTree(ctx, x, bank(x) + 8, rng.range(300, 540), col, null, rng.int(1, 1e9), 'mangrove'); }
      fillBelow(ctx, bank, rgbCss(col));
      ctx.fillStyle = 'rgba(12,24,22,0.92)';
      ctx.fillRect(0, H * 0.9, W, H * 0.1);
      for (let i = 0; i < 40; i++) { const x = rng.next() * W, y = rng.range(H * 0.905, H), len = rng.range(60, 240); wrapX(x, len, ox => dab(ctx, x + ox, y, len * 0.5, 1.4, 0, [160, 200, 176], 0.18)); }
      haze(ctx, H * 0.5, H * 0.9, '110,150,134', 0.3);
    },
    near(ctx, rng) {
      const col: RGB = [9, 16, 14];
      for (let i = 0; i < 5; i++) { const x = (i + rng.range(0.15, 0.85)) * (W / 5); silTree(ctx, x, H * 0.95, rng.range(620, 860), col, null, rng.int(1, 1e9), 'mangrove'); }
      ctx.strokeStyle = rgbCss(col);
      ctx.lineCap = 'round';
      for (let i = 0; i < 40; i++) {
        const x = rng.next() * W, len = rng.range(70, 300);
        ctx.lineWidth = rng.range(2, 5);
        ctx.beginPath(); ctx.moveTo(x, -4); ctx.quadraticCurveTo(x + rng.range(-12, 12), len * 0.5, x + rng.range(-8, 8), len); ctx.stroke();
      }
      for (let i = 0; i < 260; i++) {
        const x = rng.next() * W, h = rng.range(30, 120), lean = rng.range(-16, 16);
        ctx.lineWidth = rng.range(2, 4);
        ctx.beginPath(); ctx.moveTo(x, H + 4); ctx.quadraticCurveTo(x + lean * 0.3, H - h * 0.6, x + lean, H - h); ctx.stroke();
      }
    },
    front(ctx, rng) {
      const col: RGB = [8, 13, 9];
      ctx.lineCap = 'round';
      // hanks of weed from boughs out of sight overhead
      for (let i = 0; i < 26; i++) {
        const x = rng.next() * W, len = rng.range(50, 190), n = Math.round(len / 9);
        for (let k = 0; k < n; k++) dab(ctx, x + Math.sin(k * 0.6 + i) * 5, (k / n) * len, lerp(11, 3, k / n), 8, 0, shade(col, rng.range(0.8, 1.6)), 0.92);
      }
      for (let i = 0; i < 380; i++) {
        const x = rng.next() * W, h = rng.range(24, 110) * (0.5 + 0.5 * Math.sin((x / W) * TAU * 4)), lean = rng.range(-14, 14);
        ctx.strokeStyle = rgbCss(shade(col, rng.range(0.7, 1.6)));
        ctx.lineWidth = rng.range(2, 4.5);
        ctx.beginPath(); ctx.moveTo(x, H + 4); ctx.quadraticCurveTo(x + lean * 0.3, H - h * 0.6, x + lean, H - h); ctx.stroke();
      }
    },
  },
};

export interface Backdrop { layers: { key: string; k: number }[]; front: string | null }
const views = new Map<string, Backdrop>();

/** The place's own view: three layers back to front (each with how much its texture is scaled up), and what stands in front. */
export function wildBackdrop(scene: Phaser.Scene, look: Look): Backdrop {
  let v = views.get(look.id);
  if (v) return v;
  if (look.wild?.kit) {
    // the place's art kit brings its own view, in the same three layers and a front one
    v = { layers: ['far', 'middle', 'near'].map(n => ({ key: placeKey(look.id, 'parallax/' + n), k: 1 })), front: placeKey(look.id, 'parallax/front') };
    views.set(look.id, v);
    return v;
  }
  const s = VIEWS[look.id] ?? VIEWS.heath;
  const make = (name: string, scale: number, fn: Paint, seed: number) => {
    const c = makeCanvas(W * scale, H * scale), ctx = ctxOf(c);
    ctx.scale(scale, scale);
    fn(ctx, new Rng(seed));
    const key = `view_${look.id}_${name}`;
    scene.textures.addCanvas(key, c);
    return { key, k: 1 / scale };
  };
  // the sky is soft: half the size is plenty
  v = { layers: [make('far', 0.5, s.far, 811), make('mid', 1, s.mid, 812), make('near', 1, s.near, 813)], front: s.front ? make('front', 1, s.front, 814).key : null };
  views.set(look.id, v);
  return v;
}

// ---- fittings ------------------------------------------------------------------------------------------------------------------

/** Sprites are drawn 48 px to the cell and kept at the chunks' resolution, like the station's. */
const SC = U / 48;
const INK = '#0d0e14';

function prism(ctx: Ctx, x: number, y: number, a: number, len: number, wd: number, col: RGB) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.fillStyle = 'rgba(6,8,14,0.9)';
  ctx.beginPath(); ctx.moveTo(-wd - 1.4, 0); ctx.lineTo(-wd - 1.4, -len + wd); ctx.lineTo(0, -len - 2.2); ctx.lineTo(wd + 1.4, -len + wd); ctx.lineTo(wd + 1.4, 0); ctx.closePath(); ctx.fill();
  for (const [x0, x1, c0, c1] of [[-wd, 0, shade(col, 0.5), mixRgb(col, [255, 255, 255], 0.6)], [0, wd, shade(col, 0.3), shade(col, 0.85)]] as [number, number, RGB, RGB][]) {
    const g = ctx.createLinearGradient(0, 0, 0, -len);
    g.addColorStop(0, rgbCss(c0)); g.addColorStop(1, rgbCss(c1));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(x0, 0); ctx.lineTo(x0, -len + wd); ctx.lineTo(0, -len); ctx.lineTo(x1, -len + wd); ctx.lineTo(x1, 0); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillRect(-0.7, -len + 2, 1.4, len - 2);
  ctx.restore();
}

function flame(ctx: Ctx, x: number, y: number, s: number, col: RGB) {
  const tongue = (k: number, c: string) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(x, y - 15 * s * k);
    ctx.bezierCurveTo(x + 8 * s * k, y - 5 * s * k, x + 7 * s * k, y + 6 * s * k, x, y + 6 * s * k);
    ctx.bezierCurveTo(x - 7 * s * k, y + 6 * s * k, x - 8 * s * k, y - 5 * s * k, x, y - 15 * s * k);
    ctx.fill();
  };
  tongue(1, rgbCss(shade(col, 0.9)));
  tongue(0.68, rgbCss(mixRgb(col, [255, 240, 190], 0.6)));
  tongue(0.36, '#fffbe6');
}

/** A jar on a cord with something alight in it. */
function jar(ctx: Ctx, x: number, top: number, col: RGB) {
  ctx.strokeStyle = 'rgb(120,104,74)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, top + 9); ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath(); roundRect(ctx, x - 9.5, top + 8, 19, 26, 6); ctx.fill();
  ctx.fillStyle = rgbCss(shade(col, 0.42));
  ctx.beginPath(); roundRect(ctx, x - 7.5, top + 12, 15, 20, 5); ctx.fill();
  const g = ctx.createRadialGradient(x, top + 23, 0, x, top + 23, 9);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, rgbCss(col)); g.addColorStop(1, rgbCss(col, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - 9, top + 13, 18, 20);
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  ctx.fillRect(x - 5.5, top + 14, 1.6, 12);
  ctx.fillStyle = 'rgb(58,50,40)';
  ctx.fillRect(x - 7, top + 8, 14, 4.4);
}

function shrooms(ctx: Ctx, r: Rng, col: RGB, spots: [number, number][], base: number) {
  for (const [x, h] of spots) {
    const lean = r.range(-3, 3), cw = h * 0.5 + 4;
    ctx.strokeStyle = INK; ctx.lineWidth = 5.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, base); ctx.lineTo(x + lean, base - h + 3); ctx.stroke();
    ctx.strokeStyle = 'rgb(200,196,180)'; ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.ellipse(x + lean, base - h + 4, cw + 1.6, cw * 0.72 + 1.6, 0, Math.PI, TAU); ctx.closePath(); ctx.fill();
    const g = ctx.createLinearGradient(0, base - h - cw * 0.7, 0, base - h + 4);
    g.addColorStop(0, rgbCss(mixRgb(col, [255, 255, 255], 0.3))); g.addColorStop(1, rgbCss(shade(col, 0.55)));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(x + lean, base - h + 4, cw, cw * 0.72, 0, Math.PI, TAU); ctx.closePath(); ctx.fill();
  }
}

/** Strands hanging from a line along the top: stems with leaves, bare roots, or thick weed. */
function strands(ctx: Ctx, r: Rng, w: number, h: number, n: number, stem: RGB, leaves: RGB[] | null, thick: boolean) {
  ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const x0 = lerp(8, w - 8, (i + r.range(0.2, 0.8)) / n), len = h * r.range(0.4, 0.97), sway = r.range(-9, 9);
    const at = (t: number): [number, number] => [x0 + sway * Math.sin(t * 2.4) * t, t * len];
    if (thick) {
      const m = Math.max(4, Math.round(len / 5));
      for (let k = 0; k < m; k++) { const [px, py] = at(k / m); dab(ctx, px + r.range(-1.5, 1.5), py, lerp(6, 1.8, k / m), 4, 0, shade(leaves ? r.pick(leaves) : stem, r.range(0.6, 1)), 0.95); }
      continue;
    }
    ctx.strokeStyle = rgbCss(shade(stem, r.range(0.7, 1.05)));
    ctx.lineWidth = r.range(1.4, 2.8);
    ctx.beginPath();
    for (let k = 0; k <= 10; k++) { const [px, py] = at(k / 10); if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
    ctx.stroke();
    if (leaves) for (let t = 0.06; t < 1; t += r.range(0.05, 0.09)) { const [px, py] = at(t); dab(ctx, px + (r.chance(0.5) ? -4 : 4), py, r.range(3, 5), r.range(2, 3), r.range(-0.8, 0.8), shade(r.pick(leaves), r.range(0.8, 1.1)), 0.96); }
  }
}

const built = new Set<string>();
const f255 = (c: [number, number, number]): RGB => { const m = Math.max(c[0], c[1], c[2], 0.01); return [(255 * c[0]) / m, (255 * c[1]) / m, (255 * c[2]) / m]; };

/**
 * Paints the place's fittings if they are not there yet, and returns the name each of the station's goes by here.
 * A station fitting with no counterpart keeps its own name.
 */
/**
 * A kit's gates and breakable walls (gate/, breakable/, loaded under the look's id), brought down to the size sprites are
 * kept at: `<id>_gateU<n>` and `_gateL<n>` (the blades), `_gateCeil`, `_gateFloor`, `_wall<n>_<state>` and `_debris<k>`.
 * For a place's own kit and for a station look's gate kit alike.
 */
export function gateSprites(scene: Phaser.Scene, id: string) {
  const F = U / TILE;
  const cp = (key: string, file: string) => {
    if (scene.textures.exists(key)) return;
    const img = kitImage(scene, placeKey(id, file));
    const c = makeCanvas(Math.round(img.width * F), Math.round(img.height * F)), ctx = ctxOf(c);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, c.width, c.height);
    scene.textures.addCanvas(key, c);
  };
  for (const n of GATE_SIZES) {
    cp(`${id}_gateU${n}`, `gate/${n}-cells/upper-blade`);
    cp(`${id}_gateL${n}`, `gate/${n}-cells/lower-blade`);
    for (const s of WALL_STATES) cp(`${id}_wall${n}_${s}`, `breakable/${n}-cells/${s}`);
  }
  cp(`${id}_gateCeil`, 'gate/ceiling-housing');
  cp(`${id}_gateFloor`, 'gate/floor-housing');
  for (let k = 1; k <= WALL_DEBRIS; k++) cp(`${id}_debris${k}`, `breakable/debris-0${k}`);
}

export function wildSprites(scene: Phaser.Scene, look: Look): (key: string) => string {
  const id = look.id, wild = look.wild!;
  const mk = (key: string, w: number, h: number, fn: (ctx: Ctx, r: Rng) => void, seed: number) => {
    if (scene.textures.exists(key)) return;
    const c = makeCanvas(w * SC, h * SC), ctx = ctxOf(c);
    ctx.scale(SC, SC);
    fn(ctx, new Rng(seed));
    scene.textures.addCanvas(key, c);
  };
  const iron: RGB = [58, 60, 70];
  if (!built.has('n')) {
    built.add('n');
    // what any place outside the station is furnished with: timber, clay, rope, bone and loose stone
    mk('n_crate', 50, 48, (ctx, r) => {
      painted(ctx, c => roundRect(c, 3, 4, 44, 43, 3), 3, 4, 44, 43, WOOD[2], r, { strokes: 46, dir: 0.02, spread: 0.12, strokeLen: 34, strokeWid: 7, edge: 0.8, rim: 0.25 });
      ctx.strokeStyle = 'rgba(14,10,8,0.75)'; ctx.lineWidth = 3;
      ctx.strokeRect(8, 9, 34, 33);
      ctx.beginPath(); ctx.moveTo(8, 9); ctx.lineTo(42, 42); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,220,170,0.18)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(10, 10); ctx.lineTo(41, 40); ctx.stroke();
    }, 1);
    mk('n_barrel', 40, 52, (ctx, r) => {
      const path = (c: Ctx) => { c.moveTo(8, 4); c.lineTo(32, 4); c.quadraticCurveTo(40, 27, 32, 51); c.lineTo(8, 51); c.quadraticCurveTo(0, 27, 8, 4); c.closePath(); };
      painted(ctx, path, 2, 4, 36, 47, WOOD[3], r, { strokes: 40, dir: 1.55, spread: 0.12, strokeLen: 32, strokeWid: 6, edge: 0.8, rim: 0.25 });
      ctx.save(); ctx.beginPath(); path(ctx); ctx.clip();
      for (const y of [12, 40]) { ctx.fillStyle = rgbCss(shade(iron, 0.9)); ctx.fillRect(0, y, 40, 5); ctx.fillStyle = 'rgba(210,220,240,0.3)'; ctx.fillRect(4, y, 12, 1.5); }
      ctx.restore();
    }, 2);
    mk('n_urn', 32, 44, (ctx, r) => {
      const path = (c: Ctx) => { c.moveTo(11, 3); c.lineTo(21, 3); c.lineTo(20, 10); c.quadraticCurveTo(32, 20, 24, 42); c.lineTo(8, 42); c.quadraticCurveTo(0, 20, 12, 10); c.closePath(); };
      painted(ctx, path, 2, 3, 28, 40, [138, 96, 70], r, { strokes: 30, dir: 1.2, spread: 0.6, edge: 0.8, rim: 0.3 });
      ctx.strokeStyle = 'rgba(40,28,24,0.7)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(6, 22); ctx.quadraticCurveTo(16, 26, 27, 22); ctx.stroke();
    }, 3);
    // what is left of each: the same heap serves while it flies apart and after it lands
    const heap = (kind: string, col: RGB, seed: number) => {
      for (const part of ['burst', 'wreck']) mk(`n_${kind}_${part}`, 58, 24, (ctx, r) => {
        for (let i = 0; i < 8; i++) {
          const x = r.range(8, 50), y = r.range(13, 20), a = r.range(-0.7, 0.7), len = r.range(10, 22), wd = r.range(4, 7);
          ctx.save(); ctx.translate(x, y); ctx.rotate(a);
          painted(ctx, c => { c.moveTo(-len / 2, -wd / 2); c.lineTo(len / 2 - 3, -wd / 2); c.lineTo(len / 2, wd / 2); c.lineTo(-len / 2 + 2, wd / 2); c.closePath(); }, -len / 2, -wd / 2, len, wd, shade(col, r.range(0.8, 1.15)), r, { strokes: 4, dir: 0, spread: 0.2, edge: 0.8 });
          ctx.restore();
        }
      }, seed);
    };
    heap('crate', WOOD[2], 4);
    heap('barrel', WOOD[3], 5);
    heap('urn', [138, 96, 70], 6);
    mk('n_bones', 60, 26, (ctx, r) => {
      const bone: RGB = [176, 168, 148];
      for (let i = 0; i < 7; i++) {
        const x = r.range(8, 50), y = r.range(14, 22), a = r.range(-0.6, 0.6), len = r.range(10, 22);
        ctx.save(); ctx.translate(x, y); ctx.rotate(a);
        ctx.strokeStyle = '#15151a'; ctx.lineWidth = 6; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-len / 2, 0); ctx.lineTo(len / 2, 0); ctx.stroke();
        ctx.strokeStyle = rgbCss(shade(bone, r.range(0.7, 1.1))); ctx.lineWidth = 3.4; ctx.stroke();
        ctx.restore();
      }
      painted(ctx, c => { c.ellipse(22, 14, 8, 7.5, 0, 0, TAU); }, 14, 6, 16, 16, bone, r, { strokes: 8, edge: 0.8, rim: 0.3 });
      ctx.fillStyle = '#0c0c10';
      ctx.beginPath(); ctx.ellipse(19.5, 14, 2, 2.6, 0, 0, TAU); ctx.ellipse(25, 14.5, 2, 2.6, 0, 0, TAU); ctx.fill();
      ctx.fillRect(20, 19, 5, 2.5);
    }, 7);
    mk('n_rubble', 60, 22, (ctx, r) => {
      for (let i = 0; i < 8; i++) {
        const x = r.range(6, 54), rad = r.range(4, 9);
        painted(ctx, c => blobPath(c, x, 21 - rad * 0.7, rad, r, 0.3, 6, 0.75), x - rad, 21 - rad * 1.6, rad * 2, rad * 1.8, shade(r.pick(ROCK), 1.1), r, { strokes: 4, edge: 0.7, rim: 0.25 });
      }
    }, 8);
    mk('n_rope', 16, 48, ctx => {
      ctx.strokeStyle = 'rgba(8,7,6,0.9)'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(8, 48); ctx.stroke();
      ctx.strokeStyle = 'rgb(142,124,86)'; ctx.lineWidth = 3.6; ctx.stroke();
      ctx.strokeStyle = 'rgba(60,48,30,0.8)'; ctx.lineWidth = 1;
      for (let y = 2; y < 48; y += 4) { ctx.beginPath(); ctx.moveTo(6, y + 2); ctx.lineTo(10, y); ctx.stroke(); }
    }, 9);
  }
  const kit = wild.kit;
  if (kit && !built.has(id)) {
    built.add(id);
    // the art kit's fittings, brought down from 128 px a cell to the size sprites are kept at. They stand on the same
    // points the painted ones do: wall lights on their middle, what hangs on its top edge, the rest on its bottom edge.
    const F = U / TILE;
    const cp = (key: string, file: string) => {
      if (scene.textures.exists(key)) return;
      const img = kitImage(scene, placeKey(id, file));
      const c = makeCanvas(Math.round(img.width * F), Math.round(img.height * F)), ctx = ctxOf(c);
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, c.width, c.height);
      scene.textures.addCanvas(key, c);
    };
    cp(`${id}_lamp0`, 'lights/' + kit.lights[0]);
    cp(`${id}_lamp1`, 'lights/' + kit.lights[1]);
    cp(`${id}_lantern`, 'lights/' + kit.lights[2]);
    cp(`${id}_glow`, 'lights/' + kit.lights[3]);
    cp(`${id}_chain`, 'lights/cord-segment');
    cp(`${id}_spikes`, 'traversal/spikes');
    for (let v = 0; v < 3; v++) cp(`${id}_hang${v}`, `hanging-growth/strip-${v + 1}`);
    for (const [mine, theirs] of [['crate', 'crate'], ['barrel', 'barrel'], ['urn', 'pot']]) {
      cp(`${id}_${mine}`, 'breakables/' + theirs);
      cp(`${id}_${mine}_burst`, `breakables/${theirs}-burst`);
      cp(`${id}_${mine}_wreck`, `breakables/${theirs}-burst`);
    }
    cp(`${id}_bones`, 'breakables/bones');
    cp(`${id}_rubble`, 'breakables/loose-stones');
    if (kit.door) bakeDoor(scene, look);
    // the gate's two blades and its housings, the breakable wall in each of its states, and the pieces it breaks into
    if (kit.walls) gateSprites(scene, id);
  }
  if (!built.has(id)) {
    built.add(id);
    const lit = [f255(look.strip), f255(look.caged)];
    const G = wild.growth.map(hexToRgb), WD = wild.wood.map(hexToRgb), RK = wild.rock.map(hexToRgb);
    // a wall light (its light is at the middle of the picture) in each of the place's two colours, and one to hang
    for (const v of [0, 1]) mk(`${id}_lamp${v}`, 40, 64, (ctx, r) => {
      const col = lit[v];
      if (id === 'hollow') {
        painted(ctx, c => blobPath(c, 20, 46, 12, r, 0.25, 8, 0.7), 8, 36, 24, 20, shade(RK[1], 0.8), r, { strokes: 8, edge: 0.8 });
        for (const [a, len, wd] of [[-0.7, 20, 4], [0.62, 22, 4.4], [-0.24, 30, 5.2], [0.2, 26, 4.6]]) prism(ctx, 20 + a * 8, 44, a, len, wd, col);
      } else if (id === 'fen') {
        ctx.fillStyle = INK; ctx.fillRect(16, 6, 8, 5);
        jar(ctx, 20, 9, col);
      } else {
        // a brand in an iron cup on a stake driven into the wall
        painted(ctx, c => { c.moveTo(17, 62); c.lineTo(23, 62); c.lineTo(22, 38); c.lineTo(18, 38); c.closePath(); }, 16, 36, 8, 26, WD[1], r, { strokes: 8, dir: 1.5, edge: 0.7 });
        painted(ctx, c => { c.moveTo(8, 32); c.lineTo(32, 32); c.lineTo(27, 44); c.lineTo(13, 44); c.closePath(); }, 8, 32, 24, 12, iron, r, { strokes: 12, edge: 0.8, rim: 0.4 });
        flame(ctx, 20, 26, v ? 1.05 : 0.9, col);
      }
    }, 20 + v);
    mk(`${id}_lantern`, 30, 40, (ctx, r) => {
      const col = lit[1];
      if (id === 'hollow') {
        ctx.strokeStyle = 'rgb(120,104,74)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(15, 8); ctx.stroke();
        prism(ctx, 15, 6, Math.PI, 30, 5.4, col);
      } else if (id === 'fen') jar(ctx, 15, 0, col);
      else {
        painted(ctx, c => { c.moveTo(8, 8); c.lineTo(22, 8); c.lineTo(26, 32); c.lineTo(15, 38); c.lineTo(4, 32); c.closePath(); }, 4, 8, 22, 30, iron, r, { strokes: 10, edge: 0.8 });
        ctx.fillStyle = rgbCss(col, 0.95); ctx.beginPath(); ctx.ellipse(15, 22, 6, 9, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(255,245,210,0.95)'; ctx.beginPath(); ctx.ellipse(15, 23, 3, 5, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#14151b'; ctx.lineWidth = 2;
        for (const x of [10, 15, 20]) { ctx.beginPath(); ctx.moveTo(x, 9); ctx.lineTo(x + (x - 15) * 0.4, 33); ctx.stroke(); }
        ctx.fillStyle = '#14151b'; ctx.fillRect(11, 2, 8, 7);
      }
    }, 22);
    // what hangs down a tall back wall where the station hangs its fittings
    for (let v = 0; v < 3; v++) mk(`${id}_hang${v}`, 60, 150, (ctx, r) => {
      if (id === 'hollow') strands(ctx, r, 60, 150 * (0.6 + v * 0.2), 5 + v, [150, 140, 128], null, false);
      else if (id === 'fen') strands(ctx, r, 60, 150 * (0.7 + v * 0.15), 7 + v, G[0], G.slice(0, 3), true);
      else strands(ctx, r, 60, 150 * (0.6 + v * 0.2), 4 + v, shade(G[0], 0.8), G.slice(1, 4), false);
    }, 30 + v);
    // a small light on the floor
    mk(`${id}_glow`, 44, 36, (ctx, r) => {
      if (id === 'heath') {
        for (const a of [-0.5, 0.45, 0.05]) {
          ctx.save(); ctx.translate(22, 31); ctx.rotate(a);
          painted(ctx, c => roundRect(c, -15, -4, 30, 8, 3), -15, -4, 30, 8, WD[1], r, { strokes: 6, dir: 0, spread: 0.2, edge: 0.85 });
          ctx.restore();
        }
        flame(ctx, 22, 22, 0.95, lit[0]);
      } else {
        if (id === 'fen') painted(ctx, c => { c.moveTo(8, 36); c.lineTo(11, 22); c.lineTo(31, 21); c.lineTo(36, 36); c.closePath(); }, 8, 21, 28, 15, WD[1], r, { strokes: 10, dir: 1.5, edge: 0.85 });
        shrooms(ctx, r, lit[0], id === 'fen' ? [[14, 20], [24, 27], [31, 18]] : [[10, 14], [21, 24], [33, 11]], id === 'fen' ? 24 : 35);
      }
    }, 40);
    mk(`${id}_spikes`, 48, 30, (ctx, r) => {
      for (let i = 0; i < 4; i++) {
        const x = 6 + i * 12 + r.range(-1.5, 1.5), h = r.range(20, 27), tip = x + (id === 'fen' ? r.range(-5, 5) : r.range(-1, 1));
        const col: RGB = id === 'heath' ? WD[2] : id === 'fen' ? [52, 62, 36] : shade(RK[3], 1.1);
        painted(ctx, c => { c.moveTo(x - 5.5, 30); c.quadraticCurveTo(x - 2, 30 - h * 0.5, tip, 30 - h); c.quadraticCurveTo(x + 3, 30 - h * 0.5, x + 5.5, 30); c.closePath(); }, x - 6, 30 - h, 12, h, col, r, { strokes: 4, dir: 1.3, edge: 0.85, rim: 0.5 });
        // a pale point, and old blood on it
        ctx.fillStyle = id === 'heath' ? 'rgba(232,210,170,0.9)' : 'rgba(220,226,236,0.7)';
        ctx.beginPath(); ctx.moveTo(tip - 1.8, 30 - h + 8); ctx.lineTo(tip, 30 - h); ctx.lineTo(tip + 1.8, 30 - h + 8); ctx.fill();
        ctx.fillStyle = 'rgba(120,12,18,0.5)';
        ctx.beginPath(); ctx.moveTo(tip - 1.3, 30 - h + 6); ctx.lineTo(tip, 30 - h); ctx.lineTo(tip + 1.3, 30 - h + 6); ctx.fill();
      }
    }, 41);
  }
  const NAMES: Record<string, string> = {
    p_lamp0: `${id}_lamp0`, p_lamp1: `${id}_lamp1`, p_lantern: `${id}_lantern`, p_candles: `${id}_glow`, p_spikes: `${id}_spikes`,
    p_banner0: `${id}_hang0`, p_banner1: `${id}_hang1`, p_banner2: `${id}_hang2`, p_chain: kit ? `${id}_chain` : 'n_rope',
  };
  // a fitting of the place's own goes before the one every place shares
  return key => {
    if (NAMES[key]) return NAMES[key];
    const name = key.slice(2);
    return scene.textures.exists(`${id}_${name}`) ? `${id}_${name}` : scene.textures.exists('n_' + name) ? 'n_' + name : key;
  };
}

/**
 * A door of a place's own (doors/ in its kit, loaded under the look's id: the open frame, the two leaves and the
 * doorway's mask, each the frame's size): `<id>_door0` (shut) to `<id>_door6` (open), its leaves sliding apart behind
 * the frame, and `<id>_doorlit`, the way on seen through it. For a place's kit and a station look's own pieces alike.
 */
export function bakeDoor(scene: Phaser.Scene, look: Look) {
  const id = look.id, F = U / TILE;

  const frame = kitImage(scene, placeKey(id, 'doors/door-open')), leaves = [kitImage(scene, placeKey(id, 'doors/leaf-left')), kitImage(scene, placeKey(id, 'doors/leaf-right'))];
  const mask = maskCut(scene, placeKey(id, 'doors/opening-mask')), W = frame.width, H = frame.height;
  const work = makeCanvas(W, H), wc = ctxOf(work), slide = W * 0.34;
  for (let k = 0; k < DOOR_FRAMES; k++) {
    const key = `${id}_door${k}`;
    if (scene.textures.exists(key)) continue;
    const u = k / (DOOR_FRAMES - 1), e = u * u * (3 - 2 * u);
    wc.clearRect(0, 0, W, H);
    wc.globalCompositeOperation = 'source-over';
    wc.drawImage(leaves[0], -e * slide, 0);
    wc.drawImage(leaves[1], e * slide, 0);
    wc.globalCompositeOperation = 'destination-in';
    wc.drawImage(mask, 0, 0);
    wc.globalCompositeOperation = 'source-over';
    wc.drawImage(frame, 0, 0);
    const c = makeCanvas(Math.round(W * F), Math.round(H * F)), ctx = ctxOf(c);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(work, 0, 0, c.width, c.height);
    scene.textures.addCanvas(key, c);
  }
  // what shows through the open doorway instead of the wall: the way on, hazed, lit by the place's own far light,
  // dim at the top and brightening to a glow low in the middle where the light comes from
  if (!scene.textures.exists(`${id}_doorlit`)) {
    const fl = look.farLight, m = Math.max(fl[0], fl[1], fl[2], 0.01);
    const c = (s: number, a: number) => `rgba(${[0, 1, 2].map(i => Math.round(255 * Math.min(1, fl[i] / m) * s)).join(',')},${a})`;
    wc.clearRect(0, 0, W, H);
    wc.globalCompositeOperation = 'source-over';
    const g = wc.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, c(0.2, 1)); g.addColorStop(0.5, c(0.45, 1)); g.addColorStop(1, c(0.9, 1));
    wc.fillStyle = g;
    wc.fillRect(0, 0, W, H);
    const r = new Rng(id.length * 77 + 5);
    for (let i = 0; i < 28; i++) {
      const x = r.range(0, W), y = r.range(H * 0.1, H), rr = r.range(W * 0.12, W * 0.34);
      const rg = wc.createRadialGradient(x, y, 0, x, y, rr);
      rg.addColorStop(0, `rgba(255,255,255,${r.range(0.06, 0.18)})`);
      rg.addColorStop(1, 'rgba(255,255,255,0)');
      wc.fillStyle = rg;
      wc.fillRect(x - rr, y - rr, rr * 2, rr * 2);
    }
    const core = wc.createRadialGradient(W / 2, H * 0.8, 0, W / 2, H * 0.8, W * 0.6);
    core.addColorStop(0, 'rgba(255,255,255,0.4)'); core.addColorStop(0.35, c(1, 0.6)); core.addColorStop(1, c(1, 0));
    wc.fillStyle = core;
    wc.fillRect(0, 0, W, H);
    wc.globalCompositeOperation = 'destination-in';
    wc.drawImage(mask, 0, 0);
    wc.globalCompositeOperation = 'source-over';
    const out = makeCanvas(Math.round(W * F), Math.round(H * F)), oc = ctxOf(out);
    oc.imageSmoothingQuality = 'high';
    oc.drawImage(work, 0, 0, out.width, out.height);
    scene.textures.addCanvas(`${id}_doorlit`, out);
  }
}
