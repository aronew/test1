// Lighting: a dark scene lit by point lights.
// Static lights (torches, moonlit breaches, shrines) are ray-marched once against the collision grid into a low-res
// texture for the whole level, so their shadows are free at runtime. Each frame that texture and the moving lights are
// composited into a small light map, which is multiplied over the world.

import * as Phaser from 'phaser';
import { CELL, DEPTH, PAL } from '../config';
import { Level } from '../level/Level';
import { clamp, f3Int } from '../core/util';
import { ctxOf, makeCanvas } from './paint';

const LT = 4; // static light texels per cell
const RT_DIV = 3; // light map is 1/3 of the screen resolution

export class Lighting {
  rt: Phaser.GameObjects.RenderTexture;
  private staticKey: string;
  private dyn: number[] = []; // x, y, r, colour, intensity (packed)
  private rtW = 0;
  private rtH = 0;
  ambient: [number, number, number] = [...PAL.ambient];
  /** Extra flat light over everything, for flashes. */
  flash = 0;
  flashColor: [number, number, number] = [1, 1, 1];

  constructor(private scene: Phaser.Scene, private level: Level) {
    this.ambient = [...level.look.ambient];
    this.staticKey = 'staticLight' + level.seed + '_' + level.depthIndex + '_' + Math.random().toString(36).slice(2, 7);
    this.bakeStatic();
    // The light map is stored at half strength and composited with dst*src*2, so torches can push the paint past its own colour.
    const renderer = scene.renderer as Phaser.Renderer.WebGL.WebGLRenderer & { __mul2?: number };
    if (renderer.__mul2 === undefined) renderer.__mul2 = renderer.addBlendMode([renderer.gl.DST_COLOR, renderer.gl.SRC_COLOR], renderer.gl.FUNC_ADD);
    this.rt = scene.add.renderTexture(0, 0, 32, 32).setOrigin(0).setDepth(DEPTH.lightmap).setBlendMode(renderer.__mul2);
    this.resize();
  }

  resize() {
    const w = Math.max(64, Math.ceil(this.scene.scale.width / RT_DIV)), h = Math.max(64, Math.ceil(this.scene.scale.height / RT_DIV));
    if (w === this.rtW && h === this.rtH) return;
    this.rtW = w;
    this.rtH = h;
    this.rt.resize(w, h);
  }

  /** Queue a moving light for this frame. Position and radius in world pixels. */
  add(x: number, y: number, r: number, color: number, intensity: number) {
    this.dyn.push(x, y, r, color, intensity);
  }

  render(viewX: number, viewY: number, viewW: number, viewH: number, time: number) {
    const rt = this.rt;
    const sx = this.rtW / viewW, sy = this.rtH / viewH;
    const f = this.flash;
    rt.clear();
    rt.fill(f3Int((this.ambient[0] + this.flashColor[0] * f) * 0.5, (this.ambient[1] + this.flashColor[1] * f) * 0.5, (this.ambient[2] + this.flashColor[2] * f) * 0.5), 1);
    // all torches breathe together a little; each also gets its own flicker from the prop system
    const k = 0.93 + 0.05 * Math.sin(time * 9.1) * Math.sin(time * 5.3 + 1.7) + 0.02 * Math.sin(time * 23.0);
    rt.stamp(this.staticKey, undefined as any, -viewX * sx, -viewY * sy, {
      originX: 0, originY: 0, scaleX: (CELL / LT) * sx, scaleY: (CELL / LT) * sy, blendMode: Phaser.BlendModes.ADD, tint: f3Int(k, k, k),
    });
    const d = this.dyn;
    for (let i = 0; i < d.length; i += 5) {
      const r = d[i + 2];
      if (d[i] + r < viewX || d[i] - r > viewX + viewW || d[i + 1] + r < viewY || d[i + 1] - r > viewY + viewH) continue;
      rt.stamp('light', undefined as any, (d[i] - viewX) * sx, (d[i + 1] - viewY) * sy, {
        scaleX: (r * 2 / 256) * sx, scaleY: (r * 2 / 256) * sy, tint: d[i + 3], alpha: clamp(d[i + 4] * 0.5, 0, 1), blendMode: Phaser.BlendModes.ADD,
      });
    }
    d.length = 0;
    rt.render();
    rt.setPosition(viewX, viewY);
    rt.setDisplaySize(viewW, viewH);
  }

  destroy() {
    this.rt.destroy();
    if (this.scene.textures.exists(this.staticKey)) this.scene.textures.remove(this.staticKey);
  }

  private bakeStatic() {
    const L = this.level;
    const W = L.w * LT, H = L.h * LT;
    const R = new Float32Array(W * H), G = new Float32Array(W * H), B = new Float32Array(W * H);
    const solid = (x: number, y: number) => L.wall(Math.floor(x), Math.floor(y));
    for (const li of L.lights) {
      const rad = li.r, x0 = Math.max(0, Math.floor((li.x - rad) * LT)), x1 = Math.min(W - 1, Math.ceil((li.x + rad) * LT));
      const y0 = Math.max(0, Math.floor((li.y - rad) * LT)), y1 = Math.min(H - 1, Math.ceil((li.y + rad) * LT));
      const [cr, cg, cb] = li.color;
      for (let ty = y0; ty <= y1; ty++) {
        for (let tx = x0; tx <= x1; tx++) {
          const wx = (tx + 0.5) / LT, wy = (ty + 0.5) / LT;
          const dx = wx - li.x, dy = wy - li.y;
          const d = Math.hypot(dx, dy);
          if (d >= rad) continue;
          const q = d / rad;
          let fall = (1 - q * q);
          fall = fall * fall * li.intensity;
          // march from the light toward the texel; light soaks a short way into stone so lit faces glow, then dies
          let inside = 0;
          const steps = Math.max(1, Math.ceil(d / 0.22));
          const ix = dx / steps, iy = dy / steps, stepLen = d / steps;
          let px = li.x, py = li.y;
          for (let s = 0; s < steps; s++) {
            px += ix;
            py += iy;
            if (solid(px, py)) {
              inside += stepLen;
              if (inside > 0.85) break;
            }
          }
          const vis = inside > 0.85 ? 0 : 1 - inside / 0.85;
          if (vis <= 0) continue;
          const v = fall * vis;
          const i = ty * W + tx;
          R[i] += cr * v;
          G[i] += cg * v;
          B[i] += cb * v;
        }
      }
    }
    // moonlight under the open sky, sampled smoothly between cell centres
    if (L.hasSky) {
      const S = L.skyLight, cw = L.w, ch = L.h;
      const MOON = L.look.sky;
      for (let ty = 0; ty < H; ty++) {
        const fy = (ty + 0.5) / LT - 0.5, y0 = Math.max(0, Math.floor(fy)), y1 = Math.min(ch - 1, y0 + 1), ay = Math.min(1, Math.max(0, fy - y0));
        for (let tx = 0; tx < W; tx++) {
          const fx = (tx + 0.5) / LT - 0.5, x0 = Math.max(0, Math.floor(fx)), x1 = Math.min(cw - 1, x0 + 1), ax = Math.min(1, Math.max(0, fx - x0));
          const a = S[y0 * cw + x0], b = S[y0 * cw + x1], c = S[y1 * cw + x0], d = S[y1 * cw + x1];
          if (a + b + c + d === 0) continue;
          const v = (a * (1 - ax) + b * ax) * (1 - ay) + (c * (1 - ax) + d * ax) * ay;
          const i = ty * W + tx;
          R[i] += MOON[0] * v;
          G[i] += MOON[1] * v;
          B[i] += MOON[2] * v;
        }
      }
    }
    const canvas = makeCanvas(W, H), ctx = ctxOf(canvas);
    const img = ctx.createImageData(W, H);
    for (let i = 0; i < W * H; i++) {
      // half-strength encoding with a soft shoulder, so overlapping torches do not clip to flat white
      img.data[i * 4] = 255 * (1 - Math.exp(-R[i] * 0.8));
      img.data[i * 4 + 1] = 255 * (1 - Math.exp(-G[i] * 0.8));
      img.data[i * 4 + 2] = 255 * (1 - Math.exp(-B[i] * 0.8));
      img.data[i * 4 + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    this.scene.textures.addCanvas(this.staticKey, canvas);
  }
}
