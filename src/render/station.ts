// Backgrounds and dressing for the Pressure Transfer tileset, painted in code in the kit's own manner:
// dark ink outlines, flat oxidised greens and teals, rust that runs downward, bolts at the corners,
// cyan strip lights and the odd amber lamp. Everything here is drawn once at start-up.
//
// Wall skins are seamless sheets (SHEET_W x SHEET_H cells at U pixels per cell) used as fill patterns behind the play space.

import { Rng, RGB, TAU, hexToRgb, rgbCss, shade } from '../core/util';
import { Ctx, TexMap, ctxOf, makeCanvas, roundRect } from './paint';

/** Art pixels per cell in the baked sheets and in chunk drawing (the screen shows about 70 px per cell at 1080p). */
export const U = 72;
export const SHEET_W = 16;
export const SHEET_H = 10;

const INK = '#070d10';
let INKW = 2;
const h = hexToRgb;
const TEAL = [h('#132927'), h('#16302d'), h('#1a3633'), h('#122523'), h('#1d3b37')];
const GREEN = [h('#3a5642'), h('#3e5d47'), h('#44634b'), h('#4b6b50'), h('#36503d')];
const SHAFT = [h('#1c3732'), h('#1e3d36'), h('#23423c'), h('#193430')];
const DEEP = [h('#0b1617'), h('#0e1b1b'), h('#102121'), h('#142726')];
const STEEL = h('#1a282a');
const TRIM = h('#8d927c');
const CREAM = h('#ede8c4');
const RUST = [h('#8a4f2e'), h('#7a4429'), h('#9a5a32'), h('#6b3a26')];
const OCHRE = h('#b08a3c');
export const CYAN = '#8ff5dc';
export const AMBER = '#ffb65a';

// ---- strokes --------------------------------------------------------------------------------------------------------

function ink(ctx: Ctx, w = INKW) {
  ctx.strokeStyle = INK;
  ctx.lineWidth = w;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();
}
function poly(ctx: Ctx, pts: number[][]) {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
  ctx.closePath();
}
function bolt(ctx: Ctx, x: number, y: number, s = 2.4) {
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(x, y, s, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(190,215,195,0.5)';
  ctx.beginPath();
  ctx.arc(x - s * 0.25, y - s * 0.3, s * 0.42, 0, TAU);
  ctx.fill();
}

/** Rust that starts at a point and runs down the plate. */
function rust(ctx: Ctx, x: number, y: number, size: number, r: Rng) {
  const col = r.pick(RUST);
  ctx.fillStyle = rgbCss(col, r.range(0.35, 0.7));
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(x + r.range(-size, size) * 0.6, y + r.range(-size, size) * 0.4, r.range(0.3, 0.8) * size, r.range(0.25, 0.6) * size, r.range(0, 3), 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = rgbCss(col, r.range(0.25, 0.45));
  for (let i = 0; i < 2; i++) {
    const w = r.range(1.2, 3.2), len = size * r.range(1.5, 5);
    ctx.beginPath();
    ctx.moveTo(x + r.range(-size, size) * 0.5, y);
    ctx.lineTo(x + r.range(-size, size) * 0.5 + w, y);
    ctx.lineTo(x + r.range(-1, 1) + w * 0.5, y + len);
    ctx.closePath();
    ctx.fill();
  }
}

interface PlateOpts { rust?: number; bolts?: boolean; cut?: number; bevel?: number }
/** One riveted plate: flat fill, a little light from above, speckle, rust, bevel lines and an ink outline. */
function plate(ctx: Ctx, x: number, y: number, w: number, hh: number, base: RGB, r: Rng, o: PlateOpts = {}) {
  const j = () => r.range(-0.7, 0.7);
  const c = o.cut ?? 0;
  const pts = c
    ? [[x + j(), y + j()], [x + w - c + j(), y + j()], [x + w + j(), y + c + j()], [x + w + j(), y + hh + j()], [x + c + j(), y + hh + j()], [x + j(), y + hh - c + j()]]
    : [[x + j(), y + j()], [x + w + j(), y + j()], [x + w + j(), y + hh + j()], [x + j(), y + hh + j()]];
  ctx.save();
  poly(ctx, pts);
  ctx.fillStyle = rgbCss(base);
  ctx.fill();
  ctx.clip();
  const g = ctx.createLinearGradient(0, y, 0, y + hh);
  g.addColorStop(0, 'rgba(190,230,210,0.10)');
  g.addColorStop(0.5, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(2,8,10,0.26)');
  ctx.fillStyle = g;
  ctx.fillRect(x - 2, y - 2, w + 4, hh + 4);
  const n = Math.round((w * hh) / 300);
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = r.chance(0.5) ? 'rgba(210,235,215,0.06)' : 'rgba(3,10,10,0.13)';
    ctx.fillRect(x + r.next() * w, y + r.next() * hh, r.range(1, 3.4), r.range(1, 2.4));
  }
  if (o.rust) {
    const k = Math.round(o.rust * (w * hh) / 5200 + r.next());
    for (let i = 0; i < k; i++) {
      const edge = r.chance(0.6);
      rust(ctx, x + (edge ? r.pick([6, w - 6]) + r.range(-3, 3) : r.next() * w), y + (edge ? r.next() * hh : r.pick([5, hh * 0.5]) + r.range(-3, 6)), r.range(3, 8), r);
    }
  }
  const b = o.bevel ?? 1;
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = `rgba(200,235,215,${0.15 * b})`;
  ctx.beginPath();
  ctx.moveTo(x + 2.5, y + hh - 3);
  ctx.lineTo(x + 2.5, y + 2.5);
  ctx.lineTo(x + w - 3 - c, y + 2.5);
  ctx.stroke();
  ctx.strokeStyle = `rgba(2,8,10,${0.34 * b})`;
  ctx.beginPath();
  ctx.moveTo(x + w - 2.5, y + 3 + c);
  ctx.lineTo(x + w - 2.5, y + hh - 2.5);
  ctx.lineTo(x + 3 + c, y + hh - 2.5);
  ctx.stroke();
  ctx.restore();
  poly(ctx, pts);
  ink(ctx);
  if (o.bolts) {
    const m = 7;
    for (const [bx, by] of [[x + m, y + m], [x + w - m - c, y + m], [x + w - m, y + hh - m], [x + m + c, y + hh - m]]) bolt(ctx, bx, by);
  }
}

/** A pipe along a polyline, with a highlight above, a shadow beneath and clamps along the way. */
function pipe(ctx: Ctx, pts: number[][], rad: number, base: RGB, clampEvery = 80) {
  const trace = () => {
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
  };
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'round';
  trace();
  ctx.strokeStyle = INK;
  ctx.lineWidth = rad * 2 + INKW * 1.7;
  ctx.stroke();
  trace();
  ctx.strokeStyle = rgbCss(base);
  ctx.lineWidth = rad * 2;
  ctx.stroke();
  ctx.save();
  ctx.translate(-rad * 0.34, -rad * 0.34);
  trace();
  ctx.strokeStyle = rgbCss(shade(base, 1.6), 0.5);
  ctx.lineWidth = rad * 0.42;
  ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.translate(rad * 0.4, rad * 0.4);
  trace();
  ctx.strokeStyle = 'rgba(2,8,10,0.4)';
  ctx.lineWidth = rad * 0.5;
  ctx.stroke();
  ctx.restore();
  if (!clampEvery) return;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
    const len = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / len, ny = (bx - ax) / len;
    for (let d = clampEvery * 0.5; d < len - 6; d += clampEvery) {
      const cx = ax + ((bx - ax) * d) / len, cy = ay + ((by - ay) * d) / len;
      ctx.beginPath();
      ctx.moveTo(cx + nx * (rad + 2.5), cy + ny * (rad + 2.5));
      ctx.lineTo(cx - nx * (rad + 2.5), cy - ny * (rad + 2.5));
      ctx.strokeStyle = INK;
      ctx.lineWidth = 7;
      ctx.stroke();
      ctx.strokeStyle = rgbCss(shade(base, 0.8));
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.moveTo(cx + nx * (rad + 1.2), cy + ny * (rad + 1.2));
      ctx.lineTo(cx - nx * (rad + 1.2), cy - ny * (rad + 1.2));
      ctx.stroke();
    }
  }
}

function cable(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, sag: number, w = 3, col = '#111c1f') {
  for (const [c, lw] of [[INK, w + INKW * 1.2], [col, w]] as [string, number][]) {
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + sag, x1, y1);
    ctx.strokeStyle = c;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}

/** A lit strip: the kit's cyan service lights and amber lamps. */
function strip(ctx: Ctx, x: number, y: number, w: number, hh: number, col: string, glow = 12) {
  ctx.save();
  ctx.shadowColor = col;
  ctx.shadowBlur = glow;
  ctx.fillStyle = col;
  ctx.beginPath();
  roundRect(ctx, x, y, w, hh, Math.min(w, hh) / 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  roundRect(ctx, x + w * 0.12, y + hh * 0.22, w * 0.76, hh * 0.4, hh * 0.2);
  ctx.fill();
}

/** A structural member: a dark steel bar with a lit edge, an ink outline and bolts along it. */
function beam(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, w: number, base: RGB = STEEL, bolts = true) {
  const len = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0);
  ctx.save();
  ctx.translate(x0, y0);
  ctx.rotate(a);
  ctx.fillStyle = rgbCss(base);
  ctx.fillRect(0, -w / 2, len, w);
  ctx.fillStyle = rgbCss(shade(base, 1.7), 0.55);
  ctx.fillRect(0, -w / 2 + 1.2, len, Math.max(1.5, w * 0.14));
  ctx.fillStyle = 'rgba(2,8,10,0.45)';
  ctx.fillRect(0, w / 2 - w * 0.26, len, w * 0.26);
  ctx.beginPath();
  ctx.rect(0, -w / 2, len, w);
  ink(ctx);
  if (bolts) for (let d = 14; d < len - 8; d += 42) bolt(ctx, d, 0, Math.min(2.4, w * 0.16));
  ctx.restore();
}

function vent(ctx: Ctx, x: number, y: number, w: number, hh: number, r: Rng) {
  plate(ctx, x, y, w, hh, shade(STEEL, 1.15), r, { bolts: true, bevel: 0.7 });
  const n = Math.max(3, Math.round(hh / 9) - 1);
  for (let i = 0; i < n; i++) {
    const yy = y + 8 + (i * (hh - 16)) / (n - 1);
    ctx.fillStyle = '#04090b';
    ctx.fillRect(x + 12, yy - 2, w - 24, 4);
    ctx.fillStyle = 'rgba(160,200,185,0.2)';
    ctx.fillRect(x + 12, yy + 2, w - 24, 1.2);
  }
}

function junctionBox(ctx: Ctx, x: number, y: number, w: number, hh: number, r: Rng, led: string | null) {
  plate(ctx, x, y, w, hh, h('#3b4a47'), r, { bolts: true, rust: 0.4 });
  ctx.fillStyle = 'rgba(2,8,10,0.5)';
  ctx.fillRect(x + w * 0.2, y + hh * 0.62, w * 0.6, 3);
  if (led) strip(ctx, x + w * 0.56, y + hh * 0.26, w * 0.26, 4, led, 7);
}

/** Diagonal hazard stripes, as on the kit's hatch doors. */
function hazard(ctx: Ctx, x: number, y: number, w: number, hh: number, col: RGB, alpha: number) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, hh);
  ctx.clip();
  ctx.fillStyle = rgbCss(col, alpha);
  for (let sx = x - hh; sx < x + w; sx += hh * 0.9) {
    ctx.beginPath();
    ctx.moveTo(sx, y + hh);
    ctx.lineTo(sx + hh * 0.45, y + hh);
    ctx.lineTo(sx + hh * 1.2, y);
    ctx.lineTo(sx + hh * 0.75, y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function grain(ctx: Ctx, W: number, H: number, r: Rng, n: number) {
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = r.chance(0.5) ? 'rgba(220,240,225,0.035)' : 'rgba(0,6,8,0.07)';
    ctx.fillRect(r.next() * W, r.next() * H, r.range(1, 2.6), r.range(1, 2.2));
  }
}

/** Splits `total` into random pieces between a and b that add up exactly, so plate rows tile. */
function split(total: number, a: number, b: number, r: Rng): number[] {
  const out: number[] = [];
  let left = total;
  while (left > b + a) {
    const v = Math.round(r.range(a, b) * 2) / 2;
    out.push(v);
    left -= v;
  }
  if (left > b) { out.push(left / 2, left / 2); } else out.push(left);
  return out;
}

// ---- wall skins -------------------------------------------------------------------------------------------------------

export type SkinName = 'hull' | 'green' | 'brace' | 'deep' | 'service' | 'truss';
/** The order the level's `skin` codes follow (code = index + 1). `service` is the Relay Zero wall base, loaded from disk. */
export const SKINS: SkinName[] = ['hull', 'green', 'brace', 'deep', 'service', 'truss'];

function sheet(): [HTMLCanvasElement, Ctx, number, number] {
  const W = SHEET_W * U, H = SHEET_H * U, c = makeCanvas(W, H);
  return [c, ctxOf(c), W, H];
}

/** Plain station wall: big dark teal plates between ribs and girders, with a pipe run and a few fittings. */
function hullSheet(seed: number): HTMLCanvasElement {
  const [c, ctx, W, H] = sheet(), r = new Rng(seed);
  const bayW = 8 * U, bayH = 5 * U;
  for (let by = 0; by < 2; by++) {
    let y = by * bayH;
    for (const rh of [2.5, 2.5]) {
      let x = 0;
      for (const cw of split(SHEET_W, 2, 4, r)) {
        plate(ctx, x, y, cw * U, rh * U, shade(r.pick(TEAL), r.range(0.92, 1.08)), r, { rust: 0.35, bolts: r.chance(0.5), cut: r.chance(0.18) ? 14 : 0 });
        x += cw * U;
      }
      y += rh * U;
    }
  }
  // fittings, kept clear of the ribs and girders
  for (let by = 0; by < 2; by++) {
    for (let bx = 0; bx < 2; bx++) {
      const x0 = bx * bayW + 0.6 * U, y0 = by * bayH + 0.5 * U, w = bayW - 1.2 * U, hh = bayH - 1.0 * U;
      const kind = r.int(0, 4);
      if (kind === 0) vent(ctx, x0 + r.range(0.5, 3) * U, y0 + r.range(1.2, 2.2) * U, 1.5 * U, 0.9 * U, r);
      else if (kind === 1) {
        const jx = x0 + r.range(1, 4.5) * U, jy = y0 + r.range(1.4, 2.4) * U;
        pipe(ctx, [[jx + 14, jy], [jx + 14, y0 - 0.5 * U + 0.9 * U]], 3.2, h('#22302f'), 60);
        junctionBox(ctx, jx, jy, 34, 40, r, r.chance(0.6) ? CYAN : AMBER);
      } else if (kind === 2) {
        const px = x0 + r.range(0.6, 3.5) * U, py = y0 + r.range(1.6, 2.6) * U;
        plate(ctx, px, py, 2.2 * U, 0.55 * U, h('#2a3a37'), r, { bolts: true });
        hazard(ctx, px + 6, py + 6, 2.2 * U - 12, 0.55 * U - 12, RUST[2], 0.6);
      } else if (kind === 3) strip(ctx, x0 + r.range(1, 5) * U, y0 + r.range(1.5, 3) * U, 0.5 * U, 5, CYAN, 9);
      if (r.chance(0.5)) cable(ctx, x0 + r.range(0, 1.5) * U, by * bayH + 0.2 * U, x0 + w - r.range(0, 2) * U, by * bayH + 0.2 * U, r.range(0.7, 1.6) * U);
      void hh;
    }
    // a pipe pair the whole way along, under the girder
    const py = by * bayH + 0.62 * U;
    pipe(ctx, [[-10, py], [W + 10, py]], 6, h('#1f2e2d'), 96);
    pipe(ctx, [[-10, py + 17], [W + 10, py + 17]], 3.5, h('#2b3a35'), 0);
  }
  for (const gy of [0, bayH, H]) beam(ctx, -4, gy, W + 4, gy, 0.3 * U);
  for (const gx of [0, bayW, W]) beam(ctx, gx, -4, gx, H + 4, 0.34 * U);
  grain(ctx, W, H, r, 2600);
  return c;
}

/** Oxidised green panelling, patched and rust-streaked, with conduit and a pipe that turns down into junction boxes. */
function greenSheet(seed: number): HTMLCanvasElement {
  const [c, ctx, W, H] = sheet(), r = new Rng(seed);
  let y = 0;
  for (const rh of [2, 3, 2, 3]) {
    let x = 0;
    for (const cw of split(SHEET_W, 1.5, 3.5, r)) {
      const base = shade(r.pick(GREEN), r.range(0.8, 0.95));
      plate(ctx, x, y, cw * U, rh * U, base, r, { rust: 1.5, bolts: true, cut: r.chance(0.2) ? 16 : 0 });
      if (cw >= 2 && r.chance(0.4)) {
        // a patch plate welded on
        const pw = r.range(0.8, cw - 0.8) * U, ph = r.range(0.7, rh - 0.8) * U;
        plate(ctx, x + (cw * U - pw) * r.range(0.2, 0.8), y + (rh * U - ph) * r.range(0.3, 0.7), pw, ph, shade(base, r.range(0.9, 1.12)), r, { rust: 2, bolts: true, cut: 10 });
      }
      x += cw * U;
    }
    y += rh * U;
  }
  // conduit: two thin risers the full height, a main along the wall, and drops into boxes
  for (const cx of [5.3 * U, 12.6 * U]) {
    pipe(ctx, [[cx, -10], [cx, H + 10]], 3.4, h('#27332f'), 110);
    pipe(ctx, [[cx + 13, -10], [cx + 13, H + 10]], 3.4, h('#2d3a34'), 0);
  }
  const my = 2 * U - 20;
  pipe(ctx, [[-10, my], [W + 10, my]], 5, h('#2c3d36'), 120);
  for (const dx of [2.2 * U, 8.9 * U, 14.6 * U]) {
    pipe(ctx, [[dx, my], [dx, my + 1.1 * U]], 4, h('#2c3d36'), 0);
    junctionBox(ctx, dx - 20, my + 1.1 * U, 40, 44, r, r.chance(0.5) ? AMBER : null);
  }
  pipe(ctx, [[-10, 7 * U + 26], [W + 10, 7 * U + 26]], 3.2, h('#27332f'), 90);
  beam(ctx, 0, -4, 0, H + 4, 0.3 * U, h('#24332e'));
  beam(ctx, W, -4, W, H + 4, 0.3 * U, h('#24332e'));
  grain(ctx, W, H, r, 2600);
  // sits behind the action: a shade darker than the kit's own door bay
  ctx.fillStyle = 'rgba(6,14,14,0.2)';
  ctx.fillRect(0, 0, W, H);
  return c;
}

/** Shaft plating: teal bays between ribs, cross-braced, with cable swags under the girders. */
function braceSheet(seed: number): HTMLCanvasElement {
  const [c, ctx, W, H] = sheet(), r = new Rng(seed);
  const bw = 4 * U, bh = 5 * U;
  for (let by = 0; by < 2; by++) {
    for (let bx = 0; bx < 4; bx++) {
      const x = bx * bw, y = by * bh;
      plate(ctx, x, y, bw, bh * 0.5, shade(r.pick(SHAFT), r.range(0.9, 1.05)), r, { rust: 0.5 });
      plate(ctx, x, y + bh * 0.5, bw, bh * 0.5, shade(r.pick(SHAFT), r.range(0.86, 1.0)), r, { rust: 0.6 });
      const col = shade(SHAFT[2], 1.08);
      const style = (bx + by * 2 + (seed & 3)) % 4;
      if (style !== 3) beam(ctx, x, y + (style === 1 ? 0 : bh), x + bw, y + (style === 1 ? bh : 0), 0.26 * U, col, false);
      if (style === 2) beam(ctx, x, y, x + bw, y + bh, 0.26 * U, col, false);
      if (style === 3) {
        vent(ctx, x + bw * 0.28, y + bh * 0.62, bw * 0.44, 0.8 * U, r);
        strip(ctx, x + bw * 0.42, y + bh * 0.62 + 0.8 * U + 12, bw * 0.16, 4, CYAN, 8);
      }
    }
    for (let k = 0; k < 3; k++) {
      const a = r.range(0.5, 12) * U;
      cable(ctx, a, by * bh + 0.15 * U, a + r.range(1.5, 3.4) * U, by * bh + 0.15 * U, r.range(0.6, 1.8) * U, r.range(2.5, 4));
    }
  }
  for (const gy of [0, bh, H]) beam(ctx, -4, gy, W + 4, gy, 0.36 * U, h('#162b29'));
  for (let gx = 0; gx <= W; gx += bw) beam(ctx, gx, -4, gx, H + 4, 0.32 * U, h('#162b29'));
  grain(ctx, W, H, r, 2600);
  return c;
}

/** Machinery in deep shadow: rows of tanks behind a catwalk rail, with a few indicator lights. */
function deepSheet(seed: number): HTMLCanvasElement {
  const [c, ctx, W, H] = sheet(), r = new Rng(seed);
  ctx.fillStyle = rgbCss(DEEP[0]);
  ctx.fillRect(0, 0, W, H);
  // far framing
  for (let x = 2 * U; x < W; x += 4 * U) {
    ctx.fillStyle = rgbCss(DEEP[1]);
    ctx.fillRect(x - 10, 0, 20, H);
    ctx.fillStyle = 'rgba(2,6,8,0.5)';
    ctx.fillRect(x + 6, 0, 4, H);
  }
  const tank = (x: number, cy: number, len: number, rad: number) => {
    ctx.save();
    ctx.beginPath();
    roundRect(ctx, x, cy - rad, len, rad * 2, rad * 0.42);
    ctx.fillStyle = rgbCss(DEEP[2]);
    ctx.fill();
    ctx.clip();
    const g = ctx.createLinearGradient(0, cy - rad, 0, cy + rad);
    g.addColorStop(0, 'rgba(2,8,9,0.35)');
    g.addColorStop(0.28, 'rgba(70,130,125,0.28)');
    g.addColorStop(0.5, 'rgba(20,50,50,0.05)');
    g.addColorStop(1, 'rgba(1,5,6,0.75)');
    ctx.fillStyle = g;
    ctx.fillRect(x, cy - rad, len, rad * 2);
    // bands and a ribbed section
    ctx.strokeStyle = 'rgba(3,9,10,0.8)';
    ctx.lineWidth = 2;
    for (const t of [0.14, 0.2, 0.86]) { ctx.beginPath(); ctx.moveTo(x + len * t, cy - rad); ctx.lineTo(x + len * t, cy + rad); ctx.stroke(); }
    for (let rx = x + len * 0.56; rx < x + len * 0.78; rx += 7) {
      ctx.fillStyle = 'rgba(2,7,8,0.55)';
      ctx.fillRect(rx, cy - rad * 0.86, 3, rad * 1.72);
    }
    ctx.restore();
    ctx.beginPath();
    roundRect(ctx, x, cy - rad, len, rad * 2, rad * 0.42);
    ink(ctx, 2.4);
    strip(ctx, x + len * 0.3, cy - rad * 0.2, 26, 3.5, CYAN, 8);
    strip(ctx, x + len * 0.3 + 6, cy - rad * 0.2 + 10, 20, 3, CYAN, 6);
  };
  for (let row = 0; row < 2; row++) {
    const cy = row * 5 * U + 2.35 * U, off = row ? 1.2 * U : 0;
    tank(0.7 * U + off, cy, 5.6 * U, 1.45 * U);
    tank(8.4 * U + off, cy, 5.4 * U, 1.45 * U);
    // cradle legs
    for (const lx of [1.6, 5, 9.3, 12.8]) {
      ctx.fillStyle = rgbCss(DEEP[1]);
      ctx.fillRect(lx * U + off, cy + 1.3 * U, 16, 1.3 * U);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(lx * U + off, cy + 1.3 * U, 16, 1.3 * U);
    }
    // catwalk and rail in front of the row
    const fy = row * 5 * U + 4.55 * U;
    ctx.fillStyle = rgbCss(DEEP[3]);
    ctx.fillRect(0, fy, W, 9);
    ctx.fillStyle = 'rgba(120,180,170,0.18)';
    ctx.fillRect(0, fy, W, 1.6);
    ctx.strokeStyle = rgbCss(shade(DEEP[3], 1.5));
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, fy - 0.62 * U); ctx.lineTo(W, fy - 0.62 * U);
    ctx.moveTo(0, fy - 0.31 * U); ctx.lineTo(W, fy - 0.31 * U);
    for (let px = 0.5 * U; px < W; px += U) { ctx.moveTo(px, fy - 0.62 * U); ctx.lineTo(px, fy); }
    ctx.stroke();
    for (let k = 0; k < 2; k++) {
      const a = r.range(0.5, 11) * U;
      cable(ctx, a, row * 5 * U + 4, a + r.range(2, 4.5) * U, row * 5 * U + 4, r.range(0.5, 1.2) * U, 2.6, '#091314');
    }
  }
  beam(ctx, 0, -4, 0, H + 4, 0.4 * U, DEEP[1]);
  beam(ctx, W, -4, W, H + 4, 0.4 * U, DEEP[1]);
  for (const gy of [0, 5 * U, H]) beam(ctx, -4, gy, W + 4, gy, 0.24 * U, DEEP[1], false);
  grain(ctx, W, H, r, 2200);
  return c;
}

/**
 * Open framework for the gantry rooms: ribs and girders with bracing, a railing along each girder and the odd bay
 * still plated over. Everything between the members is left clear, so the far station shows through.
 */
function trussSheet(seed: number): HTMLCanvasElement {
  const [c, ctx, W, H] = sheet(), r = new Rng(seed);
  const bw = 4 * U, bh = 5 * U, col = h('#1d2f2f');
  for (let by = 0; by < 2; by++) {
    for (let bx = 0; bx < 4; bx++) {
      const x = bx * bw, y = by * bh, style = (bx * 3 + by * 5 + (seed & 3)) % 8;
      if (style === 0) {
        // a bay where the wall is still there
        plate(ctx, x, y, bw, bh * 0.5, shade(r.pick(SHAFT), 0.92), r, { rust: 0.9, bolts: true });
        plate(ctx, x, y + bh * 0.5, bw, bh * 0.5, shade(r.pick(SHAFT), 0.84), r, { rust: 0.9, bolts: true });
        vent(ctx, x + bw * 0.3, y + bh * 0.2, bw * 0.4, 0.8 * U, r);
        strip(ctx, x + bw * 0.4, y + bh * 0.7, bw * 0.2, 4, CYAN, 8);
      } else if (style === 1) {
        // a parapet plate across the foot of the bay
        plate(ctx, x, y + bh * 0.6, bw, bh * 0.4, shade(r.pick(SHAFT), 0.9), r, { rust: 1.2, bolts: true, cut: 14 });
        hazard(ctx, x + 10, y + bh - 20, bw - 20, 10, OCHRE, 0.55);
      } else if (style <= 4) {
        const up = (bx + by) % 2 === 0;
        beam(ctx, x, y + (up ? bh : 0), x + bw, y + (up ? 0 : bh), 0.2 * U, col, false);
      } else if (style <= 6) {
        beam(ctx, x, y + bh, x + bw, y, 0.18 * U, col, false);
        beam(ctx, x, y, x + bw, y + bh, 0.18 * U, col, false);
        plate(ctx, x + bw / 2 - 17, y + bh / 2 - 17, 34, 34, h('#2a3b39'), r, { bolts: true, cut: 7 });
      }
    }
    // a railing above the girder on two of the four spans
    for (const bx of by ? [1, 2] : [0, 3]) {
      const x0 = bx * bw, gy = (by + 1) * bh;
      for (let px = x0 + U * 0.5; px < x0 + bw; px += U) beam(ctx, px, gy - 0.8 * U, px, gy, 4, col, false);
      beam(ctx, x0, gy - 0.42 * U, x0 + bw, gy - 0.42 * U, 3.6, col, false);
      beam(ctx, x0, gy - 0.8 * U, x0 + bw, gy - 0.8 * U, 6, shade(OCHRE, 0.8), false);
    }
    for (let k = 0; k < 3; k++) {
      const a = r.range(0.5, 12) * U;
      cable(ctx, a, by * bh + 0.15 * U, a + r.range(1.5, 3.6) * U, by * bh + 0.15 * U, r.range(0.7, 2) * U, r.range(2.5, 4));
    }
    const py = by * bh + 0.66 * U;
    pipe(ctx, [[-10, py], [W + 10, py]], 5, h('#203130'), 110);
  }
  for (const gy of [0, bh, H]) beam(ctx, -4, gy, W + 4, gy, 0.36 * U, h('#182b2a'));
  for (let gx = 0; gx <= W; gx += bw) beam(ctx, gx, -4, gx, H + 4, 0.32 * U, h('#182b2a'));
  // gusset plates where the members meet
  for (const gy of [0, bh, H]) {
    for (let gx = 0; gx <= W; gx += bw) plate(ctx, gx - 20, gy - 20, 40, 40, h('#26383a'), r, { bolts: true, cut: 9 });
  }
  return c;
}

export function buildSkins(seed: number, service: HTMLCanvasElement): Record<SkinName, HTMLCanvasElement> {
  return { hull: hullSheet(seed), green: greenSheet(seed + 1), brace: braceSheet(seed + 2), deep: deepSheet(seed + 3), service, truss: trussSheet(seed + 4) };
}

// ---- pieces drawn straight into the level chunks (coordinates in U per cell) ---------------------------------------------

/** A heavy frame with mitered corners round a bay or a viewport, like the kit's door surrounds. */
export function drawFrame(ctx: Ctx, x: number, y: number, w: number, hh: number, t: number, glass: boolean) {
  const m = t * 1.7;
  const oct = (i: number) => {
    const a = x + i, b = y + i, c2 = x + w - i, d = y + hh - i, k = Math.max(2, m - i * 0.6);
    return [[a + k, b], [c2 - k, b], [c2, b + k], [c2, d - k], [c2 - k, d], [a + k, d], [a, d - k], [a, b + k]];
  };
  if (glass) {
    // mullions and a faint sheen across the panes
    ctx.save();
    poly(ctx, oct(t * 0.5));
    ctx.clip();
    const g = ctx.createLinearGradient(x, y, x + w * 0.6, y + hh);
    g.addColorStop(0, 'rgba(170,240,225,0.10)');
    g.addColorStop(0.4, 'rgba(170,240,225,0.0)');
    g.addColorStop(0.62, 'rgba(170,240,225,0.07)');
    g.addColorStop(1, 'rgba(2,10,12,0.25)');
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, hh);
    ctx.restore();
    const n = Math.max(1, Math.round(w / (2 * U)));
    for (let i = 1; i < n; i++) beam(ctx, x + (w * i) / n, y + t * 0.5, x + (w * i) / n, y + hh - t * 0.5, t * 0.6, STEEL, false);
  }
  ctx.save();
  ctx.beginPath();
  poly(ctx, oct(0));
  const inner = oct(t).reverse();
  inner.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
  ctx.closePath();
  ctx.fillStyle = rgbCss(h('#2b3a37'));
  ctx.fill('evenodd');
  ctx.clip('evenodd');
  const g = ctx.createLinearGradient(x, y, x, y + hh);
  g.addColorStop(0, 'rgba(200,230,205,0.22)');
  g.addColorStop(0.5, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(2,8,10,0.5)');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, hh);
  ctx.restore();
  poly(ctx, oct(0));
  ink(ctx, 2.4);
  poly(ctx, oct(t));
  ink(ctx, 2);
  ctx.strokeStyle = rgbCss(TRIM, 0.5);
  ctx.lineWidth = 1.4;
  poly(ctx, oct(2.4));
  ctx.stroke();
  for (let bx = x + m + 10; bx < x + w - m; bx += 46) { bolt(ctx, bx, y + t * 0.5, 2); bolt(ctx, bx, y + hh - t * 0.5, 2); }
  for (let by = y + m + 10; by < y + hh - m; by += 46) { bolt(ctx, x + t * 0.5, by, 2); bolt(ctx, x + w - t * 0.5, by, 2); }
}

/**
 * A section of wall that is simply gone: a girder frame round open air, a truss under the lintel, posts,
 * and a safety rail along the sill. The far station fills the rest.
 */
export function drawOpenBay(ctx: Ctx, x: number, y: number, w: number, hh: number, seed: number) {
  const r = new Rng(seed);
  const n = Math.max(2, Math.round(w / (3 * U)));
  const chord = y + Math.min(1.15 * U, hh * 0.27);
  for (let i = 0; i < n; i++) {
    const a = x + (w * i) / n, b = x + (w * (i + 1)) / n, mid = (a + b) / 2;
    beam(ctx, a, chord, mid, y + 6, 0.15 * U, STEEL, false);
    beam(ctx, mid, y + 6, b, chord, 0.15 * U, STEEL, false);
  }
  beam(ctx, x, chord, x + w, chord, 0.2 * U, STEEL);
  for (let i = 0; i < 2; i++) {
    const a = x + r.range(0.1, 0.6) * w;
    cable(ctx, a, chord + 4, a + r.range(0.15, 0.3) * w, chord + 4, r.range(0.5, 1.3) * U, r.range(2.4, 3.6));
  }
  // the rail: ochre on top, steel below, a post every cell
  const ry = y + hh - 0.92 * U;
  for (let px = x + U * 0.5; px < x + w; px += U) beam(ctx, px, ry, px, y + hh, 4.5, STEEL, false);
  beam(ctx, x, ry + 0.42 * U, x + w, ry + 0.42 * U, 4, STEEL, false);
  beam(ctx, x, ry, x + w, ry, 6.5, shade(OCHRE, 0.85), false);
  for (let i = 1; i < n; i++) {
    const px = x + (w * i) / n;
    beam(ctx, px, y, px, y + hh, 0.26 * U, STEEL);
    plate(ctx, px - 15, chord - 15, 30, 30, h('#2a3b39'), r, { bolts: true, cut: 6 });
  }
  drawFrame(ctx, x, y, w, hh, 15, false);
  // hazard marking on the sill
  hazard(ctx, x + 26, y + hh - 11.5, w - 52, 7, OCHRE, 0.7);
}

/** One cell of catwalk: a cream-lipped deck in the kit's trim colours with a slotted face. */
export function drawCatwalk(ctx: Ctx, x: number, y: number, leftEnd: boolean, rightEnd: boolean, wallL: boolean, wallR: boolean) {
  const T = 17, x0 = x - (leftEnd && !wallL ? 4 : 0), x1 = x + U + (rightEnd && !wallR ? 4 : 0);
  const g = ctx.createLinearGradient(0, y + T, 0, y + T + 16);
  g.addColorStop(0, 'rgba(0,0,0,0.42)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x, y + T, U, 16);
  // struts back to the wall, or a hanger at a free end
  ctx.lineCap = 'round';
  for (const [on, sx, dir] of [[leftEnd && wallL, x, 1], [rightEnd && wallR, x + U, -1]] as [boolean, number, number][]) {
    if (!on) continue;
    for (const [c, lw] of [[INK, 8], ['#4a554c', 4.4]] as [string, number][]) {
      ctx.strokeStyle = c;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(sx + dir * 1, y + T + 30);
      ctx.lineTo(sx + dir * 30, y + T - 2);
      ctx.stroke();
    }
  }
  ctx.fillStyle = '#3d4741';
  ctx.fillRect(x0, y + 2, x1 - x0, T - 2);
  ctx.fillStyle = '#10181a';
  for (let sx = x + 7; sx < x + U - 6; sx += 11) ctx.fillRect(sx, y + 8, 5, 5);
  ctx.fillStyle = rgbCss(TRIM);
  ctx.fillRect(x0, y + 2, x1 - x0, 4.5);
  ctx.fillStyle = rgbCss(CREAM, 0.95);
  ctx.fillRect(x0, y + 2, x1 - x0, 1.8);
  ctx.fillStyle = INK;
  ctx.fillRect(x0, y + T - 1.5, x1 - x0, 2.2);
  ctx.fillRect(x0, y + 0.6, x1 - x0, 1.6);
  if (leftEnd) ctx.fillRect(x0 - 0.5, y + 1, 2.4, T);
  if (rightEnd) ctx.fillRect(x1 - 2, y + 1, 2.4, T);
  ctx.fillRect(x + U - 1, y + 6, 1.6, T - 7);
}

/** One cell of ladder: two rails and three rungs. */
export function drawLadder(ctx: Ctx, x: number, y: number) {
  for (const rx of [x + 14, x + U - 21]) {
    ctx.fillStyle = INK;
    ctx.fillRect(rx - 2, y, 11, U);
    ctx.fillStyle = '#5a655b';
    ctx.fillRect(rx, y, 7, U);
    ctx.fillStyle = rgbCss(CREAM, 0.55);
    ctx.fillRect(rx, y, 2, U);
  }
  for (let k = 0; k < 3; k++) {
    const ry = y + 9 + k * 24;
    ctx.fillStyle = INK;
    ctx.fillRect(x + 13, ry - 2, U - 26, 9);
    ctx.fillStyle = '#6d786b';
    ctx.fillRect(x + 14, ry, U - 28, 5);
    ctx.fillStyle = rgbCss(CREAM, 0.6);
    ctx.fillRect(x + 14, ry, U - 28, 1.6);
  }
}

// ---- dressing sprites (48 px per cell, same keys the room code already uses) ------------------------------------------------

export function buildStationSprites(seed: number, scale = 1): TexMap {
  const tex: TexMap = {};
  INKW = 1.5;
  // `scale` only matters for reference renders of the art; the game draws these at 1
  const mk = (key: string, w: number, hh: number, fn: (ctx: Ctx, r: Rng) => void) => {
    const c = makeCanvas(w * scale, hh * scale), ctx = ctxOf(c);
    ctx.scale(scale, scale);
    fn(ctx, new Rng(seed + key.length * 131 + key.charCodeAt(2) * 7 + key.charCodeAt(key.length - 1)));
    tex[key] = c;
  };
  // wall lamps: a cyan service strip and an amber caged lamp. The glow itself is a separate additive sprite.
  mk('p_lamp0', 44, 22, (ctx, r) => {
    plate(ctx, 2, 5, 40, 13, h('#2d3b38'), r, { bevel: 1 });
    strip(ctx, 7, 8.5, 30, 6, CYAN, 6);
    bolt(ctx, 5, 11.5, 1.3); bolt(ctx, 39, 11.5, 1.3);
  });
  mk('p_lamp1', 30, 40, (ctx, r) => {
    plate(ctx, 7, 2, 16, 9, h('#39443f'), r, {});
    ctx.fillStyle = AMBER;
    ctx.save(); ctx.shadowColor = AMBER; ctx.shadowBlur = 8;
    ctx.beginPath(); roundRect(ctx, 9, 11, 12, 20, 5); ctx.fill(); ctx.restore();
    ctx.fillStyle = 'rgba(255,250,230,0.7)';
    ctx.beginPath(); roundRect(ctx, 11.5, 14, 5, 12, 2.5); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
    ctx.beginPath(); roundRect(ctx, 8, 10.5, 14, 22, 6); ctx.stroke();
    for (const cy of [17, 23, 29]) { ctx.beginPath(); ctx.moveTo(8, cy); ctx.lineTo(22, cy); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(15, 10.5); ctx.lineTo(15, 33); ctx.stroke();
  });
  tex['p_torch'] = tex['p_lamp1'];
  // one cell of hanging cable, and the work lamp that sometimes ends it
  mk('p_chain', 16, 48, ctx => {
    for (const [c, w] of [[INK, 5.5], ['#182326', 3.2]] as [string, number][]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(8, 48); ctx.stroke(); }
    ctx.fillStyle = 'rgba(150,190,180,0.3)';
    ctx.fillRect(6.8, 0, 1, 48);
    ctx.fillStyle = INK;
    ctx.fillRect(4.5, 20, 7, 4);
  });
  mk('p_lantern', 30, 40, (ctx, r) => {
    plate(ctx, 9, 0, 12, 8, h('#39443f'), r, {});
    ctx.save(); ctx.shadowColor = AMBER; ctx.shadowBlur = 8; ctx.fillStyle = AMBER;
    ctx.beginPath(); ctx.moveTo(6, 30); ctx.lineTo(10, 8); ctx.lineTo(20, 8); ctx.lineTo(24, 30); ctx.closePath(); ctx.fill(); ctx.restore();
    ctx.beginPath(); ctx.moveTo(6, 30); ctx.lineTo(10, 8); ctx.lineTo(20, 8); ctx.lineTo(24, 30); ctx.closePath(); ink(ctx);
    ctx.fillStyle = 'rgba(255,250,230,0.75)';
    ctx.fillRect(10, 27, 10, 3);
  });
  // wall fittings where banners used to hang: a vent stack, a valve riser, a hazard placard
  mk('p_banner0', 60, 150, (ctx, r) => {
    plate(ctx, 6, 2, 48, 146, h('#253330'), r, { bolts: true, rust: 0.8 });
    for (let y = 14; y < 132; y += 30) vent(ctx, 12, y, 36, 24, r);
  });
  mk('p_banner1', 60, 150, (ctx, r) => {
    pipe(ctx, [[20, 0], [20, 150]], 7, h('#2c3d36'), 52);
    pipe(ctx, [[40, 0], [40, 60], [20, 78]], 4, h('#34443c'), 0);
    ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(20, 104, 13, 0, TAU); ctx.stroke();
    ctx.strokeStyle = rgbCss(RUST[2]); ctx.lineWidth = 3.4; ctx.beginPath(); ctx.arc(20, 104, 13, 0, TAU); ctx.stroke();
    for (let a = 0; a < 3; a++) { ctx.beginPath(); ctx.moveTo(20 + Math.cos(a * 1.05) * 13, 104 + Math.sin(a * 1.05) * 13); ctx.lineTo(20 - Math.cos(a * 1.05) * 13, 104 - Math.sin(a * 1.05) * 13); ctx.stroke(); }
    bolt(ctx, 20, 104, 3);
    void r;
  });
  mk('p_banner2', 60, 150, (ctx, r) => {
    plate(ctx, 8, 4, 44, 120, h('#2f3d39'), r, { bolts: true, rust: 1, cut: 8 });
    hazard(ctx, 14, 14, 32, 30, OCHRE, 0.85);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.strokeRect(14, 14, 32, 30);
    for (let y = 56; y < 110; y += 12) { ctx.fillStyle = 'rgba(200,225,205,0.22)'; ctx.fillRect(15, y, r.range(14, 30), 3); }
    strip(ctx, 16, 112, 12, 3.5, CYAN, 5);
  });
  // things to break: a supply crate, a drum, a gas bottle
  mk('p_crate', 50, 48, (ctx, r) => {
    plate(ctx, 2, 6, 46, 41, h('#4a5c4c'), r, { bolts: true, rust: 1.2, cut: 5 });
    plate(ctx, 7, 12, 36, 12, h('#3c4c40'), r, {});
    hazard(ctx, 9, 14, 32, 8, OCHRE, 0.8);
    ctx.fillStyle = INK; ctx.fillRect(2, 32, 46, 1.6);
    ctx.fillStyle = rgbCss(CREAM, 0.5); ctx.fillRect(4, 7.5, 42, 1.4);
  });
  mk('p_barrel', 40, 52, (ctx, r) => {
    ctx.save();
    ctx.beginPath(); roundRect(ctx, 4, 4, 32, 47, 5); ctx.fillStyle = '#2f5a55'; ctx.fill(); ctx.clip();
    const g = ctx.createLinearGradient(4, 0, 36, 0);
    g.addColorStop(0, 'rgba(2,8,10,0.45)'); g.addColorStop(0.3, 'rgba(190,240,220,0.25)'); g.addColorStop(0.6, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(2,8,10,0.6)');
    ctx.fillStyle = g; ctx.fillRect(4, 4, 32, 47);
    hazard(ctx, 4, 20, 32, 9, OCHRE, 0.8);
    for (let i = 0; i < 3; i++) rust(ctx, r.range(8, 32), r.range(8, 40), 3, r);
    ctx.fillStyle = INK; for (const y of [15, 34]) ctx.fillRect(4, y, 32, 1.8);
    ctx.restore();
    ctx.beginPath(); roundRect(ctx, 4, 4, 32, 47, 5); ink(ctx, 1.8);
  });
  mk('p_urn', 32, 44, (ctx, r) => {
    ctx.fillStyle = INK; ctx.fillRect(12, 1, 8, 7);
    ctx.fillStyle = rgbCss(TRIM); ctx.fillRect(13.5, 2.5, 5, 4);
    ctx.save();
    ctx.beginPath(); roundRect(ctx, 6, 7, 20, 36, 8); ctx.fillStyle = rgbCss(OCHRE); ctx.fill(); ctx.clip();
    const g = ctx.createLinearGradient(6, 0, 26, 0);
    g.addColorStop(0, 'rgba(40,20,5,0.4)'); g.addColorStop(0.32, 'rgba(255,240,200,0.35)'); g.addColorStop(1, 'rgba(30,14,4,0.6)');
    ctx.fillStyle = g; ctx.fillRect(6, 7, 20, 36);
    ctx.fillStyle = 'rgba(20,12,6,0.7)'; ctx.fillRect(6, 22, 20, 5);
    rust(ctx, r.range(10, 22), 32, 3, r);
    ctx.restore();
    ctx.beginPath(); roundRect(ctx, 6, 7, 20, 36, 8); ink(ctx, 1.8);
  });
  // litter: scrap plate and loose debris
  mk('p_bones', 60, 26, (ctx, r) => {
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.translate(r.range(10, 48), r.range(15, 21));
      ctx.rotate(r.range(-0.5, 0.5));
      plate(ctx, -11, -4, r.range(14, 24), r.range(5, 8), shade(r.pick(GREEN), r.range(0.6, 0.9)), r, { rust: 3 });
      ctx.restore();
    }
    pipe(ctx, [[6, 23], [30, 21]], 2.2, h('#2c3d36'), 0);
  });
  mk('p_rubble', 60, 22, (ctx, r) => {
    for (let i = 0; i < 7; i++) {
      const x = r.range(4, 54), s = r.range(2.5, 6);
      ctx.beginPath(); ctx.moveTo(x - s, 21); ctx.lineTo(x - s * 0.4, 21 - s * 1.2); ctx.lineTo(x + s * 0.7, 21 - s); ctx.lineTo(x + s, 21); ctx.closePath();
      ctx.fillStyle = rgbCss(shade(r.pick(TEAL), r.range(1.2, 2))); ctx.fill(); ink(ctx, 1.3);
    }
    for (let i = 0; i < 3; i++) bolt(ctx, r.range(6, 54), 20, 1.6);
  });
  // a pair of chem lights on the floor where candles stood
  mk('p_candles', 44, 36, ctx => {
    for (const [x, a] of [[14, -0.5], [28, 0.35]] as [number, number][]) {
      ctx.save(); ctx.translate(x, 33); ctx.rotate(a);
      strip(ctx, -2.5, -22, 5, 22, CYAN, 7);
      ctx.fillStyle = INK; ctx.fillRect(-3, -3, 6, 3.4);
      ctx.restore();
    }
  });
  // a hank of cables hanging out of the ceiling
  mk('p_roots', 56, 96, (ctx, r) => {
    plate(ctx, 14, 0, 28, 7, h('#1c2a2b'), r, {});
    for (let i = 0; i < 6; i++) {
      const x0 = r.range(17, 39), len = r.range(30, 92), dx = r.range(-14, 14);
      for (const [c, w] of [[INK, 4.2], [r.chance(0.2) ? '#6a3a26' : '#17262a', 2.2]] as [string, number][]) {
        ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x0, 5); ctx.bezierCurveTo(x0 + dx * 0.2, len * 0.4, x0 + dx * 1.4, len * 0.7, x0 + dx, len); ctx.stroke();
      }
    }
  });
  // ---- the things the hero uses: same sizes and anchors as the props they replace ----
  // a supply locker (and the same locker sprung open)
  const locker = (key: string, open: boolean) => mk(key, 84, 68, (ctx, r) => {
    if (open) {
      // the lid thrown back, and the light of what is inside
      ctx.fillStyle = '#0c1416';
      poly(ctx, [[12, 32], [72, 32], [68, 6], [16, 6]]);
      ctx.fill();
      poly(ctx, [[12, 32], [72, 32], [68, 6], [16, 6]]);
      ink(ctx);
      ctx.fillStyle = rgbCss(TRIM, 0.7);
      ctx.fillRect(17, 7.5, 50, 2);
      ctx.save();
      ctx.shadowColor = AMBER;
      ctx.shadowBlur = 10;
      ctx.fillStyle = 'rgba(255,214,120,0.92)';
      ctx.beginPath(); ctx.ellipse(42, 36, 27, 6.5, 0, 0, TAU); ctx.fill();
      ctx.restore();
    } else {
      plate(ctx, 6, 14, 72, 20, h('#55695a'), r, { rust: 1.5, cut: 7 });
      ctx.fillStyle = rgbCss(CREAM, 0.8);
      ctx.fillRect(14, 15.5, 56, 1.6);
    }
    plate(ctx, 8, 34, 68, 32, h('#465848'), r, { rust: 1.6, bolts: true });
    hazard(ctx, 12, 54, 60, 7, OCHRE, 0.75);
    for (const x of [15, 61]) {
      plate(ctx, x, open ? 36 : 26, 8, open ? 12 : 20, shade(OCHRE, 0.9), r, {});
    }
    if (!open) {
      plate(ctx, 34, 28, 16, 17, h('#2b3835'), r, {});
      strip(ctx, 37.5, 34, 9, 3.4, AMBER, 6);
    }
  });
  locker('p_chest', false);
  locker('p_chestOpen', true);
  // a low machine plinth for wares and finds
  mk('p_pedestal', 60, 34, (ctx, r) => {
    plate(ctx, 9, 12, 42, 21, h('#2c3a37'), r, { bolts: true, rust: 0.8 });
    plate(ctx, 3, 4, 54, 9, h('#6b735f'), r, { cut: 3 });
    ctx.fillStyle = rgbCss(CREAM, 0.85);
    ctx.fillRect(6, 5, 48, 1.5);
    strip(ctx, 22, 21, 16, 3.2, CYAN, 6);
  });
  // a medical basin: a shallow tank on a column, fed from both sides
  mk('p_fountain', 120, 84, (ctx, r) => {
    pipe(ctx, [[10, 84], [10, 46], [30, 46]], 3.4, h('#2c3d36'), 0);
    pipe(ctx, [[110, 84], [110, 46], [90, 46]], 3.4, h('#2c3d36'), 0);
    plate(ctx, 47, 52, 26, 24, h('#2f3d39'), r, { bolts: true });
    strip(ctx, 54, 62, 12, 3.2, '#7dffc0', 6);
    plate(ctx, 28, 74, 64, 10, h('#3a4843'), r, { cut: 3 });
    plate(ctx, 6, 29, 108, 25, h('#4c5f51'), r, { rust: 1.2, bolts: true, cut: 12 });
    ctx.fillStyle = '#0a1214';
    ctx.beginPath(); roundRect(ctx, 12, 26, 96, 9, 4); ctx.fill();
    ctx.beginPath(); roundRect(ctx, 12, 26, 96, 9, 4); ink(ctx);
    ctx.fillStyle = rgbCss(CREAM, 0.7);
    ctx.fillRect(14, 37, 92, 1.5);
  });
  // a relay pylon: the way-point the hero travels between
  mk('p_tele', 76, 132, (ctx, r) => {
    for (const [c, w] of [[INK, 5], ['#39453f', 2.6]] as [string, number][]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(38, 2); ctx.lineTo(38, 20); ctx.stroke(); }
    poly(ctx, [[25, 118], [20, 40], [30, 16], [46, 16], [56, 40], [51, 118]]);
    ctx.fillStyle = '#2b3a37';
    ctx.fill();
    ctx.save();
    poly(ctx, [[25, 118], [20, 40], [30, 16], [46, 16], [56, 40], [51, 118]]);
    ctx.clip();
    const g = ctx.createLinearGradient(20, 0, 56, 0);
    g.addColorStop(0, 'rgba(2,8,10,0.4)'); g.addColorStop(0.3, 'rgba(190,235,215,0.18)'); g.addColorStop(0.6, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(2,8,10,0.55)');
    ctx.fillStyle = g;
    ctx.fillRect(16, 10, 46, 112);
    ctx.fillStyle = '#0a1214';
    ctx.beginPath(); roundRect(ctx, 31, 28, 14, 84, 5); ctx.fill();
    for (let i = 0; i < 3; i++) rust(ctx, r.range(24, 52), r.range(40, 110), 3.5, r);
    ctx.restore();
    poly(ctx, [[25, 118], [20, 40], [30, 16], [46, 16], [56, 40], [51, 118]]);
    ink(ctx, 2);
    for (const y of [44, 96]) { bolt(ctx, 26, y, 1.6); bolt(ctx, 50, y, 1.6); }
    // fins and the foot
    plate(ctx, 10, 58, 10, 30, h('#3b4a47'), r, { cut: 4 });
    plate(ctx, 56, 58, 10, 30, h('#3b4a47'), r, { cut: 4 });
    plate(ctx, 6, 117, 64, 15, h('#4c5f51'), r, { bolts: true, rust: 1, cut: 4 });
    hazard(ctx, 12, 123, 52, 5, OCHRE, 0.7);
  });
  mk('p_teleRune', 40, 90, ctx => {
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineCap = 'round';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(20, 10); ctx.lineTo(20, 80); ctx.stroke();
    ctx.lineWidth = 2.2;
    for (const y of [22, 42, 62]) { ctx.beginPath(); ctx.moveTo(15, y + 5); ctx.lineTo(20, y); ctx.lineTo(25, y + 5); ctx.stroke(); }
  });
  INKW = 2;
  return tex;
}

/** A breakable bulkhead for a walled-up doorway: the kit's own green pressure wall, stacked to the doorway's height. */
export function paintBulkhead(wallArt: CanvasImageSource, hCells: number, cell: number): HTMLCanvasElement {
  const c = makeCanvas(cell, hCells * cell), ctx = ctxOf(c);
  ctx.imageSmoothingQuality = 'high';
  for (let y = 0; y < hCells; y += 2) ctx.drawImage(wallArt, 0, 0, 128, 256, 0, y * cell, cell, cell * 2);
  // a hairline crack, the only tell
  ctx.strokeStyle = 'rgba(4,9,10,0.75)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  let x = cell * 0.55, y = 3;
  ctx.moveTo(x, y);
  const r = new Rng(hCells * 977 + 5);
  while (y < hCells * cell - 4) { x += r.range(-5, 5); y += r.range(5, 11); ctx.lineTo(x, y); }
  ctx.stroke();
  return c;
}
