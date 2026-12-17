// Paints every texture the game uses, once, and registers them with Phaser. Nothing is loaded from disk.

import * as Phaser from 'phaser';
import { buildBackMacro, buildParallaxLayer, buildRockMacro, buildSky, buildSplats, buildSpriteTextures, buildWoodMacro } from './paint';
import { buildRigTextures } from './rig';

export interface Art {
  rock: HTMLCanvasElement;
  back: HTMLCanvasElement;
  wood: HTMLCanvasElement;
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
  const sprites = buildSpriteTextures(seed);
  for (const key in sprites) add(key, sprites[key]);
  const rig = buildRigTextures(seed + 1);
  for (const key in rig) add(key, rig[key]);
  const sp = buildSplats(seed + 2);
  sp.splats.forEach((c, i) => add('splat' + i, c));
  add('sky', buildSky(seed + 3));
  add('par0', buildParallaxLayer(seed + 4, 0));
  add('par1', buildParallaxLayer(seed + 5, 0.5));
  add('par2', buildParallaxLayer(seed + 6, 1));
  art = {
    rock: buildRockMacro(seed + 7),
    back: buildBackMacro(seed + 8),
    wood: buildWoodMacro(seed + 9),
    splats: sp.splats,
    pools: sp.pools,
    drips: sp.drips,
  };
  return art;
}
