// Builds this game's ORIGINAL room library with the level kit's room architect, and writes one JSON.
//   node tools/build-rooms.mjs [seed] [--png dir]
// Every room is designed from scratch (storeys -> chambers -> doors, hatches, ladders, ledges, atria) and proven with
// the hero's jump: each way in reaches every other, and every chamber can be entered and left. No room is traced.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const root = path.dirname(fileURLToPath(import.meta.url));
const A = require('./levelkit/scripts/arch.js');
const T = require('./levelkit/scripts/themes.js');

const args = process.argv.slice(2);
const pngAt = args.indexOf('--png');
const pngDir = pngAt >= 0 ? args[pngAt + 1] : null;
const seed = +(args.find((a, i) => !a.startsWith('--') && i !== pngAt + 1) || 1);

const t0 = Date.now();
const lib = A.library(seed).map(t => { const o = { ...t }; delete o.tries; return o; });
const dest = path.join(root, '../src/data/rooms-keep.json');
fs.mkdirSync(path.dirname(dest), { recursive: true });
fs.writeFileSync(dest, JSON.stringify(lib));

const by = {};
for (const t of lib) (by[t.arch || t.type] ||= []).push(t);
const med = a => a.slice().sort((x, y) => x - y)[a.length >> 1];
console.log(`rooms: ${lib.length} designed in ${Date.now() - t0} ms`);
console.log(Object.entries(by).map(([k, a]) => `${k} ${a.length} (${med(a.map(t => t.w))}x${med(a.map(t => t.h))})`).join(', '));

// test levels: every style the game uses, walked from the start with the hero's jump
const N = 8;
// the boss's arenas are laid out by hand in src/data/rooms-arena.json, not designed here; the arena style needs them
const arenas = JSON.parse(fs.readFileSync(new URL('../src/data/rooms-arena.json', import.meta.url), 'utf8'));
for (const theme of Object.keys(T.THEMES)) for (const size of ['short', 'normal']) {
  let ok = 0, rooms = 0, ms = 0;
  for (let s = 1; s <= N; s++) {
    const t1 = Date.now();
    const L = T.generate({ templates: theme === 'arena' ? lib.concat(arenas) : lib, theme, size, seed: s });
    ms += Date.now() - t1;
    if (L.ok && L.check.ok) { ok++; rooms += L.rooms.length; }
    if (pngDir && s === 1 && L.ok) { fs.mkdirSync(pngDir, { recursive: true }); require('./levelkit/scripts/render.js').level(L, path.join(pngDir, `${theme}-${size}.png`), 4); }
  }
  console.log(`${theme} ${size}: ${ok}/${N} walkable, avg ${(rooms / Math.max(1, ok)).toFixed(0)} rooms, ${(ms / N).toFixed(0)} ms each`);
}
console.log('wrote', path.relative(process.cwd(), dest), (fs.statSync(dest).size / 1024).toFixed(0) + ' KB');
