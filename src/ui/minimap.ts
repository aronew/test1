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
const MARK: Record<string, string> = { door: '#ffb060', tele: '#9ad8ff', teleAsleep: '#56687c', chest: '#ffd27a', gear: '#ffe2a8', shop: '#ffd27a', npc: '#b6f0c0', gate: '#d06a5a', mark: '#fff0b8' };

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
  /** Choosing a waystone: the ones that can be picked, which is lit, and who is told. */
  private picking: { from: { x: number; y: number }; to: { x: number; y: number }[]; at: number; done: (i: number | null) => void } | null = null;
  private legend: HTMLElement;
  private title: HTMLElement;
  /** How the full map was last drawn (for clicks): offset and cells-to-canvas-pixels. */
  private view = { ox: 0, oy: 0, s: 1, dpr: 1 };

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
    this.full.innerHTML = '<h2 class="pickTitle"></h2><canvas></canvas><p class="legend"></p>';
    hud.appendChild(this.full);
    this.fullCanvas = this.full.querySelector('canvas')!;
    this.legend = this.full.querySelector('.legend')!;
    this.title = this.full.querySelector('.pickTitle')!;
    this.setLegend();
    // a click on the map picks the waystone nearest it
    this.fullCanvas.addEventListener('pointerdown', e => {
      const P = this.picking;
      if (!P) return;
      const r = this.fullCanvas.getBoundingClientRect(), v = this.view;
      const cx = ((e.clientX - r.left) * v.dpr) / v.s + v.ox, cy = ((e.clientY - r.top) * v.dpr) / v.s + v.oy;
      let best = -1, bd = 1e9;
      P.to.forEach((t, i) => { const d = Math.hypot(t.x - cx, t.y - 0.6 - cy); if (d < bd) { bd = d; best = i; } });
      if (best >= 0 && bd * v.s / v.dpr < 60) { if (best === P.at) this.pickConfirm(); else P.at = best; }
    });
  }

  private setLegend() {
    this.legend.innerHTML = this.picking
      ? '<kbd>A</kbd><kbd>D</kbd> or arrows: choose <kbd>R</kbd> or <kbd>Space</kbd>: travel <kbd>Esc</kbd>: stay'
      : '<span style="--c:#ffb060">The way down</span><span style="--c:#9ad8ff">Waystone</span><span style="--c:#56687c">Asleep</span><span style="--c:#ffd27a">Chest or wares</span><span style="--c:#ffe2a8">Gear</span><span style="--c:#fff0b8">Mark (a stat)</span><kbd>Tab</kbd>';
    this.title.textContent = this.picking ? 'Choose a waystone' : '';
    this.full.classList.toggle('picking', !!this.picking);
  }

  /** Opens the map to choose a waystone. `done` gets the index into `to`, or null if the hero stays. */
  pick(from: { x: number; y: number }, to: { x: number; y: number }[], done: (i: number | null) => void) {
    // start on the nearest
    let at = 0, bd = 1e9;
    to.forEach((t, i) => { const d = Math.hypot(t.x - from.x, t.y - from.y); if (d < bd) { bd = d; at = i; } });
    this.picking = { from, to, at, done };
    this.setLegend();
  }

  /** Moves the choice to the nearest waystone the way pressed (dx, dy each -1, 0 or 1); round to the far end if none. */
  pickMove(dx: number, dy: number) {
    const P = this.picking;
    if (!P || P.to.length < 2) return;
    const cur = P.to[P.at];
    let best = -1, bd = 1e9;
    P.to.forEach((t, i) => {
      if (i === P.at) return;
      const ex = t.x - cur.x, ey = t.y - cur.y, along = ex * dx + ey * dy;
      if (along <= 0) return;
      const d = along + Math.abs(dx ? ey : ex) * 2; // straight ahead beats off to the side
      if (d < bd) { bd = d; best = i; }
    });
    if (best < 0) {
      // nothing that way: the one furthest the other way
      let far = -1e9;
      P.to.forEach((t, i) => { const v = -((t.x - cur.x) * dx + (t.y - cur.y) * dy); if (i !== P.at && v > far) { far = v; best = i; } });
    }
    if (best >= 0) P.at = best;
  }

  pickConfirm() { const P = this.picking; if (!P) return; this.picking = null; this.setLegend(); P.done(P.at); }
  pickCancel() { const P = this.picking; if (!P) return; this.picking = null; this.setLegend(); P.done(null); }
  get isPicking() { return !!this.picking; }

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
      else if (m.kind === 'tele' || m.kind === 'teleAsleep') { ctx.beginPath(); ctx.moveTo(x, y - r * 1.4); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r * 1.4); ctx.lineTo(x - r, y); ctx.closePath(); ctx.fill(); }
      else if (m.kind === 'mark') {
        // a Mark: a little four-pointed star, so it stands out from the round marks
        ctx.beginPath();
        for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2, q = i % 2 ? r * 0.45 : r * 1.5; ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
        ctx.closePath(); ctx.fill();
      }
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
    this.view = { ox, oy, s, dpr };
    this.marks(w, ctx, ox, oy, s, Math.max(3, s * 0.45));
    this.hero(ctx, (hx - ox) * s, (hy - oy) * s, Math.max(4, s * 0.5), w.player.facing);
    const P = this.picking;
    if (P) {
      // every waystone that can be picked gets a ring; the chosen one a bright, pulsing one and a line from here
      const pulse = 0.5 + 0.5 * Math.sin(performance.now() / 160), R = Math.max(9, s * 1.1);
      const at = (t: { x: number; y: number }) => [(t.x - ox) * s, (t.y - 0.6 - oy) * s];
      const [fx, fy] = at(P.from), [tx, ty] = at(P.to[P.at]);
      ctx.save();
      ctx.setLineDash([6 * dpr, 6 * dpr]);
      ctx.strokeStyle = 'rgba(154, 216, 255, 0.55)'; ctx.lineWidth = 1.5 * dpr;
      ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(tx, ty); ctx.stroke();
      ctx.setLineDash([]);
      P.to.forEach((t, i) => {
        const [x, y] = at(t);
        ctx.strokeStyle = i === P.at ? `rgba(220, 240, 255, ${0.7 + 0.3 * pulse})` : 'rgba(154, 216, 255, 0.45)';
        ctx.lineWidth = (i === P.at ? 2.5 : 1.5) * dpr;
        ctx.beginPath(); ctx.arc(x, y, i === P.at ? R * (1.1 + 0.15 * pulse) : R * 0.8, 0, Math.PI * 2); ctx.stroke();
      });
      ctx.restore();
    }
  }

  destroy() { this.corner.remove(); this.full.remove(); }
}
