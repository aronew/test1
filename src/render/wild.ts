// The places that are not the station: open ground, caves, marsh. Nothing here comes from an art kit. The ground, what
// grows on it, the timber and everything that stands behind the action is brushed onto the level chunks in code, from
// the palettes and habits a district lists under `wild` (see level/districts.ts).

import { CELL, T } from '../config';
import { Flora, Level } from '../level/Level';
import { PlaceKit, Wild } from '../level/districts';
import { Rng, RGB, TAU, clamp, fbm, hash2, hexToRgb, lerp, mixRgb, rgbCss, shade } from '../core/util';
import { Ctx, bristle, blobPath, ctxOf, dab, makeCanvas, painted, roundRect } from './paint';
import { Drawable, phaseSource, SHAPE, TILE } from './kit';

const C = CELL;
type Pal = RGB[];
export const pal = (list: string[]): Pal => list.map(hexToRgb);
/** Paints a cell-sized overlay (one colour per cell, smoothed) onto what is already painted. Chunks owns the scratch canvas. */
export type Overlay = (ctx: Ctx, X0: number, Y0: number, fn: (x: number, y: number) => string | null) => void;

/** One tile of ground, 12 cells a side. */
const MACRO = 576;

/** Calls `fn` at every wrapped offset a mark of radius `r` needs, each time with the same random stream, so it tiles. */
function tile(S: number, x: number, y: number, r: number, seed: number, fn: (ox: number, oy: number, rng: Rng) => void) {
  for (const ox of x < r ? [0, S] : x > S - r ? [0, -S] : [0]) {
    for (const oy of y < r ? [0, S] : y > S - r ? [0, -S] : [0]) fn(ox, oy, new Rng(seed));
  }
}

function speckle(ctx: Ctx, S: number, rng: Rng, n: number) {
  for (let i = 0; i < n; i++) {
    dab(ctx, rng.next() * S, rng.next() * S, rng.range(0.6, 2), rng.range(0.6, 1.6), 0, rng.chance(0.5) ? [220, 220, 210] : [8, 10, 14], rng.range(0.07, 0.2));
  }
}

function cracks(ctx: Ctx, S: number, rng: Rng, n: number) {
  for (let i = 0; i < n; i++) {
    let x = rng.next() * S, y = rng.next() * S, a = rng.range(0, TAU);
    ctx.strokeStyle = 'rgba(6,7,10,0.5)';
    ctx.lineWidth = rng.range(0.8, 1.8);
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let k = rng.int(3, 7); k > 0; k--) {
      a += rng.range(-0.8, 0.8);
      x += Math.cos(a) * rng.range(5, 14);
      y += Math.sin(a) * rng.range(5, 14);
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

/** The ground itself: packed boulders, bedded earth, or laid stone. */
function groundMacro(w: Wild, res: number, seed: number): HTMLCanvasElement {
  const S = MACRO, c = makeCanvas(S * res, S * res), ctx = ctxOf(c), rng = new Rng(seed);
  ctx.scale(res, res);
  const rock = pal(w.rock), warm = pal(w.warm);
  const any = () => (rng.chance(0.18) ? rng.pick(warm) : rng.pick(rock));
  ctx.fillStyle = rgbCss(rock[1]);
  ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 240; i++) {
    const x = rng.next() * S, y = rng.next() * S, r = rng.range(30, 90), col = any(), ry = r * rng.range(0.4, 0.9), a = rng.range(-0.4, 0.4);
    tile(S, x, y, r * 1.2, 0, (ox, oy) => dab(ctx, x + ox, y + oy, r, ry, a, col, 0.22));
  }
  if (w.ground === 'blocks') {
    const rowH = 48;
    for (let row = 0; row < S / rowH; row++) {
      let x = row % 2 ? -rng.int(12, 40) : 0;
      while (x < S) {
        const bw = rng.pick([48, 64, 72, 96, 96, 120, 144]), y = row * rowH;
        const base = shade(any(), rng.range(0.85, 1.2)), inset = rng.range(1.5, 3), rad = rng.range(3, 9), dir = rng.range(-0.25, 0.25);
        for (const ox of [0, x + bw > S ? -S : null]) {
          if (ox === null) continue;
          const X = x + ox;
          painted(ctx, cc => roundRect(cc, X + inset, y + inset, bw - inset * 2, rowH - inset * 2, rad), X, y, bw, rowH, base, new Rng(seed + row * 131 + x), {
            strokes: Math.round(bw / 5), dir, spread: 0.5, contrast: 0.75, strokeLen: 34, strokeWid: 9, edge: 0.55,
          });
        }
        x += bw;
      }
    }
  } else if (w.ground === 'boulder') {
    // stones of every size, big ones first, each brushed as its own lump
    for (let i = 0; i < 110; i++) {
      const x = rng.next() * S, y = rng.next() * S, r = lerp(74, 16, Math.pow(i / 110, 0.6)) * rng.range(0.8, 1.2);
      const base = shade(any(), rng.range(0.82, 1.22)), squash = rng.range(0.6, 0.95), dir = rng.range(-0.5, 0.5);
      tile(S, x, y, r * 1.4, seed + i * 31, (ox, oy, r2) => painted(ctx, cc => blobPath(cc, x + ox, y + oy, r, r2, 0.2, 8, squash), x + ox - r * 1.3, y + oy - r * 1.3, r * 2.6, r * 2.6, base, r2, {
        strokes: Math.round(r / 2.2), dir, spread: 0.6, contrast: 0.7, strokeLen: r * 0.7, strokeWid: Math.max(4, r * 0.2), edge: 0.42,
      }));
    }
  } else {
    // earth: long beds laid one on another, with stones and roots caught in them
    for (let i = 0; i < 620; i++) {
      const x = rng.next() * S, y = rng.next() * S, len = rng.range(50, 150), wid = rng.range(5, 13), a = rng.range(-0.12, 0.12), col = shade(any(), rng.range(0.78, 1.25)), al = rng.range(0.18, 0.42);
      tile(S, x, y, len, seed + i * 17, (ox, oy, r2) => bristle(ctx, x + ox, y + oy, len, wid, a, col, al, r2));
    }
    for (let i = 0; i < 14; i++) {
      const x = rng.next() * S, y = rng.next() * S, r = rng.range(6, 15), base = shade(rng.pick(rock), rng.range(0.95, 1.25));
      tile(S, x, y, r * 1.5, seed + i * 53, (ox, oy, r2) => painted(ctx, cc => blobPath(cc, x + ox, y + oy, r, r2, 0.25, 7, 0.75), x + ox - r * 1.2, y + oy - r, r * 2.4, r * 2, base, r2, { strokes: 4, edge: 0.6, rim: 0.2 }));
    }
    for (let i = 0; i < 26; i++) {
      const x0 = rng.next() * S, y0 = rng.next() * S, len = rng.range(40, 120);
      tile(S, x0, y0, len, seed + i * 71, (ox, oy, r2) => {
        let x = x0 + ox, y = y0 + oy, a = r2.range(0.6, 2.4);
        ctx.strokeStyle = 'rgba(12,10,8,0.5)';
        ctx.lineWidth = r2.range(1.2, 3);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x, y);
        for (let k = 0; k < 6; k++) { a += r2.range(-0.5, 0.5); x += Math.cos(a) * len / 6; y += Math.sin(a) * len / 6; ctx.lineTo(x, y); }
        ctx.stroke();
      });
    }
  }
  cracks(ctx, S, rng, w.ground === 'earth' ? 12 : 44);
  speckle(ctx, S, rng, 480);
  return c;
}

/** What stands behind a room that has a back: quiet, low in contrast, so figures read against it. */
function backMacro(w: Wild, res: number, seed: number): HTMLCanvasElement {
  const S = MACRO, c = makeCanvas(S * res, S * res), ctx = ctxOf(c), rng = new Rng(seed);
  ctx.scale(res, res);
  const back = pal(w.back);
  ctx.fillStyle = rgbCss(back[1]);
  ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 200; i++) {
    const x = rng.next() * S, y = rng.next() * S, r = rng.range(40, 110), col = rng.pick(back), ry = r * rng.range(0.5, 1), a = rng.range(-0.5, 0.5);
    tile(S, x, y, r * 1.2, 0, (ox, oy) => dab(ctx, x + ox, y + oy, r, ry, a, col, 0.3));
  }
  if (w.backing === 'blocks') {
    const rowH = 48;
    for (let row = 0; row < S / rowH; row++) {
      let x = -rng.int(0, 5) * 24;
      while (x < S) {
        const bw = rng.pick([96, 120, 144, 144, 168, 192]), y = row * rowH;
        const missing = rng.chance(0.07);
        const base = shade(rng.pick(back), missing ? 0.6 : rng.range(0.9, 1.14)), inset = rng.range(1, 2.2), rad = rng.range(2, 7), dir = rng.range(-0.3, 0.3);
        for (const ox of [0, x + bw > S ? -S : null, x < 0 ? S : null]) {
          if (ox === null) continue;
          const X = x + ox;
          painted(ctx, cc => roundRect(cc, X + inset, y + inset, bw - inset * 2, rowH - inset * 2, rad), X, y, bw, rowH, base, new Rng(seed + row * 977 + x), {
            strokes: Math.round(bw / 6), dir, spread: 0.7, contrast: missing ? 0.2 : 0.42, strokeLen: 46, strokeWid: 13, edge: 0.3,
          });
        }
        x += bw;
      }
    }
  } else {
    // living rock leans one way; a tangle of trunk and root stands upright
    const up = w.backing === 'tangle', n = up ? 240 : 420;
    for (let i = 0; i < n; i++) {
      const x = rng.next() * S, y = rng.next() * S, len = up ? rng.range(90, 280) : rng.range(40, 150), wid = up ? rng.range(6, 26) : rng.range(8, 22);
      const a = up ? Math.PI / 2 + rng.range(-0.28, 0.28) : 0.5 + rng.range(-0.3, 0.3), col = shade(rng.pick(back), rng.range(0.7, 1.3)), al = up ? rng.range(0.25, 0.6) : rng.range(0.12, 0.3);
      tile(S, x, y, len, seed + i * 13, (ox, oy, r2) => bristle(ctx, x + ox, y + oy, len, wid, a, col, al, r2));
    }
    cracks(ctx, S, rng, up ? 8 : 30);
  }
  for (let i = 0; i < 150; i++) {
    const x = rng.next() * S, y = rng.next() * S, r = rng.range(26, 80), col = shade(rng.pick(back), rng.range(0.8, 1.15));
    const ang = rng.range(-0.5, 0.5), ry = r * rng.range(0.35, 0.8), al = rng.range(0.08, 0.2);
    tile(S, x, y, r * 1.2, 0, (ox, oy) => dab(ctx, x + ox, y + oy, r, ry, ang, col, al));
  }
  return c;
}

function woodMacro(w: Wild, res: number, seed: number): HTMLCanvasElement {
  const S = 256, c = makeCanvas(S * res, S * res), ctx = ctxOf(c), rng = new Rng(seed), wood = pal(w.wood);
  ctx.scale(res, res);
  ctx.fillStyle = rgbCss(wood[1]);
  ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 900; i++) {
    const x = rng.next() * S, y = rng.next() * S, len = rng.range(30, 110), wid = rng.range(2, 6), a = rng.range(-0.04, 0.04), col = shade(rng.pick(wood), rng.range(0.8, 1.3)), al = rng.range(0.2, 0.5);
    tile(S, x, y, len, i + 1, (ox, oy, r2) => bristle(ctx, x + ox, y + oy, len, wid, a, col, al, r2));
  }
  return c;
}

const macros = new Map<string, { ground: HTMLCanvasElement; back: HTMLCanvasElement; wood: HTMLCanvasElement }>();

/** A place's art kit as the painter sees it: what it holds, a picture by its path in the kit, and a breach mask turned into a cut-out. */
export interface KitArt { def: PlaceKit; art: (file: string) => Drawable; cut: (file: string) => HTMLCanvasElement }

export class WildPainter {
  private ground: CanvasPattern;
  private back: CanvasPattern;
  private woodPat: CanvasPattern;
  private rock: Pal;
  private growth: Pal;
  private wood: Pal;
  private flowers: Pal;
  private deep: RGB;
  private rim: RGB;

  /**
   * `res` is how many texture pixels the chunks keep per world pixel; `ch` how many cells a chunk is across.
   * `tiles` is the place's ground tileset, if it has one, and `shape` says which of its 47 shapes a cell takes.
   */
  constructor(
    private level: Level, private w: Wild, id: string, res: number, private ch: number, private overlay: Overlay,
    private tiles: Drawable | null = null, private shape: (x: number, y: number) => number = () => -1, private patches: Drawable[] = [],
    private kit: KitArt | null = null, private gk: { tufts: Drawable[]; plates: Drawable[] } = { tufts: [], plates: [] },
  ) {
    let m = macros.get(id);
    if (!m) macros.set(id, (m = { ground: groundMacro(w, res, 7101), back: backMacro(w, res, 7102), wood: woodMacro(w, res, 7103) }));
    const probe = ctxOf(makeCanvas(2, 2)), scale = new DOMMatrix().scale(1 / res);
    const pat = (c: HTMLCanvasElement) => { const p = probe.createPattern(c, 'repeat')!; p.setTransform(scale); return p; };
    this.ground = pat(m.ground);
    this.back = pat(m.back);
    if (kit) {
      // the kit's wall behind a room: 12 x 7 cells, seamless, anchored to the world grid
      this.back = probe.createPattern(kit.art('background/room-back'), 'repeat')!;
      this.back.setTransform(new DOMMatrix().scale(C / TILE));
    }
    this.woodPat = pat(m.wood);
    this.rock = pal(w.rock);
    this.growth = pal(w.growth);
    this.wood = pal(w.wood);
    this.flowers = pal(w.flowers);
    this.deep = hexToRgb(w.deep);
    this.rim = w.rim.split(',').map(Number) as RGB;
  }

  // ---- in front of the action: the ground, what grows on it, the platforms ----------------------------------------------------

  paintFront(ctx: Ctx, X0: number, Y0: number) {
    const L = this.level, CH = this.ch, w = this.w;
    ctx.save();
    ctx.translate(-X0 * C, -Y0 * C);

    if (this.tiles) this.tiled(ctx, X0, Y0);
    else this.paintedGround(ctx, X0, Y0);

    for (let y = Y0 - 1; y <= Y0 + CH; y++) {
      for (let x = X0 - 1; x <= X0 + CH; x++) if (L.wall(x, y)) this.edges(ctx, x, y);
    }
    for (let y = Y0; y < Y0 + CH; y++) {
      for (let x = X0 - 1; x <= X0 + CH; x++) if (L.at(x, y) === T.OneWay) this.deck(ctx, x, y);
    }
    ctx.restore();
  }

  /** The ground from the place's own tileset: one of 47 shapes per cell, in one of four finishes by where the cell lies. */
  private tiled(ctx: Ctx, X0: number, Y0: number) {
    const CH = this.ch, img = this.tiles!;
    ctx.fillStyle = this.w.deep;
    for (let y = Y0; y < Y0 + CH; y++) {
      for (let x = X0; x < X0 + CH; x++) {
        const idx = this.shape(x, y);
        if (idx < 0) continue;
        if (idx === SHAPE.fill) { ctx.fillRect(x * C, y * C, C, C); continue; }
        const [sx, sy] = phaseSource(idx, x, y);
        ctx.drawImage(img, sx, sy, TILE, TILE, x * C, y * C, C, C);
      }
    }
    if (this.gk.plates.length) this.plated(ctx, X0, Y0);
    if (this.patches.length) this.patched(ctx, X0, Y0);
    if (this.gk.tufts.length) this.tufted(ctx, X0, Y0);
  }

  /** The ground kit's panels where the level set them, cut to the outline of the ground already painted. */
  private plated(ctx: Ctx, X0: number, Y0: number) {
    const CH = this.ch;
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    for (const p of this.level.plates) {
      if (p.x + p.w < X0 || p.x > X0 + CH || p.y + p.h < Y0 || p.y > Y0 + CH) continue;
      const img = this.gk.plates[p.i];
      if (!img) continue;
      if (!p.flip) { ctx.drawImage(img, p.x * C, p.y * C, p.w * C, p.h * C); continue; }
      ctx.save();
      ctx.translate((p.x + p.w) * C, p.y * C);
      ctx.scale(-1, 1);
      ctx.drawImage(img, 0, 0, p.w * C, p.h * C);
      ctx.restore();
    }
    ctx.restore();
  }

  /**
   * Tufts of the ground kit's growth standing on the floor's edge. Which cell gets one, which, where and which way round
   * come from the cell, so neighbouring chunks agree; a tuft never hangs past the end of its floor. Rows just below the chunk
   * are included because their tufts reach up into it.
   */
  private tufted(ctx: Ctx, X0: number, Y0: number) {
    const L = this.level, CH = this.ch, K = C / TILE, rate = this.w.tuftRate ?? 0.4, art = this.gk.tufts;
    const top = (x: number, y: number) => L.wall(x, y) && !L.wall(x, y - 1) && L.at(x, y - 1) === T.Air;
    for (let y = Y0; y <= Y0 + CH; y++) {
      for (let x = X0 - 2; x <= X0 + CH + 1; x++) {
        if (!top(x, y) || hash2(x, y, 931) >= rate) continue;
        const img = art[Math.floor(hash2(x, y, 933) * art.length) % art.length];
        const pw = img.width * K, ph = img.height * K, px = (x + lerp(0.15, 0.85, hash2(x, y, 937))) * C - pw / 2, py = y * C + 3 * K - ph;
        const x0 = top(x - 1, y) ? px : Math.max(px, x * C), x1 = top(x + 1, y) ? px + pw : Math.min(px + pw, (x + 1) * C);
        if (x1 <= x0) continue;
        ctx.save();
        ctx.beginPath();
        ctx.rect(x0, py - 2, x1 - x0, ph + 4);
        ctx.clip();
        if (hash2(x, y, 939) < 0.5) ctx.drawImage(img, px, py, pw, ph);
        else { ctx.translate(px + pw, py); ctx.scale(-1, 1); ctx.drawImage(img, 0, 0, pw, ph); }
        ctx.restore();
      }
    }
  }

  /**
   * The tileset's surface patches along the tops of the ground: which cell gets one, which of them and where it sits all
   * come from the cell itself, so neighbouring chunks agree. A patch is kept to the ground already painted, and to the
   * stretch of floor it starts on, so it never climbs a step beside it.
   */
  private patched(ctx: Ctx, X0: number, Y0: number) {
    const L = this.level, CH = this.ch, K = C / TILE, rate = this.w.patchRate ?? 0.5;
    const top = (x: number, y: number) => L.wall(x, y) && !L.wall(x, y - 1);
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    for (let y = Y0; y < Y0 + CH; y++) {
      for (let x = X0 - 2; x <= X0 + CH; x++) {
        if (!top(x, y) || hash2(x, y, 911) >= rate) continue;
        const img = this.patches[Math.floor(hash2(x, y, 913) * this.patches.length) % this.patches.length];
        const pw = img.width * K, ph = img.height * K, px = (x + lerp(-0.25, 0.3, hash2(x, y, 917))) * C, py = y * C + 2 * K;
        const x0 = top(x - 1, y) ? px : Math.max(px, x * C), x1 = top(x + 1, y) ? px + pw : Math.min(px + pw, (x + 1) * C);
        ctx.save();
        ctx.beginPath();
        ctx.rect(x0, y * C, x1 - x0, C);
        ctx.clip();
        if (hash2(x, y, 919) < 0.5) ctx.drawImage(img, px, py, pw, ph);
        else { ctx.translate(px + pw, py); ctx.scale(-1, 1); ctx.drawImage(img, 0, 0, pw, ph); }
        ctx.restore();
      }
    }
    ctx.restore();
  }

  /** The ground painted in code, for a place with no tileset of its own. */
  private paintedGround(ctx: Ctx, X0: number, Y0: number) {
    const L = this.level, CH = this.ch, w = this.w;
    ctx.fillStyle = this.ground;
    for (let y = Y0; y < Y0 + CH; y++) {
      let run = -1;
      for (let x = X0; x <= X0 + CH; x++) {
        const on = x < X0 + CH && L.wall(x, y);
        if (on && run < 0) run = x;
        if (!on && run >= 0) { ctx.fillRect(run * C, y * C, (x - run) * C, C); run = -1; }
      }
    }
    // the ground swells a little past the grid on its sides and undersides, so no edge is ruler-straight
    for (let y = Y0 - 1; y <= Y0 + CH; y++) {
      for (let x = X0 - 1; x <= X0 + CH; x++) {
        if (!L.wall(x, y)) continue;
        const r = new Rng(hash2(x, y, 7) * 1e9);
        if (!L.wall(x - 1, y) && L.at(x - 1, y) !== T.RollGap) for (let k = 0; k < 2; k++) { blobPath(ctx, x * C + 1, y * C + r.range(6, C - 6), r.range(4, 8), r, 0.3, 6, 1.6); ctx.fill(); }
        if (!L.wall(x + 1, y) && L.at(x + 1, y) !== T.RollGap) for (let k = 0; k < 2; k++) { blobPath(ctx, x * C + C - 1, y * C + r.range(6, C - 6), r.range(4, 8), r, 0.3, 6, 1.6); ctx.fill(); }
        if (!L.wall(x, y + 1) && L.at(x, y + 1) === T.Air) for (let k = 0; k < 2; k++) { blobPath(ctx, x * C + r.range(6, C - 6), y * C + C - 1, r.range(5, 9), r, 0.3, 6, 0.6); ctx.fill(); }
      }
    }

    // colour drifts across the level
    this.overlay(ctx, X0, Y0, (x, y) => {
      const n = fbm(x * 0.07, y * 0.07, 3, 5);
      if (n > 0.56) return `rgba(${w.stain[0]},${clamp((n - 0.56) * 1.6, 0, 0.3)})`;
      if (n < 0.4) return `rgba(${w.stain[1]},${clamp((0.4 - n) * 1.1, 0, 0.2)})`;
      return null;
    });
    // and the mass falls into darkness away from the open air
    const DK = [0, 0, 0.34, 0.62, 0.84, 0.95, 1, 1, 1, 1], deep = `${this.deep[0]},${this.deep[1]},${this.deep[2]}`;
    this.overlay(ctx, X0, Y0, (x, y) => {
      if (x < 0 || y < 0 || x >= L.w || y >= L.h) return `rgb(${deep})`;
      const d = L.dist[y * L.w + x];
      return d >= 2 ? `rgba(${deep},${DK[Math.min(9, d)]})` : null;
    });
  }

  private edges(ctx: Ctx, x: number, y: number) {
    const L = this.level, w = this.w, G = this.growth;
    const px = x * C, py = y * C;
    const r = new Rng(hash2(x, y, 3) * 1e9 + 1);
    const open = (ax: number, ay: number) => !L.wall(ax, ay);
    const up = open(x, y - 1), down = open(x, y + 1), left = open(x - 1, y), right = open(x + 1, y);
    if (!up && !down && !left && !right) return;
    // a tileset brings its own rims, shade and moss: only what stands up from the ground or hangs under it is added
    const own = !this.tiles;

    ctx.save();
    ctx.beginPath();
    ctx.rect(px - 12, py - 30, C + 24, C + 78);
    ctx.clip();

    if (left && own) {
      const g = ctx.createLinearGradient(px, 0, px + 12, 0);
      g.addColorStop(0, `rgba(${w.rim},0.22)`);
      g.addColorStop(1, `rgba(${w.rim},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(px, py, 12, C);
      ctx.fillStyle = 'rgba(5,6,10,0.55)';
      ctx.fillRect(px - 1, py, 2, C);
    }
    if (right && own) {
      const g = ctx.createLinearGradient(px + C - 16, 0, px + C, 0);
      g.addColorStop(0, 'rgba(5,7,12,0)');
      g.addColorStop(1, 'rgba(5,7,12,0.5)');
      ctx.fillStyle = g;
      ctx.fillRect(px + C - 16, py, 16, C);
      ctx.fillStyle = 'rgba(5,6,10,0.6)';
      ctx.fillRect(px + C - 1, py, 2, C);
    }
    // growth creeping down a face from the top of it
    if (own && w.creep > 0 && (left || right) && fbm(x * 0.3, y * 0.21, 2, 31) < w.creep) {
      for (const [on, ex] of [[left, px + 2], [right, px + C - 2]] as [boolean, number][]) {
        if (!on) continue;
        for (let i = r.int(2, 5); i > 0; i--) dab(ctx, ex + r.range(-3, 3), py + r.range(0, C), r.range(3, 7), r.range(4, 9), r.range(-0.3, 0.3), shade(r.pick(G), r.range(0.7, 1.05)), r.range(0.55, 0.9));
      }
    }
    if (down) {
      if (own) {
        const g = ctx.createLinearGradient(0, py + C - 20, 0, py + C);
        g.addColorStop(0, 'rgba(4,5,8,0)');
        g.addColorStop(1, 'rgba(4,5,8,0.66)');
        ctx.fillStyle = g;
        ctx.fillRect(px, py + C - 20, C, 20);
      }
      if (L.at(x, y + 1) === T.Air && r.chance(w.hangRate)) this.hanger(ctx, px, py + C - 1, r);
    }
    if (up) {
      const above = L.at(x, y - 1);
      const m = fbm(x * 0.16, y * 0.3, 3, 11), k = clamp((m - lerp(0.78, 0.2, w.cover)) * 5, 0, 1);
      if (own && this.pooled(x, y)) {
        // standing water over the floor, ankle deep: a dark sheet with the light lying broken along its top
        const x0 = px + (this.pooled(x - 1, y) ? 0 : 6), x1 = px + C - (this.pooled(x + 1, y) ? 0 : 6);
        for (let i = 0; i < 5; i++) dab(ctx, r.range(px, px + C), py + r.range(2, 8), r.range(6, 12), r.range(3, 5), 0, shade(G[0], 0.7), 0.8);
        ctx.fillStyle = 'rgba(14,38,40,0.86)';
        ctx.beginPath(); roundRect(ctx, x0, py - 7, x1 - x0, 12, 4); ctx.fill();
        let sx = x0 + r.range(0, 6);
        while (sx < x1 - 4) {
          const seg = Math.min(r.range(6, 22), x1 - 2 - sx);
          ctx.fillStyle = `rgba(${w.rim},${r.range(0.45, 0.8)})`;
          ctx.fillRect(sx, py - 7, seg, 1.6);
          sx += seg + r.range(3, 10);
        }
        for (let i = 0; i < 2; i++) { const lx = r.range(x0 + 4, x1 - 14); ctx.fillStyle = `rgba(${w.rim},0.26)`; ctx.fillRect(lx, py - r.range(0, 4), r.range(6, 14), 1.1); }
      } else if (k > 0 && above !== T.RollGap) {
        // a mat of growth over the lip: dark underneath, lit on top, a little of it hanging over a free corner
        const x0 = px - (left ? 3 : 0), x1 = px + C + (right ? 3 : 0);
        if (own) for (let i = Math.round(7 + k * 8); i > 0; i--) dab(ctx, r.range(x0, x1), py + r.range(2, 9), r.range(6, 12), r.range(3, 6), r.range(-0.2, 0.2), shade(G[r.int(0, 2)], r.range(0.75, 1.05)), r.range(0.7, 0.95));
        if (own) for (let i = Math.round(4 + k * 5); i > 0; i--) dab(ctx, r.range(x0, x1), py + r.range(-1, 3), r.range(4, 9), r.range(1.8, 3.4), r.range(-0.15, 0.15), shade(G[r.int(2, 4)], r.range(0.85, 1.15)), r.range(0.7, 0.95));
        if (above === T.Air && w.blades > 0 && !this.gk.tufts.length) {
          ctx.lineCap = 'round';
          for (let i = Math.round((3 + k * 9) * Math.min(1.4, w.blades / 13)); i > 0; i--) {
            const bx = px + r.range(1, C - 1), bh = r.range(4, w.blades * (0.5 + 0.6 * k)), lean = r.range(-5, 5);
            ctx.strokeStyle = rgbCss(shade(r.pick(G), r.range(0.85, 1.3)));
            ctx.lineWidth = r.range(1.4, 2.6);
            ctx.beginPath();
            ctx.moveTo(bx, py + 3);
            ctx.quadraticCurveTo(bx + lean * 0.3, py - bh * 0.6, bx + lean, py - bh);
            ctx.stroke();
          }
          if (this.flowers.length && r.chance(0.2 * k)) {
            for (let i = r.int(1, 2); i > 0; i--) {
              const fx = px + r.range(4, C - 4), fy = py - r.range(3, Math.max(4, w.blades * 0.6)), col = r.pick(this.flowers);
              dab(ctx, fx, fy, 2.6, 2.6, 0, [10, 12, 14], 0.5);
              dab(ctx, fx, fy, 1.9, 1.9, 0, col, 1);
            }
          }
        }
      } else if (own) {
        // bare: a worn cap, a bright broken lip, grit
        ctx.fillStyle = `rgba(${w.rim},0.12)`;
        ctx.fillRect(px, py, C, 10);
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.fillRect(px, py + 10, C, 1.5);
        let sx = px;
        while (sx < px + C) {
          const seg = r.range(10, 26);
          ctx.fillStyle = `rgba(${w.rim},${r.range(0.3, 0.55)})`;
          ctx.fillRect(sx, py, Math.min(seg, px + C - sx), 2.2);
          sx += seg + r.range(1, 5);
        }
        if (r.chance(0.25) && above === T.Air) {
          for (let i = 0; i < 3; i++) dab(ctx, px + r.range(4, C - 4), py - 1, r.range(1.5, 3.2), r.range(1.2, 2.2), 0, shade(r.pick(this.rock), 1.2), 0.9);
        }
      }
    }
    ctx.restore();
  }

  /** Whether water stands on this floor cell. It lies in stretches, and never where something low has to be rolled under. */
  private pooled(x: number, y: number): boolean {
    const L = this.level;
    if (this.w.wet <= 0 || !L.wall(x, y) || L.at(x, y - 1) !== T.Air) return false;
    return fbm(x * 0.13, y * 0.9, 2, 77) < 0.2 + this.w.wet * 0.36;
  }

  /** Something hanging under a ledge: a tooth of stone, a few roots, a vine in leaf. Never longer than a cell. */
  private hanger(ctx: Ctx, px: number, y: number, r: Rng) {
    const w = this.w, G = this.growth;
    ctx.lineCap = 'round';
    if (w.hang === 'teeth') {
      for (let i = r.int(1, 2); i > 0; i--) {
        const tx = px + r.range(8, C - 8), tl = r.range(8, 30), tw = r.range(3, 7), tip = tx + r.range(-2, 2);
        ctx.fillStyle = rgbCss(shade(this.rock[2], 0.62));
        ctx.beginPath(); ctx.moveTo(tx - tw, y); ctx.lineTo(tx + tw, y); ctx.lineTo(tip, y + tl); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = `rgba(${w.rim},0.3)`;
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(tx - tw + 1, y + 1); ctx.lineTo(tip, y + tl); ctx.stroke();
      }
    } else if (w.hang === 'roots') {
      for (let i = r.int(2, 3); i > 0; i--) {
        let x = px + r.range(6, C - 6), yy = y;
        const len = r.range(10, 34);
        ctx.strokeStyle = rgbCss(shade(this.wood[r.int(0, 1)], r.range(0.6, 0.95)));
        ctx.lineWidth = r.range(1.2, 2.6);
        ctx.beginPath();
        ctx.moveTo(x, yy);
        while (yy < y + len) { x += r.range(-4, 4); yy += r.range(5, 10); ctx.lineTo(x, Math.min(yy, y + len)); }
        ctx.stroke();
      }
    } else {
      for (let i = r.int(1, 2); i > 0; i--) {
        const x0 = px + r.range(6, C - 6), len = r.range(18, 44), sway = r.range(-5, 5);
        ctx.strokeStyle = rgbCss(shade(G[0], 0.8));
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(x0, y); ctx.quadraticCurveTo(x0 + sway, y + len * 0.5, x0 + sway * 0.4, y + len); ctx.stroke();
        for (let t = 5; t < len; t += r.range(5, 8)) {
          const q = t / len, lx = x0 + sway * (2 * q * (1 - q) + 0.4 * q * q) + (r.chance(0.5) ? -3 : 3);
          dab(ctx, lx, y + t, r.range(2.4, 4), r.range(1.6, 2.6), r.range(-0.8, 0.8), shade(G[r.int(1, 3)], r.range(0.8, 1.1)), 0.95);
        }
      }
    }
  }

  /** Which of the kit's middle pieces a platform cell takes: chosen by the cell, and never two collars side by side. */
  private middle(x: number, y: number, depth = 0): string {
    const ms = this.kit!.def.middles;
    let v = hash2(x, y, 23);
    for (let i = ms.length - 1; i > 0; i--) {
      if (v < ms[i].share) {
        const collar = ms[i].file.endsWith('collar');
        if (collar && depth === 0 && this.level.at(x - 1, y) === T.OneWay && this.middle(x - 1, y, 1) === ms[i].file) return ms[0].file;
        return ms[i].file;
      }
      v -= ms[i].share;
    }
    return ms[0].file;
  }

  /** A one-way platform: planks on brackets, a lashed log, or a slab of stone. */
  private deck(ctx: Ctx, x: number, y: number) {
    const L = this.level, w = this.w;
    const px = x * C, py = y * C, TH = w.deck === 'log' ? 15 : 13;
    const r = new Rng(hash2(x, y, 19) * 1e9 + 1);
    const leftEnd = L.at(x - 1, y) !== T.OneWay, rightEnd = L.at(x + 1, y) !== T.OneWay;
    const freeL = leftEnd && !L.wall(x - 1, y), freeR = rightEnd && !L.wall(x + 1, y);
    if (this.kit) {
      // the kit's deck: capped where an end hangs free, flush where it meets ground
      const a = this.kit.art, left = a('traversal/platform-left'), right = a('traversal/platform-right'), K = C / TILE, dh = left.height * K;
      if (freeL && freeR) {
        ctx.drawImage(left, 0, 0, TILE / 2, left.height, px, py, C / 2, dh);
        ctx.drawImage(right, TILE / 2, 0, TILE / 2, right.height, px + C / 2, py, C / 2, dh);
      } else ctx.drawImage(freeL ? left : freeR ? right : a('traversal/' + this.middle(x, y)), px, py, C, dh);
      return;
    }
    const g = ctx.createLinearGradient(0, py + TH, 0, py + TH + 12);
    g.addColorStop(0, 'rgba(0,0,0,0.42)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(px, py + TH, C, 12);
    const x0 = px - (freeL ? 4 : 0), x1 = px + C + (freeR ? 4 : 0);
    ctx.save();
    ctx.beginPath();
    if (w.deck === 'log') {
      // one long log: round where an end hangs free
      ctx.moveTo(x0 + (freeL ? 7 : 0), py);
      ctx.lineTo(x1 - (freeR ? 7 : 0), py);
      if (freeR) ctx.quadraticCurveTo(x1, py + TH / 2, x1 - 7, py + TH); else ctx.lineTo(x1, py + TH);
      ctx.lineTo(x0 + (freeL ? 7 : 0), py + TH);
      if (freeL) ctx.quadraticCurveTo(x0, py + TH / 2, x0 + 7, py);
    } else if (w.deck === 'slab') {
      // a slab, chipped away under its free ends
      ctx.moveTo(x0, py);
      ctx.lineTo(x1, py);
      ctx.lineTo(x1 - (freeR ? 9 : 0), py + TH);
      ctx.lineTo(x0 + (freeL ? 9 : 0), py + TH);
    } else ctx.rect(x0, py, x1 - x0, TH);
    ctx.closePath();
    ctx.fillStyle = w.deck === 'slab' ? this.ground : this.woodPat;
    ctx.fill();
    ctx.clip();
    if (w.deck === 'slab') { ctx.fillStyle = `rgba(${w.rim},0.16)`; ctx.fillRect(x0, py, x1 - x0, TH); }
    const sh = ctx.createLinearGradient(0, py, 0, py + TH);
    sh.addColorStop(0, w.deck === 'log' ? 'rgba(255,226,180,0.3)' : 'rgba(255,226,180,0)');
    sh.addColorStop(0.45, 'rgba(0,0,0,0)');
    sh.addColorStop(1, 'rgba(0,0,0,0.6)');
    ctx.fillStyle = sh;
    ctx.fillRect(x0, py, x1 - x0, TH);
    ctx.fillStyle = w.deck === 'slab' ? `rgba(${w.rim},0.5)` : 'rgba(255,226,180,0.4)';
    ctx.fillRect(x0, py, x1 - x0, 2);
    ctx.restore();
    ctx.fillStyle = 'rgba(8,7,7,0.7)';
    if (w.deck !== 'log') ctx.fillRect(px + C - 1, py + 1, 1.5, TH - 2);
    if (w.deck === 'plank') {
      if (leftEnd) ctx.fillRect(x0, py, 2, TH);
      if (rightEnd) ctx.fillRect(x1 - 2, py, 2, TH);
      ctx.fillStyle = 'rgba(20,20,26,0.9)';
      ctx.fillRect(px + 5, py + 4, 2.4, 2.4);
      ctx.fillRect(px + C - 8, py + 4, 2.4, 2.4);
      // a bracket where the planks meet a wall
      ctx.strokeStyle = 'rgb(38,40,50)';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      if (leftEnd && L.wall(x - 1, y)) { ctx.beginPath(); ctx.moveTo(px + 1, py + TH + 18); ctx.lineTo(px + 20, py + TH); ctx.stroke(); }
      if (rightEnd && L.wall(x + 1, y)) { ctx.beginPath(); ctx.moveTo(px + C - 1, py + TH + 18); ctx.lineTo(px + C - 20, py + TH); ctx.stroke(); }
    } else if (w.deck === 'log') {
      // lashings, and the cut end where one shows
      for (const lx of [px + 7, px + 12]) {
        ctx.fillStyle = 'rgba(10,9,8,0.75)';
        ctx.fillRect(lx - 1, py - 1, 4.4, TH + 2);
        ctx.fillStyle = 'rgb(150,132,92)';
        ctx.fillRect(lx, py - 0.5, 2.4, TH + 1);
      }
      for (const [on, ex] of [[freeL, x0 + 5], [freeR, x1 - 5]] as [boolean, number][]) {
        if (!on) continue;
        ctx.fillStyle = rgbCss(shade(this.wood[3], 1.1));
        ctx.beginPath(); ctx.ellipse(ex, py + TH / 2, 3.2, TH / 2 - 2, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(30,22,16,0.7)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.ellipse(ex, py + TH / 2, 1.6, TH / 4 - 1, 0, 0, TAU); ctx.stroke();
      }
    }
    if (w.creep > 0 && r.chance(w.creep * 0.6)) {
      for (let i = r.int(2, 4); i > 0; i--) dab(ctx, px + r.range(4, C - 4), py + r.range(0, 3), r.range(4, 8), r.range(1.6, 3), 0, shade(r.pick(this.growth), r.range(0.8, 1.1)), 0.9);
      if (r.chance(0.5)) bristle(ctx, px + r.range(10, C - 10), py + TH + 4, 14, 5, 1.5, this.growth[1], 0.7, r);
    }
  }

  // ---- behind the action: the back of a room, breaches in it, big plants, ladders -------------------------------------------

  paintBack(ctx: Ctx, X0: number, Y0: number) {
    const L = this.level, CH = this.ch, w = this.w;
    ctx.save();
    ctx.translate(-X0 * C, -Y0 * C);
    const inb = (x: number, y: number) => x >= 0 && y >= 0 && x < L.w && y < L.h;
    const holeAt = (x: number, y: number) => inb(x, y) && L.hole[y * L.w + x] === 1;
    const hasBack = (x: number, y: number) => {
      if (!inb(x, y) || holeAt(x, y)) return false;
      return L.wall(x, y) ? L.dist[y * L.w + x] <= 1 : true;
    };

    ctx.fillStyle = this.back;
    for (let y = Y0; y < Y0 + CH; y++) {
      let run = -1;
      for (let x = X0; x <= X0 + CH; x++) {
        const on = x < X0 + CH && hasBack(x, y);
        if (on && run < 0) run = x;
        if (!on && run >= 0) { ctx.fillRect(run * C, y * C, (x - run) * C, C); run = -1; }
      }
    }
    // a breach has a ragged edge: bites out of the back all round it, and a broken rim catching the light from outside
    const rim = this.rim;
    for (let y = Y0 - 1; y <= Y0 + CH; y++) {
      for (let x = X0 - 1; x <= X0 + CH; x++) {
        if (!holeAt(x, y)) continue;
        const r = new Rng(hash2(x, y, 41) * 1e9 + 1);
        for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
          if (!hasBack(x + dx, y + dy) || L.wall(x + dx, y + dy)) continue;
          const ex = x * C + C / 2 + dx * C / 2, ey = y * C + C / 2 + dy * C / 2;
          ctx.globalCompositeOperation = 'destination-out';
          for (let k = 0; k < 4; k++) {
            const t = r.range(-0.5, 0.5) * C;
            blobPath(ctx, ex + (dy ? t : dx * r.range(0, 9)), ey + (dx ? t : dy * r.range(0, 9)), r.range(7, 15), r, 0.35, 7);
            ctx.fill();
          }
          ctx.globalCompositeOperation = 'source-atop';
          for (let k = 0; k < 3; k++) {
            const t = r.range(-0.5, 0.5) * C;
            bristle(ctx, ex + (dy ? t : dx * 16), ey + (dx ? t : dy * 16), r.range(10, 20), 6, dx ? 1.57 : 0, rim, 0.3, r);
          }
          ctx.globalCompositeOperation = 'source-over';
        }
      }
    }

    // the kit's breaches and windows: the wall is cut to the mask, a window's glass laid in, and the frame over the hole
    if (this.kit) {
      for (const b of L.bays) {
        if (b.kind !== 'open' || b.x + b.w < X0 - 1 || b.x > X0 + CH + 1 || b.y + b.h < Y0 - 1 || b.y > Y0 + CH + 1) continue;
        const name = b.art ?? `breaches/${b.w}x${b.h}`;
        ctx.globalCompositeOperation = 'destination-out';
        ctx.drawImage(this.kit.cut(name + '-opening-mask'), b.x * C, b.y * C, b.w * C, b.h * C);
        ctx.globalCompositeOperation = 'source-over';
        if (b.glass) ctx.drawImage(this.kit.art(name + '-glass'), b.x * C, b.y * C, b.w * C, b.h * C);
        ctx.drawImage(this.kit.art(name + '-frame'), b.x * C, b.y * C, b.w * C, b.h * C);
      }
    }

    if (!this.kit) this.overlay(ctx, X0, Y0, (x, y) => {
      const n = fbm(x * 0.11, y * 0.09, 3, 23);
      if (n > 0.58) return `rgba(${w.stain[0]},${clamp((n - 0.58) * 1.8, 0, 0.3)})`;
      if (n < 0.36) return `rgba(${w.stain[1]},${clamp((0.36 - n) * 1.2, 0, 0.18)})`;
      return null;
    });
    // the back darkens where the ground stands in front of it, and a deeper shadow pools on the floor line
    const AO = [0.9, 0.5, 0.26, 0.11, 0.03];
    this.overlay(ctx, X0, Y0, (x, y) => {
      if (!inb(x, y)) return `rgb(${this.deep[0]},${this.deep[1]},${this.deep[2]})`;
      const o = L.open[y * L.w + x];
      if (L.at(x, y) === T.RollGap) return 'rgba(4,5,8,0.85)';
      return o < AO.length ? `rgba(5,7,10,${AO[o]})` : null;
    });
    for (let y = Y0; y < Y0 + CH; y++) {
      for (let x = X0; x < X0 + CH; x++) {
        if (L.wall(x, y) || !L.wall(x, y + 1)) continue;
        const g = ctx.createLinearGradient(0, y * C + C - 26, 0, y * C + C);
        g.addColorStop(0, 'rgba(3,4,7,0)');
        g.addColorStop(1, 'rgba(3,4,7,0.55)');
        ctx.save();
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = g;
        ctx.fillRect(x * C, y * C + C - 26, C, 26);
        ctx.restore();
      }
    }

    // the big growth: each is drawn whole from its own seed, so neighbouring chunks agree where one crosses the seam
    for (const f of L.flora) {
      const half = f.h * 0.8 + 1.5;
      if (f.x + half < X0 || f.x - half > X0 + CH || f.y < Y0 || f.y - f.h - 1 > Y0 + CH) continue;
      this.plant(ctx, f);
    }

    for (let y = Y0 - 1; y <= Y0 + CH + 1; y++) {
      for (let x = X0; x < X0 + CH; x++) {
        if (L.at(x, y) !== T.Ladder) continue;
        this.ladder(ctx, x, y);
        // a ladder carries on behind the platform it climbs to
        if (L.at(x, y - 1) === T.OneWay) this.ladder(ctx, x, y - 1);
      }
    }
    ctx.restore();
  }

  private ladder(ctx: Ctx, x: number, y: number) {
    const px = x * C, py = y * C, W = this.wood;
    if (this.kit) { ctx.drawImage(this.kit.art('traversal/ladder'), px, py, C, C); return; }
    const r = new Rng(hash2(x, y, 57) * 1e9 + 1);
    if (this.w.ladder === 'rope') {
      // two ropes swinging a little out of true, the same curve from cell to cell
      const off = (yy: number) => Math.sin(yy / 46 + x) * 1.6;
      ctx.lineCap = 'butt';
      for (const rx of [px + 11, px + C - 11]) {
        for (const [col, lw] of [['rgba(8,7,6,0.9)', 6], ['rgb(142,124,86)', 3.4]] as [string, number][]) {
          ctx.strokeStyle = col;
          ctx.lineWidth = lw;
          ctx.beginPath();
          for (let k = 0; k <= 6; k++) { const yy = py + (k / 6) * C; if (k) ctx.lineTo(rx + off(yy), yy); else ctx.moveTo(rx + off(yy), yy); }
          ctx.stroke();
        }
      }
      for (let k = 0; k < 3; k++) {
        const ry = py + 8 + k * 16, o = off(ry);
        ctx.fillStyle = 'rgba(8,7,6,0.9)';
        ctx.fillRect(px + 7 + o, ry - 1, C - 14, 7);
        ctx.fillStyle = rgbCss(shade(W[3], r.range(0.8, 1.1)));
        ctx.fillRect(px + 8 + o, ry, C - 16, 4.6);
        ctx.fillStyle = 'rgba(255,220,170,0.28)';
        ctx.fillRect(px + 8 + o, ry, C - 16, 1.2);
      }
      return;
    }
    for (const rx of [px + 9, px + C - 14]) {
      ctx.fillStyle = 'rgba(8,7,8,0.9)';
      ctx.fillRect(rx - 1.5, py, 8, C);
      ctx.fillStyle = rgbCss(shade(W[2], r.range(0.9, 1.15)));
      ctx.fillRect(rx, py, 5, C);
      ctx.fillStyle = 'rgba(255,220,170,0.28)';
      ctx.fillRect(rx, py, 1.5, C);
    }
    for (let k = 0; k < 3; k++) {
      const ry = py + 6 + k * 16 + r.range(-1, 1);
      ctx.fillStyle = 'rgba(8,7,8,0.9)';
      ctx.fillRect(px + 8, ry - 1, C - 16, 7);
      ctx.fillStyle = rgbCss(shade(W[3], r.range(0.85, 1.15)));
      ctx.fillRect(px + 9, ry, C - 18, 4.5);
      ctx.fillStyle = 'rgba(255,220,170,0.3)';
      ctx.fillRect(px + 9, ry, C - 18, 1.2);
    }
  }

  // ---- the big growth ------------------------------------------------------------------------------------------------------------

  private plant(ctx: Ctx, f: Flora) {
    const list = this.kit?.def.growth[f.kind];
    if (list) {
      // the kit's sprite: the largest that fits the height this one grew to, standing on its bottom centre
      const imgs = list.map(n => this.kit!.art(n)), K = C / TILE;
      let img = imgs[0], s = Math.min(1, (f.h * TILE) / img.height);
      for (const q of imgs) if (q.height <= (f.h + 0.05) * TILE) { img = q; s = 1; }
      const pw = img.width * K * s, ph = img.height * K * s;
      ctx.save();
      ctx.translate(f.x * C, f.y * C);
      if (f.seed & 1) ctx.scale(-1, 1);
      ctx.drawImage(img, -pw / 2, -ph, pw, ph);
      ctx.restore();
      return;
    }
    if (f.kind === 'machine' || f.kind === 'stump' || f.kind === 'railing') return;
    const r = new Rng(f.seed + 1), x = f.x * C, base = f.y * C, h = f.h * C;
    const G = this.growth, W = this.wood;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    /** A limb: a tapering stroke from a to b, bent by `bend`, dark with a lit side. */
    const limb = (ax: number, ay: number, bx: number, by: number, w0: number, w1: number, bend: number, col: RGB) => {
      const mx = (ax + bx) / 2 + bend, my = (ay + by) / 2, n = 7;
      for (const [k, dx, c] of [[1, 0, shade(col, 0.5)], [0.6, -w0 * 0.14, col]] as [number, number, RGB][]) {
        ctx.fillStyle = rgbCss(c);
        for (let i = 0; i <= n * 3; i++) {
          const t = i / (n * 3), u = 1 - t;
          const qx = u * u * ax + 2 * u * t * mx + t * t * bx, qy = u * u * ay + 2 * u * t * my + t * t * by;
          ctx.beginPath();
          ctx.arc(qx + dx, qy, Math.max(0.6, lerp(w0, w1, t) * 0.5 * k), 0, TAU);
          ctx.fill();
        }
      }
    };
    /** A mass of leaves: dark clumps, then lighter ones up and to the left of them, then loose leaves on the rim. */
    const crown = (cx: number, cy: number, rx: number, ry: number, n: number) => {
      const lumps: [number, number, number][] = [];
      for (let i = 0; i < n; i++) {
        const a = r.range(0, TAU), d = Math.sqrt(r.next());
        lumps.push([cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d * 0.9, r.range(0.28, 0.46) * Math.min(rx, ry)]);
      }
      for (const [lx, ly, lr] of lumps) { ctx.fillStyle = rgbCss(shade(G[0], 0.62)); blobPath(ctx, lx, ly + lr * 0.15, lr * 1.08, r, 0.22, 9); ctx.fill(); }
      for (const [lx, ly, lr] of lumps) { ctx.fillStyle = rgbCss(shade(G[r.int(0, 1)], r.range(0.8, 1))); blobPath(ctx, lx - lr * 0.1, ly - lr * 0.12, lr * 0.86, r, 0.25, 9); ctx.fill(); }
      for (const [lx, ly, lr] of lumps) {
        for (let i = Math.round(lr / 3); i > 0; i--) {
          const a = r.range(Math.PI * 0.9, Math.PI * 1.9), d = r.range(0.2, 0.95) * lr;
          dab(ctx, lx + Math.cos(a) * d, ly + Math.sin(a) * d, r.range(2.5, 5.5), r.range(1.8, 3.4), r.range(-0.7, 0.7), shade(G[r.int(1, 3)], r.range(0.8, 1.05)), r.range(0.6, 0.95));
        }
      }
    };
    const glow = (gx: number, gy: number, rad: number, col: RGB, a: number) => {
      const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, rad);
      g.addColorStop(0, rgbCss(col, a));
      g.addColorStop(1, rgbCss(col, 0));
      ctx.fillStyle = g;
      ctx.fillRect(gx - rad, gy - rad, rad * 2, rad * 2);
    };

    if (f.kind === 'tree') {
      const lean = r.range(-0.12, 0.12) * h, tw = 7 + h * 0.035, top = base - h * 0.62;
      const bark = shade(W[1], 0.8);
      // roots gripping the ground
      for (const s of [-1, 1]) limb(x + s * tw * 0.2, base - h * 0.06, x + s * tw * r.range(1.1, 1.8), base + 2, tw * 0.6, 2, 0, bark);
      limb(x, base, x + lean, top, tw * 1.25, tw * 0.6, r.range(-0.05, 0.05) * h, bark);
      for (let i = r.int(2, 3); i > 0; i--) {
        const t = r.range(0.55, 0.95), s = r.chance(0.5) ? -1 : 1, bx0 = x + lean * t, by0 = base - h * 0.62 * t;
        limb(bx0, by0, bx0 + s * h * r.range(0.14, 0.26), by0 - h * r.range(0.12, 0.24), tw * 0.5, 2, 0, bark);
      }
      crown(x + lean, base - h * 0.74, h * 0.34, h * 0.25, Math.round(9 + f.h * 1.2));
    } else if (f.kind === 'bush') {
      crown(x, base - h * 0.42, h * 0.62, h * 0.42, 6);
    } else if (f.kind === 'mangrove') {
      // a trunk standing on arched roots, bare forked branches, moss hanging off them
      const bark = shade(W[4] ?? W[0], 0.9), tw = 6 + h * 0.03, lean = r.range(-0.16, 0.16) * h, knee = base - h * r.range(0.2, 0.3);
      for (let i = r.int(4, 6); i > 0; i--) {
        const s = i % 2 ? -1 : 1, reach = s * r.range(0.5, 1.5) * C;
        limb(x + s * 2, knee - r.range(0, h * 0.12), x + reach, base + 2, tw * 0.55, 2.4, s * r.range(6, 22), bark);
      }
      const topX = x + lean, topY = base - h * 0.7;
      limb(x, knee + 6, topX, topY, tw * 1.2, tw * 0.6, r.range(-0.08, 0.08) * h, bark);
      const tips: [number, number][] = [];
      for (let i = r.int(3, 4); i > 0; i--) {
        const s = i % 2 ? -1 : 1, t = r.range(0.6, 1), bx0 = x + lean * t, by0 = knee + (topY - knee) * t;
        const ex = bx0 + s * h * r.range(0.16, 0.34), ey = by0 - h * r.range(0.1, 0.26);
        limb(bx0, by0, ex, ey, tw * 0.5, 2, s * -6, bark);
        tips.push([ex, ey], [(bx0 + ex) / 2, (by0 + ey) / 2]);
        if (r.chance(0.7)) { const fx = ex + s * h * r.range(0.04, 0.12), fy = ey - h * r.range(0.04, 0.12); limb(ex, ey, fx, fy, 2.6, 1.2, 0, bark); tips.push([fx, fy]); }
      }
      for (const [tx, ty] of tips) {
        // a hank of moss: a string of dabs, thinning as it falls
        const len = r.range(0.1, 0.3) * h, n = Math.max(3, Math.round(len / 6));
        for (let k = 0; k < n; k++) dab(ctx, tx + r.range(-2, 2) + Math.sin(k * 0.7) * 2, ty + (k / n) * len, lerp(5, 1.6, k / n), 4.4, 0, shade(G[r.int(0, 2)], r.range(0.6, 0.95)), 0.85);
        if (r.chance(0.5)) { ctx.fillStyle = rgbCss(shade(G[0], 0.7)); blobPath(ctx, tx, ty - 4, r.range(8, 16), r, 0.3, 8, 0.6); ctx.fill(); }
      }
    } else if (f.kind === 'reeds') {
      for (let i = r.int(6, 10); i > 0; i--) {
        const bx = x + r.range(-0.5, 0.5) * C, bh = h * r.range(0.55, 1), lean = r.range(-0.18, 0.18) * bh;
        ctx.strokeStyle = rgbCss(shade(G[r.int(0, 2)], r.range(0.7, 1.05)));
        ctx.lineWidth = r.range(1.6, 2.8);
        ctx.beginPath(); ctx.moveTo(bx, base); ctx.quadraticCurveTo(bx + lean * 0.2, base - bh * 0.6, bx + lean, base - bh); ctx.stroke();
        if (r.chance(0.4)) {
          ctx.save();
          ctx.translate(bx + lean * 0.86, base - bh * 0.9);
          ctx.rotate(lean / bh);
          ctx.fillStyle = 'rgb(18,13,10)'; ctx.beginPath(); ctx.ellipse(0, 0, 3.6, 9, 0, 0, TAU); ctx.fill();
          ctx.fillStyle = rgbCss(shade(W[1], 0.95)); ctx.beginPath(); ctx.ellipse(-0.5, 0, 2.5, 7.6, 0, 0, TAU); ctx.fill();
          ctx.restore();
        }
      }
    } else if (f.kind === 'column') {
      // a stalagmite: a ragged spire with one lit flank, and a smaller one beside it
      for (const [ox, k] of [[0, 1], [r.range(0.35, 0.6) * C * (r.chance(0.5) ? 1 : -1), r.range(0.3, 0.55)]] as [number, number][]) {
        const hh = h * k, bw = (10 + hh * 0.2) * (k < 1 ? 0.8 : 1), cx = x + ox, tip = cx + r.range(-4, 4);
        const path = (c: Ctx) => {
          c.moveTo(cx - bw, base + 1);
          c.quadraticCurveTo(cx - bw * 0.45, base - hh * 0.35, tip - 2, base - hh);
          c.lineTo(tip + 2, base - hh);
          c.quadraticCurveTo(cx + bw * 0.5, base - hh * 0.3, cx + bw, base + 1);
          c.closePath();
        };
        painted(ctx, path, cx - bw, base - hh, bw * 2, hh, shade(this.rock[1], 0.8), r, { strokes: Math.round(hh / 5), dir: 1.4, spread: 0.3, contrast: 0.9, strokeLen: 26, strokeWid: 7, edge: 0.6, rim: 0.2 });
      }
    } else if (f.kind === 'shroom') {
      const g = f.glow ? ([f.glow[0] * 255, f.glow[1] * 255, f.glow[2] * 255] as RGB) : G[3];
      for (const [ox, k] of [[0, 1], [r.range(0.4, 0.7) * C * (r.chance(0.5) ? 1 : -1), r.range(0.4, 0.65)], [r.range(-0.3, 0.3) * C, r.range(0.25, 0.4)]] as [number, number][]) {
        const hh = h * k, cx = x + ox, lean = r.range(-0.12, 0.12) * hh, capW = hh * r.range(0.34, 0.46) + 8, capH = capW * r.range(0.5, 0.7), ty = base - hh + capH * 0.5;
        limb(cx, base, cx + lean, ty, 4 + hh * 0.05, 3 + hh * 0.03, lean * 0.5, [196, 190, 176]);
        glow(cx + lean, ty, capW * 2.2, g, 0.26);
        // the cap: dark gills below, a dome above that is lit from inside
        ctx.fillStyle = rgbCss(shade(g, 0.28));
        ctx.beginPath(); ctx.ellipse(cx + lean, ty, capW, capH * 0.34, 0, 0, TAU); ctx.fill();
        const dome = ctx.createLinearGradient(0, ty - capH, 0, ty);
        dome.addColorStop(0, rgbCss(mixRgb(g, [255, 255, 255], 0.55)));
        dome.addColorStop(1, rgbCss(shade(g, 0.6)));
        ctx.fillStyle = dome;
        ctx.beginPath(); ctx.ellipse(cx + lean, ty, capW, capH, 0, Math.PI, TAU); ctx.closePath(); ctx.fill();
        for (let i = r.int(3, 6); i > 0; i--) dab(ctx, cx + lean + r.range(-0.7, 0.7) * capW, ty - r.range(0.2, 0.8) * capH, r.range(1.6, 3.4), r.range(1.2, 2.4), 0, [255, 255, 255], 0.55);
      }
    } else if (f.kind === 'crystal') {
      const g = f.glow ? ([f.glow[0] * 255, f.glow[1] * 255, f.glow[2] * 255] as RGB) : ([170, 230, 255] as RGB);
      glow(x, base - h * 0.45, h * 1.1, g, 0.3);
      const n = r.int(4, 6);
      for (let i = 0; i < n; i++) {
        const a = lerp(-0.75, 0.75, n > 1 ? i / (n - 1) : 0.5) + r.range(-0.12, 0.12), len = h * r.range(0.45, 1) * (1 - Math.abs(a) * 0.35), wd = r.range(5, 9) + len * 0.05;
        ctx.save();
        ctx.translate(x + a * 9, base + 2);
        ctx.rotate(a);
        // a six-sided prism seen edge on: a dark face, a lit face, a bright spine between them
        const face = (x0: number, x1: number, c0: RGB, c1: RGB) => {
          const gr = ctx.createLinearGradient(0, 0, 0, -len);
          gr.addColorStop(0, rgbCss(c0)); gr.addColorStop(1, rgbCss(c1));
          ctx.fillStyle = gr;
          ctx.beginPath(); ctx.moveTo(x0, 0); ctx.lineTo(x0, -len + wd * 0.9); ctx.lineTo(0, -len); ctx.lineTo(x1, -len + wd * 0.9); ctx.lineTo(x1, 0); ctx.closePath(); ctx.fill();
        };
        ctx.fillStyle = 'rgba(6,8,14,0.85)';
        ctx.beginPath(); ctx.moveTo(-wd - 1.5, 0); ctx.lineTo(-wd - 1.5, -len + wd * 0.9); ctx.lineTo(0, -len - 2.5); ctx.lineTo(wd + 1.5, -len + wd * 0.9); ctx.lineTo(wd + 1.5, 0); ctx.closePath(); ctx.fill();
        face(-wd, 0, shade(g, 0.45), mixRgb(g, [255, 255, 255], 0.5));
        face(0, wd, shade(g, 0.25), shade(g, 0.8));
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.fillRect(-0.8, -len + 2, 1.6, len - 2);
        ctx.restore();
      }
    }
    ctx.restore();
  }
}
