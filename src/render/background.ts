// Parallax backdrop seen through the breaches in the back wall, plus drifting fog over the whole frame.

import * as Phaser from 'phaser';
import { CELL, DEPTH } from '../config';
import { Level } from '../level/Level';

interface Layer { imgs: Phaser.GameObjects.Image[]; fx: number; fy: number; scale: number; w: number; h: number }

export class Background {
  private sky: Phaser.GameObjects.Image;
  private layers: Layer[] = [];
  private fogA: Phaser.GameObjects.TileSprite;
  private fogB: Phaser.GameObjects.TileSprite;

  constructor(private scene: Phaser.Scene, private level: Level) {
    this.sky = scene.add.image(0, 0, 'sky').setOrigin(0).setDepth(DEPTH.sky);
    const defs = [
      { key: 'par0', fx: 0.06, fy: 0.03, scale: 0.8 },
      { key: 'par1', fx: 0.16, fy: 0.07, scale: 1.0 },
      { key: 'par2', fx: 0.3, fy: 0.12, scale: 1.25 },
    ];
    defs.forEach((d, i) => {
      const src = scene.textures.get(d.key).getSourceImage() as HTMLCanvasElement;
      const imgs = [0, 1, 2].map(() => scene.add.image(0, 0, d.key).setOrigin(0).setDepth(DEPTH.parallax + i).setScale(d.scale));
      this.layers.push({ imgs, fx: d.fx, fy: d.fy, scale: d.scale, w: src.width * d.scale, h: src.height * d.scale });
    });
    this.fogA = scene.add.tileSprite(0, 0, 64, 64, 'fog').setOrigin(0).setDepth(DEPTH.fog).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.085).setTint(0x7fb4c8);
    this.fogB = scene.add.tileSprite(0, 0, 64, 64, 'fog').setOrigin(0).setDepth(DEPTH.fog).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.06).setTint(0xc8a078);
  }

  update(viewX: number, viewY: number, viewW: number, viewH: number, time: number) {
    this.sky.setPosition(viewX, viewY).setDisplaySize(viewW, viewH);
    const levelBottom = this.level.h * CELL;
    for (const l of this.layers) {
      // far layers lag the camera: shift = scroll * (1 - factor)
      const shift = viewX * (1 - l.fx);
      const first = Math.floor((viewX - shift) / l.w);
      const y = viewY + viewH - l.h + (levelBottom - (viewY + viewH)) * l.fy * 0.35 + viewH * 0.06;
      for (let i = 0; i < l.imgs.length; i++) l.imgs[i].setPosition(shift + (first + i) * l.w, y);
    }
    for (const [f, sp, sc] of [[this.fogA, 14, 2.6], [this.fogB, -9, 3.6]] as [Phaser.GameObjects.TileSprite, number, number][]) {
      f.setPosition(viewX, viewY);
      f.setSize(viewW, viewH);
      f.setTileScale(sc, sc);
      f.setTilePosition((viewX * 0.9 + time * sp) / sc, (viewY * 0.9 + time * sp * 0.25) / sc);
    }
  }

  destroy() {
    this.sky.destroy();
    for (const l of this.layers) l.imgs.forEach(i => i.destroy());
    this.fogA.destroy();
    this.fogB.destroy();
  }
}
