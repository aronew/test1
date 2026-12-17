// What the game objects know about each other. The scene implements this.

import * as Phaser from 'phaser';
import { Level } from '../level/Level';
import { Lighting } from '../render/lighting';
import { Fx } from './fx';
import { Sfx } from './audio';
import { Input } from './input';
import type { Player } from './player';
import type { Enemy } from './enemies';
import type { Shots } from './shots';
import type { Pickups } from './pickups';
import type { Hud } from '../ui/hud';

export interface World {
  scene: Phaser.Scene;
  level: Level;
  lighting: Lighting;
  fx: Fx;
  sfx: Sfx;
  input: Input;
  hud: Hud;
  player: Player;
  enemies: Enemy[];
  shots: Shots;
  pickups: Pickups;
  /** Simulation clock (seconds); stops during hit-stop. */
  time: number;
  /** Cursor position in the world, in cells. */
  aimX: number;
  aimY: number;
  depthIndex: number;
  kills: number;
}

/** A blow landing on something. Directions are unit-ish; positions in cells. */
export interface Hit {
  dmg: number;
  dirX: number;
  dirY: number;
  knock: number;
  /** How hard it pushes on a guard. */
  breach: number;
  kind: 'sword' | 'arrow' | 'bullet' | 'blast' | 'slam';
  heavy?: boolean;
  x: number;
  y: number;
  crit?: boolean;
}

export type HitResult = 'miss' | 'hit' | 'blocked' | 'dead';
