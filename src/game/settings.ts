// How this browser likes the game: sound and screen shake. Kept apart from the run's save, so that forgetting every
// unlock leaves these alone. Where local storage cannot be used they last until the page is closed.

const KEY = 'emberwake.settings.v1';

/** The steps screen shake goes through. */
export const SHAKES = [{ name: 'full', k: 1 }, { name: 'half', k: 0.5 }, { name: 'off', k: 0 }];

const num = (v: unknown, lo: number, hi: number, or: number) => (typeof v === 'number' && isFinite(v) ? Math.min(hi, Math.max(lo, v)) : or);

class Settings {
  muted = false;
  /** 0 to 1. */
  volume = 0.8;
  /** Index into SHAKES. */
  shakeAt = 0;

  constructor() {
    try {
      const r = JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {};
      this.muted = r.muted === true;
      this.volume = num(r.volume, 0, 1, this.volume);
      this.shakeAt = Math.round(num(r.shakeAt, 0, SHAKES.length - 1, 0));
    } catch { /* the defaults, then */ }
  }

  get shake() { return SHAKES[this.shakeAt]; }

  save() {
    try { localStorage.setItem(KEY, JSON.stringify({ muted: this.muted, volume: this.volume, shakeAt: this.shakeAt })); } catch { /* kept for this visit only */ }
  }
}

export const settings = new Settings();
