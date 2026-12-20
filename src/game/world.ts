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
import type { Pools } from './hazards';
import type { Skills } from './skills';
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
  pools: Pools;
  /** Thrown charges and placed machines from the hero's skill slots. */
  skills: Skills;
  pickups: Pickups;
  /** Simulation clock (seconds); stops during hit-stop. */
  time: number;
  depthIndex: number;
  kills: number;
  /** Seconds of play in this level, and the time the swift door at the next rest stop asks for. */
  levelT: number;
  par: number;
  /** Kills in a row without a wound, the best such run in this level, and the run the unscathed door asks for. */
  streak: number;
  bestStreak: number;
  need: number;
  /** Wounds taken in this level: a boss level's second door wants none. */
  wounds: number;
  /** The boss of this level while its fight is on (for the bar across the screen), or null. */
  boss: Enemy | null;
  /** How the level before went, for the doors of the rest stop after it. */
  last: Trial | null;
}

/** `boss`: the level was a boss fight, and `wounds` is how many times the hero was hurt in it. */
export interface Trial { time: number; par: number; streak: number; need: number; boss: boolean; wounds: number }

/** A blow landing on something. Directions are unit-ish; positions in cells. */
export interface Hit {
  dmg: number;
  dirX: number;
  dirY: number;
  knock: number;
  /** How hard it pushes on a guard. */
  breach: number;
  kind: 'sword' | 'arrow' | 'bullet' | 'blast' | 'slam' | 'rift';
  heavy?: boolean;
  x: number;
  y: number;
  crit?: boolean;
}

export type HitResult = 'miss' | 'hit' | 'blocked' | 'dead';
