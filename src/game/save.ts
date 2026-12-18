// What lasts between runs: kindling in the fire and the things it has bought.
//
// Inside a claude.ai artifact the save is a private document in the artifact's own store (one per viewer). Anywhere
// else it is the browser's local storage. Where neither answers, progress lasts until the page is closed.

export interface SaveData {
  v: 1;
  /** Kindling kept in the fire, to spend. */
  kindling: number;
  /** Ids of what has been unlocked (see unlocks.ts). */
  unlocked: string[];
  /** Embers the next run starts with. */
  purse: number;
  runs: number;
  /** Deepest level reached, counted from 1. */
  best: number;
}
export type SaveStatus = 'loading' | 'cloud' | 'device' | 'none';

const KEY = 'emberwake.save.v1';
const fresh = (): SaveData => ({ v: 1, kindling: 0, unlocked: [], purse: 0, runs: 0, best: 0 });
const whole = (n: unknown) => (typeof n === 'number' && isFinite(n) && n > 0 ? Math.floor(n) : 0);
/** Whatever was stored, made safe to use: numbers that are numbers, a short list of plain ids. */
function clean(raw: unknown): SaveData {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const ids = Array.isArray(r.unlocked) ? r.unlocked.filter((s): s is string => typeof s === 'string' && /^[a-z0-9:_]{1,40}$/.test(s)).slice(0, 200) : [];
  return { v: 1, kindling: Math.min(99999, whole(r.kindling)), unlocked: [...new Set(ids)], purse: Math.min(9999, whole(r.purse)), runs: whole(r.runs), best: whole(r.best) };
}
type Op = (s: SaveData) => void;

class SaveStore {
  data = fresh();
  /** Where progress is kept, once that is known. */
  status: SaveStatus = 'loading';
  /** Called whenever the data or the status changes. */
  onChange: (() => void) | null = null;

  /** The artifact's document, once it is known. */
  private doc: any = null;
  /** The store's own copy has been read in full; from then on this page writes to it. */
  private settled = false;
  /** What this device held at boot, and every change made since: replayed over the store's copy when it arrives. */
  private boot = fresh();
  private ops: Op[] = [];
  private waiting = true;
  private localOk = false;
  private writing = false;
  private dirty = false;

  constructor() {
    try {
      const raw = localStorage.getItem(KEY);
      this.localOk = true;
      if (raw) this.data = clean(JSON.parse(raw));
    } catch { this.localOk = false; }
    this.boot = clean(this.data);
    // the artifact runtime, if there is one, shows up a moment after the page's own script starts
    let tries = 0;
    const find = () => {
      const c = (window as any).claude;
      if (c && typeof c.use === 'function') { void this.connect(c); return; }
      if (++tries < 16) setTimeout(find, 250); else this.fallBack();
    };
    find();
  }

  /** No store in this view: this device's storage, or nothing. */
  private fallBack() {
    this.doc = null;
    this.waiting = false;
    this.ops.length = 0;
    this.status = this.localOk ? 'device' : 'none';
    this.onChange?.();
  }

  private async connect(c: { use(name: string): Promise<any> }) {
    // a store that has not answered in ten seconds is reported as out of reach, and still listened for
    const timer = setTimeout(() => { if (!this.settled && this.waiting) { this.status = this.localOk ? 'device' : 'none'; this.onChange?.(); } }, 10000);
    try {
      const [db, user] = await Promise.all([c.use('db'), c.use('user')]);
      const id = db && user ? await user.id() : null;
      if (!db || !id) { clearTimeout(timer); this.fallBack(); return; }
      this.doc = db.doc('data/users/' + id + '/save');
      let stop: (() => void) | null = null, done = false;
      stop = this.doc.onSnapshot((snap: any) => {
        if (this.settled) return;
        const body = snap && snap.exists ? snap.data() : null;
        // a copy remembered from an earlier visit is shown, but only the store's full answer is built on
        if (snap?.metadata?.fromCache) { if (body) this.adopt(body, false); return; }
        clearTimeout(timer);
        this.adopt(body, true);
        done = true;
        stop?.();
      }, () => { clearTimeout(timer); if (!this.settled) this.fallBack(); });
      if (done) stop?.();
    } catch { clearTimeout(timer); this.fallBack(); }
  }

  /** Takes the store's copy (or, if it holds none, what this device had) and lays this visit's changes over it. */
  private adopt(remote: unknown, final: boolean) {
    const had = this.ops.length > 0 || (!remote && (this.boot.kindling > 0 || this.boot.unlocked.length > 0 || this.boot.runs > 0));
    const next = remote ? clean(remote) : clean(this.boot);
    for (const op of this.ops) op(next);
    this.data = next;
    if (final) {
      this.settled = true;
      this.waiting = false;
      this.ops.length = 0;
      this.status = 'cloud';
      // nothing is written just for having loaded: only this visit's own changes, or progress the store did not have yet
      if (had) void this.push();
    }
    this.writeLocal();
    this.onChange?.();
  }

  private writeLocal() {
    if (!this.localOk) return;
    try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch { this.localOk = false; }
  }

  /** One write at a time; changes made while one is in flight go out together in the next. */
  private async push() {
    if (!this.doc || !this.settled) return;
    if (this.writing) { this.dirty = true; return; }
    this.writing = true;
    try {
      do {
        this.dirty = false;
        const body = JSON.parse(JSON.stringify(this.data));
        try { await this.doc.set(body); }
        catch (e: any) {
          if (e?.code !== 'unavailable') throw e;
          await new Promise(r => setTimeout(r, 600 + Math.random() * 900));
          await this.doc.set(body);
        }
      } while (this.dirty);
    } catch {
      // the store stopped taking writes: carry on with what this device can keep
      this.doc = null;
      this.status = this.localOk ? 'device' : 'none';
      this.onChange?.();
    } finally { this.writing = false; }
  }

  private change(op: Op) {
    op(this.data);
    if (this.waiting) this.ops.push(op);
    this.writeLocal();
    void this.push();
    this.onChange?.();
  }

  has(id: string): boolean { return this.data.unlocked.includes(id); }
  /** Kindling handed to the fire. */
  bank(n: number) { if (n > 0) this.change(s => { s.kindling += n; }); }
  /** Buys an unlock; false if the fire does not hold enough or it is already had. */
  buy(id: string, price: number): boolean {
    if (this.has(id) || this.data.kindling < price) return false;
    this.change(s => { if (!s.unlocked.includes(id)) { s.unlocked.push(id); s.kindling = Math.max(0, s.kindling - price); } });
    return true;
  }
  /** A run has ended at level `depth` (from 1) with `purse` embers kept for the next. */
  endRun(depth: number, purse: number) { this.change(s => { s.runs++; s.best = Math.max(s.best, depth); s.purse = purse; }); }
  /** The kept embers have been handed to a new run. */
  takePurse(): number { const n = this.data.purse; if (n > 0) this.change(s => { s.purse = 0; }); return n; }
  /** Forgets everything. */
  wipe() { this.change(s => { Object.assign(s, fresh()); }); }
}

export const save = new SaveStore();
