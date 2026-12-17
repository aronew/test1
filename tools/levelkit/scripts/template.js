'use strict';
// Room template format (one JSON per template; rows are top-down like a Tiled map):
//   { id, type, group, flags:[...], w, h, rows:[string], links:[{side,kind,pos,size}], rnd:[{kind,x,y,w,h}], markers:[{type,x,y,w,h,props}] }
// Tiles: '#' wall  '.' air  '=' one-way platform  'H' ladder  'i' invisible wall  'r' roll-only gap  '/' '\' slopes
// Links sit on the border. side L/R: rows pos..pos+size-1 of column 0 / w-1.  side T/B: columns pos..pos+size-1 of row 0 / h-1.
//   kind: 'enter' (the parent connects here), 'exit' (children connect here) or 'either'.
// Door anchor (used to align two rooms): L/R = bottom cell of the opening, T/B = left cell of the opening.
const fs = require('fs'), path = require('path');
// l.lad: column of the ladder in a floor hatch, so hatches line up ladder to ladder also when a room is mirrored
const door = (t, l) => 'TB'.includes(l.side) && l.seal ? [t.flipped ? l.pos + l.size - 2 : l.pos + 1, l.side === 'T' ? 0 : t.h - 1] : l.side === 'L' ? [0, l.pos + l.size - 1] : l.side === 'R' ? [t.w - 1, l.pos + l.size - 1] : l.side === 'T' ? [l.pos, 0] : [l.pos, t.h - 1];
const OPP = { L: 'R', R: 'L', T: 'B', B: 'T' };
function flip(t) { const m = { ...t, id: t.id + '~f', flipped: true, rows: t.rows.map(r => [...r].reverse().join('').replace(/[\/\\]/g, c => c === '/' ? '\\' : '/')),
  links: t.links.map(l => ({ ...l, side: l.side === 'L' ? 'R' : l.side === 'R' ? 'L' : l.side, pos: 'TB'.includes(l.side) ? t.w - l.pos - l.size : l.pos, ...(l.seal ? { seal: l.seal.map(s => ({ ...s, x: t.w - s.x - s.w })) } : {}) })),
  rnd: (t.rnd || []).map(b => ({ ...b, x: t.w - b.x - b.w })), markers: (t.markers || []).map(k => ({ ...k, x: t.w - k.x - k.w })) }; return m; }
// variant: every random block is kept with 50% (a random bitmask over the blocks, as measured)
function variant(t, rng) { const g = t.rows.map(r => [...r]); for (const b of t.rnd || []) if (rng.chance(0.5)) for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) g[y][x] = b.kind === 'add' ? '#' : '.'; return g.map(r => r.join('')); }
function loadDir(dir) { const out = []; for (const f of fs.readdirSync(dir)) if (f.endsWith('.json')) { const t = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); if (Array.isArray(t)) out.push(...t); else out.push(t); } return out; }
// pool by group/type; templates without NoFlip also offer a mirrored copy
function pool(templates) { const P = {}; for (const t of templates) { const add = x => ((P[x.group] = P[x.group] || {})[x.type] = P[x.group][x.type] || []).push(x); add(t); if (!(t.flags || []).includes('NoFlip')) add(flip(t)); } return P; }
module.exports = { door, OPP, flip, variant, loadDir, pool };
