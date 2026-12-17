'use strict';
// Enemy placement, following the measured generator (reference/enemies.md). All numbers marked [m] are measured.
//   platforms: maximal floor runs inside Combat rooms, width >= 4 [m], with their vertical clearance
//   budgets:   pfMax = max(1, round(wid/6 * (0.6 + 0.4*density)))                       [m]
//              roomMax = (2 + 0.55*platforms + sum(width)/30) * density; total = sum(roomMax)   [m]
//   roster:    each row gets round(total * U(0.95,1.05) * qf / sum(qf)) (at least 1, at most maxSpawn), in roster order [m]
//   platform:  hard limits, then best of 0.6*wid - 10*mobsOnIt + rand(10), -15 if wid < 7 (+10 for small-ledge types) [m]
//   tiers:     levelTier + round(extraTiers * room depth / deepest room)                 [m]
//   elites:    (rand < wanderChance) + extra; candidates at depth >= 3, spread apart (-100 within 10 cells, -20 within 20, -5 within 40) [m]
const MIN_PLATFORM = 4;
const DEFAULT_ROSTER = [ // generic archetypes with the measured median costs and needs
  { kind: 'melee', qf: 2, minPfSize: 8, pfCost: 1, canBeElite: true, life: 150, power: 10 },
  { kind: 'ranged', qf: 1.5, minPfSize: 5, pfCost: 1, canBeElite: true, life: 120, power: 12 },
  { kind: 'flyer', qf: 1, minPfSize: 0, pfCost: 0.3, canBeElite: false, life: 40, power: 10, flying: true },
  { kind: 'charger', qf: 0.8, minPfSize: 10, pfCost: 1, canBeElite: true, life: 140, power: 15 },
  { kind: 'bomber', qf: 0.6, minPfSize: 6, pfCost: 1.5, canBeElite: true, life: 110, power: 15, smallPlatforms: true },
  { kind: 'shielder', qf: 0.5, minPfSize: 10, pfCost: 1.4, canBeElite: true, life: 200, power: 10 },
];
function platforms(L, rooms) { const out = []; const SOLID = c => c === '#' || c === '=';
  for (const r of rooms) { if (r.type !== 'Combat' || r.hidden) continue;
    for (let y = r.y + 1; y < r.y + r.h - 1; y++) { let x0 = -1; for (let x = r.x + 1; x <= r.x + r.w - 1; x++) { const ok = x < r.x + r.w - 1 && L.at(x, y) === '.' && SOLID(L.at(x, y + 1)) && L.at(x, y - 1) !== '#';
        if (ok && x0 < 0) x0 = x; if (!ok && x0 >= 0) { const wid = x - x0; if (wid >= MIN_PLATFORM) { let hh = 0; for (let k = y; k > r.y && L.at(x0 + (wid >> 1), k) !== '#'; k--) hh++; out.push({ room: r, left: x0, wid, y, minHeight: hh, mobs: [] }); } x0 = -1; } } } }
  return out; }
function place(L, rooms, rng, o = {}) { const density = o.density ?? 1, roster = o.roster || DEFAULT_ROSTER, levelTier = o.tier ?? 1, extraTiers = o.extraTiers ?? 2;
  const P = platforms(L, rooms); const byRoom = new Map(); for (const p of P) { if (!byRoom.has(p.room)) byRoom.set(p.room, []); byRoom.get(p.room).push(p); }
  const pfMax = new Map(P.map(p => [p, Math.max(1, Math.round(p.wid / 6 * (0.6 + 0.4 * density)))]));
  const roomMax = new Map(), roomUsed = new Map(); let total = 0;
  for (const [r, ps] of byRoom) { const m = (2 + 0.55 * ps.length + ps.reduce((s, p) => s + p.wid, 0) / 30) * density; roomMax.set(r, Math.round(m)); roomUsed.set(r, 0); total += m; }
  if (o.minTotal) total = Math.max(total, o.minTotal);
  const sumQF = roster.reduce((s, x) => s + x.qf, 0); const mobs = [];
  for (const row of roster) { let n = Math.round(total * (0.95 + 0.1 * rng.float()) * row.qf / sumQF); if (row.qf > 0 && n === 0) n = 1; if (row.maxSpawn) n = Math.min(n, row.maxSpawn);
    let list = rng.shuffle(P.slice());
    for (let i = 0; i < n; i++) { list = list.filter(p => p.wid >= row.minPfSize && (!row.minPfHeight || p.minHeight >= row.minPfHeight) && roomUsed.get(p.room) + row.pfCost <= roomMax.get(p.room) && pfMax.get(p) >= row.pfCost);
      if (!list.length) break; let best = null, bs = -1e9;
      for (const p of list) { const s = 0.6 * p.wid - 10 * p.mobs.length + rng.int(10) + (row.smallPlatforms ? (p.wid < 7 ? 10 : p.wid > 10 ? -5 : 0) : (p.wid < 7 ? -15 : 0)); if (s > bs) { bs = s; best = p; } }
      best.mobs.push(row); pfMax.set(best, pfMax.get(best) - row.pfCost); roomUsed.set(best.room, roomUsed.get(best.room) + row.pfCost); } }
  const maxD = Math.max(1, ...rooms.map(r => r.depth || 0));
  for (const p of P) { const n = p.mobs.length; if (!n) continue; const sp = (p.wid - 2) / n; rng.shuffle(p.mobs);
    p.mobs.forEach((row, i) => { const x = Math.round(Math.floor(p.left + p.wid / 2) - (n - 1) * sp / 2 + i * sp) + (sp > 2 ? rng.int(3) - 1 : 0);
      mobs.push({ kind: row.kind, x, y: row.flying ? p.y - Math.min(3, p.minHeight - 1) : p.y, room: p.room.uid, tier: levelTier + Math.round(extraTiers * (p.room.depth || 0) / maxD), elite: false, canBeElite: row.canBeElite }); }); }
  const nElite = (rng.chance(o.eliteWanderChance ?? 0.3) ? 1 : 0) + (o.extraElites || 0); const elites = [];
  for (let k = 0; k < nElite; k++) { let best = null, bs = -1e9; for (const m of mobs) { if (!m.canBeElite || m.elite) continue; const r = rooms.find(q => q.uid === m.room); if ((r.depth || 0) < 3) continue;
      let s = rng.float(); for (const e of elites) { const d = Math.hypot(e.x - m.x, e.y - m.y); s -= d < 10 ? 100 : d < 20 ? 20 : d < 40 ? 5 : 0; } if (s > bs) { bs = s; best = m; } }
    if (best) { best.elite = true; best.tier += 1; elites.push(best); } }
  return { mobs, platforms: P.length, budget: Math.round(total) }; }
module.exports = { place, platforms, DEFAULT_ROSTER, MIN_PLATFORM };
