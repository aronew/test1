// A faint glow around the fighters, so the Cat and his foes stand out from dark rooms. Each side is drawn into its
// own layer with one glow filter on it, so a fighter made of many parts gets one outline round its whole shape, not
// one round every limb, and it costs one pass for all the foes together.

import * as Phaser from 'phaser';
import { DEPTH } from '../config';

/** The glow: tune here, or set `on` false to take it away. Strength 0 is none; distance is in pixels. */
export const RIM_GLOW = {
  on: false,
  quality: 8,
  hero: { color: 0xffd2a0, outer: 0.8, distance: 5 },
  foe: { color: 0xb4d4ff, outer: 1.2, distance: 6 },
};

export type GlowSide = 'hero' | 'foe';
const layers = new WeakMap<Phaser.Scene, Partial<Record<GlowSide, Phaser.GameObjects.Layer>>>();

/** The layer a side's parts go in (made on first use, once per scene), or null when the glow is off. */
function layerFor(scene: Phaser.Scene, side: GlowSide): Phaser.GameObjects.Layer | null {
  if (!RIM_GLOW.on || !scene.sys.game.renderer || !(scene.sys.game.renderer as any).gl) return null;
  let m = layers.get(scene);
  if (!m) layers.set(scene, m = {});
  let l = m[side];
  if (!l || !l.scene) {
    // the foes' layer sits where the foes do, under the Cat's, so the Cat is still drawn over them
    l = scene.add.layer().setDepth(side === 'hero' ? DEPTH.hero : DEPTH.enemies + 0.5);
    const c = RIM_GLOW[side];
    l.enableFilters();
    l.filters!.internal.addGlow(c.color, c.outer, 0, 1, false, RIM_GLOW.quality, c.distance);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => layers.delete(scene));
    m[side] = l;
  }
  return l;
}

/** Puts images (or graphics) into a side's glow layer; they keep their depths among the others there. */
export function rimGlow(scene: Phaser.Scene, side: GlowSide, ...objs: Phaser.GameObjects.GameObject[]) {
  const l = layerFor(scene, side);
  if (l) for (const o of objs) l.add(o);
}
