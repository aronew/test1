#!/usr/bin/env node
'use strict';
// PNG previews with no dependencies.
//   node render.js level level.json out.png [--scale 4]      the merged level: tiles, room outlines by type, enemies, markers
//   node render.js template t.json out.png [--scale 8]       one room template with its links and random blocks
const fs = require('fs'), zlib = require('zlib');
function png(w, h, px) { const crcT = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
  const crc = b => { let c = -1; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const raw = Buffer.alloc((w * 3 + 1) * h); for (let y = 0; y < h; y++) { raw[y * (w * 3 + 1)] = 0; px.copy(raw, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3); }
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]); }
function canvas(w, h, bg) { const px = Buffer.alloc(w * h * 3); for (let i = 0; i < w * h; i++) { px[i * 3] = bg[0]; px[i * 3 + 1] = bg[1]; px[i * 3 + 2] = bg[2]; }
  const rect = (x0, y0, x1, y1, c) => { for (let y = Math.max(0, Math.floor(y0)); y < Math.min(h, Math.ceil(y1)); y++) for (let x = Math.max(0, Math.floor(x0)); x < Math.min(w, Math.ceil(x1)); x++) { const i = (y * w + x) * 3; px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; } };
  const frame = (x0, y0, x1, y1, c, t = 1) => { rect(x0, y0, x1, y0 + t, c); rect(x0, y1 - t, x1, y1, c); rect(x0, y0, x0 + t, y1, c); rect(x1 - t, y0, x1, y1, c); };
  return { px, rect, frame, save: f => fs.writeFileSync(f, png(w, h, px)) }; }
const TILE = { '#': [104, 96, 122], '=': [150, 120, 80], H: [190, 160, 90], i: [90, 60, 120], r: [70, 90, 140], '/': [104, 96, 122], '\\': [104, 96, 122] };
const TYPE = { Entrance: [90, 220, 120], Exit: [240, 90, 90], Combat: [110, 120, 170], Corridor: [90, 100, 130], Treasure: [240, 200, 70], PaidTreasure: [240, 160, 60], CursedTreasure: [200, 60, 200], Shop: [80, 200, 230], Teleport: [160, 120, 255], Boss: [255, 60, 60], Healing: [120, 255, 160], Trap: [255, 130, 60], KeyGate: [255, 230, 120], HiddenDoor: [180, 180, 180] };
const MARK = { Spikes: [230, 60, 60], BreakableFloor: [200, 140, 90], RandomLoot: [255, 240, 120], Chest: [255, 210, 60], PaidChest: [255, 170, 60], CursedChest: [220, 70, 220], Merchant: [80, 220, 240], Teleporter: [170, 130, 255], Start: [90, 255, 120], ExitDoor: [255, 90, 90], HealFountain: [120, 255, 170], BossSpot: [255, 40, 40] };
const TIER = { 1: [240, 140, 60], 2: [255, 90, 40], 3: [255, 30, 120] };
function level(L, out, s = 4) { const cv = canvas(L.w * s, L.h * s, [44, 42, 56]);
  for (const r of L.rooms) cv.rect(r.x * s, r.y * s, (r.x + r.w) * s, (r.y + r.h) * s, [16, 16, 22]);
  L.grid.forEach((row, y) => { for (let x = 0; x < L.w; x++) { const c = TILE[row[x]]; if (c) cv.rect(x * s, y * s, (x + 1) * s, row[x] === '=' ? y * s + Math.max(1, s / 3) : (y + 1) * s, c); } });
  for (const r of L.rooms) cv.frame(r.x * s, r.y * s, (r.x + r.w) * s, (r.y + r.h) * s, TYPE[r.type] || [200, 200, 200], Math.max(1, s / 4 | 0));
  for (const m of L.loot) cv.rect(m.x * s, m.y * s, (m.x + 1) * s, (m.y + 1) * s, MARK[m.type] || [255, 255, 255]);
  for (const m of L.mobs) cv.rect(m.x * s, (m.y - 1) * s, (m.x + 1) * s, (m.y + 1) * s, TIER[m.tier] || [255, 255, 255]);
  cv.save(out); }
function template(t, out, s = 8) { const cv = canvas(t.w * s, t.h * s, [16, 16, 22]);
  t.rows.forEach((row, y) => { for (let x = 0; x < t.w; x++) { const c = TILE[row[x]]; if (c) cv.rect(x * s, y * s, (x + 1) * s, row[x] === '=' ? y * s + Math.max(2, s / 3) : (y + 1) * s, c); } });
  for (const b of t.rnd || []) cv.frame(b.x * s, b.y * s, (b.x + b.w) * s, (b.y + b.h) * s, b.kind === 'add' ? [120, 255, 120] : [255, 120, 120], 2);
  const K = { enter: [90, 255, 120], exit: [255, 90, 90], either: [255, 230, 90] };
  for (const l of t.links) { const [x0, y0, x1, y1] = l.side === 'L' ? [0, l.pos, 1, l.pos + l.size] : l.side === 'R' ? [t.w - 1, l.pos, t.w, l.pos + l.size] : l.side === 'T' ? [l.pos, 0, l.pos + l.size, 1] : [l.pos, t.h - 1, l.pos + l.size, t.h]; cv.rect(x0 * s, y0 * s, x1 * s, y1 * s, K[l.kind]); }
  for (const m of t.markers || []) cv.rect(m.x * s, m.y * s, (m.x + (m.w || 1)) * s, (m.y + 1) * s, MARK[m.type] || [255, 255, 255]);
  cv.save(out); }
module.exports = { level, template, canvas };
if (require.main === module) { const [mode, f, out] = process.argv.slice(2); const i = process.argv.indexOf('--scale'); const s = i > 0 ? +process.argv[i + 1] : undefined; const d = JSON.parse(fs.readFileSync(f, 'utf8'));
  if (mode === 'level') level(d, out, s); else template(d, out, s); console.log('wrote', out); }
