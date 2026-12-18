// Paints every texture the game draws itself, once, and registers them with Phaser.
// The structural tileset, the wall base with its windows and the far-station parallax are loaded from disk (see kit.ts).

import * as Phaser from 'phaser';
import { buildSplats, buildSpriteTextures } from './paint';
import { buildRigTextures } from './rig';
import { SkinName, U, buildSkins, buildStationSprites } from './station';
import { wallBaseSkin } from './kit';

export interface Art {
  /** Seamless wall skins that stand behind the rooms. */
  skins: Record<SkinName, HTMLCanvasElement>;
  splats: HTMLCanvasElement[];
  pools: HTMLCanvasElement[];
  drips: HTMLCanvasElement[];
}

let art: Art | null = null;

export function registerArt(scene: Phaser.Scene): Art {
  if (art) return art;
  const seed = 9041;
  const add = (key: string, canvas: HTMLCanvasElement) => {
    if (!scene.textures.exists(key)) scene.textures.addCanvas(key, canvas);
  };
  // the station dressing replaces the older props that share its keys
  const sprites = { ...buildSpriteTextures(seed), ...buildStationSprites(seed + 20) };
  for (const key in sprites) add(key, sprites[key]);
  const rig = buildRigTextures(seed + 1);
  for (const key in rig) add(key, rig[key]);
  const sp = buildSplats(seed + 2);
  sp.splats.forEach((c, i) => add('splat' + i, c));
  art = { skins: buildSkins(seed + 7, wallBaseSkin(scene, U)), splats: sp.splats, pools: sp.pools, drips: sp.drips };
  return art;
}
