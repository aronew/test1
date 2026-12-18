// Paints every texture the game draws itself, once, and registers them with Phaser.
// The terrain, the walls with their windows and openings, the props and the far-station parallax are loaded from disk
// (see kit.ts).

import * as Phaser from 'phaser';
import { buildSplats, buildSpriteTextures } from './paint';
import { buildRigTextures } from './rig';
import { SkinName, U, kitSprites, wallSkins } from './kit';

export interface Art {
  /** The seamless walls that stand behind the rooms, scaled for the level chunks. */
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
  // the room dressing and the fixtures are the expansion kit's sprites, scaled once to the chunks' resolution
  const sprites = { ...buildSpriteTextures(seed), ...kitSprites(scene, U) };
  for (const key in sprites) add(key, sprites[key]);
  const rig = buildRigTextures(seed + 1);
  for (const key in rig) add(key, rig[key]);
  const sp = buildSplats(seed + 2);
  sp.splats.forEach((c, i) => add('splat' + i, c));
  art = { skins: wallSkins(scene, U), splats: sp.splats, pools: sp.pools, drips: sp.drips };
  return art;
}
