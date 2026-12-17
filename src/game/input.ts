// Keyboard and mouse state, read straight from the DOM so both mouse buttons and the cursor position are always exact.

export type Action = 'left' | 'right' | 'up' | 'down' | 'jump' | 'roll' | 'attack' | 'shoot' | 'interact' | 'flask' | 'pause' | 'restart';

const KEYMAP: Record<string, Action> = {
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  Space: 'jump',
  ShiftLeft: 'roll', ShiftRight: 'roll', KeyL: 'roll',
  KeyJ: 'attack', KeyK: 'shoot',
  KeyE: 'interact', KeyF: 'interact',
  KeyQ: 'flask',
  Escape: 'pause', KeyP: 'pause',
  KeyR: 'restart',
};

export class Input {
  private down = new Set<Action>();
  private pressed = new Set<Action>();
  private released = new Set<Action>();
  /** Cursor position as a 0..1 fraction of the game canvas. */
  mx = 0.7;
  my = 0.5;
  /** True once the mouse has moved; until then aiming follows the facing direction. */
  mouseSeen = false;
  anyKey = false;
  private off: (() => void)[] = [];

  constructor(private canvas: HTMLCanvasElement) {
    const on = <K extends keyof WindowEventMap>(target: Window | HTMLElement, type: K, fn: (e: WindowEventMap[K]) => void, opts?: AddEventListenerOptions) => {
      target.addEventListener(type, fn as EventListener, opts);
      this.off.push(() => target.removeEventListener(type, fn as EventListener, opts));
    };
    on(window, 'keydown', e => {
      // any key at all starts the game from the title
      if (!e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey) this.anyKey = true;
      const a = KEYMAP[e.code];
      if (!a) return;
      if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
      if (!e.repeat) this.set(a, true);
    });
    on(window, 'keyup', e => {
      const a = KEYMAP[e.code];
      if (a) this.set(a, false);
    });
    on(window, 'mousemove', e => this.track(e));
    on(window, 'mousedown', e => {
      this.track(e);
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

  private track(e: MouseEvent) {
    const r = this.canvas.getBoundingClientRect();
    if (r.width < 1) return;
    this.mx = (e.clientX - r.left) / r.width;
    this.my = (e.clientY - r.top) / r.height;
    this.mouseSeen = true;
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
