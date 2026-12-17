// The level's stone is painted into chunk textures on demand: one layer behind the action (back wall, ladders)
// and one in front of it (solid walls and platforms). Blood is painted into the same canvases, so it stays put,
// is clipped to the masonry for free, and costs nothing to draw afterwards.

import * as Phaser from 'phaser';
import { CELL, DEPTH, T } from '../config';
import { Level } from '../level/Level';
import { Rng, clamp, fbm, hash2, rgbCss, shade } from '../core/util';
import { Ctx, MOSS, ROCK, WOOD, bristle, blobPath, ctxOf, dab, makeCanvas } from './paint';

export const CH = 10; // cells per chunk side
const PX = CH * CELL;
const MAX_CHUNKS = 54;
const DARK = 'rgb(9,11,18)';
const DARK_INT = 0x090b12;

interface Decal { layer: 0 | 1; img: HTMLCanvasElement; x: number; y: number; w: number; h: number; rot: number; alpha: number }
interface Layer { canvas: HTMLCanvasElement; ctx: Ctx; tex: Phaser.Textures.CanvasTexture; img: Phaser.GameObjects.Image; dirty: boolean }
interface Chunk {
  cx: number; cy: number; key: string; used: number;
  front: Layer | null; back: Layer | null;
  fill: Phaser.GameObjects.Image | null;
}

let uid = 0;

export class Chunks {
  private chunks = new Map<number, Chunk>();
  private decals = new Map<number, Decal[]>();
  private rockPat: CanvasPattern;
  private backPat: CanvasPattern;
  private woodPat: CanvasPattern;
  private small = makeCanvas(CH + 2, CH + 2);
  private frame = 0;
  private cw: number;
  private chh: number;

  constructor(private scene: Phaser.Scene, private level: Level, macros: { rock: HTMLCanvasElement; back: HTMLCanvasElement; wood: HTMLCanvasElement }) {
    const probe = ctxOf(makeCanvas(2, 2));
    this.rockPat = probe.createPattern(macros.rock, 'repeat')!;
    this.backPat = probe.createPattern(macros.back, 'repeat')!;
    this.woodPat = probe.createPattern(macros.wood, 'repeat')!;
    this.cw = Math.ceil(level.w / CH);
    this.chh = Math.ceil(level.h / CH);
  }

  /** Bakes what the camera needs (a few chunks per call), uploads painted decals and drops chunks far away. */
  update(viewX: number, viewY: number, viewW: number, viewH: number, budget = 2) {
    this.frame++;
    const x0 = Math.floor(viewX / PX) - 1, x1 = Math.floor((viewX + viewW) / PX) + 1;
    const y0 = Math.floor(viewY / PX) - 1, y1 = Math.floor((viewY + viewH) / PX) + 1;
    const mx = (viewX + viewW / 2) / PX - 0.5, my = (viewY + viewH / 2) / PX - 0.5;
    const need: { cx: number; cy: number; d: number }[] = [];
    for (let cy = y0; cy <= y1; cy++) {
      for (let cx = x0; cx <= x1; cx++) {
        if (cx < 0 || cy < 0 || cx >= this.cw || cy >= this.chh) continue;
        const c = this.chunks.get(cy * this.cw + cx);
        if (c) c.used = this.frame;
        else need.push({ cx, cy, d: Math.hypot(cx - mx, cy - my) });
      }
    }
    need.sort((a, b) => a.d - b.d);
    for (let i = 0; i < Math.min(budget, need.length); i++) this.bake(need[i].cx, need[i].cy);

    let uploads = 0;
    for (const c of this.chunks.values()) {
      for (const l of [c.front, c.back]) {
        if (l && l.dirty && uploads < 3) { l.tex.refresh(); l.dirty = false; uploads++; }
      }
    }
    if (this.chunks.size > MAX_CHUNKS) this.evict();
    return need.length;
  }

  /** Bakes everything around a point right now (used once at level start so nothing pops in). */
  prewarm(viewX: number, viewY: number, viewW: number, viewH: number) {
    while (this.update(viewX, viewY, viewW, viewH, 64) > 64) { /* keep going */ }
  }

  private evict() {
    const list = [...this.chunks.values()].sort((a, b) => a.used - b.used);
    for (let i = 0; i < list.length - MAX_CHUNKS + 6; i++) {
      const c = list[i];
      if (c.used >= this.frame - 2) break;
      this.dispose(c);
      this.chunks.delete(c.cy * this.cw + c.cx);
    }
  }

  private dispose(c: Chunk) {
    for (const l of [c.front, c.back]) {
      if (!l) continue;
      l.img.destroy();
      this.scene.textures.remove(l.tex.key);
    }
    c.fill?.destroy();
  }

  destroy() {
    for (const c of this.chunks.values()) this.dispose(c);
    this.chunks.clear();
    this.decals.clear();
  }

  // ---- decals -------------------------------------------------------------------------------------------------------------------

  /** Paints `img` onto the masonry at a world position. layer 0 = back wall, 1 = front walls. */
  stamp(layer: 0 | 1, img: HTMLCanvasElement, x: number, y: number, w: number, h: number, rot: number, alpha: number) {
    const r = Math.max(w, h) * 0.75;
    const cx0 = Math.floor((x - r) / PX), cx1 = Math.floor((x + r) / PX), cy0 = Math.floor((y - r) / PX), cy1 = Math.floor((y + r) / PX);
    const d: Decal = { layer, img, x, y, w, h, rot, alpha };
    for (let cy = cy0; cy <= cy1; cy++) {
      for (let cx = cx0; cx <= cx1; cx++) {
        if (cx < 0 || cy < 0 || cx >= this.cw || cy >= this.chh) continue;
        const id = cy * this.cw + cx;
        let list = this.decals.get(id);
        if (!list) this.decals.set(id, (list = []));
        list.push(d);
        if (list.length > 140) list.shift();
        const c = this.chunks.get(id);
        if (c) this.drawDecal(c, d);
      }
    }
  }

  private drawDecal(c: Chunk, d: Decal) {
    const l = d.layer ? c.front : c.back;
    if (!l) return;
    const ctx = l.ctx;
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    ctx.globalAlpha = d.alpha;
    ctx.translate(d.x - c.cx * PX, d.y - c.cy * PX);
    ctx.rotate(d.rot);
    ctx.drawImage(d.img, -d.w / 2, -d.h / 2, d.w, d.h);
    ctx.restore();
    l.dirty = true;
  }

  // ---- baking -------------------------------------------------------------------------------------------------------------------

  private makeLayer(c: Chunk, depth: number): Layer {
    const canvas = makeCanvas(PX, PX);
    const key = `chunk${uid++}`;
    const tex = this.scene.textures.addCanvas(key, canvas)!;
    const img = this.scene.add.image(c.cx * PX, c.cy * PX, key).setOrigin(0).setDepth(depth);
    return { canvas, ctx: ctxOf(canvas), tex, img, dirty: true };
  }

  private bake(cx: number, cy: number) {
    const L = this.level;
    const X0 = cx * CH, Y0 = cy * CH;
    const c: Chunk = { cx, cy, key: '', used: this.frame, front: null, back: null, fill: null };
    this.chunks.set(cy * this.cw + cx, c);

    let anyWall = false, anyOpen = false, anyShallow = false, anyPlat = false;
    for (let y = Y0 - 1; y <= Y0 + CH; y++) {
      for (let x = X0 - 1; x <= X0 + CH; x++) {
        if (L.wall(x, y)) {
          anyWall = true;
          if (x >= 0 && y >= 0 && x < L.w && y < L.h && L.dist[y * L.w + x] < 6) anyShallow = true;
        } else {
          anyOpen = true;
          if (L.at(x, y) === T.OneWay) anyPlat = true;
        }
      }
    }
    if (anyWall && !anyShallow && !anyOpen) {
      // deep rock: one flat dark quad, no canvas
      c.fill = this.scene.add.image(cx * PX, cy * PX, 'white').setOrigin(0).setDisplaySize(PX, PX).setTint(DARK_INT).setDepth(DEPTH.frontWall);
      return;
    }
    if (anyOpen) {
      c.back = this.makeLayer(c, DEPTH.backWall);
      this.paintBack(c.back.ctx, X0, Y0);
    }
    if (anyWall || anyPlat) {
      c.front = this.makeLayer(c, DEPTH.frontWall);
      this.paintFront(c.front.ctx, X0, Y0);
    }
    const list = this.decals.get(cy * this.cw + cx);
    if (list) for (const d of list) this.drawDecal(c, d);
  }

  /** Smooth per-cell overlay: a tiny canvas (one pixel per cell) scaled up over the chunk, only onto painted pixels. */
  private cellOverlay(ctx: Ctx, X0: number, Y0: number, fn: (x: number, y: number) => string | null) {
    const sctx = ctxOf(this.small);
    sctx.clearRect(0, 0, CH + 2, CH + 2);
    for (let j = 0; j < CH + 2; j++) {
      for (let i = 0; i < CH + 2; i++) {
        const col = fn(X0 - 1 + i, Y0 - 1 + j);
        if (col) { sctx.fillStyle = col; sctx.fillRect(i, j, 1, 1); }
      }
    }
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(this.small, (X0 - 1) * CELL, (Y0 - 1) * CELL, (CH + 2) * CELL, (CH + 2) * CELL);
    ctx.restore();
  }

  private paintFront(ctx: Ctx, X0: number, Y0: number) {
    const L = this.level, C = CELL;
    ctx.save();
    ctx.translate(-X0 * C, -Y0 * C);

    // 1. masonry
    ctx.fillStyle = this.rockPat;
    for (let y = Y0; y < Y0 + CH; y++) {
      let run = -1;
      for (let x = X0; x <= X0 + CH; x++) {
        const w = x < X0 + CH && L.wall(x, y);
        if (w && run < 0) run = x;
        if (!w && run >= 0) { ctx.fillRect(run * C, y * C, (x - run) * C, C); run = -1; }
      }
    }
    // rock bulging a little past the grid on walls and ceilings, so edges are not ruler-straight
    for (let y = Y0 - 1; y <= Y0 + CH; y++) {
      for (let x = X0 - 1; x <= X0 + CH; x++) {
        if (!L.wall(x, y)) continue;
        const r = new Rng(hash2(x, y, 7) * 1e9);
        ctx.fillStyle = this.rockPat;
        if (!L.wall(x - 1, y) && L.at(x - 1, y) !== T.RollGap) for (let k = 0; k < 2; k++) { const py = y * C + r.range(6, C - 6); blobPath(ctx, x * C + 1, py, r.range(4, 8), r, 0.3, 6, 1.6); ctx.fill(); }
        if (!L.wall(x + 1, y) && L.at(x + 1, y) !== T.RollGap) for (let k = 0; k < 2; k++) { const py = y * C + r.range(6, C - 6); blobPath(ctx, x * C + C - 1, py, r.range(4, 8), r, 0.3, 6, 1.6); ctx.fill(); }
        if (!L.wall(x, y + 1) && L.at(x, y + 1) === T.Air) for (let k = 0; k < 2; k++) { const px = x * C + r.range(6, C - 6); blobPath(ctx, px, y * C + C - 1, r.range(5, 9), r, 0.3, 6, 0.6); ctx.fill(); }
      }
    }

    // 2. colour drift across the level: damp green and warm patches
    this.cellOverlay(ctx, X0, Y0, (x, y) => {
      const n = fbm(x * 0.07, y * 0.07, 3, 5);
      if (n > 0.56) return `rgba(70,110,80,${clamp((n - 0.56) * 1.6, 0, 0.3)})`;
      if (n < 0.4) return `rgba(150,110,80,${clamp((0.4 - n) * 1.1, 0, 0.2)})`;
      return null;
    });

    // 3. the mass falls into darkness away from open air
    const DK = [0, 0, 0.34, 0.62, 0.84, 0.95, 1, 1, 1, 1];
    this.cellOverlay(ctx, X0, Y0, (x, y) => {
      if (x < 0 || y < 0 || x >= L.w || y >= L.h) return DARK;
      const d = L.dist[y * L.w + x];
      return d >= 2 ? `rgba(9,11,18,${DK[d]})` : null;
    });

    // 4. edges
    for (let y = Y0 - 1; y <= Y0 + CH; y++) {
      for (let x = X0 - 1; x <= X0 + CH; x++) {
        if (L.wall(x, y)) this.paintEdges(ctx, x, y);
      }
    }

    // 5. platforms
    for (let y = Y0; y < Y0 + CH; y++) {
      for (let x = X0 - 1; x <= X0 + CH; x++) {
        if (L.at(x, y) === T.OneWay) this.paintPlank(ctx, x, y);
      }
    }
    ctx.restore();
  }

  private paintEdges(ctx: Ctx, x: number, y: number) {
    const L = this.level, C = CELL;
    const px = x * C, py = y * C;
    const r = new Rng(hash2(x, y, 3) * 1e9 + 1);
    const open = (ax: number, ay: number) => !L.wall(ax, ay);
    const up = open(x, y - 1), down = open(x, y + 1), left = open(x - 1, y), right = open(x + 1, y);
    if (!up && !down && !left && !right) return;

    ctx.save();
    ctx.beginPath();
    ctx.rect(px - 10, py - 18, C + 20, C + 34);
    ctx.clip();

    if (left) {
      // faces the light: a cool sheen and a crisp dark contour
      const g = ctx.createLinearGradient(px, 0, px + 12, 0);
      g.addColorStop(0, 'rgba(180,196,226,0.22)');
      g.addColorStop(1, 'rgba(180,196,226,0)');
      ctx.fillStyle = g;
      ctx.fillRect(px, py, 12, C);
      ctx.fillStyle = 'rgba(5,6,12,0.6)';
      ctx.fillRect(px - 1, py, 2, C);
    }
    if (right) {
      const g = ctx.createLinearGradient(px + C - 16, 0, px + C, 0);
      g.addColorStop(0, 'rgba(5,7,14,0)');
      g.addColorStop(1, 'rgba(5,7,14,0.5)');
      ctx.fillStyle = g;
      ctx.fillRect(px + C - 16, py, 16, C);
      ctx.fillStyle = 'rgba(5,6,12,0.65)';
      ctx.fillRect(px + C - 1, py, 2, C);
    }
    if (down) {
      // underside in shadow
      const g = ctx.createLinearGradient(0, py + C - 20, 0, py + C);
      g.addColorStop(0, 'rgba(4,5,10,0)');
      g.addColorStop(1, 'rgba(4,5,10,0.66)');
      ctx.fillStyle = g;
      ctx.fillRect(px, py + C - 20, C, 20);
      if (L.at(x, y + 1) === T.Air && r.chance(0.3)) {
        // a tooth of stone or a drip of moss
        const tx = px + r.range(8, C - 8), tl = r.range(6, 15), tw = r.range(3, 6);
        ctx.fillStyle = r.chance(0.5) ? rgbCss(shade(ROCK[2], 0.7)) : rgbCss(MOSS[4]);
        ctx.beginPath();
        ctx.moveTo(tx - tw, py + C - 1);
        ctx.lineTo(tx + tw, py + C - 1);
        ctx.lineTo(tx + r.range(-2, 2), py + C + tl);
        ctx.closePath();
        ctx.fill();
      }
    }
    if (up) {
      const above = L.at(x, y - 1);
      // worn cap: lighter band, bright lip, dark seam beneath
      ctx.fillStyle = 'rgba(196,202,222,0.13)';
      ctx.fillRect(px, py, C, 10);
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fillRect(px, py + 10, C, 1.5);
      let sx = px;
      while (sx < px + C) {
        const seg = r.range(10, 26);
        ctx.fillStyle = `rgba(236,228,210,${r.range(0.36, 0.62)})`;
        ctx.fillRect(sx, py, Math.min(seg, px + C - sx), 2.2);
        sx += seg + r.range(1, 5);
      }
      const m = fbm(x * 0.16, y * 0.3, 3, 11);
      if (m > 0.47 && above !== T.RollGap) {
        const k = clamp((m - 0.47) * 5, 0, 1);
        const n = Math.round(4 + k * 7);
        for (let i = 0; i < n; i++) dab(ctx, px + r.range(0, C), py + r.range(1, 7), r.range(5, 11), r.range(2.5, 5), r.range(-0.2, 0.2), shade(r.pick(MOSS), r.range(0.8, 1.15)), r.range(0.6, 0.95));
        if (above === T.Air) {
          // grass standing in front of whoever walks here
          ctx.lineCap = 'round';
          const blades = Math.round(3 + k * 9);
          for (let i = 0; i < blades; i++) {
            const bx = px + r.range(1, C - 1), bh = r.range(5, 14 + k * 5), lean = r.range(-5, 5);
            ctx.strokeStyle = rgbCss(shade(r.pick(MOSS), r.range(0.85, 1.35)));
            ctx.lineWidth = r.range(1.4, 2.6);
            ctx.beginPath();
            ctx.moveTo(bx, py + 3);
            ctx.quadraticCurveTo(bx + lean * 0.3, py - bh * 0.6, bx + lean, py - bh);
            ctx.stroke();
          }
        }
      } else if (r.chance(0.25) && above === T.Air) {
        // loose grit
        for (let i = 0; i < 3; i++) dab(ctx, px + r.range(4, C - 4), py - 1, r.range(1.5, 3.2), r.range(1.2, 2.2), 0, shade(r.pick(ROCK), 1.2), 0.9);
      }
    }
    ctx.restore();
  }

  private paintPlank(ctx: Ctx, x: number, y: number) {
    const L = this.level, C = CELL;
    const px = x * C, py = y * C, TH = 13;
    const r = new Rng(hash2(x, y, 19) * 1e9 + 1);
    const leftEnd = L.at(x - 1, y) !== T.OneWay, rightEnd = L.at(x + 1, y) !== T.OneWay;
    // soft shadow beneath
    const g = ctx.createLinearGradient(0, py + TH, 0, py + TH + 12);
    g.addColorStop(0, 'rgba(0,0,0,0.42)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(px, py + TH, C, 12);
    const x0 = px - (leftEnd && !L.wall(x - 1, y) ? 3 : 0), x1 = px + C + (rightEnd && !L.wall(x + 1, y) ? 3 : 0);
    ctx.fillStyle = this.woodPat;
    ctx.fillRect(x0, py, x1 - x0, TH);
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(x0, py + TH - 3, x1 - x0, 3);
    ctx.fillStyle = 'rgba(255,226,180,0.4)';
    ctx.fillRect(x0, py, x1 - x0, 2);
    ctx.fillStyle = 'rgba(10,8,8,0.7)';
    ctx.fillRect(px + C - 1, py + 1, 1.5, TH - 2);
    if (leftEnd) ctx.fillRect(x0, py, 2, TH);
    if (rightEnd) ctx.fillRect(x1 - 2, py, 2, TH);
    // nails
    ctx.fillStyle = 'rgba(20,20,26,0.9)';
    ctx.fillRect(px + 5, py + 4, 2.4, 2.4);
    ctx.fillRect(px + C - 8, py + 4, 2.4, 2.4);
    // brackets where a platform meets a wall, or a hanging strut at a free end
    const iron = 'rgb(38,40,50)';
    ctx.strokeStyle = iron;
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    if (leftEnd && L.wall(x - 1, y)) { ctx.beginPath(); ctx.moveTo(px + 1, py + TH + 18); ctx.lineTo(px + 20, py + TH); ctx.stroke(); }
    if (rightEnd && L.wall(x + 1, y)) { ctx.beginPath(); ctx.moveTo(px + C - 1, py + TH + 18); ctx.lineTo(px + C - 20, py + TH); ctx.stroke(); }
    if (r.chance(0.12)) {
      bristle(ctx, px + C / 2, py + TH + 3, 14, 5, 1.5, MOSS[1], 0.7, r);
    }
  }

  private paintBack(ctx: Ctx, X0: number, Y0: number) {
    const L = this.level, C = CELL;
    ctx.save();
    ctx.translate(-X0 * C, -Y0 * C);
    const holeAt = (x: number, y: number) => x >= 0 && y >= 0 && x < L.w && y < L.h && L.hole[y * L.w + x] === 1;
    // back wall exists behind every open cell that is not a breach, and one cell under the rock so chipped edges are never see-through
    const hasBack = (x: number, y: number) => {
      if (x < 0 || y < 0 || x >= L.w || y >= L.h) return false;
      if (L.wall(x, y)) return L.dist[y * L.w + x] <= 1;
      return !holeAt(x, y);
    };

    ctx.fillStyle = this.backPat;
    for (let y = Y0; y < Y0 + CH; y++) {
      let run = -1;
      for (let x = X0; x <= X0 + CH; x++) {
        const w = x < X0 + CH && hasBack(x, y);
        if (w && run < 0) run = x;
        if (!w && run >= 0) { ctx.fillRect(run * C, y * C, (x - run) * C, C); run = -1; }
      }
    }
    // ragged breach edges: bite into the wall along every hole boundary, then lay a broken rim of lit bricks
    for (let y = Y0 - 1; y <= Y0 + CH; y++) {
      for (let x = X0 - 1; x <= X0 + CH; x++) {
        if (!holeAt(x, y)) continue;
        const r = new Rng(hash2(x, y, 41) * 1e9 + 1);
        const sides: [number, number][] = [[-1, 0], [1, 0], [0, -1], [0, 1]];
        for (const [dx, dy] of sides) {
          if (holeAt(x + dx, y + dy) || L.wall(x + dx, y + dy)) continue;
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
            bristle(ctx, ex + (dy ? t : dx * 16), ey + (dx ? t : dy * 16), r.range(10, 20), 6, dx ? 1.57 : 0, [96, 122, 150], 0.4, r);
          }
          ctx.globalCompositeOperation = 'source-over';
        }
      }
    }

    // damp and moss stains
    this.cellOverlay(ctx, X0, Y0, (x, y) => {
      const n = fbm(x * 0.11, y * 0.09, 3, 23);
      if (n > 0.58) return `rgba(40,84,70,${clamp((n - 0.58) * 1.8, 0, 0.34)})`;
      if (n < 0.36) return `rgba(96,66,60,${clamp((0.36 - n) * 1.2, 0, 0.2)})`;
      return null;
    });

    // contact shadow: the wall darkens where stone stands in front of it
    const AO = [0.9, 0.5, 0.26, 0.11, 0.03];
    this.cellOverlay(ctx, X0, Y0, (x, y) => {
      if (x < 0 || y < 0 || x >= L.w || y >= L.h) return DARK;
      const o = L.open[y * L.w + x];
      if (L.at(x, y) === T.RollGap) return 'rgba(4,5,10,0.85)';
      return o < AO.length ? `rgba(5,7,14,${AO[o]})` : null;
    });
    // and a deeper shadow pooled on the floor line
    for (let y = Y0; y < Y0 + CH; y++) {
      for (let x = X0; x < X0 + CH; x++) {
        if (L.wall(x, y) || !L.wall(x, y + 1)) continue;
        const g = ctx.createLinearGradient(0, y * C + C - 26, 0, y * C + C);
        g.addColorStop(0, 'rgba(3,4,9,0)');
        g.addColorStop(1, 'rgba(3,4,9,0.55)');
        ctx.save();
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = g;
        ctx.fillRect(x * C, y * C + C - 26, C, 26);
        ctx.restore();
      }
    }

    // ladders
    for (let y = Y0 - 1; y <= Y0 + CH; y++) {
      for (let x = X0; x < X0 + CH; x++) {
        if (L.at(x, y) !== T.Ladder) continue;
        const px = x * C, py = y * C;
        const r = new Rng(hash2(x, y, 57) * 1e9 + 1);
        for (const rx of [px + 9, px + C - 14]) {
          ctx.fillStyle = 'rgba(8,7,8,0.9)';
          ctx.fillRect(rx - 1.5, py, 8, C);
          ctx.fillStyle = rgbCss(shade(WOOD[2], r.range(0.9, 1.15)));
          ctx.fillRect(rx, py, 5, C);
          ctx.fillStyle = 'rgba(255,220,170,0.28)';
          ctx.fillRect(rx, py, 1.5, C);
        }
        for (let k = 0; k < 3; k++) {
          const ry = py + 6 + k * 16 + r.range(-1, 1);
          ctx.fillStyle = 'rgba(8,7,8,0.9)';
          ctx.fillRect(px + 8, ry - 1, C - 16, 7);
          ctx.fillStyle = rgbCss(shade(WOOD[3], r.range(0.85, 1.15)));
          ctx.fillRect(px + 9, ry, C - 18, 4.5);
          ctx.fillStyle = 'rgba(255,220,170,0.3)';
          ctx.fillRect(px + 9, ry, C - 18, 1.2);
        }
      }
    }
    ctx.restore();
  }
}
