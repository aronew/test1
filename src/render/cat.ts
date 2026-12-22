// The Cat: the hero drawn from his SOL sheets (cards H3 to H28 of docs/prompt-book/hero-motion-book.html)
// instead of the code-drawn puppet.
//
// In the strikes the game draws the sword he has (its own drawing, card W1, cut by tools/art/cut_hero_gear.py) along
// the line of the book's stand-in blade, measured in every frame by the cutting tool; it forms out of ember-light and
// fades back into it (X2), and the strikes leave his drawn trails (X1, both cut by tools/art/cut_hero_fx.py). The bow, gun, sigil and shield
// (H24 to H28) are drawn from the waist up: a second sprite lays them over his legs' frame, which is cut off at the
// waist, so he can run, jump and shoot at once. Those sheets draw the plain piece of each kind; the other bows, guns
// and shields look like it for now. The old hero is untouched: H swaps between the two, and the choice is
// remembered. tools/art/cut_hero_sheet.py cuts the sheets into public/assets/hero/cat/ and writes
// src/data/hero-cat.json (frame sizes, the feet point and each frame's ticks, taken from the book).

import * as Phaser from 'phaser';
import meta from '../data/hero-cat.json';
import gearArt from '../data/hero-gear.json';
import fxArt from '../data/hero-fx.json';

/** Tunables of the drawn hero. */
export const CAT_HERO = {
  /** Show the Cat when the game starts (until H is pressed: then the last choice is kept). */
  defaultOn: true,
  /** The key that swaps between him and the old hero. */
  key: 'KeyH',
  /** Ground covered by one loop of the walk and of the run (two steps), in world px: sets how fast they play. */
  walkCyclePx: 110,
  runCyclePx: 240,
  /** Height climbed by one loop of the ladder sheet (each hand and foot once), in world px. */
  ladderCyclePx: 120,
  /** Above this share of full speed he runs, below it he walks (with a little give, so it doesn't flicker). */
  runAbove: 0.62,
  /** Seconds standing still before he does his idle break (picked between the two). */
  breakAfter: [7, 12] as [number, number],
  /** Landing faster than this (cells a second; he falls at 19.5 at most) plays the hard landing, the light one below
   *  it. 15 is a fall of about four cells: a jump back down to the same floor stays light. */
  hardLandSpeed: 15,
  /** Plays the run start, the skid stop and the turn (H7). Off: straight from one loop to the next. */
  transitions: true,
  /** The drawn swords' size against him (1: as the book draws them, at his scale). */
  swordScale: 1,
  /** How far along the stand-in blade from its grip end his fist closes, in world px: the drawn sword's grip goes there. */
  gripIn: 3,
  /** His legs' frame is cut off this far (world px) above the waist under the upper-body sheets, so no gap opens: the
   *  upper body's last rows fade out over it (FEATHER in tools/art/cut_hero_sheet.py). */
  waistSeam: 3,
  /** Aim steeper than this (radians from level) shows the bow, gun or sigil aimed 45 degrees up or down. */
  aimSteep: 0.39,
  /** Armed, show the whole of him from the armed sheets (H29 to H37). Off: the old way, his upper body (H24 to H28)
   *  laid over his legs' frame. */
  armedWhole: true,
  /** A gun shot on the run or in the air has no kick drawn: the whole of him rocks back this far (radians) and this
   *  many world px, easing out over `gunKickT` s. */
  gunKickRot: 0.16,
  gunKickPx: 3,
  gunKickT: 0.14,
  /** The drawn slash trails (X1): their size against the drawing (1: the arc the sword's tip draws) and how long a
   *  trail lasts (s); the heavy strokes last a third longer. */
  trailScale: 1.25,
  trailLife: 0.2,
  /** The ember-light (X2) his sword forms out of when a strike starts and fades back into when he is done: its
   *  colour, and how long forming and fading take (s). */
  emberTint: 0xffc860,
  emberForm: 0.12,
  emberFade: 0.4,
};

/** The drawn effects' sheets: frame size and pivot, in stored px. */
export const CAT_FX = fxArt as { scale: number; sheets: Record<'slash' | 'ember', { file: string; fw: number; fh: number; frames: number; px: number; py: number }> };
/** Each strike's trail, as X1 draws them: release, contact, fading. Ground strikes 1 to 3, then the air strikes. */
export const CAT_TRAILS = {
  ground: [[0, 1, 2], [3, 4, 5], [6, 7, 8]],
  air: [[9, 9, 11], [10, 10, 11], [6, 9, 11]],
};
/** Height of his shoulder above his feet (world px): the pivot the trails are drawn round. */
export const CAT_SHOULDER = 130 * 0.41;

export type CatAnim = keyof typeof meta.sheets;
/** Where the sword goes in a strike frame: its grip relative to his feet and its angle (world px, facing right). */
export interface Blade { k: 'bar' | 'smear'; gx?: number; gy?: number; ang?: number; front?: boolean }
interface Sheet { file: string; fw: number; fh: number; frames: number; feetX: number; feetY: number; ticks: number[]; blade?: (Blade | null)[]; upper?: boolean; waistUp?: number; whole?: boolean; aim?: ([number, number] | null)[] }
const SHEETS = meta.sheets as unknown as Record<CatAnim, Sheet>;
const texKey = (a: CatAnim) => `cat_${a}`;
const STORE_KEY = 'emberwake-hero-cat';

export function preloadCat(scene: Phaser.Scene) {
  for (const [name, s] of Object.entries(SHEETS)) {
    scene.load.spritesheet(texKey(name as CatAnim), `assets/hero/cat/${s.file}`, { frameWidth: s.fw, frameHeight: s.fh });
  }
  for (const [id, gp] of Object.entries(CAT_GEAR)) scene.load.image(`catgear_${id}`, `assets/hero/cat/${gp.file}`);
  for (const [name, fs] of Object.entries(CAT_FX.sheets)) scene.load.spritesheet(`catfx_${name}`, `assets/hero/cat/${fs.file}`, { frameWidth: fs.fw, frameHeight: fs.fh });
}

/** A piece of gear drawn for him (W1 to W3): its image, size and grip (the pivot), in stored px. */
interface GearArt { file: string; name: string; w: number; h: number; ox: number; oy: number; len?: number; ang?: number }
export const CAT_GEAR = gearArt.gear as Record<string, GearArt>;
export const CAT_GEAR_SCALE = gearArt.scale;
/** The texture of a piece of gear drawn for him, or null if it has none. */
export const catGearKey = (id: string) => (CAT_GEAR[id] ? `catgear_${id}` : null);

export const catLoaded = (scene: Phaser.Scene) => (Object.keys(SHEETS) as CatAnim[]).every(a => scene.textures.exists(texKey(a)));

/** Whether the Cat is shown (else the old hero). */
export function catWanted(): boolean {
  try {
    const v = localStorage.getItem(STORE_KEY);
    if (v === 'cat') return true;
    if (v === 'puppet') return false;
  } catch { /* storage unavailable */ }
  return CAT_HERO.defaultOn;
}

export function setCatWanted(on: boolean) {
  try { localStorage.setItem(STORE_KEY, on ? 'cat' : 'puppet'); } catch { /* not kept */ }
}

/** The aim dot of an armed sheet's frame (the muzzle, the arrow's tip, the shield's face): world px from his feet,
 *  facing right, or null. */
export const catAim = (anim: CatAnim, frame: number) => SHEETS[anim].aim?.[frame] ?? null;

/** Ticks a stretch of a sheet lasts, frames `a` to `b` (0-based, inclusive). */
export function clipTicks(anim: CatAnim, a: number, b: number) {
  let t = 0;
  for (let i = a; i <= b; i++) t += SHEETS[anim].ticks[i];
  return t;
}

/**
 * One sprite that plays his sheets. Each move is a clip: a stretch of frames of one sheet, played at the card's
 * timing (looped or held on its last frame), or scrubbed by the move's own clock so the drawing and the game agree.
 */
export class CatSprite {
  img: Phaser.GameObjects.Image;
  anim: CatAnim = 'idle';
  frame = 0;
  private a = 0;
  private b = 15;
  private loop = true;
  private tick = 0;
  /** Which clip is on, so asking for the same one again carries on with it. */
  clip = '';
  /** True once a clip that does not loop has shown its last frame for its full time. */
  done = false;

  constructor(scene: Phaser.Scene, depth: number) {
    this.img = scene.add.image(0, 0, texKey('idle'), 0).setDepth(depth);
  }

  get sheet() { return SHEETS[this.anim]; }
  /** The sheet shown holds the stand-in blade (a strike, the slam or a join). */
  get bladed() { return !!this.sheet.blade; }
  /** The blade in the frame shown, if any. */
  get blade(): Blade | null { return this.sheet.blade?.[this.frame] ?? null; }

  private start(anim: CatAnim, a: number, b: number, loop: boolean, name: string) {
    this.clip = name;
    this.anim = anim; this.a = a; this.b = b; this.loop = loop;
    this.frame = a; this.tick = 0; this.done = false;
    this.img.setTexture(texKey(anim), a);
  }

  /**
   * Plays frames `a` to `b` of `anim` at `rate` times the card's timing, looping or holding the last one.
   * `name` tells clips over the same frames apart; asking again for the clip that is on carries on with it.
   */
  play(anim: CatAnim, a = 0, b = SHEETS[anim].frames - 1, loop = true, dt = 0, rate = 1, name = `${anim}:${a}:${b}`) {
    if (this.clip !== name) this.start(anim, a, b, loop, name);
    const t = this.sheet.ticks;
    this.tick += dt * 60 * rate;
    while (this.tick >= t[this.frame]) {
      if (this.frame === this.b) {
        if (!this.loop) { this.tick = t[this.frame]; this.done = true; break; }
        this.tick -= t[this.frame];
        this.frame = this.a;
      } else { this.tick -= t[this.frame]; this.frame++; }
    }
    this.img.setFrame(this.frame);
  }

  /** Shows the frame of `a`..`b` that is `k` (0 to 1) of the way through their ticks. */
  scrub(anim: CatAnim, a: number, b: number, k: number, name = `${anim}:${a}:${b}~`) {
    if (this.clip !== name) this.start(anim, a, b, false, name);
    const t = this.sheet.ticks, total = clipTicks(anim, a, b);
    let at = Math.min(Math.max(k, 0), 0.9999) * total, f = a;
    while (f < b && at >= t[f]) { at -= t[f]; f++; }
    this.frame = f;
    this.done = k >= 1;
    this.img.setFrame(f);
  }

  /** Shows one frame of `anim` and holds it (any whole number: it wraps round the sheet). */
  hold(anim: CatAnim, frame: number) {
    const n = SHEETS[anim].frames, f = ((Math.floor(frame) % n) + n) % n;
    this.scrub(anim, f, f, 0, `${anim}@${f}`);
    this.frame = f;
    this.img.setFrame(f);
  }

  /** Places his feet (the sheet's ground point) at (x, y), facing `facing`; `sx`/`sy` squash and stretch him. */
  place(x: number, y: number, facing: number, o: { rot?: number; sx?: number; sy?: number; alpha?: number; visible?: boolean; flash?: boolean; waist?: number } = {}) {
    const s = this.sheet, k = meta.scale, img = this.img;
    // only what is below `waist` (world px above his feet), for an upper-body sheet laid over it
    if (o.waist) {
      const top = Math.max(0, s.feetY - (o.waist + CAT_HERO.waistSeam) / k);
      img.setCrop(0, top, s.fw, s.fh - top);
    } else if (img.isCropped) img.setCrop();
    img.setOrigin(s.feetX / s.fw, s.feetY / s.fh);
    img.setPosition(x, y);
    img.setScale(k * (o.sx ?? 1) * facing, k * (o.sy ?? 1));
    img.setRotation(o.rot ?? 0);
    img.setAlpha(o.alpha ?? 1);
    img.setVisible(o.visible ?? true);
    if (o.flash) img.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    else img.setTint(0xffffff).setTintMode(Phaser.TintModes.MULTIPLY);
  }

  destroy() { this.img.destroy(); }
}
