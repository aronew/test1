'use strict';
// Cell-level reachability inside a template (or a whole level) for a hero with a measured jump envelope.
//   standable: air (or ladder) cell whose cell below is wall, one-way or ladder top
//   roll gaps ('r'): solid for standing, falling and jumping; passable sideways at floor level only (the dodge roll) [m]
//   cliff grab [m]: the hero auto-mantles a solid wall ledge whose top is one cell above the jump apex (not one-way platforms)
//   moves: walk (or roll) to the side, climb ladders, drop through one-way platforms, fall, and jump arcs:
//   rise up to `rise` cells and land up to `reach(dy)` cells sideways, with an L-shaped clearance test (up the takeoff column, across at the top, down to the landing).
const SOLID = c => c === '#' || c === 'i' || c === 'r';
function envelope(m) { // m = movement summary (data/movement.json); defaults fit the measured hero
  const rise = m && m.doubleJumpRiseCells || 4, rise1 = m && m.singleJumpRiseCells || 2; const run = m && m.runJumpReachCells || 9;
  return { rise, rise1, grab: m && m.cliffGrabCells != null ? m.cliffGrabCells : 1, reach: dy => Math.max(1, Math.round(run * (dy <= 0 ? 1 : 1 - 0.6 * dy / rise))) }; }
function grid(rows) { const h = rows.length, w = rows[0].length; const at = (x, y) => (x < 0 || x >= w) ? '#' : (y < 0 || y >= h) ? '.' : rows[y][x]; return { w, h, at }; }
function standable(G, x, y) { const c = G.at(x, y), b = G.at(x, y + 1); if (SOLID(c) || c === '=') return false; if (c === 'H') return true; return SOLID(b) || b === '=' || b === 'H'; }
function clearCol(G, x, y0, y1) { for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) if (SOLID(G.at(x, y))) return false; return true; }
function clearRow(G, y, x0, x1) { for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) if (SOLID(G.at(x, y))) return false; return true; }
function fall(G, x, y) { while (y < G.h && !standable(G, x, y)) { if (SOLID(G.at(x, y + 1))) return null; y++; } if (y >= G.h) { G.outB && G.outB.add(x); return null; } return y; }
function explore(rows, starts, env) { const G = grid(rows); G.outB = new Set(); G.outT = new Set(); const seen = new Set(); const q = []; const key = (x, y) => y * 10000 + x;
  const push = (x, y) => { if (x < 0 || x >= G.w || y < 0 || y >= G.h) return; const k = key(x, y); if (!seen.has(k)) { seen.add(k); q.push([x, y]); } };
  for (const [x, y, raw] of starts) { if (raw) { if (!SOLID(G.at(x, y))) push(x, y); continue; } const f = standable(G, x, y) ? y : fall(G, x, y); if (f != null) push(x, f); }
  while (q.length) { const [x, y] = q.pop();
    for (const d of [-1, 1]) { let nx = x + d; if (G.at(nx, y) === 'r' && SOLID(G.at(x, y + 1))) { while (G.at(nx, y) === 'r') nx += d; G.rolls = (G.rolls || 0) + 1; } if (SOLID(G.at(nx, y)) || G.at(nx, y) === '=') { /* blocked */ } else { const f = standable(G, nx, y) ? y : fall(G, nx, y); if (f != null) push(nx, f); } }
    if (G.at(x, y) === 'H' || G.at(x, y - 1) === 'H') { if (!SOLID(G.at(x, y - 1))) push(x, y - 1); }
    if (G.at(x, y + 1) === '=' || G.at(x, y + 1) === 'H') { const f = fall(G, x, y + 1); if (f != null) push(x, f); }
    for (let up = 1; up <= env.rise + (env.grab || 0); up++) { if (SOLID(G.at(x, y - up))) break; const ty = y - up; if (ty < 0) { G.outT.add(x); break; } const grabOnly = up > env.rise;
      for (let dx = -env.reach(Math.min(up, env.rise)); dx <= env.reach(Math.min(up, env.rise)); dx++) { const tx = x + dx; if (!clearRow(G, ty, x, tx)) continue; if (grabOnly && !(standable(G, tx, ty) && SOLID(G.at(tx, ty + 1)) && !SOLID(G.at(tx - Math.sign(dx || 1), ty + 1)))) continue; const f = standable(G, tx, ty) ? ty : null; if (f != null) push(tx, f); else { const g = fall(G, tx, ty); if (g != null) push(tx, g); } } }
  }
  return { G, seen, has: (x, y) => seen.has(key(x, y)), outB: G.outB, outT: G.outT }; }
// does every link of a template connect to every other one?
function linkCells(t, l) { const c = []; for (let i = 0; i < l.size; i++) { if (l.side === 'L') c.push([0, l.pos + i]); if (l.side === 'R') c.push([t.w - 1, l.pos + i]); if (l.side === 'T') c.push([l.pos + i, 0]); if (l.side === 'B') c.push([l.pos + i, t.h - 1]); } return c; }
function verifyTemplate(t, env, rows = t.rows) { const problems = [];
  for (const a of t.links) { const st = []; for (const [x, y] of linkCells(t, a)) st.push([x, y, a.side === 'B']); const r = explore(rows, st, env);
    for (const b of t.links) { if (a === b) continue; const ok = linkCells(t, b).some(([x, y]) => { if (b.side === 'B') return r.outB.has(x); if (b.side === 'T') return r.outT.has(x) || r.has(x, 0); return r.has(x, y) || r.has(x + (b.side === 'L' ? 1 : -1), y); });
      if (!ok) problems.push(a.side + a.pos + '->' + b.side + b.pos); } }
  return { ok: !problems.length, problems }; }
module.exports = { envelope, explore, verifyTemplate, standable, grid, SOLID };
