// The level is painted into chunk textures on demand: one layer behind the action (wall skins, windows, bays,
// ladders) and one in front of it (the structural tileset and the catwalks). Blood is painted into the same canvases,
// so it stays put, is clipped to the surfaces for free, and costs nothing to draw afterwards.

import * as Phaser from 'phaser';
import { CELL, DEPTH, T } from '../config';
import { Level } from '../level/Level';
import { WARD_HALL, type BackPiece } from '../level/districts';
import { hash2 } from '../core/util';
import { Ctx, ctxOf, makeCanvas } from './paint';
import { WildPainter } from './wild';
import {
  CORNER_SIZE, DRESS, pieceSrc, backArt, backKey, lookSkins, recessKey, Drawable, washedTexture, FILL_CSS, groundKey, FILL_INT, washInto, washedColor, MASK_TO_INDEX, OPENINGS, PHASES_KEY, RECESS, RUNS, Run, SHAPE, SKINS, SkinName, patchKey, placeKey, terrainKey, TILE, TRAVERSAL, U, WINDOWS,
  cornerKey, kitImage, maskCut, openingFrame, phaseSource, recessFrame, windowGlass,
} from './kit';

export const CH = 10; // cells per chunk side
const PX = CH * CELL;
/** Chunk textures hold U art pixels per cell: about one per screen pixel at the capped render height. */
const RES = U / CELL;
const TEX = PX * RES;
const MAX_CHUNKS = 40;
/**
 * How the chunks reach the graphics card without stalling a frame (the old way in brackets).
 * bakePerFrame: new chunks painted in one frame while playing (2). Each is painted first and sent to the card once
 * (it was sent blank, then again painted). patchUploads: blood and scorch send only the patch they touched, not the
 * whole 720 x 720 image (false). sendPerFrame: painted layers sent to the card in one frame; the rest wait in line, and
 * no new chunk is painted while two wait (all at once, in the frame they were painted). patchStep: patches are rounded up to this many pixels, so their scratch canvases
 * are reused. patchPixels: the most patch pixels sent in one frame; the rest wait for the next.
 */
export const CHUNK_UPLOAD = { bakePerFrame: 1, sendPerFrame: 1, patchUploads: true, patchStep: 32, patchPixels: 720 * 720 };
/** Kit art pixels to world pixels. */
const K = CELL / TILE;
const DARK = FILL_CSS;
const DARK_INT = FILL_INT;

interface Decal { layer: 0 | 1; img: HTMLCanvasElement; x: number; y: number; w: number; h: number; rot: number; alpha: number }
/** `rect` is the part repainted since it was last sent (texture pixels: x0, y0, x1, y1); `tex` and `img` come once it is painted. */
interface Layer { canvas: HTMLCanvasElement; ctx: Ctx; tex: Phaser.Textures.CanvasTexture | null; img: Phaser.GameObjects.Image | null; depth: number; dirty: boolean; rect: number[] | null }
interface Chunk {
  cx: number; cy: number; key: string; used: number;
  front: Layer | null; back: Layer | null;
  fill: Phaser.GameObjects.Image | null;
}

let uid = 0;

export class Chunks {
  private chunks = new Map<number, Chunk>();
  private decals = new Map<number, Decal[]>();
  private skinPat: CanvasPattern[] = [];
  private phases: Drawable;
  private small = makeCanvas(CH + 2, CH + 2);
  /** Where a freshly painted layer is repainted in the district's colours. */
  private scratch: HTMLCanvasElement | null = null;
  /** A station look's own ground tiles (Look.ground), drawn unwashed in place of the station's. */
  private ground: Drawable | null = null;
  private groundFill = DARK;
  private dark = DARK_INT;
  /** Set in a place that is not the station: it paints the chunks instead of the kit. */
  private wild: WildPainter | null = null;
  private frame = 0;
  private cw: number;
  private chh: number;

  constructor(private scene: Phaser.Scene, private level: Level, skins: Record<SkinName, HTMLCanvasElement>) {
    const probe = ctxOf(makeCanvas(2, 2));
    // sheets are drawn at U px per cell; the pattern is scaled so one cell of sheet covers one cell of world
    const m = new DOMMatrix().scale(1 / RES);
    // a look with back walls of its own uses them (the station's, washed, where a piece has not come back)
    const own = lookSkins(scene, level.look, U, skins);
    for (const name of SKINS) {
      const p = probe.createPattern(own[name], 'repeat')!;
      p.setTransform(m);
      this.skinPat.push(p);
    }
    this.phases = kitImage(scene, PHASES_KEY);
    const look = level.look;
    if (look.wild) {
      const tiles = look.wild.terrain ? kitImage(scene, terrainKey(look.id)) : null;
      const def = look.wild.kit;
      const kit = def ? { def, art: (file: string) => kitImage(scene, placeKey(look.id, file)), cut: (file: string) => maskCut(scene, placeKey(look.id, file)) } : null;
      const patches = tiles ? (look.wild.patches ?? []).map((_, i) => kitImage(scene, patchKey(look.id, i))) : [];
      const ground = {
        tufts: tiles ? (look.wild.tufts ?? []).map(f => kitImage(scene, groundKey(f))) : [],
        plates: tiles ? (look.wild.plates ?? []).map(p => kitImage(scene, groundKey(p.file))) : [],
      };
      this.wild = new WildPainter(level, look.wild, look.id, RES, CH, (ctx, X0, Y0, fn) => this.cellOverlay(ctx, X0, Y0, fn), tiles, (x, y) => this.shape(x, y), patches, kit, ground);
      this.dark = parseInt(look.wild.deep.slice(1), 16);
    }
    if (look.washAmt > 0 || look.tone.toLowerCase() !== '#ffffff') {
      this.scratch = makeCanvas(TEX, TEX);
      this.dark = washedColor(DARK_INT, look.wash, look.washAmt, look.tone);
    }
    if (look.ground && !look.wild) {
      this.ground = kitImage(scene, terrainKey(look.id));
      this.groundFill = look.ground.deep;
      this.dark = parseInt(look.ground.deep.slice(1), 16);
    }
    this.cw = Math.ceil(level.w / CH);
    this.chh = Math.ceil(level.h / CH);
  }

  /** Bakes what the camera needs (a few chunks per call), uploads painted decals and drops chunks far away. */
  update(viewX: number, viewY: number, viewW: number, viewH: number, budget = CHUNK_UPLOAD.bakePerFrame) {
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
    const rush = budget > CHUNK_UPLOAD.bakePerFrame; // prewarm: everything now
    for (let i = 0; i < Math.min(budget, need.length) && (rush || this.waiting.length < 2); i++) this.bake(need[i].cx, need[i].cy);
    // painted layers go to the card in turn, nearest first, so no frame sends more than one
    for (let sent = 0; this.waiting.length && (rush || sent < CHUNK_UPLOAD.sendPerFrame);) {
      const { c, l } = this.waiting.shift()!;
      if (this.chunks.get(c.cy * this.cw + c.cx) !== c) continue; // dropped while it waited
      this.finish(c, l);
      sent++;
    }

    let uploads = 0, pixels = 0;
    for (const c of this.chunks.values()) {
      for (const l of [c.front, c.back]) {
        if (!l || !l.dirty || !l.tex) continue;
        if (CHUNK_UPLOAD.patchUploads && l.rect) {
          const r = l.rect, n = (r[2] - r[0]) * (r[3] - r[1]);
          if (pixels > 0 && pixels + n > CHUNK_UPLOAD.patchPixels) continue;
          if (this.sendPatch(l)) { pixels += n; continue; }
        }
        if (uploads >= 3) continue;
        l.tex.refresh(); l.dirty = false; l.rect = null; uploads++;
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
      if (!l || !l.tex) continue;
      l.img!.destroy();
      this.scene.textures.remove(l.tex.key);
    }
    c.fill?.destroy();
  }

  destroy() {
    for (const c of this.chunks.values()) this.dispose(c);
    this.chunks.clear();
    this.decals.clear();
    this.waiting.length = 0;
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
    if (!l.tex) return; // still being baked: it is sent whole when done
    // the box the rotated decal can cover, in texture pixels, added to what waits to be sent
    const half = Math.hypot(d.w, d.h) / 2 + 2, mx = (d.x - c.cx * PX) * RES, my = (d.y - c.cy * PX) * RES, hr = half * RES;
    const x0 = Math.max(0, Math.floor(mx - hr)), y0 = Math.max(0, Math.floor(my - hr)), x1 = Math.min(TEX, Math.ceil(mx + hr)), y1 = Math.min(TEX, Math.ceil(my + hr));
    if (x1 <= x0 || y1 <= y0) return;
    if (!l.dirty) l.rect = [x0, y0, x1, y1];
    else if (l.rect) { const r = l.rect; r[0] = Math.min(r[0], x0); r[1] = Math.min(r[1], y0); r[2] = Math.max(r[2], x1); r[3] = Math.max(r[3], y1); }
    l.dirty = true;
  }

  /** Painted layers not yet sent to the card. */
  private waiting: { c: Chunk; l: Layer }[] = [];
  /** Scratch canvases for patches, by size. */
  private patches = new Map<string, HTMLCanvasElement>();

  /** Sends only the repainted part of a layer to its texture. False when it cannot, and the whole layer must go. */
  private sendPatch(l: Layer): boolean {
    const renderer = this.scene.renderer as Phaser.Renderer.WebGL.WebGLRenderer;
    const wrap = (l.tex!.source[0] as any).glTexture, gl = renderer.gl;
    if (!gl || !wrap || !wrap.webGLTexture) return false;
    const step = CHUNK_UPLOAD.patchStep, r = l.rect!;
    let w = Math.ceil((r[2] - r[0]) / step) * step, h = Math.ceil((r[3] - r[1]) / step) * step;
    w = Math.min(w, TEX); h = Math.min(h, TEX);
    const x = Math.max(0, Math.min(r[0], TEX - w)), y = Math.max(0, Math.min(r[1], TEX - h));
    const key = w + 'x' + h;
    let pc = this.patches.get(key);
    if (!pc) { pc = makeCanvas(w, h); this.patches.set(key, pc); }
    const pctx = pc.getContext('2d')!;
    pctx.globalCompositeOperation = 'copy';
    pctx.imageSmoothingEnabled = false;
    pctx.drawImage(l.canvas, x, y, w, h, 0, 0, w, h);
    renderer.glTextureUnits.bind(wrap, 0);
    renderer.glWrapper.updateTexturing({ texturing: { flipY: wrap.flipY, premultiplyAlpha: wrap.pma } } as any);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, x, wrap.flipY ? TEX - y - h : y, gl.RGBA, gl.UNSIGNED_BYTE, pc);
    l.dirty = false;
    l.rect = null;
    return true;
  }

  // ---- baking -------------------------------------------------------------------------------------------------------------------

  /** A layer's canvas; its texture comes in `finish`, once it is painted, so it goes to the card once. */
  private makeLayer(c: Chunk, depth: number): Layer {
    const canvas = makeCanvas(TEX, TEX);
    const ctx = ctxOf(canvas);
    ctx.scale(RES, RES); // everything below draws in world pixels
    ctx.imageSmoothingQuality = 'high';
    return { canvas, ctx, tex: null, img: null, depth, dirty: false, rect: null };
  }

  private finish(c: Chunk, l: Layer) {
    const key = `chunk${uid++}`;
    l.tex = this.scene.textures.addCanvas(key, l.canvas)!;
    l.img = this.scene.add.image(c.cx * PX, c.cy * PX, key).setOrigin(0).setScale(1 / RES).setDepth(l.depth);
  }

  private bake(cx: number, cy: number) {
    const L = this.level;
    const X0 = cx * CH, Y0 = cy * CH;
    const c: Chunk = { cx, cy, key: '', used: this.frame, front: null, back: null, fill: null };
    this.chunks.set(cy * this.cw + cx, c);

    // open air within two cells matters: surface runs feather that far into the solid
    let anyWall = false, nearOpen = false, anyOpen = false, anyPlat = false;
    for (let y = Y0 - 2; y <= Y0 + CH + 1; y++) {
      for (let x = X0 - 2; x <= X0 + CH + 1; x++) {
        const inner = x >= X0 - 1 && x <= X0 + CH && y >= Y0 - 1 && y <= Y0 + CH;
        if (L.wall(x, y)) {
          if (inner) anyWall = true;
          // a ground-kit panel reaching deep into the rock needs the chunk painted too
          if (inner && x >= 0 && y >= 0 && x < L.w && y < L.h && L.plated[y * L.w + x]) nearOpen = true;
          continue;
        }
        nearOpen = true;
        if (inner) {
          anyOpen = true;
          if (L.at(x, y) === T.OneWay) anyPlat = true;
        }
      }
    }
    if (anyWall && !nearOpen) {
      // deep terrain is one flat colour in this tileset: a single quad, no canvas
      c.fill = this.scene.add.image(cx * PX, cy * PX, 'white').setOrigin(0).setDisplaySize(PX, PX).setTint(this.dark).setDepth(DEPTH.frontWall);
      return;
    }
    if (anyOpen) {
      c.back = this.makeLayer(c, DEPTH.backWall);
      this.paintBack(c.back.ctx, X0, Y0);
      // a look with back walls of its own has them washed piece by piece already
      if (!this.level.look.back) this.wash(c.back);
    }
    if (anyWall || anyPlat) {
      c.front = this.makeLayer(c, DEPTH.frontWall);
      this.paintFront(c.front.ctx, X0, Y0);
      if (!this.ground) this.wash(c.front);
    }
    const list = this.decals.get(cy * this.cw + cx);
    if (list) for (const d of list) this.drawDecal(c, d);
    if (c.back) this.waiting.push({ c, l: c.back });
    if (c.front) this.waiting.push({ c, l: c.front });
  }

  /** Repaints a freshly baked layer in the district's colours. Blood and scorch land afterwards and keep their own. */
  private wash(l: Layer) {
    if (!this.scratch) return;
    const look = this.level.look;
    washInto(ctxOf(this.scratch), TEX, TEX, l.canvas, look.wash, look.washAmt, look.tone);
    const ctx = l.ctx;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'copy';
    ctx.drawImage(this.scratch, 0, 0);
    ctx.restore();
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
    ctx.drawImage(this.small, (X0 - 1) * CELL, (Y0 - 1) * CELL, (CH + 2) * CELL, (CH + 2) * CELL);
    ctx.restore();
  }

  /** Which of the 47 shapes a cell takes, from its eight neighbours; -1 for a cell that is not terrain. */
  private shape(x: number, y: number): number {
    const L = this.level;
    if (!L.wall(x, y)) return -1;
    const n = L.wall(x, y - 1), e = L.wall(x + 1, y), s = L.wall(x, y + 1), w = L.wall(x - 1, y);
    let m = (n ? 1 : 0) | (e ? 4 : 0) | (s ? 16 : 0) | (w ? 64 : 0);
    if (n && e && L.wall(x + 1, y - 1)) m |= 2;
    if (e && s && L.wall(x + 1, y + 1)) m |= 8;
    if (s && w && L.wall(x - 1, y + 1)) m |= 32;
    if (w && n && L.wall(x - 1, y - 1)) m |= 128;
    return MASK_TO_INDEX[m];
  }

  private paintFront(ctx: Ctx, X0: number, Y0: number) {
    if (this.wild) { this.wild.paintFront(ctx, X0, Y0); return; }
    const L = this.level, C = CELL, scene = this.scene;
    ctx.save();
    ctx.translate(-X0 * C, -Y0 * C);

    // 1. the structural tiles. Shapes are worked out for a margin too, because runs and corners look at neighbours.
    const M = 3, SW = CH + M * 2;
    const shapes = new Int8Array(SW * SW);
    for (let y = 0; y < SW; y++) for (let x = 0; x < SW; x++) shapes[y * SW + x] = this.shape(X0 - M + x, Y0 - M + y);
    const sh = (x: number, y: number) => shapes[(y - Y0 + M) * SW + (x - X0 + M)];
    ctx.fillStyle = this.groundFill;
    const tiles = this.ground ?? this.phases;
    for (let y = Y0; y < Y0 + CH; y++) {
      for (let x = X0; x < X0 + CH; x++) {
        const idx = sh(x, y);
        if (idx < 0) continue;
        if (idx === SHAPE.fill) { ctx.fillRect(x * C, y * C, C, C); continue; }
        const [sx, sy] = phaseSource(idx, x, y);
        ctx.drawImage(tiles, sx, sy, TILE, TILE, x * C, y * C, C, C);
      }
    }
    // a look's own ground carries its own trims: only the catwalks go over it, in the look's colours
    if (this.ground) { this.paintCatwalks(ctx, X0, Y0, true); ctx.restore(); return; }

    // 2. longer cuts of the original art over straight edges, clipped to the tiles. Starts are tied to world
    //    coordinates so neighbouring chunks agree.
    ctx.globalCompositeOperation = 'source-atop';
    const run = (r: Run, wx: number, wy: number, flip = false) => {
      const img = kitImage(scene, r.key);
      if (!flip) { ctx.drawImage(img, wx, wy, r.w * K, r.h * K); return; }
      ctx.save();
      ctx.translate(wx + r.w * K, wy);
      ctx.scale(-1, 1);
      ctx.drawImage(img, 0, 0, r.w * K, r.h * K);
      ctx.restore();
    };
    const all = (x: number, y: number, dx: number, dy: number, n: number, s: number) => {
      for (let i = 0; i < n; i++) if (sh(x + dx * i, y + dy * i) !== s) return false;
      return true;
    };
    const mod = (v: number, n: number) => ((v % n) + n) % n;
    for (let y = Y0 - 2; y < Y0 + CH; y++) {
      for (let x = X0 - 2; x <= X0 + CH; x++) {
        const s = sh(x, y), hv = hash2(x, y, 301);
        if (s === SHAPE.floor && mod(x, 3) === 0 && all(x, y, 1, 0, 3, s)) {
          if (hv < 0.5) run(RUNS.deckService, x * C, y * C + 2 * K);
          else if (hv < 0.72) run(RUNS.deckExit, x * C, y * C + 2 * K);
        } else if (s === SHAPE.ceiling && mod(x, 3) === 0 && all(x, y, 1, 0, 3, s)) {
          if (hv < 0.55) run(RUNS.ceil3, x * C, (y + 1) * C - 34 * K);
          else if (hv < 0.8) run(RUNS.ceil2, x * C, (y + 1) * C - 35 * K);
        } else if (s === SHAPE.wallRightFacing) {
          if (mod(y, 3) === 0 && all(x, y, 0, 1, 3, s) && hv < 0.5) run(RUNS.wallRivets, (x + 1) * C - 163 * K, y * C);
        } else if (s === SHAPE.wallLeftFacing) {
          if (mod(y, 3) === 0 && all(x, y, 0, 1, 3, s) && hv < 0.3) run(RUNS.wallRivets, x * C + 2 * K, y * C, true);
          else if (mod(y, 2) === 0 && all(x, y, 0, 1, 2, s) && hv > 0.55) run(RUNS.wallBrace, x * C + 2 * K, y * C);
        } else if (s === SHAPE.post) {
          if (mod(y, 2) === 0 && all(x, y, 0, 1, 2, s) && hv < 0.6) run(RUNS.wallPressure, (x + 1) * C - 130 * K, y * C);
        }
      }
    }
    ctx.globalCompositeOperation = 'source-over';

    // 3. mitered corner inserts on every grid vertex where the terrain turns
    const cs = CORNER_SIZE * K;
    for (let vy = Y0; vy <= Y0 + CH; vy++) {
      for (let vx = X0; vx <= X0 + CH; vx++) {
        const a = sh(vx - 1, vy - 1) >= 0, b = sh(vx, vy - 1) >= 0, c = sh(vx - 1, vy) >= 0, d = sh(vx, vy) >= 0;
        const n = +a + +b + +c + +d;
        let name = '';
        if (n === 3) name = 'inside-' + (!a ? 'nw' : !b ? 'ne' : !c ? 'sw' : 'se');
        else if (n === 1) name = 'outside-' + (a ? 'se' : b ? 'sw' : c ? 'ne' : 'nw');
        if (name) ctx.drawImage(kitImage(scene, cornerKey(name)), vx * C - cs / 2, vy * C - cs / 2, cs, cs);
      }
    }

    // 4. catwalks
    this.paintCatwalks(ctx, X0, Y0, false);
    ctx.restore();
  }

  /** The kit's deck pieces, capped where an end hangs free, flush where an end meets a wall; washed is for a layer left unwashed. */
  private paintCatwalks(ctx: Ctx, X0: number, Y0: number, washed: boolean) {
    const L = this.level, C = CELL, scene = this.scene, look = L.look;
    const deckH = TRAVERSAL.catwalkH * K;
    // a look's own deck pieces, as painted (catwalkLeft and so on), else the station's
    const own = (name: string) => (look.pieces?.pieces[name] && scene.textures.exists(pieceSrc(look.id, name)) ? pieceSrc(look.id, name) : null);
    const piece = (key: string) => {
      const name = Object.entries(TRAVERSAL).find(([, v]) => v === key)?.[0];
      const mine = name ? own(name) : null;
      return kitImage(scene, mine ?? (washed ? washedTexture(scene, key, look.wash, look.washAmt, look.tone) : key));
    };
    const middleB = own('catwalkMiddleB');
    // a hall with its backdrop painted has its catwalks and stairs in the painting
    const painted = WARD_HALL.art ? L.halls() : [];
    const inHall = (x: number, y: number) => painted.some(h => x >= h.x && x < h.x + h.w && y >= h.y && y < h.y + h.h);
    for (let y = Y0; y < Y0 + CH; y++) {
      for (let x = X0 - 1; x <= X0 + CH; x++) {
        if (L.at(x, y) !== T.OneWay || inHall(x, y)) continue;
        const le = L.at(x - 1, y) !== T.OneWay, re = L.at(x + 1, y) !== T.OneWay;
        const wl = le && L.wall(x - 1, y), wr = re && L.wall(x + 1, y);
        const px = x * C, py = y * C;
        const freeL = le && !wl, freeR = re && !wr;
        if (freeL && freeR) {
          // a deck one cell long: the left half of one end piece and the right half of the other
          ctx.drawImage(piece(TRAVERSAL.catwalkLeft), 0, 0, TILE / 2, TRAVERSAL.catwalkH, px, py, C / 2, deckH);
          ctx.drawImage(piece(TRAVERSAL.catwalkRight), TILE / 2, 0, TILE / 2, TRAVERSAL.catwalkH, px + C / 2, py, C / 2, deckH);
        } else if (!freeL && !freeR && middleB && hash2(x, y, 23) < 0.3) ctx.drawImage(kitImage(scene, middleB), px, py, C, deckH);
        else ctx.drawImage(piece(freeL ? TRAVERSAL.catwalkLeft : freeR ? TRAVERSAL.catwalkRight : TRAVERSAL.catwalkMiddle), px, py, C, deckH);
      }
    }
  }

  private paintBack(ctx: Ctx, X0: number, Y0: number) {
    if (this.wild) { this.wild.paintBack(ctx, X0, Y0); return; }
    const L = this.level, C = CELL, scene = this.scene, art = backArt(scene, L.look);
    ctx.save();
    ctx.translate(-X0 * C, -Y0 * C);
    const inb = (x: number, y: number) => x >= 0 && y >= 0 && x < L.w && y < L.h;
    // a wall skin stands behind every open cell that is not a viewport, and one cell under the terrain,
    // because the tiles are cut away at their mitered corners
    const hasBack = (x: number, y: number) => {
      if (!inb(x, y)) return false;
      const i = y * L.w + x;
      if (L.hole[i]) return false;
      return L.wall(x, y) ? L.dist[i] <= 1 : true;
    };
    for (let s = 0; s < SKINS.length; s++) {
      ctx.fillStyle = this.skinPat[s];
      for (let y = Y0; y < Y0 + CH; y++) {
        let start = -1;
        for (let x = X0; x <= X0 + CH; x++) {
          const on = x < X0 + CH && hasBack(x, y) && (L.skin[y * L.w + x] || 1) === s + 1;
          if (on && start < 0) start = x;
          if (!on && start >= 0) { ctx.fillRect(start * C, y * C, (x - start) * C, C); start = -1; }
        }
      }
    }

    // windows and open bays: the wall is cut to the kit's mask and the frame is laid over the hole (glass gets a sheen).
    // recesses: something deeper shows inside a mitered frame: the machine hall, or one of the tileset's backdrop pieces.
    const cutAndFrame = (mask: string, frame: Drawable, sx: number, sw: number, sh: number, x: number, y: number, w: number, hh: number, glass: boolean) => {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.drawImage(maskCut(scene, mask), sx, 0, sw, sh, x, y, w, hh);
      ctx.globalCompositeOperation = 'source-over';
      if (glass) ctx.drawImage(windowGlass(scene, mask), sx, 0, sw, sh, x, y, w, hh);
      ctx.drawImage(frame, sx, 0, sw, sh, x, y, w, hh);
    };
    for (const b of L.bays) {
      if (b.x + b.w < X0 - 1 || b.x > X0 + CH + 1 || b.y + b.h < Y0 - 1 || b.y > Y0 + CH + 1) continue;
      const x = b.x * C, y = b.y * C, w = b.w * C, hh = b.h * C;
      if (b.kind === 'obs' || b.kind === 'ports' || b.kind === 'port') {
        const win = WINDOWS[b.kind], own = art.own(b.kind === 'port' ? 'ports' : b.kind);
        cutAndFrame(own ? own + '_mask' : win.mask, kitImage(scene, own ?? art.station(win.frame)), win.sx, win.w, win.h, x, y, w, hh, true);
        continue;
      }
      if (b.kind === 'open') {
        const o = OPENINGS.find(q => q.w === b.w) ?? OPENINGS[0], own = art.own(`open_${o.w}x${o.h}` as BackPiece);
        cutAndFrame(own ? own + '_mask' : o.mask, own ? kitImage(scene, own) : openingFrame(scene, art.station(o.frame)), 0, o.w * TILE, o.h * TILE, x, y, w, hh, false);
        continue;
      }
      // the frame's opening: inset from the bay's edge, with its corners cut at 45 degrees
      const i = RECESS.inset * K, c = RECESS.cut * K;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x + i + c, y + i);
      ctx.lineTo(x + w - i - c, y + i);
      ctx.lineTo(x + w - i, y + i + c);
      ctx.lineTo(x + w - i, y + hh - i - c);
      ctx.lineTo(x + w - i - c, y + hh - i);
      ctx.lineTo(x + i + c, y + hh - i);
      ctx.lineTo(x + i, y + hh - i - c);
      ctx.lineTo(x + i, y + i + c);
      ctx.closePath();
      ctx.clip();
      if (b.kind === 'cooling') {
        ctx.drawImage(kitImage(scene, art.own('cooling') ?? art.station(DRESS.coolingBay.key)), x, y, w, hh);
      } else if (b.kind === 'shaft') {
        const d = DRESS.shaftInfill, sc = w / d.w, srcH = Math.min(d.h, hh / sc);
        ctx.fillStyle = DARK;
        ctx.fillRect(x, y, w, hh);
        ctx.drawImage(kitImage(scene, art.own('shaft') ?? art.station(d.key)), 0, 0, d.w, srcH, x, y, w, srcH * sc);
      } else {
        ctx.fillStyle = this.skinPat[SKINS.indexOf('deep')];
        ctx.fillRect(x, y, w, hh);
      }
      // the recess sits back from the wall: its upper edge is in shadow
      const sh = ctx.createLinearGradient(0, y, 0, y + Math.min(hh, C * 1.2));
      sh.addColorStop(0, 'rgba(2,7,9,0.6)');
      sh.addColorStop(1, 'rgba(2,7,9,0)');
      ctx.fillStyle = sh;
      ctx.fillRect(x, y, w, Math.min(hh, C * 1.2));
      ctx.restore();
      ctx.drawImage(recessFrame(scene, b.w, b.h, art.own('recess') ? part => backKey(L.look.id, 'recess_' + part) : part => art.station(recessKey(part))), x, y, w, hh);
    }

    // contact shadow: the wall darkens where the structure stands in front of it
    const AO = [0.85, 0.42, 0.2, 0.08];
    this.cellOverlay(ctx, X0, Y0, (x, y) => {
      if (!inb(x, y)) return DARK;
      const o = L.open[y * L.w + x];
      if (L.at(x, y) === T.RollGap) return 'rgba(4,7,10,0.85)';
      return o < AO.length ? `rgba(5,9,12,${AO[o]})` : null;
    });
    // and a deeper shadow pooled on the floor line
    for (let y = Y0; y < Y0 + CH; y++) {
      for (let x = X0; x < X0 + CH; x++) {
        if (L.wall(x, y) || !L.wall(x, y + 1)) continue;
        const g = ctx.createLinearGradient(0, y * C + C - 26, 0, y * C + C);
        g.addColorStop(0, 'rgba(3,6,9,0)');
        g.addColorStop(1, 'rgba(3,6,9,0.5)');
        ctx.save();
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = g;
        ctx.fillRect(x * C, y * C + C - 26, C, 26);
        ctx.restore();
      }
    }

    // ladders: one kit cell each, the rails run on from cell to cell. A ladder carries on behind the catwalk it climbs
    // to (the deck is painted in front), and where it comes up level with a floor or a deck its rails stand a little proud
    // (a look's own ladder carries its own rails; the station's is washed with the walls when they are washed piece by piece)
    const ownLadder = L.look.pieces?.pieces.ladder && scene.textures.exists(pieceSrc(L.look.id, 'ladder')) ? L.look.pieces.pieces.ladder : null;
    const ladder = kitImage(scene, ownLadder ? pieceSrc(L.look.id, 'ladder') : art.station(TRAVERSAL.ladder));
    const [plain0, plain1] = ownLadder?.plain ?? TRAVERSAL.ladderPlain, stubH = (ownLadder?.stub ?? TRAVERSAL.ladderStub) * K;
    const rails = ownLadder?.rails ?? TRAVERSAL.ladderRails;
    const railTops = (x: number, bottom: number) => {
      ctx.drawImage(ladder, 0, plain0, TILE, plain1 - plain0, x * C, bottom - stubH, C, stubH);
      ctx.fillStyle = '#070d10';
      for (const [r0, r1] of rails) ctx.fillRect(x * C + r0 * K, bottom - stubH, (r1 - r0) * K, 1.3);
    };
    const deckOrFloor = (x: number, y: number) => L.wall(x, y) || L.at(x, y) === T.OneWay;
    for (let y = Y0 - 1; y <= Y0 + CH + 2; y++) {
      for (let x = X0; x < X0 + CH; x++) {
        if (L.at(x, y) !== T.Ladder) continue;
        ctx.drawImage(ladder, x * C, y * C, C, C);
        const above = L.at(x, y - 1);
        if (above === T.OneWay) {
          ctx.drawImage(ladder, x * C, (y - 1) * C, C, C);
          if (L.at(x, y - 2) === T.Air) railTops(x, (y - 1) * C);
        } else if (above === T.Air && (deckOrFloor(x - 1, y) || deckOrFloor(x + 1, y))) railTops(x, y * C);
      }
    }
    ctx.restore();
  }
}
