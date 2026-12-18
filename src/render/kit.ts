// The Pressure Transfer structural kit: a 47-shape blob tileset on a 128 px grid, with longer surface runs,
// mitered corner inserts and a few backdrop pieces. The art lives in public/assets/pt; this file is its index.

import * as Phaser from 'phaser';

const DIR = 'assets/pt/';
/** Native size of one kit tile, in art pixels. */
export const TILE = 128;

/** Neighbour bits: N 1, NE 2, E 4, SE 8, S 16, SW 32, W 64, NW 128. Maps the raw 8-neighbour mask to one of the 47 shapes. */
export const MASK_TO_INDEX: number[] = [
  0, 1, 0, 1, 2, 3, 2, 4, 0, 1, 0, 1, 2, 3, 2, 4, 5, 6, 5, 6, 7, 8, 7, 9, 5, 6, 5, 6, 10, 11, 10, 12, 0, 1, 0, 1, 2, 3, 2, 4, 0, 1, 0, 1, 2, 3, 2, 4, 5, 6, 5, 6, 7, 8, 7, 9, 5, 6, 5, 6, 10, 11,
  10, 12, 13, 14, 13, 14, 15, 16, 15, 17, 13, 14, 13, 14, 15, 16, 15, 17, 18, 19, 18, 19, 20, 21, 20, 22, 18, 19, 18, 19, 23, 24, 23, 25, 13, 14, 13, 14, 15, 16, 15, 17, 13, 14, 13, 14, 15, 16, 15,
  17, 26, 27, 26, 27, 28, 29, 28, 30, 26, 27, 26, 27, 31, 32, 31, 33, 0, 1, 0, 1, 2, 3, 2, 4, 0, 1, 0, 1, 2, 3, 2, 4, 5, 6, 5, 6, 7, 8, 7, 9, 5, 6, 5, 6, 10, 11, 10, 12, 0, 1, 0, 1, 2, 3, 2, 4, 0,
  1, 0, 1, 2, 3, 2, 4, 5, 6, 5, 6, 7, 8, 7, 9, 5, 6, 5, 6, 10, 11, 10, 12, 13, 34, 13, 34, 15, 35, 15, 36, 13, 34, 13, 34, 15, 35, 15, 36, 18, 37, 18, 37, 20, 38, 20, 39, 18, 37, 18, 37, 23, 40, 23,
  41, 13, 34, 13, 34, 15, 35, 15, 36, 13, 34, 13, 34, 15, 35, 15, 36, 26, 42, 26, 42, 28, 43, 28, 44, 26, 42, 26, 42, 31, 45, 31, 46,
];

/** Shape indices of the straight pieces, which the longer surface runs may cover. */
export const SHAPE = { floor: 31, ceiling: 36, wallLeftFacing: 12, wallRightFacing: 42, fill: 46, post: 6 };

/** The solid interior of every tile is this one flat colour, so deep terrain needs no texture at all. */
export const FILL_CSS = 'rgb(13,16,24)';
export const FILL_INT = 0x0d1018;

export interface Run { key: string; file: string; w: number; h: number; cells: number }
/** Longer cuts of the original art, laid over straight edges. Offsets follow the kit's surface-runs.json. */
export const RUNS = {
  deckService: { key: 'pt_run_deck_service', file: 'runs/deck-service-3.png', w: 384, h: 50, cells: 3 },
  deckExit: { key: 'pt_run_deck_exit', file: 'runs/deck-exit-3.png', w: 384, h: 32, cells: 3 },
  ceil3: { key: 'pt_run_ceil3', file: 'runs/ceiling-rib-3.png', w: 384, h: 32, cells: 3 },
  ceil2: { key: 'pt_run_ceil2', file: 'runs/ceiling-rib-2.png', w: 256, h: 33, cells: 2 },
  wallRivets: { key: 'pt_run_wall_rivets', file: 'runs/wall-shaft-rivets-3.png', w: 161, h: 384, cells: 3 },
  wallBrace: { key: 'pt_run_wall_brace', file: 'runs/wall-shaft-brace-2.png', w: 60, h: 256, cells: 2 },
  wallPressure: { key: 'pt_run_wall_pressure', file: 'runs/wall-pressure-2.png', w: 128, h: 256, cells: 2 },
} satisfies Record<string, Run>;

/** Corner inserts are 116 px square with the junction in the middle; they sit on grid vertices. */
export const CORNER_SIZE = 116;
const CORNERS = ['inside-nw', 'inside-ne', 'inside-se', 'inside-sw', 'outside-nw', 'outside-ne', 'outside-se', 'outside-sw'];
export const cornerKey = (name: string) => 'pt_corner_' + name;

export const DRESS = {
  coolingBay: { key: 'pt_dress_cooling', file: 'dress/cooling-bay.png', w: 502, h: 616 },
  exitBay: { key: 'pt_dress_exit_bay', file: 'dress/exit-bay.png', w: 634, h: 330 },
  shaftInfill: { key: 'pt_dress_shaft', file: 'dress/shaft-infill.png', w: 176, h: 880 },
  shaftBackplates: { key: 'pt_dress_backplates', file: 'dress/shaft-backplates.png', w: 269, h: 914 },
  airlock: { key: 'pt_dress_airlock', file: 'dress/entry-airlock.png', w: 174, h: 268 },
  hatch: { key: 'pt_dress_hatch', file: 'dress/upper-pressure-hatch.png', w: 261, h: 233 },
  rail: { key: 'pt_dress_rail', file: 'dress/exit-rail.png', w: 230, h: 63 },
  hazardCap: { key: 'pt_dress_hazard', file: 'dress/hazard-launch-cap.png', w: 172, h: 56 },
};

export const PHASES_KEY = 'pt_phases';

// ---- the Relay Zero background kit: a seamless wall base and two window frames with cut-out masks (public/assets/bg) ----

const BG_DIR = 'assets/bg/';
/** The wall base repeats every 12 x 7 cells (1536 x 896 art pixels) in both directions. */
export const WALL_BASE = { key: 'bg_base', file: 'service-deck-base.png', cellsW: 12, cellsH: 7 };

export type WindowKind = 'obs' | 'ports' | 'port';
export interface WindowArt {
  frame: string; mask: string;
  /** Source rectangle inside the frame image (the single port is cut out of the triple frame). */
  sx: number; w: number; h: number;
  /** Where the frame sits in the wall base's own 1536 x 896 tile, so its seams meet the wall's (the kit's windows.json). */
  at: [number, number] | null;
  /** The glass, as rectangles in frame pixels (after the crop): x0, y0, x1, y1. */
  open: number[][];
}
export const WINDOWS: Record<WindowKind, WindowArt> = {
  obs: { frame: 'bg_obs', mask: 'bg_obs_mask', sx: 0, w: 1329, h: 347, at: [103, 245], open: [[118, 67, 1210, 279]] },
  ports: { frame: 'bg_ports', mask: 'bg_ports_mask', sx: 0, w: 1329, h: 401, at: [103, 225], open: [[170, 92, 393, 315], [552, 92, 775, 315], [934, 92, 1157, 315]] },
  port: { frame: 'bg_ports', mask: 'bg_ports_mask', sx: 440, w: 447, h: 401, at: null, open: [[112, 92, 335, 315]] },
};
const BG_FILES: [string, string][] = [
  [WALL_BASE.key, WALL_BASE.file],
  ['bg_obs', 'observation-window.png'], ['bg_obs_mask', 'observation-window-mask.png'],
  ['bg_ports', 'triple-inspection-ports.png'], ['bg_ports_mask', 'triple-inspection-ports-mask.png'],
];

/** Queues every kit image on the scene's loader. Call from preload(). */
export function preloadKit(scene: Phaser.Scene) {
  scene.load.image(PHASES_KEY, DIR + 'phases.png');
  for (const r of Object.values(RUNS)) scene.load.image(r.key, DIR + r.file);
  for (const c of CORNERS) scene.load.image(cornerKey(c), DIR + 'corners/' + c + '.png');
  for (const d of Object.values(DRESS)) scene.load.image(d.key, DIR + d.file);
  for (const [key, file] of BG_FILES) scene.load.image(key, BG_DIR + file);
  for (const [key, file] of PAR_FILES) scene.load.image(key, PAR_DIR + file);
}

export type Drawable = HTMLImageElement | HTMLCanvasElement;
export function kitImage(scene: Phaser.Scene, key: string): Drawable {
  return scene.textures.get(key).getSourceImage() as Drawable;
}

/** Source rectangle of a shape in the 16 x 12 phase atlas: four finishes of the same 47 shapes, chosen by grid parity. */
export function phaseSource(index: number, x: number, y: number): [number, number] {
  const px = ((x % 2) + 2) % 2, py = ((y % 2) + 2) % 2;
  return [((index % 8) + 8 * px) * TILE, (Math.floor(index / 8) + 6 * py) * TILE];
}

// ---- the Relay Zero open-deck parallax kit: one shared far layer, and a mid and a near layer per scene (public/assets/par) ----

const PAR_DIR = 'assets/par/';
/** Layers are 2048 x 1024, repeat sideways, and scroll at the kit's own factors (the playfield is 1). */
export const PARALLAX = {
  w: 2048, h: 1024,
  factors: [0.13, 0.34, 0.61],
  far: 'par_far',
  scenes: [
    { name: 'transfer-span', mid: 'par_span_mid', near: 'par_span_near' },
    { name: 'crane-well', mid: 'par_crane_mid', near: 'par_crane_near' },
  ],
};
const PAR_FILES: [string, string][] = [
  ['par_far', 'far.png'], ['par_span_mid', 'span-mid.png'], ['par_span_near', 'span-near.png'], ['par_crane_mid', 'crane-mid.png'], ['par_crane_near', 'crane-near.png'],
];

/** The wall base scaled to `pxPerCell`, ready to be used as a repeating fill behind the rooms. */
export function wallBaseSkin(scene: Phaser.Scene, pxPerCell: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = WALL_BASE.cellsW * pxPerCell;
  c.height = WALL_BASE.cellsH * pxPerCell;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(kitImage(scene, WALL_BASE.key), 0, 0, c.width, c.height);
  return c;
}

const cuts = new Map<string, { cut: HTMLCanvasElement; glass: HTMLCanvasElement }>();
/**
 * A window's opening in two forms, both the size of its frame image: `cut` is opaque where the wall must be removed
 * (the kit's mask is white there), and `glass` is a faint sheen of the same shape to lay back into the hole.
 */
export function windowCut(scene: Phaser.Scene, maskKey: string): { cut: HTMLCanvasElement; glass: HTMLCanvasElement } {
  let hit = cuts.get(maskKey);
  if (hit) return hit;
  const src = kitImage(scene, maskKey), w = src.width, h = src.height;
  const cut = document.createElement('canvas');
  cut.width = w;
  cut.height = h;
  const ctx = cut.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(src, 0, 0);
  const img = ctx.getImageData(0, 0, w, h), d = img.data;
  for (let i = 0; i < d.length; i += 4) { d[i + 3] = d[i]; d[i] = d[i + 1] = d[i + 2] = 0; }
  ctx.putImageData(img, 0, 0);
  const glass = document.createElement('canvas');
  glass.width = w;
  glass.height = h;
  const g = glass.getContext('2d')!;
  // slanted bands repeated along the frame, so every pane of a long window catches the light
  g.save();
  g.transform(1, 0, -0.55, 1, 0, 0);
  const period = h * 1.3;
  for (let x = 0; x < w + h; x += period) {
    const sheen = g.createLinearGradient(x, 0, x + period, 0);
    sheen.addColorStop(0, 'rgba(170,240,225,0)');
    sheen.addColorStop(0.3, 'rgba(170,240,225,0.13)');
    sheen.addColorStop(0.42, 'rgba(170,240,225,0.02)');
    sheen.addColorStop(0.52, 'rgba(170,240,225,0.08)');
    sheen.addColorStop(0.62, 'rgba(170,240,225,0)');
    sheen.addColorStop(1, 'rgba(170,240,225,0)');
    g.fillStyle = sheen;
    g.fillRect(x, 0, period + 0.5, h);
  }
  g.restore();
  const top = g.createLinearGradient(0, 0, 0, h);
  top.addColorStop(0, 'rgba(3,10,14,0.3)');
  top.addColorStop(0.3, 'rgba(3,10,14,0)');
  g.fillStyle = top;
  g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'destination-in';
  g.drawImage(cut, 0, 0);
  hit = { cut, glass };
  cuts.set(maskKey, hit);
  return hit;
}
