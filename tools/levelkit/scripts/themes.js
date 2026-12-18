'use strict';
// Level styles. Each is a rhythm of room architectures along the path, on top of the same level script.
const { RECIPES } = require('./recipes'); const { build } = require('./level'); const R = require('./reach'); const { ENV } = require('./arch');
const THEMES = {
  warren: { name: 'Tight cells', rhythm: ['cells'], combat: { short: 12, normal: 18, long: 25 }, sky: false, note: 'Small chambers, low doors, many loops.' },
  galleries: { name: 'Long hallways', rhythm: ['hall'], combat: { short: 9, normal: 13, long: 19 }, sky: false, note: 'Wide halls with galleries above and below.' },
  ramparts: { name: 'Towers and ramparts', rhythm: ['roof', 'tower'], sky: true, note: 'Open walls joined by towers you climb inside.' },
  rest: { name: 'Rest stop', rhythm: ['hall'], sky: false, note: 'No foes: a fountain, a workshop and two earned vaults.' },
  arena: { name: 'Boss arena', rhythm: ['hall'], sky: false, note: 'A way in, one wide flat room for a boss, and the way on.' },
  keep: { name: 'Mixed keep', rhythm: ['cells', 'tower', 'hall', 'cells', 'roof', 'hall'], sky: true, note: 'A bit of everything.' },
};
const SIZES = { short: 10, normal: 16, long: 23 };
function recipeFor(theme, size) { if (theme === 'rest') return RECIPES.rest; if (theme === 'arena') return RECIPES.arena; return function themed(s) { const n = (THEMES[theme].combat || SIZES)[size] || 10; RECIPES.standard(s, { combat: n, shops: size === 'short' ? 1 : 2, traps: size === 'short' ? [0, 1] : [0, 2], paid: 1 });
    const R0 = THEMES[theme].rhythm, off = s.rng.int(R0.length); (function walk(nd, k) { if (nd.type === 'Combat') { nd.arch = nd.flags.has('Hidden') ? 'cells' : R0[(k + off) % R0.length]; k++; } nd.children.forEach((c, i) => walk(c, k + i * 2)); })(s.root, 0); return s; }; }
// walk the finished map with the hero's real jump: every room must be reachable and the way back must work
function checkLevel(L) { const key = (x, y) => y * 10000 + x; const spot = r => { const o = []; for (let y = r.y + 1; y < r.y + r.h - 1; y++) for (let x = r.x + 1; x < r.x + r.w - 1; x++) if (L.grid[y][x] === '.' && '#='.includes(L.grid[y + 1][x])) o.push([x, y]); return o; };
  const st = L.loot.find(m => m.type === 'Start'); const S = R.explore(L.grid, [[st.x, st.y]], ENV); const missed = L.rooms.filter(r => !spot(r).some(([x, y]) => S.has(x, y))).map(r => r.template);
  const need = L.loot.filter(m => !['Spikes'].includes(m.type)), lost = need.filter(m => !S.has(m.x, m.y)).map(m => m.type); let back = true; const ex = L.loot.filter(m => m.type === 'ExitDoor'); for (const e of ex) if (!R.explore(L.grid, [[e.x, e.y]], ENV).has(st.x, st.y)) back = false;
  return { ok: !missed.length && !lost.length && back, missed, lost, back }; }
// cells outside every room with nothing above them are open sky (drawing only; they stay solid)
function sky(L) { const inR = (x, y) => L.rooms.some(r => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h); const top = []; for (let x = 0; x < L.w; x++) { let y = 0; const rs = L.rooms.filter(r => x >= r.x && x < r.x + r.w); y = rs.length ? Math.min(...rs.map(r => r.y)) : L.h; top.push(y); } return top; }
function generate({ templates, theme = 'keep', size = 'normal', seed = 1 }) { let last = null; for (let k = 0; k < 12; k++) { const L = build({ templates, group: 'keep', recipe: recipeFor(theme, size), seed: seed * 101 + k * 7919, maps: 14, maxTries: 400, compact: true }); if (!L.ok) continue; const c = checkLevel(L); L.check = c; L.seed = seed; L.theme = theme; L.size = size; L.recipe = theme; last = L; if (c.ok) { L.sky = THEMES[theme].sky ? sky(L) : null; return L; } } return last || { ok: false }; }
module.exports = { THEMES, SIZES, generate, checkLevel };
