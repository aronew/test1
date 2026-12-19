// A hidden panel for tuning the air while playing. Press ` (the key left of 1) to show or hide it. Each slider scales
// one effect of the place the hero is in, from 0 (off) up, on top of that place's own settings (`air`, `fog`, `motes`
// and `ambient` in src/level/districts.ts), and takes effect at once. The values are kept in this browser between
// visits. "Copy values" puts every place's values on the clipboard, or shows them where the page may not use it,
// so they can be sent back and written into the place settings.

/** Each knob: its name in the panel, and the range of its slider (1 is the place's own setting). */
export const KNOBS = {
  shafts: ['Light shafts', 0, 3],
  dust: ['Dust in the shafts', 0, 3],
  mist: ['Floor mist', 0, 3],
  mistHeight: ['Mist height', 0.4, 2.5],
  flies: ['Fireflies', 0, 3],
  flyLight: ['Firefly light', 0, 3],
  drips: ['Drips', 0, 3],
  seeds: ['Seeds and leaves', 0, 3],
  splash: ['Splashes', 0, 3],
  motes: ['Specks in the air', 0, 3],
  fog: ['Drifting fog', 0, 3],
  ambient: ['Ambient light', 0.4, 2],
} as const;
export type Knob = keyof typeof KNOBS;
export type Tune = Record<Knob, number>;

/** v2: the heath's tuned values were written into its settings, so the sliders start again from 1. */
const STORE = 'emberwake.tune.v2';
const fresh = (): Tune => Object.fromEntries(Object.keys(KNOBS).map(k => [k, 1])) as Tune;
const all: Record<string, Tune> = (() => {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE) || '{}') as Record<string, Partial<Tune>>;
    return Object.fromEntries(Object.entries(raw).map(([id, t]) => [id, { ...fresh(), ...t }]));
  } catch { return {}; }
})();
const keep = () => { try { localStorage.setItem(STORE, JSON.stringify(all)); } catch { /* private mode: values last this visit */ } };

/** The live values for a place. The same object is handed out each time and changed in place as the sliders move. */
export function tuneFor(place: string): Tune {
  return (all[place] ??= fresh());
}

export class TunePanel {
  private el: HTMLDivElement;
  private body: HTMLDivElement;
  private place = '';

  constructor() {
    const el = this.el = document.createElement('div');
    el.dataset.ui = 'tune';
    el.style.cssText = 'position:fixed;left:14px;top:118px;width:290px;max-height:calc(100vh - 140px);overflow:auto;z-index:50;display:none;'
      + 'background:rgba(9,11,17,0.9);border:1px solid rgba(255,255,255,0.14);border-radius:8px;padding:10px 12px;'
      + 'font:12px/1.35 system-ui,sans-serif;color:#dfe3ea;user-select:none';
    // the game listens to the whole window: keep the panel's clicks and keys to itself
    for (const type of ['mousedown', 'mouseup', 'keydown', 'keyup', 'wheel']) el.addEventListener(type, e => e.stopPropagation());
    this.body = document.createElement('div');
    el.appendChild(this.body);
    document.body.appendChild(el);
    window.addEventListener('keydown', e => {
      if (e.code !== 'Backquote' || e.repeat) return;
      el.style.display = el.style.display === 'none' ? 'block' : 'none';
    });
  }

  /** Shows the sliders for the place the hero is now in. Knobs not in `have` scale nothing there and are greyed out. */
  setPlace(id: string, name: string, have: Set<Knob>) {
    this.place = id;
    const t = tuneFor(id), b = this.body;
    b.innerHTML = '';
    const head = document.createElement('div');
    head.style.cssText = 'display:flex;justify-content:space-between;align-items:baseline;margin-bottom:6px';
    head.innerHTML = `<b style="font-size:13px">Tune the air</b><span style="opacity:.6">${name} · \` hides</span>`;
    b.appendChild(head);
    for (const [k, [label, lo, hi]] of Object.entries(KNOBS) as [Knob, readonly [string, number, number]][]) {
      const row = document.createElement('label');
      row.style.cssText = 'display:grid;grid-template-columns:1fr 70px;gap:0 8px;margin:5px 0 0';
      const cap = document.createElement('span');
      cap.textContent = label;
      const val = document.createElement('span');
      val.style.cssText = 'white-space:nowrap;text-align:right;font-variant-numeric:tabular-nums;opacity:.8';
      const input = document.createElement('input');
      input.type = 'range';
      input.min = String(lo); input.max = String(hi); input.step = '0.05';
      input.value = String(t[k]);
      input.style.cssText = 'grid-column:1 / 3;width:100%;margin:2px 0 0';
      const show = () => { val.textContent = '×' + t[k].toFixed(2); };
      input.addEventListener('input', () => { t[k] = Number(input.value); show(); keep(); });
      show();
      if (!have.has(k)) {
        input.disabled = true;
        row.style.opacity = '0.38';
        val.textContent = 'none here';
        row.title = 'This place has none of this, so the slider changes nothing here.';
      }
      row.append(cap, val, input);
      b.appendChild(row);
    }
    const bar = document.createElement('div');
    bar.style.cssText = 'display:flex;gap:8px;margin-top:10px';
    const button = (text: string, fn: () => void) => {
      const x = document.createElement('button');
      x.textContent = text;
      x.style.cssText = 'flex:1;padding:5px 0;border-radius:5px;border:1px solid rgba(255,255,255,0.2);background:#1d2230;color:#dfe3ea;cursor:pointer;font:inherit';
      x.addEventListener('click', fn);
      bar.appendChild(x);
    };
    const out = document.createElement('textarea');
    out.readOnly = true;
    out.style.cssText = 'display:none;width:100%;height:110px;margin-top:8px;background:#0d1018;color:#cfd6e0;border:1px solid rgba(255,255,255,0.15);font:11px monospace';
    button('Reset this place', () => { Object.assign(t, fresh()); keep(); this.setPlace(id, name, have); });
    button('Copy values', () => {
      const text = JSON.stringify(all, (_, v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v), 1);
      out.value = text;
      out.style.display = 'block';
      out.select();
      navigator.clipboard?.writeText(text).catch(() => { /* the box shows them instead */ });
    });
    b.append(bar, out);
  }

  get placeId() { return this.place; }
}
