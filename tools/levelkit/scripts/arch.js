'use strict';
// Room architect: designs ORIGINAL rooms as buildings, not caves. No layout from any game is stored or read.
//   cells  tight chambers on 2-4 storeys, thin walls, low doors, loops      hall   long hallways, galleries, stepped tunnels
//   tower  narrow and tall, a floor every 5-8 cells, doors at both ends     roof   open-air ramparts with small turrets
// A room = storeys -> chambers -> a connection graph (spanning tree + extra loops) -> carved doors, hatches, ladders, ledges.
// Every room is proven with reach.js: each way in reaches every other way, and every chamber can be entered and left.
const R = require('./reach'); const { Rand } = require('./rng');
const ENV = R.envelope({ singleJumpRiseCells: 2, doubleJumpRiseCells: 4, runJumpReachCells: 9, cliffGrabCells: 1 });
const DOOR = 4, HATCH = 4;              // link sizes: every side door is 4 tall, every floor hatch 4 wide, so any two rooms can join
class Room {
  constructor(rng, W, H, fill = '#') { this.rng = rng; this.W = W; this.H = H; this.g = Array.from({ length: H }, () => Array(W).fill(fill)); this.ch = []; this.links = []; this.markers = []; this.rnd = []; this.bad = false; }
  set(x, y, w, h, c) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (i >= 0 && j >= 0 && i < this.W && j < this.H) this.g[j][i] = c; }
  at(x, y) { return x < 0 || y < 0 || x >= this.W || y >= this.H ? '#' : this.g[y][x]; }
  // f = columns of the floor that must stay clear, c = same for the ceiling
  chamber(x, y, w, h, st) { const c = { x, y, w, h, st, f: new Set(), c: new Set(), i: this.ch.length }; this.set(x, y, w, h, '.'); this.ch.push(c); return c; }
  hold(c, set, x, w) { for (let i = x - 1; i <= x + w; i++) c[set].add(i); }
  free(c, set, w, pad = 0) { const o = []; for (let x = c.x + pad; x + w <= c.x + c.w - pad; x++) { let ok = true; for (let i = x; i < x + w; i++) if (c[set].has(i)) ok = false; if (ok) o.push(x); } return o; }
  door(a, b, kind) { const fa = a.y + a.h, x0 = a.x + a.w, x1 = b.x; const top = Math.max(a.y, b.y), clear = fa - top; const h = kind === 'arch' ? clear : kind === 'roll' ? 1 : Math.min(3, clear);
    this.set(x0, fa - h, x1 - x0, h, kind === 'roll' ? 'r' : '.'); this.hold(a, 'f', x0 - 2, 2); this.hold(b, 'f', x1, 2); this.hold(a, 'c', x0 - 2, 2); this.hold(b, 'c', x1, 2); return true; }
  // way between a chamber and the one under it. ladder | ledge (jump up by a shelf) | atrium (wide opening with shelves)
  hatch(a, b, want) { const lo = Math.max(a.x, b.x), hi = Math.min(a.x + a.w, b.x + b.w); const fa = a.y + a.h, slab = b.y - fa, rise = b.h + slab; let kind = want; if (kind === 'atrium' && (hi - lo < 9 || rise > 10)) kind = 'ladder'; if (kind === 'ledge' && (rise > 7 || hi - lo < 8)) kind = 'ladder';
    const w = kind === 'atrium' ? Math.min(hi - lo - 1, this.rng.range(7, 13)) : 3; const need = kind === 'ledge' ? w + 4 : w; const opt = [];
    for (let x = lo; x + need <= hi; x++) { let ok = true; for (let i = x; i < x + need; i++) if (a.f.has(i) || b.c.has(i) || b.f.has(i)) ok = false; if (ok) opt.push(x); } if (!opt.length) return kind === 'ladder' ? false : this.hatch(a, b, 'ladder');
    const left = this.rng.chance(0.5); let x = this.rng.pick(opt); const hx = kind === 'ledge' && left ? x + 4 : x; this.set(hx, fa, w, slab, '.'); this.hold(a, 'f', x, need); this.hold(b, 'c', x, need);
    if (kind === 'ladder') { this.set(hx, fa, w, 1, '='); const lx = hx + 1; this.set(lx, fa + 1, 1, b.y + b.h - fa - 1, 'H'); this.hold(b, 'f', lx - 1, 3); }
    else if (kind === 'ledge') { this.set(hx, fa, w, 1, '='); this.set(left ? x : x + 3, b.y + b.h - 3, 4, 1, '='); this.hold(b, 'f', x, need); }
    else { const s = Math.min(5, w >> 1); const sx = left ? hx : hx + w - s; this.set(sx, fa, s, 1, '='); const fl = b.y + b.h; let y = fl - 3, side = !left; while (y - fa > 0) { if (y > fa + 1) this.set(side ? hx + 1 : hx + w - 4, y, 3, 1, '='); y -= 3; side = !side; } this.hold(b, 'f', hx, w); }
    return true; }
  // spanning tree over the chambers plus extra edges, so rooms have loops and not only dead ends
  connect(o) { const E = []; for (const a of this.ch) for (const b of this.ch) { if (a.st === b.st && b.x > a.x && !this.ch.some(c => c.st === a.st && c.x > a.x && c.x < b.x)) E.push({ a, b, k: 'h', s: this.rng.float() * (o.hBias || 1) });
        if (b.st === a.st + 1 && Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) >= 4) E.push({ a, b, k: 'v', s: this.rng.float() }); }
    const p = this.ch.map((_, i) => i), find = i => p[i] === i ? i : (p[i] = find(p[i])); E.sort((m, n) => m.s - n.s); const rest = [];
    const vk = () => this.rng.weighted(Object.entries(o.vert || { ladder: 5, ledge: 3, atrium: 2 }).map(([v, weight]) => ({ v, weight }))).v;
    for (const e of E) { const i = find(e.a.i), j = find(e.b.i); if (i === j) { rest.push(e); continue; } if (e.k === 'h' ? this.door(e.a, e.b, this.rng.chance(o.arch ?? 0.3) ? 'arch' : 'door') : this.hatch(e.a, e.b, vk())) p[i] = j; }
    for (const e of rest) if (this.rng.chance(o.loop ?? 0.35)) e.k === 'h' ? this.door(e.a, e.b, this.rng.chance(0.35) ? 'roll' : 'door') : this.hatch(e.a, e.b, vk());
    if (this.ch.some(c => find(c.i) !== find(0))) this.bad = true; }
  link(side, c) { const fl = c.y + c.h;
    if (side === 'L' || side === 'R') { if (c.h < DOOR || this.ch.some(d => d.st === c.st && (side === 'L' ? d.x < c.x : d.x > c.x))) return false; const x = side === 'L' ? 0 : c.x + c.w, w = side === 'L' ? c.x : this.W - x; if (this.links.some(l => l.side === side && Math.abs(l.pos - (fl - DOOR)) < DOOR + 2)) return false;
      this.set(x, fl - DOOR, w, DOOR, '.'); this.hold(c, 'f', side === 'L' ? c.x : c.x + c.w - 2, 2); this.hold(c, 'c', side === 'L' ? c.x : c.x + c.w - 2, 2); this.links.push({ side, kind: 'either', pos: fl - DOOR, size: DOOR, seal: [{ x, y: fl - DOOR, w, h: DOOR, c: '#' }] }); return true; }
    const set = side === 'T' ? 'c' : 'f'; const opt = this.free(c, set, HATCH, 0).filter(x => side === 'B' || ![x, x + 1, x + 2].some(i => c.f.has(i))); if (!opt.length || this.links.some(l => l.side === side)) return false; const x = this.rng.pick(opt);
    if (side === 'T') { this.set(x, 0, HATCH, c.y, '.'); this.set(x + 1, 0, 1, fl, 'H'); this.hold(c, 'c', x, HATCH); this.hold(c, 'f', x, 3); this.links.push({ side, kind: 'either', pos: x, size: HATCH, seal: [{ x, y: 0, w: HATCH, h: c.y, c: '#' }, { x: x + 1, y: c.y, w: 1, h: c.h, c: '.' }] }); }
    else { this.set(x, fl, HATCH, this.H - fl, '.'); this.set(x, fl, HATCH, 1, '='); this.set(x + 1, fl + 1, 1, this.H - fl - 1, 'H'); this.hold(c, 'f', x, HATCH); this.links.push({ side, kind: 'either', pos: x, size: HATCH, seal: [{ x, y: fl, w: HATCH, h: this.H - fl, c: '#' }] }); }
    return true; }
  // steps, beams, hanging posts, shelves, spikes and random blocks inside the chambers
  detail(o) { const r = this.rng; for (const c of this.ch) { const fl = c.y + c.h; if (c.open) continue;
      if (c.w >= 8 && r.chance(o.step ?? 0.45)) { const w = r.range(3, Math.min(8, c.w >> 1)), f = this.free(c, 'f', w, 1); if (f.length) { const x = r.pick(f); this.set(x, fl - 1, w, 1, '#'); this.hold(c, 'f', x, w); this.hold(c, 'c', x, w); } }
      if (c.h >= 5 && r.chance(o.beam ?? 0.4)) { const w = r.range(2, Math.min(6, c.w >> 1)), f = this.free(c, 'c', w, 1); if (f.length) { const x = r.pick(f); this.set(x, c.y, w, 1, '#'); this.hold(c, 'c', x, w); } }
      for (let k = Math.floor(c.w / 13); k > 0; k--) if (c.h >= 5 && r.chance(o.post ?? 0.4)) { const f = this.free(c, 'c', 1, 3).filter(x => !c.f.has(x)); if (f.length) { const x = r.pick(f); this.set(x, c.y, 1, c.h - 3, '#'); this.hold(c, 'c', x - 2, 5); this.hold(c, 'f', x, 1); } }
      if (c.h >= 7) for (let k = Math.ceil(c.w / 14); k > 0; k--) { const w = r.range(4, 7), f = this.free(c, 'f', w, 1).filter(x => { for (let i = x; i < x + w; i++) for (let y = fl - 5; y < fl - 1; y++) if (this.at(i, y) !== '.') return false; return true; }); if (f.length) { const x = r.pick(f); this.set(x, fl - 4, w, 1, '='); this.hold(c, 'f', x, w); this.hold(c, 'c', x, w); } }
      if (r.chance(o.spikes ?? 0.15)) { const w = r.range(2, 4), f = this.free(c, 'f', w, 2); if (f.length) { const x = r.pick(f); this.markers.push({ type: 'Spikes', x, y: fl - 1, w, h: 1 }); this.hold(c, 'f', x, w); } }
      if (r.chance(o.rnd ?? 0.3)) { const w = r.range(2, 4), f = this.free(c, 'f', w, 2); if (f.length) { const x = r.pick(f), h = c.h >= 6 ? 2 : 1; this.rnd.push({ kind: 'add', x, y: fl - h, w, h }); this.hold(c, 'f', x, w); this.hold(c, 'c', x, w); } }
      if (r.chance(o.loot ?? 0.12)) { const f = this.free(c, 'f', 1, 1); if (f.length) this.markers.push({ type: 'RandomLoot', x: r.pick(f), y: fl - 1, w: 1, h: 1 }); } } }
  mark(type, c = this.ch[0], w = 1) { const f = this.free(c, 'f', w, 1); if (!f.length) { this.bad = true; return; } const m = c.x + (c.w - w) / 2; f.sort((a, b) => Math.abs(a - m) - Math.abs(b - m)); this.markers.push({ type, x: f[0], y: c.y + c.h - 1, w, h: 1 }); this.hold(c, 'f', f[0], w); }
}
// stack of storeys, top to bottom; each split into chambers
function stack(rng, o) { const n = rng.range(...o.storeys), W = rng.range(...o.W); const hs = Array.from({ length: n }, () => rng.pick(o.clear)), sl = Array.from({ length: n - 1 }, () => rng.pick(o.slab)); const top = rng.range(2, 3), bot = rng.range(2, 3), side = rng.range(...(o.side || [2, 3]));
  const H = top + bot + hs.reduce((a, b) => a + b, 0) + sl.reduce((a, b) => a + b, 0); const m = new Room(rng, W, H); let y = top;
  for (let s = 0; s < n; s++) { let x = side; const end = W - side; const row = []; while (x < end) { let w = rng.range(...o.cw); const wall = rng.pick(o.wall); if (end - x - w - wall < o.cw[0]) w = end - x; row.push([x, w]); x += w + wall; }
    const keep = row.filter((_, i) => row.length < 3 || !rng.chance(o.skip ?? 0.12)); for (const [cx, cw] of keep.length ? keep : row) m.chamber(cx, y, cw, hs[s], s); y += hs[s] + (sl[s] || 0); }
  m.n = n; return m; }
const ends = (m, st, side) => { const r = m.ch.filter(c => c.st === st).sort((a, b) => a.x - b.x); return side === 'L' ? r[0] : r[r.length - 1]; };
function doors(m, want) { for (const [side, st, p] of want) if (m.rng.chance(p)) m.link(side, side === 'T' ? m.rng.pick(m.ch.filter(c => c.st === 0)) : side === 'B' ? m.rng.pick(m.ch.filter(c => c.st === m.n - 1)) : ends(m, st, side)); }
const ARCH = {
  cells(rng) { const m = stack(rng, { storeys: rng.chance(0.25) ? [2, 2] : [3, 4], W: [28, 46], clear: [4, 4, 5, 5, 6], slab: [1, 1, 2, 3], cw: [6, 13], wall: [1, 1, 2, 3] }); const n = m.n; doors(m, [['L', rng.int(n), 1], ['R', rng.int(n), 1], ['T', 0, 0.65], ['B', 0, 0.65], ['L', rng.int(n), 0.4], ['R', rng.int(n), 0.4]]); m.connect({ loop: 0.4 }); m.detail({}); return m; },
  hall(rng) { if (rng.chance(0.4)) return stepped(rng); const m = stack(rng, { storeys: rng.chance(0.3) ? [1, 1] : [2, 2], W: [46, 72], clear: [5, 5, 6, 7], slab: [1, 2, 3], cw: [18, 44], wall: [1, 2, 3], skip: 0.2 }); const n = m.n; doors(m, [['L', n - 1, 1], ['R', n - 1, 1], ['L', 0, 0.4], ['R', 0, 0.4], ['T', 0, 0.6], ['B', 0, 0.6]]); m.connect({ loop: 0.8, arch: 0.6 }); m.detail({ post: 0.7, step: 0.6, spikes: 0.3, rnd: 0.5 }); return m; },
  tower(rng) { const m = stack(rng, { storeys: [5, 9], W: [18, 28], clear: [5, 5, 6, 7, 8], slab: [1, 1, 2], cw: [8, 22], wall: [1, 1, 2], skip: 0 }); const n = m.n; const s = rng.chance(0.5) ? ['L', 'R'] : ['R', 'L']; doors(m, [[s[0], n - 1, 1], [s[1], 0, 1], [s[1], n - 1, 0.5], [s[0], 0, 0.5], ['L', n >> 1, 0.35], ['R', n >> 1, 0.35], ['T', 0, 0.4], ['B', 0, 0.4]]); m.connect({ loop: 0.3, vert: { ladder: 4, ledge: 4, atrium: 4 } }); m.detail({ step: 0.25, beam: 0.3, rnd: 0.2 }); return m; },
  roof(rng) { const W = rng.range(46, 66), up = rng.range(15, 22), H = up + 4 + rng.range(2, 4); const m = new Room(rng, W, H); m.outside = true; const gy = up + 3; const yard = m.chamber(2, 0, W - 4, gy, 0); yard.open = true; m.n = 1;
    m.set(0, 0, 2, gy - DOOR - 3, 'i'); m.set(W - 2, 0, 2, gy - DOOR - 3, 'i'); m.set(2, 0, W - 4, 1, 'i'); m.link('L', yard); m.link('R', yard);
    let x = rng.range(6, 10); while (x < W - 18) { const w = rng.range(10, 16), floors = rng.range(1, 2), h = 5; if (x + w > W - 6) break;                       // turrets with rooms inside and a walkable roof
      let fl = gy; const left = rng.chance(0.5); m.hold(yard, 'f', x, w); for (let k = 0; k < floors; k++) { const ry = fl - h - 1; m.set(x, ry, w, h + 1, '#'); m.set(x + 1, ry + 1, w - 2, h, '.'); if (k === 0) { m.set(x, fl - 3, 1, 3, '.'); m.set(x + w - 1, fl - 3, 1, 3, '.'); } else { m.set(left ? x : x + w - 1, fl - 3, 1, 3, '.'); const bx = left ? x - 4 : x + w; m.set(bx, fl, 4, 1, '='); }
        const hx = (k % 2 ? x + 2 : x + w - 5); m.set(hx, ry, 3, 1, '='); m.set(hx + 1, ry + 1, 1, h, 'H'); fl = ry; }
      for (let i = x; i < x + w; i += w - 1) if (m.at(i, fl - 1) === '.') m.set(i, fl - 1, 1, 1, '#'); x += w + rng.range(7, 13); }
    for (let k = rng.range(2, 4); k > 0; k--) { const w = rng.range(4, 7), f = m.free(yard, 'f', w, 2); if (f.length) { const q = rng.pick(f); if (rng.chance(0.6)) { m.set(q, gy - 4, w, 1, '='); } else m.set(q, gy - 1, w, 1, '#'); m.hold(yard, 'f', q, w); } }
    if (rng.chance(0.6)) m.link('B', yard); return m; },
};
// a hallway that climbs or sinks in small steps, with side pockets above or below it
function stepped(rng) { const n = rng.range(5, 7), seg = []; let y = 0; for (let i = 0; i < n; i++) { seg.push({ w: rng.range(7, 13), h: rng.pick([5, 5, 6]), y }); y += rng.pick([-2, -1, -1, 1, 1, 2]); } const minTop = Math.min(...seg.map(s => s.y - s.h)), maxF = Math.max(...seg.map(s => s.y)); const W = seg.reduce((a, s) => a + s.w, 0) + 6, H = maxF - minTop + 12; const m = new Room(rng, W, H); const off = 3 - minTop; let x = 3; m.n = 1;
  seg.forEach((s, i) => { const c = m.chamber(x, s.y - s.h + off, s.w, s.h, 0); m.hold(c, 'f', x, 1); m.hold(c, 'f', x + s.w - 1, 1); m.hold(c, 'c', x, 1); m.hold(c, 'c', x + s.w - 1, 1); x += s.w; }); const all = m.ch.slice(); m.link('L', all[0]); m.link('R', all[n - 1]);
  // pocket under the hall, entered by ladder
  const base = maxF + off + 2; if (rng.chance(0.75)) { const k = rng.range(1, n - 3), a = all[k], b = all[k + 1]; const px = a.x, pw = a.w + b.w; if (base + 5 < H - 1 + 1) { const p = m.chamber(px, base, pw, 5, 1); if (!m.hatch(a, p, 'ladder')) m.bad = true; if (rng.chance(0.6)) m.hatch(b, p, 'ladder'); m.markers.push({ type: 'RandomLoot', x: px + 1, y: base + 4, w: 1, h: 1 }); } }
  if (rng.chance(0.6)) { m.n = 1; const c = rng.pick(all.slice(1, -1)); m.link('T', c); } if (rng.chance(0.5)) m.link('B', m.ch.length > n ? m.ch[n] : rng.pick(all.slice(1, -1))); m.detail({ step: 0, post: 0.3, spikes: 0.2, rnd: 0.3 }); return m; }
const small = (rng, o) => stack(rng, { storeys: [1, 1], clear: [5, 6], slab: [1], cw: [60, 60], wall: [1], ...o });
// service rooms: one clear chamber and its markers
const SERVICE = {
  Entrance: rng => { const m = small(rng, { W: [20, 28] }); m.link('R', m.ch[0]); m.mark('Start'); if (rng.chance(0.5)) m.link('B', m.ch[0]); m.detail({ spikes: 0, rnd: 0 }); return m; },
  Exit: rng => { const m = small(rng, { W: [16, 22] }); m.link('L', m.ch[0]); if (rng.chance(0.4)) m.link('R', m.ch[0]); if (rng.chance(0.5)) m.link('T', m.ch[0]); m.mark('ExitDoor', m.ch[0], 3); return m; },
  Corridor: rng => { const m = rng.chance(0.45) ? stack(rng, { storeys: [2, 4], W: [13, 18], clear: [5, 5, 6], slab: [1, 2], cw: [60, 60], wall: [1] }) : small(rng, { W: [18, 30], clear: [5] }); const b = m.n - 1; doors(m, [['L', b, 1], ['R', b, 1], ['T', 0, 0.85], ['B', 0, 0.85], ['L', 0, 0.7], ['R', 0, 0.7]]); m.connect({}); m.detail({ spikes: 0, step: 0.2 }); return m; },
  Teleport: rng => { const m = rng.chance(0.3) ? stack(rng, { storeys: [2, 2], W: [18, 24], clear: [5, 6], slab: [1, 2], cw: [60, 60], wall: [1] }) : small(rng, { W: [20, 28] }); const b = m.n - 1; m.mark('Teleporter', m.ch[b], 3); doors(m, [['L', b, 1], ['R', b, 1], ['T', 0, 0.9], ['B', 0, 0.9], ['L', 0, 0.6], ['R', 0, 0.6]]); m.connect({}); return m; },
  Treasure: rng => { const m = small(rng, { W: [16, 24] }); side(m); m.mark('Chest', m.ch[0], 2); m.detail({ spikes: 0 }); return m; },
  PaidTreasure: rng => { const m = small(rng, { W: [18, 24] }); side(m); m.mark('PaidChest', m.ch[0], 2); return m; },
  CursedTreasure: rng => { const m = small(rng, { W: [18, 24] }); side(m); m.mark('CursedChest', m.ch[0], 2); return m; },
  Shop: rng => { const m = small(rng, { W: [26, 34], clear: [6, 7] }); side(m); m.mark('Merchant', m.ch[0], 6); return m; },
  Healing: rng => { const m = small(rng, { W: [14, 20] }); side(m); m.mark('HealFountain', m.ch[0], 2); return m; },
  Trap: rng => { const m = small(rng, { W: [32, 46], clear: [6, 7] }); side(m); for (let k = 0; k < 3; k++) { const f = m.free(m.ch[0], 'f', 4, 3); if (f.length) { const x = rng.pick(f); m.markers.push({ type: 'Spikes', x, y: m.ch[0].y + m.ch[0].h - 1, w: 4, h: 1 }); m.hold(m.ch[0], 'f', x - 2, 8); } } m.detail({ spikes: 0, post: 0.5, step: 0 }); return m; },
  KeyGate: rng => { const m = small(rng, { W: [14, 18], clear: [5] }); m.link('L', m.ch[0]); m.link('R', m.ch[0]); m.mark('LockedDoor', m.ch[0], 1); m.links[0].kind = 'enter'; m.links[1].kind = 'exit'; return m; },
  HiddenDoor: rng => { const m = small(rng, { W: [12, 16], clear: [5] }); m.link('L', m.ch[0]); m.link('R', m.ch[0]); m.mark('BreakableWall', m.ch[0], 1); m.links[0].kind = 'enter'; m.links[1].kind = 'exit'; return m; },
  EliteRoom: rng => { const m = small(rng, { W: [34, 44], clear: [9, 10] }); side(m, 0.5); m.mark('EliteSpot', m.ch[0], 2); m.detail({ spikes: 0, post: 0, beam: 1 }); return m; },
};
function side(m, v = 0.35) { const c = m.ch[0]; m.link('L', c); m.link('R', c); if (m.rng.chance(v)) m.link('T', c); if (m.rng.chance(v)) m.link('B', c); }
// ---- proof -------------------------------------------------------------------------------------------------
const withRnd = (t, on) => { const g = t.rows.map(r => [...r]); if (on) for (const b of t.rnd) for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) g[y][x] = b.kind === 'add' ? '#' : '.'; return g.map(r => r.join('')); };
function sealed(t, keep) { const g = t.rows.map(r => [...r]); t.links.forEach((l, i) => { if (!keep.includes(i)) for (const s of l.seal) for (let y = s.y; y < s.y + s.h; y++) for (let x = s.x; x < s.x + s.w; x++) if (g[y] && g[y][x] !== undefined) g[y][x] = s.c; }); return g.map(r => r.join('')); }
function prove(t, ch) { for (const on of t.rnd.length ? [0, 1] : [0]) { const rows = withRnd(t, on); if (!R.verifyTemplate(t, ENV, rows).ok) return false;
    const l = t.links[0], st = l.side === 'L' ? [0, l.pos + 3] : l.side === 'R' ? [t.w - 1, l.pos + 3] : [l.pos, 1]; const S = R.explore(rows, [st], ENV);
    for (const c of ch) { let got = null; for (let x = c.x; x < c.x + c.w && !got; x++) if (S.has(x, c.y + c.h - 1)) got = [x, c.y + c.h - 1]; if (!got) return false; if (!R.explore(rows, [got], ENV).has(...st)) return false; } } return true; }
function make(type, arch, seed, group = 'keep') { for (let k = 0; k < 400; k++) { const rng = new Rand(seed * 7919 + k * 104729 + 13); const m = arch ? ARCH[arch](rng) : SERVICE[type](rng); if (m.bad || m.links.length < (type === 'Entrance' || type === 'Exit' ? 1 : type === 'Corridor' || type === 'Teleport' ? 3 : 2)) continue;
    const t = { id: `${arch || type}-${seed}`, type, arch: arch || null, group, flags: m.outside ? ['Outside'] : [], w: m.W, h: m.H, rows: m.g.map(r => r.join('')), links: m.links, rnd: m.rnd, markers: m.markers }; if (prove(t, m.ch)) { t.tries = k + 1; return t; } } return null; }
const COUNTS = { cells: 44, hall: 30, tower: 24, roof: 18 }, SCOUNTS = { Corridor: 26, Teleport: 22, Entrance: 5, Exit: 8, Treasure: 9, PaidTreasure: 3, CursedTreasure: 3, Shop: 6, Healing: 5, Trap: 8, KeyGate: 4, HiddenDoor: 4, EliteRoom: 4 };
function jobs() { const j = []; for (const [a, n] of Object.entries(COUNTS)) for (let i = 1; i <= n; i++) j.push(['Combat', a, i]); for (const [a, n] of Object.entries(SCOUNTS)) for (let i = 1; i <= n; i++) j.push([a, null, i]); return j; }
function library(seed) { return jobs().map(([t, a, i]) => { const r = make(t, a, seed * 1000 + i); if (r) r.id = `${a || t}-${i}`; return r; }).filter(Boolean); }
module.exports = { library, make, jobs, ARCH, SERVICE, ENV, sealed };
