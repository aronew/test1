// Keyboard and mouse-button state, read straight from the DOM so both mouse buttons are always exact.
// The mouse only gives its two buttons: nothing is aimed with the cursor. A gamepad is read once a frame (poll).

export type Action = 'left' | 'right' | 'up' | 'down' | 'jump' | 'roll' | 'attack' | 'shoot' | 'interact' | 'flask' | 'skill1' | 'skill2' | 'map' | 'pause' | 'restart' | 'back';

/** A key may stand for more than one action: R opens and takes things in play, and starts a new run from the pause screen. */
const KEYMAP: Record<string, Action | Action[]> = {
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  Space: 'jump',
  ShiftLeft: 'roll', ShiftRight: 'roll', KeyL: 'roll',
  KeyJ: 'attack', KeyK: 'shoot',
  // the two skill slots (grenades and deployables), the flask, opening and taking, and the map
  KeyQ: 'skill1', KeyE: 'skill2',
  KeyF: 'flask',
  KeyR: ['interact', 'restart'],
  Tab: 'map',
  Escape: 'pause', KeyP: 'pause',
};
/** Keys that do something of their own on the title (sound, the old art, the tuning panel, the browser's), so they do not start the game. */
const NOT_ANY = /^(KeyM|KeyG|KeyH|Backquote|F\d+)$/;

/** Gamepad buttons in the browser's standard layout (named here as on an Xbox pad). */
const PADMAP: Record<number, Action[]> = {
  0: ['jump'], // A
  1: ['roll', 'back'], // B
  2: ['attack'], // X
  3: ['interact', 'restart'], // Y
  4: ['skill1'], 5: ['skill2'], // the bumpers
  6: ['flask'], 7: ['shoot'], // the triggers
  8: ['map'], 9: ['pause'], // View and Menu
  12: ['up'], 13: ['down'], 14: ['left'], 15: ['right'],
};
/** How far the left stick must lean to count: less to go sideways than to climb or drop. */
const STICK = { x: 0.35, y: 0.55 };

export class Input {
  private down = new Set<Action>();
  private pressed = new Set<Action>();
  private released = new Set<Action>();
  anyKey = false;
  /** The last thing pressed was on a gamepad, so prompts name its buttons. */
  pad = false;
  /** What the gamepad holds down. */
  private padDown = new Set<Action>();
  private off: (() => void)[] = [];

  constructor() {
    const on = <K extends keyof WindowEventMap>(target: Window | HTMLElement, type: K, fn: (e: WindowEventMap[K]) => void, opts?: AddEventListenerOptions) => {
      target.addEventListener(type, fn as EventListener, opts);
      this.off.push(() => target.removeEventListener(type, fn as EventListener, opts));
    };
    on(window, 'keydown', e => {
      // any key at all starts the game from the title
      this.pad = false;
      if (!e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey && !NOT_ANY.test(e.code)) this.anyKey = true;
      const a = KEYMAP[e.code];
      if (!a) return;
      if (e.code === 'Space' || e.code === 'Tab' || e.code.startsWith('Arrow')) e.preventDefault();
      if (!e.repeat) for (const x of ([] as Action[]).concat(a)) this.set(x, true);
    });
    on(window, 'keyup', e => {
      const a = KEYMAP[e.code];
      if (a) for (const x of ([] as Action[]).concat(a)) this.set(x, false);
    });
    on(window, 'mousedown', e => {
      this.pad = false;
      this.anyKey = true;
      if ((e.target as HTMLElement)?.closest?.('button, a, [data-ui]')) return;
      if (e.button === 0) this.set('attack', true);
      if (e.button === 2) this.set('shoot', true);
    });
    on(window, 'mouseup', e => {
      if (e.button === 0) this.set('attack', false);
      if (e.button === 2) this.set('shoot', false);
    });
    on(window, 'contextmenu', e => e.preventDefault());
    on(window, 'blur', () => {
      for (const a of [...this.down]) this.set(a, false);
    });
  }

  private set(a: Action, v: boolean) {
    if (v) {
      if (!this.down.has(a)) this.pressed.add(a);
      this.down.add(a);
      this.anyKey = true;
    } else {
      if (this.down.has(a)) this.released.add(a);
      this.down.delete(a);
    }
  }

  /** Reads the gamepad, if there is one. Call once a frame, before anything asks what is pressed. */
  poll() {
    const pads = typeof navigator.getGamepads === 'function' ? navigator.getGamepads() : [];
    const now = new Set<Action>();
    for (const g of pads) {
      if (!g || !g.connected || g.mapping !== 'standard') continue;
      for (const [i, acts] of Object.entries(PADMAP)) if (g.buttons[+i]?.pressed) for (const a of acts) now.add(a);
      const [x = 0, y = 0] = g.axes;
      if (x < -STICK.x) now.add('left'); else if (x > STICK.x) now.add('right');
      if (y < -STICK.y) now.add('up'); else if (y > STICK.y) now.add('down');
    }
    for (const a of now) if (!this.padDown.has(a)) { this.pad = true; this.set(a, true); }
    for (const a of this.padDown) if (!now.has(a)) this.set(a, false);
    this.padDown = now;
  }

  /** For tests and touch overlays. */
  inject(a: Action, v: boolean) {
    this.set(a, v);
  }

  held(a: Action) { return this.down.has(a); }
  /** True on the logic step after the key went down. */
  hit(a: Action) { return this.pressed.has(a); }
  let(a: Action) { return this.released.has(a); }
  get axisX() { return (this.down.has('right') ? 1 : 0) - (this.down.has('left') ? 1 : 0); }
  get axisY() { return (this.down.has('down') ? 1 : 0) - (this.down.has('up') ? 1 : 0); }

  /** Call after each logic step so edges are seen exactly once. */
  endStep() {
    this.pressed.clear();
    this.released.clear();
    this.anyKey = false;
  }

  destroy() {
    for (const f of this.off) f();
  }
}
