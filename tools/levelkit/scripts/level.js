#!/usr/bin/env node
'use strict';
// One level, end to end:  recipe (node tree) -> template placement -> merged collision grid -> enemies and loot
//   node level.js --templates ../sample/templates --group crypt --recipe standard --seed 7 --out ../sample/level.json [--png ../sample/level.png]
const fs = require('fs'), path = require('path'); const { Rand } = require('./rng'); const { Struct } = require('./struct'); const { RECIPES } = require('./recipes');
const T = require('./template'); const { generate } = require('./mapgen'); const R = require('./reach');
const BORDER = 15;   // [m] the merged map keeps 15 empty cells round the room bounds
const SEED_RETRIES = 2;   // [m] a level that cannot be stitched is retried with a new seed, twice
function build(opts) { for (let k = 0; k <= SEED_RETRIES; k++) { const L = buildOnce({ ...opts, seed: opts.seed + k * 7919 }); if (L.ok || k === SEED_RETRIES) return { ...L, seedRetries: k }; } }
function buildOnce(opts) { const rng = new Rand(opts.seed); const s = new Struct(opts.seed, opts.group); (typeof opts.recipe === 'function' ? opts.recipe : RECIPES[opts.recipe])(s, opts.recipeOpts || {});
  const P = T.pool(opts.templates); const g = generate(s.root, P, opts.seed, { maps: opts.maps || 5, maxTries: opts.maxTries || 2048, compact: opts.compact }); if (!g.ok) return { ok: false, stats: g.stats, struct: s.toJSON() };
  const xs = g.rooms.map(r => r.x), ys = g.rooms.map(r => r.y); const x0 = Math.min(...xs) - BORDER, y0 = Math.min(...ys) - BORDER;
  const W = Math.max(...g.rooms.map(r => r.x + r.tpl.w)) - x0 + BORDER, H = Math.max(...g.rooms.map(r => r.y + r.tpl.h)) - y0 + BORDER;
  const grid = Array.from({ length: H }, () => Array(W).fill('#')); const owner = Array.from({ length: H }, () => Array(W).fill(0));
  const level = { at: (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? '#' : grid[y][x] };
  for (const r of g.rooms) { r.x -= x0; r.y -= y0; const rows = T.variant(r.tpl, rng); for (let y = 0; y < r.tpl.h; y++) for (let x = 0; x < r.tpl.w; x++) { grid[r.y + y][r.x + x] = rows[y][x]; owner[r.y + y][r.x + x] = r.node.uid; }
    // unused links are walled over (the template's border becomes solid where no neighbour attaches)
    const used = new Set([r.plink, ...(r.clinks || [])]); for (const l of r.tpl.links) if (!used.has(l) && l.seal) { for (const s of l.seal) for (let y = s.y; y < s.y + s.h; y++) for (let x = s.x; x < s.x + s.w; x++) if (grid[r.y + y]) grid[r.y + y][r.x + x] = s.c; } else if (!used.has(l)) for (let i = 0; i < l.size; i++) { const [cx, cy] = l.side === 'L' ? [0, l.pos + i] : l.side === 'R' ? [r.tpl.w - 1, l.pos + i] : l.side === 'T' ? [l.pos + i, 0] : [l.pos + i, r.tpl.h - 1]; grid[r.y + cy][r.x + cx] = '#'; } }
  const roomsOut = g.rooms.map(r => ({ uid: r.node.uid, id: r.node.id, type: r.node.type, arch: r.tpl.arch || null, outside: (r.tpl.flags || []).includes('Outside'), template: r.tpl.id, x: r.x, y: r.y, w: r.tpl.w, h: r.tpl.h, depth: r.node.depth(), hidden: r.node.flags.has('Hidden'), parent: r.node.parent && r.node.parent.uid, exitTo: r.node.exitTo, lock: r.node.lock }));
  const M = require('./mobs').place(level, roomsOut, rng, opts.mobs || {}); const mobs = M.mobs, loot = [];
  for (const r of g.rooms) for (const m of r.tpl.markers || []) loot.push({ type: m.type, x: r.x + m.x, y: r.y + m.y, room: r.node.uid });
  return { ok: true, seed: opts.seed, recipe: typeof opts.recipe === 'function' ? opts.recipe.name : opts.recipe, group: opts.group, w: W, h: H, grid: grid.map(r => r.join('')),
    rooms: roomsOut, mobBudget: M.budget, platforms: M.platforms,
    mobs, loot, stats: { tries: g.stats.tries, mapsMade: g.mapsMade, maxRepeat: g.repeats, errors: g.stats.errors } }; }
module.exports = { build };
if (require.main === module) { const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
  const templates = T.loadDir(arg('templates', '../sample/templates')); const L = build({ templates, group: arg('group', 'crypt'), recipe: arg('recipe', 'standard'), seed: +arg('seed', 1) });
  if (!L.ok) { console.error('failed', JSON.stringify(L.stats)); process.exit(1); }
  fs.writeFileSync(arg('out', 'level.json'), JSON.stringify(L)); console.log(`level ${L.w}x${L.h}, ${L.rooms.length} rooms, ${L.mobs.length} mobs, ${L.loot.length} markers, tries ${L.stats.tries}, maxRepeat ${L.stats.maxRepeat}`);
  if (arg('png')) require('./render').level(L, arg('png'), +arg('scale', 4)); }
