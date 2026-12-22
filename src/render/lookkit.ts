// A station look's own pieces (Look.pieces): the lamps, banners, breakables, spikes, catwalks, ladder, exit door and
// set dressing of a district painted for it, cut by tools/art/cut_ward_kit.py. They stand in for the station's washed
// pieces one by one; a piece the look has not got stays the station's.

import * as Phaser from 'phaser';
import type { Look } from '../level/districts';
import { LOOK_DOOR_FILES, TILE, U, grounded, kitImage, pieceSrc, placeKey } from './kit';
import { bakeDoor } from './wildart';
import { ctxOf, makeCanvas } from './paint';

export { pieceSrc, dressKey } from './kit';
/** The piece brought down to the size sprites are kept at (U px a cell), for the props. */
export const pieceKey = (id: string, name: string) => `${id}_${name}`;

const baked = new Set<string>();
/** Brings the look's pieces down to sprite size once (`<id>_<name>`, and `<id>_<kind>_wreck` for what breaks), and bakes its door. */
export function bakeLookPieces(scene: Phaser.Scene, look: Look) {
  const p = look.pieces;
  if (!p || baked.has(look.id)) return;
  baked.add(look.id);
  const F = U / TILE;
  const put = (key: string, src: CanvasImageSource & { width: number; height: number }) => {
    if (scene.textures.exists(key)) return;
    const c = makeCanvas(Math.max(1, Math.round(src.width * F)), Math.max(1, Math.round(src.height * F))), ctx = ctxOf(c);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(src, 0, 0, c.width, c.height);
    scene.textures.addCanvas(key, c);
  };
  for (const name of Object.keys(p.pieces)) {
    const src = pieceSrc(look.id, name);
    if (!scene.textures.exists(src)) continue;
    put(pieceKey(look.id, name), kitImage(scene, src));
    if (name.endsWith('_burst')) put(pieceKey(look.id, name.replace('_burst', '_wreck')), grounded(kitImage(scene, src)));
  }
  if (LOOK_DOOR_FILES.every(f => scene.textures.exists(placeKey(look.id, 'doors/' + f)))) bakeDoor(scene, look);
}

/** The look's own sprite for a station sprite key (`p_crate` and so on), or null. */
export function ownPiece(scene: Phaser.Scene, look: Look, stationKey: string): string | null {
  if (!look.pieces) return null;
  const key = pieceKey(look.id, stationKey.replace(/^p_/, ''));
  return scene.textures.exists(key) ? key : null;
}
