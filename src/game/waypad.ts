// The waystone as a low dais in the floor: an iron pad a hand high with a brass rim and a ring set into its top.
// Asleep, the ring barely glows. When the hero comes near it wakes: a column of light rises out of the ring, the
// pad's base lights up and motes drift up through the light. Travelling flares both ends. Drawn here, not painted,
// so it needs no art. WAYPAD.on: false brings back the old pylon.

import * as Phaser from 'phaser';
import { CELL, DEPTH } from '../config';
import { ctxOf, makeCanvas } from '../render/paint';

/**
 * w: the pad's width (cells). top: how high its top face sits (cells over the floor). color/deep: the light, and
 * its sleeping colour. sleep: how bright the ring is asleep. beamH/beamW: the light column (cells). rise: seconds for
 * the column to come up. beamAlpha: its strength once up. baseR/baseI: the light it throws on the floor and walls
 * round its base (px, intensity). pool: the glow lying on its top. motes: motes a second rising through it. rings:
 * rings of light a second rising up it.
 */
export const WAYPAD = {
  on: true, w: 2.4, top: 0.36, color: 0x86dcff, deep: 0x3a6cff, sleep: 0.2,
  beamH: 4.6, beamW: 2.15, rise: 0.75, beamAlpha: 0.7, pool: 0.14, baseR: 240, baseI: 0.26, motes: 9, rings: 1.6,
};

const R = 128;  // canvas px a cell
const PW = 336, PH = 100, FOOT = 96;  // the pad's canvas; FOOT is the floor line in it

function bake(scene: Phaser.Scene) {
  if (scene.textures.exists('wp_pad')) return;
  const cx = PW / 2, rx = (WAYPAD.w * R) / 2, topY = FOOT - WAYPAD.top * R, ry = 13;
  // ---- the body
  {
    const c = makeCanvas(PW, PH), g = ctxOf(c);
    g.lineJoin = 'round';
    // the plinth, a little wider at the floor
    g.beginPath();
    g.moveTo(cx - rx - 2, FOOT); g.lineTo(cx - rx + 8, topY + 10); g.lineTo(cx + rx - 8, topY + 10); g.lineTo(cx + rx + 2, FOOT); g.closePath();
    g.fillStyle = '#1d1e25'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#08080b'; g.stroke();
    // the slab's front face
    g.beginPath();
    g.moveTo(cx - rx + 4, topY); g.lineTo(cx - rx + 4, topY + 13);
    g.ellipse(cx, topY + 13, rx - 4, ry - 2, 0, Math.PI, 0, true);
    g.lineTo(cx + rx - 4, topY); g.closePath();
    const fg = g.createLinearGradient(0, topY, 0, topY + 24);
    fg.addColorStop(0, '#454855'); fg.addColorStop(1, '#2a2c35');
    g.fillStyle = fg; g.fill(); g.lineWidth = 3; g.strokeStyle = '#08080b'; g.stroke();
    // its slots, dark until lit
    for (let i = -2; i <= 2; i++) {
      const sx = cx + i * rx * 0.36, sy = topY + 13 + ry * 0.75 * Math.sqrt(1 - (i * 0.36) ** 2);
      g.fillStyle = '#0d0e12'; g.beginPath(); g.roundRect(sx - 8, sy - 3, 16, 6, 3); g.fill();
    }
    // the top face, with the ring's groove and a plate in the middle
    g.beginPath(); g.ellipse(cx, topY, rx - 4, ry, 0, 0, Math.PI * 2);
    const tg = g.createLinearGradient(0, topY - ry, 0, topY + ry);
    tg.addColorStop(0, '#5a5e6c'); tg.addColorStop(1, '#3e414c');
    g.fillStyle = tg; g.fill(); g.lineWidth = 3; g.strokeStyle = '#08080b'; g.stroke();
    g.beginPath(); g.ellipse(cx, topY, rx - 9, ry - 3, 0, 0, Math.PI * 2); g.lineWidth = 2; g.strokeStyle = '#c2914a'; g.stroke();
    g.beginPath(); g.ellipse(cx, topY, rx * 0.72, ry * 0.62, 0, 0, Math.PI * 2); g.lineWidth = 6; g.strokeStyle = '#121318'; g.stroke();
    g.beginPath(); g.ellipse(cx, topY, rx * 0.42, ry * 0.36, 0, 0, Math.PI * 2); g.fillStyle = '#2e3039'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#0c0c10'; g.stroke();
    // brass caps at the plinth's ends and a seam along its foot
    for (const s of [-1, 1]) {
      g.fillStyle = '#a87a3a'; g.beginPath(); g.roundRect(cx + s * (rx - 6) - 7, FOOT - 14, 14, 12, 3); g.fill();
      g.lineWidth = 2; g.strokeStyle = '#08080b'; g.stroke();
    }
    g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(cx - rx + 14, topY + 30, rx * 2 - 28, 2);
    scene.textures.addCanvas('wp_pad', c);
  }
  // ---- what lights (white, tinted and added over the body)
  {
    const c = makeCanvas(PW, PH), g = ctxOf(c);
    g.beginPath(); g.ellipse(cx, topY, rx * 0.72, ry * 0.62, 0, 0, Math.PI * 2); g.lineWidth = 4; g.strokeStyle = '#fff'; g.stroke();
    g.globalAlpha = 0.12; g.beginPath(); g.ellipse(cx, topY, rx * 0.7, ry * 0.58, 0, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill(); g.globalAlpha = 1;
    for (let i = -2; i <= 2; i++) {
      const sx = cx + i * rx * 0.36, sy = topY + 13 + ry * 0.75 * Math.sqrt(1 - (i * 0.36) ** 2);
      g.fillStyle = '#fff'; g.beginPath(); g.roundRect(sx - 6, sy - 2, 12, 4, 2); g.fill();
    }
    g.globalAlpha = 0.5; g.fillRect(cx - rx + 14, FOOT - 3, rx * 2 - 28, 2);
    scene.textures.addCanvas('wp_lit', c);
  }
  // ---- the column of light: bright at its foot, gone at its head, soft at its sides
  {
    const W = 128, H = 512, c = makeCanvas(W, H), g = ctxOf(c), im = g.createImageData(W, H);
    for (let y = 0; y < H; y++) {
      const v = y / (H - 1), up = Math.pow(v, 1.6) * (1 - 0.45 * Math.pow(Math.max(0, v - 0.9) / 0.1, 2));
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
  private lit: Phaser.GameObjects.Image;
  private beam: Phaser.GameObjects.Image;
  private pool: Phaser.GameObjects.Image;
  private rings: { img: Phaser.GameObjects.Image; age: number }[] = [];
  private ringT = 0;

  constructor(scene: Phaser.Scene, private x: number, private y: number) {
    bake(scene);
    const k = CELL / R, px = x * CELL, py = y * CELL, top = (y - WAYPAD.top) * CELL;
    this.pad = scene.add.image(px, py, 'wp_pad').setOrigin(0.5, FOOT / PH).setScale(k).setDepth(DEPTH.interact);
    this.lit = scene.add.image(px, py, 'wp_lit').setOrigin(0.5, FOOT / PH).setScale(k).setDepth(DEPTH.emissive)
      .setBlendMode(Phaser.BlendModes.ADD).setTint(WAYPAD.deep).setAlpha(WAYPAD.sleep);
    this.beam = scene.add.image(px, top + 2, 'wp_beam').setOrigin(0.5, 1).setDepth(DEPTH.glow)
      .setBlendMode(Phaser.BlendModes.ADD).setTint(WAYPAD.color).setAlpha(0).setScale(WAYPAD.beamW * CELL / 128, 0);
    this.pool = scene.add.image(px, top, 'glow').setDepth(DEPTH.glow).setBlendMode(Phaser.BlendModes.ADD)
      .setTint(WAYPAD.color).setAlpha(0).setScale(WAYPAD.w * 0.75, 0.22);
    for (let i = 0; i < 4; i++) this.rings.push({ img: scene.add.image(px, top, 'wp_ring').setDepth(DEPTH.glow).setBlendMode(Phaser.BlendModes.ADD).setTint(WAYPAD.color).setAlpha(0), age: -1 });
    this.imgs = [this.pad, this.lit, this.beam, this.pool, ...this.rings.map(r => r.img)];
  }

  /** The hero came near: the light starts to come up. */
  wake() { this.s.woke = true; this.s.flare = 1; }
  /** Someone stepped through: the column flares. */
  flare() { this.s.flare = 1.4; if (!this.s.woke) this.wake(); }

  /** Each frame: `t` the pad's own clock, `light` to throw light round the base. */
  update(dt: number, t: number, light: (x: number, y: number, r: number, color: number, i: number) => void, mote: (x: number, y: number) => void) {
    const s = this.s, P = WAYPAD;
    if (!s.woke) {
      this.lit.setAlpha(P.sleep * (0.75 + 0.25 * Math.sin(t * 1.3)));
      return;
    }
    s.rise = Math.min(1, s.rise + dt / P.rise);
    s.flare = Math.max(0, s.flare - dt * 1.6);
    const up = 1 - Math.pow(1 - s.rise, 3), f = s.flare;
    const breathe = 0.5 + 0.5 * Math.sin(t * 2.3);
    this.lit.setTint(P.color).setAlpha(Math.min(1, 0.5 + 0.2 * breathe + f * 0.4));
    this.beam.setScale(P.beamW * CELL / 128 * (0.92 + 0.08 * Math.sin(t * 3.1) + f * 0.25), P.beamH * CELL / 512 * up)
      .setAlpha(Math.min(1, P.beamAlpha * (0.85 + 0.15 * breathe) + f * 0.45));
    this.pool.setAlpha(Math.min(1, (P.pool + 0.08 * breathe) * up + f * 0.35)).setScale(P.w * 0.75 * (1 + f * 0.2), 0.22 + f * 0.08);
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
