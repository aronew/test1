'use strict';
// Park-Miller minimal standard generator, the same shape the measured game uses:
//   seed = seed * 16807 % 2147483647;  float = ((seed & 0x3fffffff) % 10007) / 10007;  int(n) = (seed & 0x3fffffff) % n
class Rand {
  constructor(seed) { this.seed = (Math.abs(Math.floor(seed)) % 2147483646) + 1; }
  next() { this.seed = Number((BigInt(this.seed) * 16807n) % 2147483647n); return this.seed; }
  float() { return ((this.next() & 0x3fffffff) % 10007) / 10007; }
  int(n) { return n <= 0 ? 0 : (this.next() & 0x3fffffff) % n; }
  range(a, b) { return a + this.int(b - a + 1); }          // inclusive
  chance(p) { return this.float() < p; }
  pick(a) { return a[this.int(a.length)]; }
  shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = this.int(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  weighted(items, w = x => x.weight) { const t = items.reduce((s, x) => s + w(x), 0); let r = this.float() * t; for (const x of items) { r -= w(x); if (r < 0) return x; } return items[items.length - 1]; }
}
module.exports = { Rand };
