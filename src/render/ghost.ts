// The Ghost Tech: the hero drawn from her painted SOL sheets instead of the code-drawn puppet.
//
// This is a look test. Only four sheets exist so far (idle, idle break, walk, run, cards H3 to H6 of
// docs/prompt-book/hero-motion-book.html); every other move borrows the nearest of those frames until its
// own sheet arrives. The old hero is untouched: H swaps between the two, and the choice is remembered.
// tools/art/cut_hero_sheet.py cuts the sheets into public/assets/hero/ghost/ and writes src/data/hero-ghost.json.

import * as Phaser from 'phaser';
import meta from '../data/hero-ghost.json';

/** Tunables of the look test. */
export const GHOST_HERO = {
  /** Show the Ghost Tech when the game starts (until H is pressed: then the last choice is kept). */
  defaultOn: false,
  /** The key that swaps between her and the old hero. */
  key: 'KeyH',
  /** Ground covered by one loop of the walk and of the run (two steps), in world px: sets how fast they play. */
  walkCyclePx: 110,
  runCyclePx: 240,
  /** Above this share of full speed she runs, below it she walks (with a little give, so it doesn't flicker). */
  runAbove: 0.62,
  /** Seconds standing still before she does her idle break (picked between the two). */
  breakAfter: [7, 12] as [number, number],
  /** Her visor's glow, relative to her feet (world px, facing right) in each sheet. */
  visor: { idle: [-1, -75], walk: [2, -75], run: [18, -66] } as Record<string, [number, number]>,
  visorTint: 0xe055c0,
};

export type GhostAnim = keyof typeof meta.sheets;
interface Sheet { file: string; fw: number; fh: number; frames: number; feetX: number; feetY: number; ticks: number[] }
const SHEETS = meta.sheets as Record<GhostAnim, Sheet>;
const texKey = (a: GhostAnim) => `ghost_${a}`;
const STORE_KEY = 'emberwake-hero';

export function preloadGhost(scene: Phaser.Scene) {
  for (const [name, s] of Object.entries(SHEETS)) {
    scene.load.spritesheet(texKey(name as GhostAnim), `assets/hero/ghost/${s.file}`, { frameWidth: s.fw, frameHeight: s.fh });
  }
}

export const ghostLoaded = (scene: Phaser.Scene) => (Object.keys(SHEETS) as GhostAnim[]).every(a => scene.textures.exists(texKey(a)));

/** Whether the Ghost Tech is shown (else the old hero). */
export function ghostWanted(): boolean {
  try {
    const v = localStorage.getItem(STORE_KEY);
    if (v === 'ghost') return true;
    if (v === 'puppet') return false;
  } catch { /* storage unavailable */ }
  return GHOST_HERO.defaultOn;
}

export function setGhostWanted(on: boolean) {
  try { localStorage.setItem(STORE_KEY, on ? 'ghost' : 'puppet'); } catch { /* not kept */ }
}

/** One sprite that plays her sheets. */
export class GhostSprite {
  img: Phaser.GameObjects.Image;
  anim: GhostAnim = 'idle';
  frame = 0;
  private tick = 0;
  private once = false;

  constructor(scene: Phaser.Scene, depth: number) {
    this.img = scene.add.image(0, 0, texKey('idle'), 0).setDepth(depth);
  }

  get sheet() { return SHEETS[this.anim]; }
  /** True while a play-once animation still runs. */
  get busy() { return this.once; }

  /** Starts `anim` from its first frame, unless it is already playing. */
  play(anim: GhostAnim, once = false) {
    if (anim === this.anim && !(once && !this.once)) return;
    this.anim = anim;
    this.frame = 0;
    this.tick = 0;
    this.once = once;
    this.img.setTexture(texKey(anim), 0);
  }

  /** Advances by `dt` seconds at `rate` times the card's timing. */
  step(dt: number, rate = 1) {
    const s = this.sheet;
    this.tick += dt * 60 * rate;
    while (this.tick >= s.ticks[this.frame]) {
      this.tick -= s.ticks[this.frame];
      if (this.frame === s.frames - 1 && this.once) { this.once = false; this.play('idle'); return; }
      this.frame = (this.frame + 1) % s.frames;
    }
    this.img.setFrame(this.frame);
  }

  /** Shows one frame of `anim` and holds it. */
  hold(anim: GhostAnim, frame: number) {
    this.play(anim);
    const n = this.sheet.frames;
    this.frame = ((Math.floor(frame) % n) + n) % n;
    this.tick = 0;
    this.img.setFrame(this.frame);
  }

  /**
   * Places her feet at (x, y), facing `facing`. `pivot` turns her about her middle instead of her feet
   * (for the roll); `sx`/`sy` squash and stretch her.
   */
  place(x: number, y: number, facing: number, o: { rot?: number; sx?: number; sy?: number; pivot?: boolean; alpha?: number; visible?: boolean; flash?: boolean } = {}) {
    const s = this.sheet, k = meta.scale, img = this.img;
    const ox = s.feetX / s.fw, oy = o.pivot ? (s.feetY - 41 / k) / s.fh : s.feetY / s.fh;
    img.setOrigin(ox, oy);
    img.setPosition(x, o.pivot ? y - 41 : y);
    img.setScale(k * (o.sx ?? 1) * facing, k * (o.sy ?? 1));
    img.setRotation(o.rot ?? 0);
    img.setAlpha(o.alpha ?? 1);
    img.setVisible(o.visible ?? true);
    if (o.flash) img.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    else img.setTint(0xffffff).setTintMode(Phaser.TintModes.MULTIPLY);
  }

  /** Where her visor is now, in world px. */
  visor(x: number, y: number, facing: number) {
    const v = GHOST_HERO.visor[this.anim === 'idle_break' ? 'idle' : this.anim] ?? GHOST_HERO.visor.idle;
    return { x: x + v[0] * facing, y: y + v[1] };
  }

  destroy() { this.img.destroy(); }
}
