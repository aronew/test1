// The waystone as a low dais in the floor, painted three ways (PADS): the station's own, the Vermilion Ward's, and the
// one the wilds have grown over. Each is a pair of pictures, asleep and lit, that differ only in the ring and the five
// lamps. When the hero comes near it wakes: the lit picture comes up over the sleeping one, a column of light rises out
// of the ring and motes drift up through it. Travelling flares both ends. The light is drawn here in code.
// WAYPAD.on: false brings back the old pylon.

import * as Phaser from 'phaser';
import { CELL, DEPTH } from '../config';
import type { Look } from '../level/districts';
import { ctxOf, makeCanvas } from '../render/paint';

/**
 * w: the pad's width (cells). top: how high the middle of its ring sits (cells over the floor). color/deep: the light, and
 * its sleeping colour. flat/rim: how far from the middle the hero stands at full height, and where the slope up to it
 * begins (cells); see Level.steps. sleep: how bright the ring is asleep. glow: how far the lit ring and lamps shine out of the dark.
 * shade: laid over the lit picture, which stands in its own light and the hero's and would bleach under both. beamH/beamW: the light column (cells). rise: seconds for
 * the column to come up. beamAlpha: its strength once up. baseR/baseI: the light it throws on the floor and walls
 * round its base (px, intensity). pool: the glow lying on its top. motes: motes a second rising through it. rings:
 * rings of light a second rising up it.
 */
export const WAYPAD = {
  on: true, w: 2.5, top: 0.43, flat: 1, rim: 1.36, color: 0x86dcff, deep: 0x3a6cff, sleep: 0.34, glow: 0.16, shade: 0xa9adb8,
  beamH: 4.6, beamW: 2.15, rise: 0.75, beamAlpha: 0.7, pool: 0.03, baseR: 240, baseI: 0.26, motes: 9, rings: 1.6,
};

const DIR = 'assets/props/waystone/';
/** The painted pads. All six pictures share one canvas, with the floor at the same line. */
const PADS = {
  station: ['wp1-station-asleep', 'wp2-station-lit'],
  ward: ['wp3-ward-asleep', 'wp4-ward-lit'],
  wilds: ['wp5-wilds-asleep', 'wp6-wilds-lit'],
} as const;
type PadKind = keyof typeof PADS;
/** Which pad stands in a place: anywhere out of the station is wild, but for the Ward. */
const padOf = (look: Look): PadKind => (look.id === 'ward' ? 'ward' : look.wild ? 'wilds' : 'station');

const R = 128;  // painted px a cell
const PH = 256, FOOT = 232;  // the pictures' height, and the floor line in them

/** Queues the painted pads on the scene's loader. Call from preload(). */
export function preloadWaypads(scene: Phaser.Scene) {
  for (const f of Object.values(PADS).flat()) scene.load.image(f, `${DIR}${f}.png`);
}

/** What shines on a pad: whatever is brighter lit than asleep, in white, to be tinted and added over the light map. */
function bakeGlow(scene: Phaser.Scene, kind: PadKind) {
  const key = 'wp_glow_' + kind;
  if (scene.textures.exists(key)) return key;
  const [asleep, lit] = PADS[kind].map(f => {
    const src = scene.textures.get(f).getSourceImage() as HTMLImageElement, c = makeCanvas(src.width, src.height), g = ctxOf(c);
    g.drawImage(src, 0, 0);
    return { c, g, im: g.getImageData(0, 0, c.width, c.height) };
  });
  const a = asleep.im.data, b = lit.im.data;
  for (let i = 0; i < b.length; i += 4) {
    const more = Math.max(b[i] - a[i], b[i + 1] - a[i + 1], b[i + 2] - a[i + 2]);
    b[i] = b[i + 1] = b[i + 2] = 255;
    b[i + 3] = Math.max(0, Math.min(255, (more - 60) * 1.8));
  }
  lit.g.putImageData(lit.im, 0, 0);
  scene.textures.addCanvas(key, lit.c);
  return key;
}

function bake(scene: Phaser.Scene) {
  if (scene.textures.exists('wp_beam')) return;
  // ---- the column of light: brightest a little over the ring, so the painted ring shows through its foot, gone at its head, soft at its sides
  {
    const W = 128, H = 512, c = makeCanvas(W, H), g = ctxOf(c), im = g.createImageData(W, H);
    for (let y = 0; y < H; y++) {
      const v = y / (H - 1), up = Math.pow(v, 1.6) * (1 - 0.8 * Math.pow(Math.max(0, v - 0.88) / 0.12, 1.2));
      for (let x = 0; x < W; x++) {
        const u = (x + 0.5) / W * 2 - 1, side = Math.exp(-u * u * 2.4) * (1 - u * u);
        const edge = Math.exp(-(((Math.abs(u) - 0.8) / 0.08) ** 2)) * (1 - u * u * 0.3);
        const core = Math.exp(-u * u * 30) * 0.2, streak = 0.85 + 0.15 * Math.sin(x * 0.9) * Math.sin(x * 0.37 + 1);
        const a = Math.max(0, Math.min(1, (side * 0.32 * streak + edge * 0.85 + core) * up));
        const i = (y * W + x) * 4;
        im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = 255 * a;
      }
    }
    g.putImageData(im, 0, 0);
    scene.textures.addCanvas('wp_beam', c);
  }
  // ---- a ring of light that rises up the column
  {
    const c = makeCanvas(256, 48), g = ctxOf(c);
    g.shadowColor = '#fff'; g.shadowBlur = 8;
    g.beginPath(); g.ellipse(128, 24, 112, 13, 0, 0, Math.PI * 2); g.lineWidth = 4; g.strokeStyle = '#fff'; g.stroke();
    scene.textures.addCanvas('wp_ring', c);
  }
}

interface PadState { rise: number; flare: number; woke: boolean }

/** One waystone pad: its images, and how far its light has come up. */
export class Waypad {
  readonly imgs: Phaser.GameObjects.Image[];
  private s: PadState = { rise: 0, flare: 0, woke: false };
  private pad: Phaser.GameObjects.Image;
  /** The lit picture, over the sleeping one and behind the hero; and its light, over the dark. */
  private lit: Phaser.GameObjects.Image;
  private glow: Phaser.GameObjects.Image;
  private beam: Phaser.GameObjects.Image;
  private pool: Phaser.GameObjects.Image;
  private rings: { img: Phaser.GameObjects.Image; age: number }[] = [];
  private ringT = 0;

  constructor(scene: Phaser.Scene, private x: number, private y: number, look: Look) {
    bake(scene);
    const kind = padOf(look), [asleep, lit] = PADS[kind];
    const k = CELL / R, px = x * CELL, py = y * CELL, top = (y - WAYPAD.top) * CELL;
    const put = (key: string, depth: number) => scene.add.image(px, py, key).setOrigin(0.5, FOOT / PH).setScale(k).setDepth(depth);
    this.pad = put(asleep, DEPTH.interact);
    this.lit = put(lit, DEPTH.interact + 0.05).setTint(WAYPAD.shade).setAlpha(0);
    this.glow = put(bakeGlow(scene, kind), DEPTH.emissive).setBlendMode(Phaser.BlendModes.ADD).setTint(WAYPAD.deep).setAlpha(WAYPAD.sleep);
    this.beam = scene.add.image(px, top + 2, 'wp_beam').setOrigin(0.5, 1).setDepth(DEPTH.glow)
      .setBlendMode(Phaser.BlendModes.ADD).setTint(WAYPAD.color).setAlpha(0).setScale(WAYPAD.beamW * CELL / 128, 0);
    this.pool = scene.add.image(px, top, 'glow').setDepth(DEPTH.glow).setBlendMode(Phaser.BlendModes.ADD)
      .setTint(WAYPAD.color).setAlpha(0).setScale(WAYPAD.w * 0.75, 0.22);
    for (let i = 0; i < 4; i++) this.rings.push({ img: scene.add.image(px, top, 'wp_ring').setDepth(DEPTH.glow).setBlendMode(Phaser.BlendModes.ADD).setTint(WAYPAD.color).setAlpha(0), age: -1 });
    this.imgs = [this.pad, this.lit, this.glow, this.beam, this.pool, ...this.rings.map(r => r.img)];
  }

  /** The hero came near: the light starts to come up. */
  wake() { this.s.woke = true; this.s.flare = 1; }
  /** Someone stepped through: the column flares. */
  flare() { this.s.flare = 1.4; if (!this.s.woke) this.wake(); }

  /** Each frame: `t` the pad's own clock, `light` to throw light round the base. */
  update(dt: number, t: number, light: (x: number, y: number, r: number, color: number, i: number) => void, mote: (x: number, y: number) => void) {
    const s = this.s, P = WAYPAD;
    if (!s.woke) {
      this.glow.setAlpha(P.sleep * (0.75 + 0.25 * Math.sin(t * 1.3)));
      return;
    }
    s.rise = Math.min(1, s.rise + dt / P.rise);
    s.flare = Math.max(0, s.flare - dt * 1.6);
    const up = 1 - Math.pow(1 - s.rise, 3), f = s.flare;
    const breathe = 0.5 + 0.5 * Math.sin(t * 2.3);
    this.lit.setAlpha(up);
    this.glow.setTint(P.color).setAlpha(Math.min(1, P.sleep + (P.glow - P.sleep) * up + 0.06 * breathe + f * 0.4));
    this.beam.setScale(P.beamW * CELL / 128 * (0.92 + 0.08 * Math.sin(t * 3.1) + f * 0.25), P.beamH * CELL / 512 * up)
      .setAlpha(Math.min(1, P.beamAlpha * (0.85 + 0.15 * breathe) + f * 0.45));
    this.pool.setAlpha(Math.min(1, (P.pool + 0.03 * breathe) * up + f * 0.35)).setScale(P.w * 0.75 * (1 + f * 0.2), 0.22 + f * 0.08);
    const top = (this.y - P.top) * CELL;
    // rings of light climb the column, narrowing and fading as they go
    this.ringT -= dt;
    if (this.ringT <= 0 && s.rise > 0.5) {
      const r = this.rings.find(r => r.age < 0);
      if (r) { r.age = 0; this.ringT = 1 / P.rings; }
    }
    const ringW = P.w * 0.72 * CELL / 224, life = 2.2;
    for (const r of this.rings) {
      if (r.age < 0) continue;
      r.age += dt;
      const v = r.age / life;
      if (v >= 1) { r.age = -1; r.img.setAlpha(0); continue; }
      const k = 1 - v * 0.45;
      r.img.setPosition(this.x * CELL, top - v * P.beamH * CELL * 0.8).setScale(ringW * k, ringW * k).setAlpha((1 - v) * Math.min(1, v * 6) * 0.8);
    }
    light(this.x * CELL, top, P.baseR * (0.9 + 0.1 * breathe + f * 0.5), P.color, P.baseI * up + f * 0.6);
    if (Math.random() < dt * P.motes * up) mote(this.x * CELL + (Math.random() - 0.5) * P.beamW * CELL * 0.6, top - Math.random() * 10);
  }
}
