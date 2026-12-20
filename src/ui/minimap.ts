// The map of where the hero has been: a small one in the bottom-right corner that follows him, and the whole level's
// explored map while Tab is held. A room shows once he sets foot in it; corridors and shafts fill in around him as he
// passes (REVEAL). Landmarks he has seen are marked: the way down, waystones, chests, gear left lying, rest-stop folk.

import type { Level } from '../level/Level';
import type { World } from '../game/world';

/** Map tuning. `reveal` cells around him are uncovered as he goes; `px` is the corner map's pixels per cell. */
export const MAP = { reveal: 7, px: 4, w: 232, h: 150 };

const COL = {
  air: [26, 30, 40, 235], wall: [118, 128, 146, 255], ledge: [160, 168, 184, 255], ladder: [196, 160, 96, 255],
};
const MARK: Record<string, string> = { door: '#ffb060', tele: '#9ad8ff', chest: '#ffd27a', gear: '#ffe2a8', shop: '#ffd27a', npc: '#b6f0c0', gate: '#d06a5a' };

export class Minimap {
  private seen: Uint8Array;
  /** The level at one pixel per cell, filled in as it is seen. */
  private art: HTMLCanvasElement;
  private img: ImageData;
  private dirty = true;
  private corner: HTMLCanvasElement;
  private full: HTMLElement;
  private fullCanvas: HTMLCanvasElement;
  private lastCell = -1;
  private open = false;
  /** The box round everything seen so far. */
  private box = { x0: 1e9, y0: 1e9, x1: -1, y1: -1 };

  constructor(private L: Level) {
    this.seen = new Uint8Array(L.w * L.h);
    this.art = document.createElement('canvas');
    this.art.width = L.w; this.art.height = L.h;
    this.img = this.art.getContext('2d')!.createImageData(L.w, L.h);
    const hud = document.getElementById('hud')!;
    hud.querySelector('.minimap')?.remove();
    hud.querySelector('.fullmap')?.remove();
    this.corner = document.createElement('canvas');
    this.corner.className = 'minimap';
    hud.appendChild(this.corner);
    this.full = document.createElement('div');
    this.full.className = 'fullmap';
    this.full.innerHTML = '<canvas></canvas><p><span style="--c:#ffb060">The way down</span><span style="--c:#9ad8ff">Waystone</span><span style="--c:#ffd27a">Chest or wares</span><span style="--c:#ffe2a8">Gear</span><kbd>Tab</kbd></p>';
    hud.appendChild(this.full);
    this.fullCanvas = this.full.querySelector('canvas')!;
  }

  /** Uncovers one cell, and the drawn colour it gets. */
  private see(x: number, y: number) {
    const L = this.L;
    if (x < 0 || y < 0 || x >= L.w || y >= L.h) return;
    const i = y * L.w + x;
    if (this.seen[i]) return;
    this.seen[i] = 1;
    const B = this.box;
    if (x < B.x0) B.x0 = x; if (x > B.x1) B.x1 = x; if (y < B.y0) B.y0 = y; if (y > B.y1) B.y1 = y;
    // walls show only where they face open space, so the map draws the outline of where he can go
    let c: number[] | null;
    if (L.solid(x, y)) {
      c = !L.solid(x - 1, y) || !L.solid(x + 1, y) || !L.solid(x, y - 1) || !L.solid(x, y + 1) ? COL.wall : null;
    } else if (L.ladder(x, y)) c = COL.ladder;
    else if (L.oneWayTop(x, y)) c = COL.ledge;
    else c = COL.air;
    if (!c) return;
    const d = this.img.data, k = i * 4;
    d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = c[3];
    this.dirty = true;
  }

  update(w: World, mapHeld: boolean) {
    const L = this.L, b = w.player.body, cx = Math.floor(b.x), cy = Math.floor(b.y - 0.5);
    const cell = cy * L.w + cx;
    if (cell !== this.lastCell) {
      this.lastCell = cell;
      // the room he stands in, the whole of it (and the wall round it) the first time
      const room = L.roomOf(cx, cy);
      if (room && !room.visited) {
        room.visited = true;
        for (let y = room.y - 1; y <= room.y + room.h; y++) for (let x = room.x - 1; x <= room.x + room.w; x++) this.see(x, y);
      }
      const R = MAP.reveal;
      for (let y = cy - R; y <= cy + R; y++) for (let x = cx - R; x <= cx + R; x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= R * R) this.see(x, y);
    }
    if (this.dirty) { this.art.getContext('2d')!.putImageData(this.img, 0, 0); this.dirty = false; }
    this.drawCorner(w, b.x, b.y - 0.8);
    if (mapHeld !== this.open) { this.open = mapHeld; this.full.classList.toggle('on', mapHeld); }
    if (this.open) this.drawFull(w, b.x, b.y - 0.8);
  }

  private marks(w: World, ctx: CanvasRenderingContext2D, ox: number, oy: number, s: number, r: number) {
    for (const m of w.pickups.mapMarks()) {
      if (!this.seen[Math.floor(m.y - 0.5) * this.L.w + Math.floor(m.x)]) continue;
      const x = (m.x - ox) * s, y = (m.y - 0.6 - oy) * s;
      ctx.fillStyle = '#05060a';
      ctx.beginPath(); ctx.arc(x, y, r + 1.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = MARK[m.kind];
      if (m.kind === 'door') { ctx.fillRect(x - r, y - r * 1.3, r * 2, r * 2.4); }
      else if (m.kind === 'tele') { ctx.beginPath(); ctx.moveTo(x, y - r * 1.4); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r * 1.4); ctx.lineTo(x - r, y); ctx.closePath(); ctx.fill(); }
      else { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
    }
  }

  private hero(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, facing: number) {
    ctx.fillStyle = '#05060a';
    ctx.beginPath(); ctx.arc(x, y, r + 2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff5a4a';
    ctx.beginPath(); ctx.moveTo(x + facing * r * 1.5, y); ctx.lineTo(x - facing * r, y - r); ctx.lineTo(x - facing * r, y + r); ctx.closePath(); ctx.fill();
  }

  private fit(c: HTMLCanvasElement, wCss: number, hCss: number) {
    const dpr = Math.min(2, window.devicePixelRatio || 1), W = Math.round(wCss * dpr), H = Math.round(hCss * dpr);
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; c.style.width = wCss + 'px'; c.style.height = hCss + 'px'; }
    return dpr;
  }

  private drawCorner(w: World, hx: number, hy: number) {
    const c = this.corner, dpr = this.fit(c, MAP.w, MAP.h), ctx = c.getContext('2d')!;
    const s = MAP.px * dpr, vw = c.width / s, vh = c.height / s, ox = hx - vw / 2, oy = hy - vh / 2;
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.art, ox, oy, vw, vh, 0, 0, c.width, c.height);
    this.marks(w, ctx, ox, oy, s, 2.6 * dpr);
    this.hero(ctx, (hx - ox) * s, (hy - oy) * s, 3.2 * dpr, w.player.facing);
  }

  private drawFull(w: World, hx: number, hy: number) {
    const L = this.L, wCss = Math.min(window.innerWidth * 0.86, 1500), hCss = Math.min(window.innerHeight * 0.72, wCss * L.h / L.w);
    const c = this.fullCanvas, dpr = this.fit(c, wCss, hCss), ctx = c.getContext('2d')!;
    // the explored part of the level, fitted to the screen
    let { x0, y0, x1, y1 } = this.box;
    if (x1 < x0) return;
    x0 -= 4; y0 -= 4; x1 += 5; y1 += 5;
    const s = Math.min(c.width / (x1 - x0), c.height / (y1 - y0), 9 * dpr);
    const ox = x0 - (c.width / s - (x1 - x0)) / 2, oy = y0 - (c.height / s - (y1 - y0)) / 2;
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.art, ox, oy, c.width / s, c.height / s, 0, 0, c.width, c.height);
    this.marks(w, ctx, ox, oy, s, Math.max(3, s * 0.45));
    this.hero(ctx, (hx - ox) * s, (hy - oy) * s, Math.max(4, s * 0.5), w.player.facing);
  }

  destroy() { this.corner.remove(); this.full.remove(); }
}
