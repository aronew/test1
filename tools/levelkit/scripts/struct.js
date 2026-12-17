'use strict';
// Level structure = a tree of room nodes, built by a per-biome script before any geometry exists.
// The operations follow the measured game's structure API (see reference/biome-scripts.md):
//   node / exit / cross        make nodes (a cross is a Corridor that becomes a split once it has 2+ children)
//   chain(n)                   n becomes a child of this node; returns n so calls read along the path
//   addBefore / addAfter       insert above a node / between a node and its first child
//   listBetween(s, ends, min)  nodes on the paths from s to each end (s excluded, end included), depth >= min
//   addBetween                 insert before ONE uniformly random node of listBetween  -> inline on the path
//   branchBetween              insert a new cross via addBetween and hang the room under it -> a dead end
//   branchOrAddBetween         1 in 3 branch, otherwise inline                                 [m]
//   addRooms(type, n, ...)     shuffle listBetween once; room i goes before slot i % slots     [m]
//   addTeleports(2)            crosses become teleporters, then every room ends within 2 rooms of one [m]
//   addEliteRoom(p)            with chance p, one elite room inline before a random indoor node at depth >= 2 [m]
const { Rand } = require('./rng');
let UID = 0;
const DEST = new Set(['Shop', 'Treasure', 'PaidTreasure', 'CursedTreasure', 'Healing', 'Merchant', 'Exit', 'Boss', 'KeyGate', 'AbilityGate']);
const LEAF_TP = new Set(['Combat', 'Corridor', 'Entrance', 'Trap']);
class Node {
  constructor(s, type, opts = {}) { this.s = s; this.uid = ++UID; this.id = opts.id || null; this.type = type; this.template = opts.template || null;
    this.group = opts.group || s.group; this.children = []; this.parent = null; this.constraint = opts.constraint || 'All'; this.flags = new Set(opts.flags || []);
    this.exitTo = opts.exitTo || null; this.lock = opts.lock || null; this.data = opts.data || {}; s.all.push(this); if (this.id) s.byId[this.id] = this; }
  setParent(p) { if (this.parent) this.parent.children.splice(this.parent.children.indexOf(this), 1); this.parent = p; if (p) p.children.push(this); return this; }
  chain(n) { n.setParent(this); return n; }
  addFlag(f) { this.flags.add(f); return this; }
  depth() { let d = 0; for (let n = this; n.parent; n = n.parent) d++; return d; }
}
class Struct {
  constructor(seed, group = 'default') { this.rng = new Rand(seed); this.group = group; this.all = []; this.byId = {}; this.root = null; }
  node(type, opts) { const n = new Node(this, type, opts); if (!this.root) this.root = n; return n; }
  exit(target, opts = {}) { return this.node('Exit', { ...opts, exitTo: target }); }
  cross(id) { return this.node('Corridor', { id, flags: ['Cross'] }); }
  get(id) { if (id && id.uid) return id; const n = this.byId[id]; if (!n) throw new Error('no node ' + id); return n; }
  listBetween(start, ends, minDist = 0) { const s = this.get(start); const out = [];
    for (const e of [].concat(ends)) { const path = []; let n = this.get(e); while (n && n !== s) { path.push(n); n = n.parent; } if (n !== s) throw new Error('start is not an ancestor of ' + e);
      for (const k of path) if (k.depth() >= minDist && !out.includes(k)) out.push(k); }
    return out; }
  addBefore(n, ref) { const r = this.get(ref); const p = r.parent; if (p) { const i = p.children.indexOf(r); p.children.splice(i, 1); n.parent = p; p.children.splice(i, 0, n); } else this.root = n; r.parent = null; r.setParent(n); return n; }
  addAfter(n, ref) { const r = this.get(ref); const c = r.children[0]; n.setParent(r); if (c) c.setParent(n); return n; }
  addBetween(n, start, ends, minDist = 0) { const L = this.listBetween(start, ends, minDist); if (!L.length) { this.drop(n); return null; } return this.addBefore(n, this.rng.pick(L)); }
  branchBetween(n, start, ends, minDist = 0) { const c = this.cross(); if (!this.addBetween(c, start, ends, minDist)) { this.drop(n); return null; } n.setParent(c); return n; }
  branchOrAddBetween(n, start, ends, minDist = 0) { return this.rng.int(3) === 0 ? this.branchBetween(n, start, ends, minDist) : this.addBetween(n, start, ends, minDist); }
  addRooms(type, count, start, ends, minDist = 0, opts = {}) { const L = this.rng.shuffle(this.listBetween(start, ends, minDist)); const out = []; if (!L.length) return out;
    for (let i = 0; i < count; i++) out.push(this.addBefore(this.node(type, opts), L[i % L.length])); return out; }
  drop(n) { const i = this.all.indexOf(n); if (i >= 0) this.all.splice(i, 1); }
  // undirected distance to the nearest node of a type (999 if none)
  typeDistance(n, type) { const seen = new Set([n]); let q = [n], d = 0; while (q.length) { const nq = []; for (const k of q) { if (k.type === type) return d; for (const m of [k.parent, ...k.children]) if (m && !seen.has(m)) { seen.add(m); nq.push(m); } } q = nq; d++; } return 999; }
  addTeleports(maxDist = 2) { if (this.noTeleport) return; const byDepth = () => this.all.filter(n => !n.flags.has('Hidden')).sort((a, b) => a.depth() - b.depth());
    for (const n of byDepth()) if (n.type === 'Corridor' && n.children.length >= 2 && this.typeDistance(n, 'Teleport') >= 2) n.type = 'Teleport';   // pass 1: crosses
    for (const n of byDepth()) { if (this.typeDistance(n, 'Teleport') <= maxDist) continue;                                                           // pass 2: by room type
      if (DEST.has(n.type) && n.parent) this.addBefore(this.node('Teleport'), n); else if (LEAF_TP.has(n.type) && !n.children.length) this.addAfter(this.node('Teleport'), n); }
    for (const n of byDepth()) if (n.parent && this.typeDistance(n, 'Teleport') > maxDist) this.addBefore(this.node('Teleport'), n); }             // pass 3: anything left
  addEliteRoom(chance) { if (!this.rng.chance(chance)) return null; const C = this.all.filter(n => n.parent && n.depth() >= 2 && !n.flags.has('Outside') && !n.flags.has('Hidden')); if (!C.length) return null; return this.addBefore(this.node('EliteRoom'), this.rng.pick(C)); }
  count(type) { return this.all.filter(n => n.type === type).length; }
  mainPath() { const ends = this.all.filter(n => n.type === 'Exit'); const on = new Set(); for (const e of ends) for (let n = e; n; n = n.parent) on.add(n); return on; }
  toJSON() { const main = this.mainPath(); return this.all.map(n => ({ uid: n.uid, id: n.id, type: n.type, template: n.template, group: n.group, parent: n.parent && n.parent.uid, depth: n.depth(), main: main.has(n), constraint: n.constraint, flags: [...n.flags], exitTo: n.exitTo, lock: n.lock })); }
}
module.exports = { Struct, Node };
