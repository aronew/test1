'use strict';
// Template placement, following the measured generator:
//  * root gets a random template of its type; breadth-first, every placed room picks a combination of its exit links for its children
//  * each child takes a template of its type whose enter link faces the parent link; doors are aligned; room rectangles may not overlap
//  * candidates are shuffled, scored (-200 per earlier use of the same template, minus a penalty for growing the map past 90 cells), best wins
//  * a failed child undoes its siblings and tries the next link combination; a dead end restarts the map (up to MAX_TRIES)
//  * GENMAP_TRY maps are made and the one with the fewest repeated templates wins (score -25000 per extra repeat)
const { Rand } = require('./rng'); const { door, OPP } = require('./template');
const MAX_TRIES = 2048, GENMAP_TRY = 5, REPEAT_PENALTY = 25000, USE_PENALTY = 200, SPREAD = 90;
const CONSTRAINT = { All: () => true, NeverDown: s => s !== 'B', NeverUp: s => s !== 'T', NeverRight: s => s !== 'R', NeverLeft: s => s !== 'L', HorizontalOnly: s => 'LR'.includes(s), HorizontalLevelDirOnly: s => s === 'R', VerticalOnly: s => 'TB'.includes(s), RightOnly: s => s === 'R', LeftOnly: s => s === 'L', UpOnly: s => s === 'T', DownOnly: s => s === 'B' };
// every n-of-m subset of the exit links (Gosper's hack over bitmasks), plus each subset reversed, as measured
function exitCombos(links, n) { const m = links.length, out = []; if (n === 0) return [[]]; if (n > m) return out; if (m > 16) return out;
  for (let v = (1 << n) - 1; v < (1 << m); ) { const c = []; for (let i = 0; i < m; i++) if (v & (1 << i)) c.push(links[i]); out.push(c); if (c.length >= 2) out.push(c.slice().reverse());
    const t = v | (v - 1); v = (t + 1) | (((~t & -~t) - 1) >> (Math.clz32(v & -v) ^ 31) + 1); if (!v) break; }
  return out; }
function overlap(a, b) { return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h; }
function candidatesFor(P, node) { const g = P[node.group] || {}, c = P.common || {}; const own = node.template ? [...Object.values(g).flat(), ...Object.values(c).flat()].filter(t => t.id.replace('~f', '') === node.template) : (g[node.type] || []).concat(g[node.type] && g[node.type].length ? [] : c[node.type] || []);
  return own.filter(t => !node.arch || t.arch === node.arch).filter(t => t.links.filter(l => l.kind !== 'enter').length >= node.children.length); }
function tryMap(root, P, rng, st, opts = {}) {
  const placed = [], rects = [], use = {}; const all = []; (function walk(n) { all.push(n); n.children.forEach(walk); })(root); for (const n of all) { n.tpl = null; n.plink = null; n.clinks = []; }
  const rootPool = candidatesFor(P, root); if (!rootPool.length) return { ok: false, err: 'no template for ' + root.type };
  root.tpl = rng.pick(rootPool); root.x = 0; root.y = 0; placed.push(root); rects.push({ n: root, x: 0, y: 0, w: root.tpl.w, h: root.tpl.h }); use[root.tpl.id] = 1;
  let box = { x0: 0, y0: 0, x1: root.tpl.w, y1: root.tpl.h }; const q = [root];
  const place = (child, parent, pl) => { if (!CONSTRAINT[child.constraint || 'All'](pl.side)) return false;
    const want = OPP[pl.side]; const [pdx, pdy] = door(parent.tpl, pl); const cands = [];
    for (const t of candidatesFor(P, child)) for (const l of t.links) { if (l.side !== want || l.kind === 'exit' || l.size !== pl.size) continue; if (t.links.filter(k => k !== l && k.kind !== 'enter').length < child.children.length) continue;
      const [cdx, cdy] = door(t, l); let x, y; if (pl.side === 'R') { x = parent.x + parent.tpl.w; y = parent.y + pdy - cdy; } else if (pl.side === 'L') { x = parent.x - t.w; y = parent.y + pdy - cdy; } else if (pl.side === 'T') { y = parent.y - t.h; x = parent.x + pdx - cdx; } else { y = parent.y + parent.tpl.h; x = parent.x + pdx - cdx; }
      const r = { x, y, w: t.w, h: t.h }; if (rects.some(o => overlap(o, r))) continue; cands.push({ t, l, x, y, score: 0, use: use[t.id] || 0 }); }
    if (!cands.length) return false; rng.shuffle(cands);
    for (const c of cands) { if (placed.length > 5) { const ex = Math.max(0, box.x0 - c.x, c.x + c.t.w - box.x1), ey = Math.max(0, box.y0 - c.y, c.y + c.t.h - box.y1); if (box.x1 - box.x0 + ex > SPREAD || box.y1 - box.y0 + ey > SPREAD) c.score -= Math.hypot(ex, ey) / (opts.compact ? 1 : 10); } c.score -= c.use * USE_PENALTY; }
    cands.sort((a, b) => b.score - a.score); const c = cands[0];
    child.tpl = c.t; child.plink = c.l; child.x = c.x; child.y = c.y; placed.push(child); rects.push({ n: child, x: c.x, y: c.y, w: c.t.w, h: c.t.h }); use[c.t.id] = (use[c.t.id] || 0) + 1;
    box = { x0: Math.min(box.x0, c.x), y0: Math.min(box.y0, c.y), x1: Math.max(box.x1, c.x + c.t.w), y1: Math.max(box.y1, c.y + c.t.h) }; return true; };
  const undo = n => { (function rm(k) { for (const ch of k.children) if (ch.tpl) rm(ch); const i = placed.indexOf(k); if (i >= 0) { placed.splice(i, 1); rects.splice(rects.findIndex(r => r.n === k), 1); use[k.tpl.id]--; k.tpl = null; } })(n); };
  while (q.length) { const n = q.shift(); if (!n.children.length) continue;
    const free = n.tpl.links.filter(l => l !== n.plink && l.kind !== 'enter'); let ok = false;
    const combos = rng.shuffle(exitCombos(free, n.children.length));
    // prefer ways out on the far side of the way in, so a room is crossed and a tower is climbed
    if (n.plink && n.tpl.arch) { const [ax, ay] = door(n.tpl, n.plink), far = l => { const [bx, by] = door(n.tpl, l); return Math.hypot(ax - bx, ay - by) > 0.6 * Math.max(n.tpl.w, n.tpl.h) ? 1 : 0; }; combos.sort((a, b) => b.reduce((s, l) => s + far(l), 0) - a.reduce((s, l) => s + far(l), 0)); } for (let ci = 0; ci < combos.length && !ok; ci++) { const order = combos[ci]; ok = true; const done = [];
      for (let i = 0; i < n.children.length; i++) { if (place(n.children[i], n, order[i])) done.push(n.children[i]); else { ok = false; break; } }
      if (ok) n.clinks = order; else for (const d of done) undo(d); }
    if (!ok) { st.errors[n.type] = (st.errors[n.type] || 0) + 1; return { ok: false, err: 'cannot place children of ' + n.type }; }
    q.push(...n.children); }
  const rep = Math.max(...Object.values(use)); return { ok: true, rooms: placed.map(n => ({ node: n, tpl: n.tpl, x: n.x, y: n.y, plink: n.plink, clinks: n.clinks })), score: -(rep - 1) * REPEAT_PENALTY, repeats: rep };
}
function generate(root, P, seed, opts = {}) { const rng = new Rand(seed); const st = { errors: {}, tries: 0 }; const maps = [];
  for (let m = 0; m < (opts.maps || GENMAP_TRY); m++) { for (let t = 0; t < (opts.maxTries || MAX_TRIES); t++) { st.tries++; const r = tryMap(root, P, rng, st, opts); if (r.ok) { maps.push({ ...r, rooms: r.rooms.map(o => ({ ...o })) }); break; } } }
  if (!maps.length) return { ok: false, stats: st };
  // of the maps with the fewest repeats, keep the most compact one
  for (const m of maps) { const a = m.rooms, w = Math.max(...a.map(r => r.x + r.tpl.w)) - Math.min(...a.map(r => r.x)), h = Math.max(...a.map(r => r.y + r.tpl.h)) - Math.min(...a.map(r => r.y)); m.score -= (w + 1.6 * h) / 10 + (opts.compact ? w * h / 1000 : 0); }
  maps.sort((a, b) => b.score - a.score); const best = maps[0]; return { ok: true, ...best, stats: st, mapsMade: maps.length }; }
module.exports = { generate, exitCombos, MAX_TRIES, GENMAP_TRY };
