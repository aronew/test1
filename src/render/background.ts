// What is behind everything. In the station, the far station: the open-deck parallax scenes, seen from the gantry rooms, past the open bays and
// through the windows; a layer of silhouettes in front of the playfield where the hero is out in the open; and drifting
// fog over the whole frame. A place that is not the station brings its own view (see wildart.ts).

import * as Phaser from 'phaser';
import { CELL, DEPTH } from '../config';
import { Level } from '../level/Level';
import { HALL_KEY, PARALLAX, viewKey, washedTexture } from './kit';
import { WARD_HALL } from '../level/districts';
import { wildBackdrop } from './wildart';
import { CRISP } from './postfx';

/** `k`: how much the layer's texture is scaled up to the size the kit's layers are. */
interface Layer { imgs: Phaser.GameObjects.Image[]; f: number; k: number }
/** The layers are a little taller than the view, so they can drift as the camera climbs. */
const DRIFT = 1.14;

export class Background {
  private layers: Layer[] = [];
  /** Silhouettes in front of the playfield, shown only where the hero stands in the open. */
  private front: Phaser.GameObjects.Image[];
  private frontA = 0;
  private lastT = 0;
  private fogA: Phaser.GameObjects.TileSprite;
  private fogB: Phaser.GameObjects.TileSprite;
  /** Scales both fog layers (the tuning panel's 'Drifting fog'). */
  fogScale = 1;
  private fogBase: [number, number];
  private halls: Phaser.GameObjects.Image[] = [];

  constructor(private scene: Phaser.Scene, private level: Level) {
    // each level looks out on one of the kits' scenes; the last district sees the well under emergency light
    // each district looks out on its own scenes, repainted in its own colours
    const look = level.look;
    const add = (key: string, i: number, k: number) => {
      const imgs = [0, 1, 2].map(() => scene.add.image(0, 0, key).setOrigin(0).setDepth(DEPTH.parallax + i));
      this.layers.push({ imgs, f: PARALLAX.factors[i], k });
    };
    let front: string | null = PARALLAX.foreground;
    if (look.wild) {
      const view = wildBackdrop(scene, look);
      view.layers.forEach((l, i) => add(l.key, i, l.k));
      front = view.front;
    } else if (look.view) {
      // a look with a view of its own, as painted
      (['far', 'mid', 'near'] as const).forEach((part, i) => add(viewKey(look.id, part), i, 1));
      front = look.view.front ? viewKey(look.id, 'front') : null;
    } else {
      const mine = PARALLAX.scenes.filter(s => look.scenes.includes(s.name));
      const sc = (mine.length ? mine : PARALLAX.scenes)[level.seed % (mine.length || PARALLAX.scenes.length)];
      [look.far === 'amber' ? PARALLAX.farAmber : PARALLAX.far, sc.mid, sc.near].forEach((key0, i) => add(washedTexture(scene, key0, look.backWash, look.backAmt, look.backTone), i, 1));
    }
    // the ward's gate hall: its backdrop, one painted picture over the back of the room
    if (WARD_HALL.art) for (const h of level.halls()) this.halls.push(scene.add.image(h.x * CELL, h.y * CELL, HALL_KEY).setOrigin(0).setDisplaySize(h.w * CELL, h.h * CELL).setDepth(DEPTH.backWall + 1));
    const fkey = front;
    this.front = fkey ? [0, 1, 2].map(() => scene.add.image(0, 0, fkey).setOrigin(0).setDepth(DEPTH.foreground).setAlpha(0)) : [];
    // the drifting fog: over the far view only, behind the rooms, unless CRISP says over everything (render/postfx.ts)
    const fogDepth = CRISP.fogBehind ? DEPTH.parallax + 1 : DEPTH.fog, fk = CRISP.fog;
    this.fogA = scene.add.tileSprite(0, 0, 64, 64, 'fog').setOrigin(0).setDepth(fogDepth).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.085 * look.fogAlpha * fk).setTint(look.fog[0]);
    this.fogB = scene.add.tileSprite(0, 0, 64, 64, 'fog').setOrigin(0).setDepth(fogDepth).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.06 * look.fogAlpha * fk).setTint(look.fog[1]);
    this.fogBase = [0.085 * look.fogAlpha * fk, 0.06 * look.fogAlpha * fk];
  }

  /** `open` says whether the hero stands in a gantry room or under the open well, where the foreground shows. */
  update(viewX: number, viewY: number, viewW: number, viewH: number, time: number, open: boolean) {
    const s = (viewH * DRIFT) / PARALLAX.h, lw = PARALLAX.w * s;
    // the camera's height in the level, 0 at the top: the layers pan through their spare height as it climbs
    const t = Phaser.Math.Clamp(viewY / Math.max(1, this.level.h * CELL - viewH), 0, 1);
    const y = viewY - (PARALLAX.h * s - viewH) * t;
    for (const l of this.layers) {
      // a layer with factor f moves f pixels on screen for every pixel the camera moves
      const shift = viewX * (1 - l.f);
      const first = Math.floor((viewX - shift) / lw);
      for (let i = 0; i < l.imgs.length; i++) l.imgs[i].setPosition(shift + (first + i) * lw, y).setScale(s * l.k);
    }
    // the foreground fills the view's height exactly (its cables hang from the top edge, its rails stand on the bottom)
    const dt = Math.min(0.1, Math.max(0, time - this.lastT));
    this.lastT = time;
    this.frontA = Phaser.Math.Clamp(this.frontA + (open ? dt : -dt) * 1.6, 0, 1);
    const fs = viewH / PARALLAX.h, fw = PARALLAX.w * fs;
    const fshift = viewX * (1 - PARALLAX.foregroundFactor), ffirst = Math.floor((viewX - fshift) / fw);
    for (let i = 0; i < this.front.length; i++) {
      this.front[i].setVisible(this.frontA > 0.01).setAlpha(this.frontA * 0.92).setPosition(fshift + (ffirst + i) * fw, viewY).setScale(fs);
    }
    for (const [f, sp, sc] of [[this.fogA, 14, 2.6], [this.fogB, -9, 3.6]] as [Phaser.GameObjects.TileSprite, number, number][]) {
      f.setPosition(viewX, viewY);
      f.setSize(viewW, viewH);
      f.setTileScale(sc, sc);
      f.setTilePosition((viewX * 0.9 + time * sp) / sc, (viewY * 0.9 + time * sp * 0.25) / sc);
    }
    this.fogA.setAlpha(this.fogBase[0] * this.fogScale);
    this.fogB.setAlpha(this.fogBase[1] * this.fogScale);
  }

  destroy() {
    for (const l of this.layers) l.imgs.forEach(i => i.destroy());
    this.front.forEach(i => i.destroy());
    this.halls.forEach(i => i.destroy());
    this.fogA.destroy();
    this.fogB.destroy();
  }
}
