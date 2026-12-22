// The Pressure Transfer structural kit: a 47-shape blob tileset on a 128 px grid, with longer surface runs,
// mitered corner inserts and a few backdrop pieces. The art lives in public/assets/pt; this file is its index.

import * as Phaser from 'phaser';
import { BIOMES, PlaceKit, WARD_HALL, type BackPiece, type Look } from '../level/districts';

const DIR = 'assets/pt/';
/** Native size of one kit tile, in art pixels. */
export const TILE = 128;
/** Art pixels per cell in the level chunks and the prop sprites (the screen shows about 70 px per cell at 1080p). */
export const U = 72;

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
/** The ground tileset of a place that is not the station, if it has one. */
export const terrainKey = (id: string) => 'place_' + id + '_terrain';
/** A station look's own view layer (Look.view): far, mid, near or front. */
export const viewKey = (id: string, part: string) => 'view_' + id + '_' + part;
/** The ward's gate hall backdrop. */
export const HALL_KEY = 'ward_hall_backdrop';
export const patchKey = (id: string, i: number) => 'place_' + id + '_patch' + i;
/** The ground kit's tufts and panels, keyed by their file. */
export const groundKey = (file: string) => 'ground_' + file;
/** The key a file of a place's art kit is loaded under (`file` is its path in the kit, no extension). */
export const placeKey = (id: string, file: string) => `pk_${id}_${file}`;
/** Every file the game takes from a place's art kit. */
/** The heights (cells) a kit's gates and breakable walls come in, a breakable wall's states, and its loose pieces. */
export const GATE_SIZES = [3, 4, 5], WALL_STATES = ['intact', 'cracked', 'broken'], WALL_DEBRIS = 6;
/** The gate's housings are 29 px deep at 128 px a cell. */
export const HOUSING = 29 / 128;

/** The files of a gate-and-wall kit (gate/ and breakable/), in a place's kit or a station look's. */
export function gateKitFiles(): string[] {
  const out: string[] = [];
  for (const n of GATE_SIZES) out.push(`gate/${n}-cells/upper-blade`, `gate/${n}-cells/lower-blade`, ...WALL_STATES.map(s => `breakable/${n}-cells/${s}`));
  out.push('gate/ceiling-housing', 'gate/floor-housing');
  for (let k = 1; k <= WALL_DEBRIS; k++) out.push(`breakable/debris-0${k}`);
  return out;
}

export function placeKitFiles(kit: PlaceKit): string[] {
  const out = ['parallax/far', 'parallax/middle', 'parallax/near', 'parallax/front', 'background/room-back',
    'traversal/platform-left', 'traversal/platform-middle', 'traversal/platform-right', 'traversal/ladder', 'traversal/spikes',
    'hanging-growth/strip-1', 'hanging-growth/strip-2', 'hanging-growth/strip-3', 'lights/cord-segment',
    ...['crate', 'crate-burst', 'barrel', 'barrel-burst', 'pot', 'pot-burst', 'bones', 'loose-stones'].map(n => 'breakables/' + n)];
  for (const m of kit.middles) if (m.file !== 'platform-middle') out.push('traversal/' + m.file);
  for (const win of kit.windows) out.push(...['frame', 'glass', 'opening-mask'].map(p => `windows/${win.name}-${p}`));
  if (kit.door) out.push('doors/door-open', 'doors/leaf-left', 'doors/leaf-right', 'doors/opening-mask');
  if (kit.walls) out.push(...gateKitFiles());
  for (const [w, h] of kit.breaches) out.push(`breaches/${w}x${h}-frame`, `breaches/${w}x${h}-opening-mask`);
  for (const l of kit.lights) out.push('lights/' + l);
  for (const list of Object.values(kit.growth)) out.push(...list);
  return out;
}

// ---- the walls behind the rooms: the Relay Zero window kit's service deck (public/assets/bg) and the districts kit's
//      four other walls and its open lattice (public/assets/dist). All are seamless and anchored to the world grid. ----

const BG_DIR = 'assets/bg/';
const DIST_DIR = 'assets/dist/';
export type SkinName = 'hull' | 'green' | 'brace' | 'deep' | 'service' | 'truss';
/** The order the level's `skin` codes follow (code = index + 1). */
export const SKINS: SkinName[] = ['hull', 'green', 'brace', 'deep', 'service', 'truss'];
/** Each wall repeats every `cellsW` x `cellsH` cells. The lattice is see-through: the far station shows between its members. */
export const WALLS: Record<SkinName, { key: string; file: string; cellsW: number; cellsH: number }> = {
  hull: { key: 'wall_hull', file: DIST_DIR + 'plain-hull.png', cellsW: 12, cellsH: 7 },
  green: { key: 'wall_green', file: DIST_DIR + 'oxidised-panelling.png', cellsW: 12, cellsH: 7 },
  brace: { key: 'wall_brace', file: DIST_DIR + 'lift-shaft.png', cellsW: 12, cellsH: 7 },
  deep: { key: 'wall_deep', file: DIST_DIR + 'machine-hall.png', cellsW: 12, cellsH: 7 },
  service: { key: 'wall_service', file: BG_DIR + 'service-deck-base.png', cellsW: 12, cellsH: 7 },
  truss: { key: 'wall_truss', file: DIST_DIR + 'open-lattice.png', cellsW: 16, cellsH: 10 },
};

/**
 * A place's own back walls (Look.back): each piece's file in the place's folder, and whether a mask (white where the
 * wall is cut away) stands beside it as NAME-mask.png. They are the station's pieces at the station's sizes, so they
 * drop into the same places: the walls 1536 x 896 (the lattice 2048 x 1280), the openings 768 x 512, 1024 x 640 and
 * 1408 x 768, the long window 1329 x 347, the ports 1329 x 401, the machine bay 502 x 616, the shaft strip 176 x 880,
 * and the recess frame as eight parts in recess/ (48 px corners, 80 px edges).
 */
export const BACK_PIECES: Record<BackPiece, { file: string; mask?: true; skin?: SkinName }> = {
  hull: { file: 'wall-plain', skin: 'hull' }, green: { file: 'wall-panelled', skin: 'green' }, brace: { file: 'wall-shaft', skin: 'brace' },
  deep: { file: 'wall-machine', skin: 'deep' }, service: { file: 'wall-service', skin: 'service' }, truss: { file: 'lattice', skin: 'truss' },
  open_6x4: { file: 'opening-6x4', mask: true }, open_8x5: { file: 'opening-8x5', mask: true }, open_11x6: { file: 'opening-11x6', mask: true },
  obs: { file: 'window-long', mask: true }, ports: { file: 'window-ports', mask: true },
  recess: { file: 'recess' }, cooling: { file: 'bay-machine' }, shaft: { file: 'bay-shaft' },
};
export const backKey = (id: string, piece: string) => `back_${id}_${piece}`;
/** A station look's own piece at 128 px a cell, as loaded (render/lookkit.ts), and its set dressing. */
export const pieceSrc = (id: string, name: string) => `lk_${id}_${name}`;
export const dressKey = (id: string, name: string) => `lk_${id}_dress_${name}`;
const packKey = (id: string) => `lk_${id}_pack`;
/** Cuts each packed look's sheet back into the pieces it would have loaded one by one. */
function unpackLooks(scene: Phaser.Scene) {
  for (const b of BIOMES) {
    const p = b.look.pieces, id = b.look.id;
    if (!p?.pack || !scene.textures.exists(packKey(id))) continue;
    const src = scene.textures.get(packKey(id)).getSourceImage() as HTMLImageElement;
    const map = scene.cache.json.get(packKey(id)) as Record<string, [number, number, number, number]>;
    const keyOf = new Map<string, string>();
    for (const [name, d] of Object.entries(p.pieces)) keyOf.set(d.file, pieceSrc(id, name));
    for (const [name, d] of Object.entries(p.dress)) keyOf.set(d.file, dressKey(id, name));
    for (const f of LOOK_DOOR_FILES) keyOf.set('doors/' + f, placeKey(id, 'doors/' + f));
    for (const part of RECESS.parts) keyOf.set('back/recess/' + part, backKey(id, 'recess_' + part));
    for (const [file, [x, y, w, h]] of Object.entries(map)) {
      const key = keyOf.get(file);
      if (!key || scene.textures.exists(key)) continue;
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      c.getContext('2d')!.drawImage(src, x, y, w, h, 0, 0, w, h);
      scene.textures.addCanvas(key, c);
    }
    scene.textures.remove(packKey(id));
  }
}
/** The door files a station look's own pieces carry in doors/. */
export const LOOK_DOOR_FILES = ['door-open', 'leaf-left', 'leaf-right', 'opening-mask'];

/**
 * Where a look's back walls get a piece: `own` is its own art's key when that piece has come back, else null, and
 * `station` the station's key, washed in the look's colours when the look has a set of its own (else as it is).
 */
export function backArt(scene: Phaser.Scene, look: Look) {
  const set = look.back, have = new Set(set?.have ?? []);
  const wash = (key: string) => set ? washedTexture(scene, key, look.wash, look.washAmt, look.tone) : key;
  return {
    on: !!set,
    own: (piece: BackPiece, part = '') => (have.has(piece) ? backKey(look.id, piece + part) : null),
    station: wash,
  };
}

/** The look's wall skins at `pxPerCell`: its own where they have come back, the station's washed where not, or the station's as they are. */
export function lookSkins(scene: Phaser.Scene, look: Look, pxPerCell: number, station: Record<SkinName, HTMLCanvasElement>): Record<SkinName, HTMLCanvasElement> {
  if (!look.back) return station;
  const art = backArt(scene, look), out = {} as Record<SkinName, HTMLCanvasElement>;
  for (const name of SKINS) {
    const piece = (Object.keys(BACK_PIECES) as BackPiece[]).find(k => BACK_PIECES[k].skin === name)!;
    const w = WALLS[name], own = art.own(piece);
    const [c, ctx] = canvasOf(w.cellsW * pxPerCell, w.cellsH * pxPerCell);
    const src = kitImage(scene, own ?? art.station(w.key));
    ctx.drawImage(src, 0, 0, c.width, c.height);
    if (name === 'truss' && !own) grade(c, ctx, src);
    out[name] = c;
  }
  return out;
}

/** Framed openings onto the far station, in three sizes: a frame with its truss, posts and rail, and a mask of the hole. */
export const OPENINGS = [
  { w: 6, h: 4, frame: 'open_6x4', mask: 'open_6x4_mask', file: 'opening-768x512' },
  { w: 8, h: 5, frame: 'open_8x5', mask: 'open_8x5_mask', file: 'opening-1024x640' },
  { w: 11, h: 6, frame: 'open_11x6', mask: 'open_11x6_mask', file: 'opening-1408x768' },
];

/** The recess frame is a 9-slice: 48 px corners, and 80 px edge pieces repeated along the sides. */
export const RECESS = { corner: 48, edge: 80, inset: 18, cut: 27, parts: ['nw', 'ne', 'sw', 'se', 'north', 'south', 'west', 'east'] };
export const recessKey = (part: string) => 'recess_' + part;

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
  ['bg_obs', 'observation-window.png'], ['bg_obs_mask', 'observation-window-mask.png'],
  ['bg_ports', 'triple-inspection-ports.png'], ['bg_ports_mask', 'triple-inspection-ports-mask.png'],
];

/** Queues every kit image on the scene's loader. Call from preload(). */
export function preloadKit(scene: Phaser.Scene) {
  scene.load.image(PHASES_KEY, DIR + 'phases.png');
  for (const b of BIOMES) {
    const w = b.look.wild;
    if (w?.terrain) scene.load.image(terrainKey(b.look.id), w.terrain);
    if (b.look.ground) scene.load.image(terrainKey(b.look.id), b.look.ground.file);
    if (b.look.view) for (const [part, file] of Object.entries(b.look.view)) if (file) scene.load.image(viewKey(b.look.id, part), file);
    for (const piece of b.look.back?.have ?? []) {
      const dir = b.look.back!.dir, def = BACK_PIECES[piece], id = b.look.id;
      if (piece === 'recess' && b.look.pieces?.pack) continue;  // on the look's sheet
      if (piece === 'recess') { for (const part of RECESS.parts) scene.load.image(backKey(id, 'recess_' + part), `${dir}/recess/${part}.png`); continue; }
      scene.load.image(backKey(id, piece), `${dir}/${def.file}.png`);
      if (def.mask) scene.load.image(backKey(id, piece + '_mask'), `${dir}/${def.file}-mask.png`);
    }
    (w?.patches ?? []).forEach((file, i) => scene.load.image(patchKey(b.look.id, i), file));
    for (const file of [...(w?.tufts ?? []), ...(w?.plates ?? []).map(p => p.file)]) scene.load.image(groundKey(file), file);
    if (w?.kit) for (const file of placeKitFiles(w.kit)) scene.load.image(placeKey(b.look.id, file), `${w.kit.dir}/${file}.png`);
    const g = b.look.gates;
    if (g && !w?.kit?.walls) for (const file of gateKitFiles()) scene.load.image(placeKey(b.look.id, file), `${g.dir}/${file}.png`);
  }
  for (const b of BIOMES) {
    // a station look's own pieces (render/lookkit.ts)
    const p = b.look.pieces, id = b.look.id;
    if (!p) continue;
    if (p.pack) {
      scene.load.image(packKey(id), `${p.dir}/pack.png`);
      scene.load.json(packKey(id), `${p.dir}/pack.json`);
      continue;
    }
    for (const [name, d] of Object.entries(p.pieces)) scene.load.image(pieceSrc(id, name), `${p.dir}/${d.file}.png`);
    for (const [name, d] of Object.entries(p.dress)) scene.load.image(dressKey(id, name), `${p.dir}/${d.file}.png`);
    for (const f of LOOK_DOOR_FILES) scene.load.image(placeKey(id, 'doors/' + f), `${p.dir}/doors/${f}.png`);
  }
  if (WARD_HALL.art) scene.load.image(HALL_KEY, WARD_HALL.art);
  scene.load.once('complete', () => unpackLooks(scene));
  for (const r of Object.values(RUNS)) scene.load.image(r.key, DIR + r.file);
  for (const c of CORNERS) scene.load.image(cornerKey(c), DIR + 'corners/' + c + '.png');
  for (const d of Object.values(DRESS)) scene.load.image(d.key, DIR + d.file);
  for (const [key, file] of BG_FILES) scene.load.image(key, BG_DIR + file);
  for (const [key, file] of PAR_FILES) scene.load.image(key, file);
  for (const file of EXP_FILES) scene.load.image(expKey(file), EXP_DIR + file + '.png');
  for (const w of Object.values(WALLS)) scene.load.image(w.key, w.file);
  for (const o of OPENINGS) {
    scene.load.image(o.frame, DIST_DIR + o.file + '.png');
    scene.load.image(o.mask, DIST_DIR + o.file + '-mask.png');
  }
  for (const part of RECESS.parts) scene.load.image(recessKey(part), DIST_DIR + 'recess/' + part + '.png');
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
const EXP_PAR_DIR = 'assets/exp/parallax/';
/** Layers are 2048 x 1024, repeat sideways, and scroll at the kit's own factors (the playfield is 1). */
export const PARALLAX = {
  w: 2048, h: 1024,
  factors: [0.13, 0.34, 0.61],
  far: 'par_far',
  /** The same megastructure under emergency light, for the last district. */
  farAmber: 'par_far_amber',
  /** Near-black cables, rails and pipe ends in front of the playfield; clear between y = 145 and y = 910. */
  foreground: 'par_fg',
  foregroundFactor: 1.18,
  scenes: [
    { name: 'transfer-span', mid: 'par_span_mid', near: 'par_span_near' },
    { name: 'crane-well', mid: 'par_crane_mid', near: 'par_crane_near' },
    { name: 'pipe-mains', mid: 'par_pipes_mid', near: 'par_pipes_near' },
    { name: 'tank-farm', mid: 'par_tanks_mid', near: 'par_tanks_near' },
    { name: 'cable-line', mid: 'par_cables_mid', near: 'par_cables_near' },
  ],
};
const PAR_FILES: [string, string][] = [
  ['par_far', PAR_DIR + 'far.png'], ['par_span_mid', PAR_DIR + 'span-mid.png'], ['par_span_near', PAR_DIR + 'span-near.png'],
  ['par_crane_mid', PAR_DIR + 'crane-mid.png'], ['par_crane_near', PAR_DIR + 'crane-near.png'],
  ['par_far_amber', EXP_PAR_DIR + 'far-amber.png'], ['par_fg', EXP_PAR_DIR + 'foreground.png'],
  ['par_pipes_mid', EXP_PAR_DIR + 'pipe-mains-mid.png'], ['par_pipes_near', EXP_PAR_DIR + 'pipe-mains-near.png'],
  ['par_tanks_mid', EXP_PAR_DIR + 'tank-farm-mid.png'], ['par_tanks_near', EXP_PAR_DIR + 'tank-farm-near.png'],
  ['par_cables_mid', EXP_PAR_DIR + 'cable-line-mid.png'], ['par_cables_near', EXP_PAR_DIR + 'cable-line-near.png'],
];

// ---- the transfer-deck expansion kit (public/assets/exp): catwalks and ladders, lamps, wall fittings, things to break,
//      the fixtures the hero uses and the doorway pieces. Everything is drawn at 128 px per cell. ----

const EXP_DIR = 'assets/exp/';
const expKey = (file: string) => 'exp_' + file;
/** Pieces painted straight into the level chunks. A catwalk's walking surface is the top edge of its image. */
export const TRAVERSAL = {
  catwalkLeft: expKey('traversal/catwalk-left'), catwalkMiddle: expKey('traversal/catwalk-middle'), catwalkRight: expKey('traversal/catwalk-right'),
  ladder: expKey('traversal/ladder'),
  /** Art pixels: the catwalk image is 80 tall (a body up to 68 px deep and its shadow), walked on along its top edge. */
  catwalkH: 80,
  /** The ladder's two rails (x ranges), a band of it with no rung (y range), and how far the rails stand above its top. */
  ladderRails: [[23, 35], [94, 106]], ladderPlain: [28, 56], ladderStub: 40,
};
/** The exit hatch standing open (the shut one is the tileset's own upper pressure hatch, same footprint). */
export const HATCH_OPEN = expKey('doorway-tiles/exit-hatch-open');
/** The kit's sprites, under the keys the room code places them by (the keys are older than the art). */
export const SPRITES: Record<string, string> = {
  p_lamp0: 'lighting/service-strip', p_lamp1: 'lighting/caged-lamp', p_chain: 'lighting/cable-segment', p_lantern: 'lighting/work-lamp',
  p_candles: 'lighting/chem-lights',
  p_banner0: 'wall-fittings/vent-stack', p_banner1: 'wall-fittings/valve-riser', p_banner2: 'wall-fittings/hazard-placard',
  p_crate: 'floor-props/supply-crate', p_barrel: 'floor-props/coolant-drum', p_urn: 'floor-props/gas-bottle',
  p_crate_burst: 'floor-props/supply-crate-burst', p_barrel_burst: 'floor-props/coolant-drum-burst', p_urn_burst: 'floor-props/gas-bottle-burst',
  p_bones: 'floor-props/scrap', p_rubble: 'floor-props/debris',
  p_chest: 'interactives/supply-locker-closed', p_chestOpen: 'interactives/supply-locker-open', p_pedestal: 'interactives/wares-plinth',
  p_fountain: 'interactives/medical-basin', p_tele: 'interactives/relay-pylon', p_teleRune: 'interactives/relay-pylon-light',
  p_spikes: 'doorway-tiles/floor-shear-spikes',
};
/** Doorway pieces, one cell each: a top cap, a middle that repeats, a bottom cap. */
export const DOORWAYS = { lock: 'doorway-tiles/pressure-gate', secret: 'doorway-tiles/breakable-bulkhead' };
/** Where things sit inside the art, as fractions of the image or of a cell. */
export const ANCHOR = {
  /** The caged lamp's glass sits below the middle of its image. */
  cagedLampY: 0.59,
  /** The work lamp's light, in cells below the end of its cable. */
  workLampDrop: 0.59,
  /** The amber lock light on the gate's bottom cell: x and y in cells from that cell's corner. */
  gateLock: [0.744, 0.555] as [number, number],
  /** What stands in the basin's hollow, as an outline in art pixels of the 320 x 224 image (the hollow tapers to a point at each end). */
  basinFill: [[48, 83], [272, 83], [274.5, 86], [263, 100.5], [57, 100.5], [45.5, 86]] as [number, number][],
};
const EXP_FILES: string[] = [
  'traversal/catwalk-left', 'traversal/catwalk-middle', 'traversal/catwalk-right', 'traversal/ladder',
  'doorway-tiles/exit-hatch-open',
  ...Object.values(SPRITES),
  ...Object.values(DOORWAYS).flatMap(d => [d + '-top', d + '-middle', d + '-bottom']),
];

/** Every wall scaled to `pxPerCell`, ready to be used as a repeating fill behind the rooms. */
export function wallSkins(scene: Phaser.Scene, pxPerCell: number): Record<SkinName, HTMLCanvasElement> {
  const out = {} as Record<SkinName, HTMLCanvasElement>;
  for (const name of SKINS) {
    const w = WALLS[name], c = document.createElement('canvas');
    c.width = w.cellsW * pxPerCell;
    c.height = w.cellsH * pxPerCell;
    const ctx = c.getContext('2d')!;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(kitImage(scene, w.key), 0, 0, c.width, c.height);
    if (name === 'truss') grade(c, ctx, kitImage(scene, w.key));
    out[name] = c;
  }
  return out;
}

const recesses = new Map<string, HTMLCanvasElement>();
/** The recess frame assembled for a bay of `w` x `h` cells, at the kit's own scale: corners as they are, edges repeated. */
export function recessFrame(scene: Phaser.Scene, w: number, h: number, keyOf: (part: string) => string = recessKey): HTMLCanvasElement {
  const id = w + 'x' + h + keyOf('nw');
  let c = recesses.get(id);
  if (c) return c;
  const W = w * TILE, H = h * TILE, C = RECESS.corner, E = RECESS.edge;
  c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d')!;
  const img = (part: string) => kitImage(scene, keyOf(part));
  for (let x = C; x < W - C; x += E) {
    const n = Math.min(E, W - C - x);
    ctx.drawImage(img('north'), 0, 0, n, C, x, 0, n, C);
    ctx.drawImage(img('south'), 0, 0, n, C, x, H - C, n, C);
  }
  for (let y = C; y < H - C; y += E) {
    const n = Math.min(E, H - C - y);
    ctx.drawImage(img('west'), 0, 0, C, n, 0, y, C, n);
    ctx.drawImage(img('east'), 0, 0, C, n, W - C, y, C, n);
  }
  ctx.drawImage(img('nw'), 0, 0);
  ctx.drawImage(img('ne'), W - C, 0);
  ctx.drawImage(img('sw'), 0, H - C);
  ctx.drawImage(img('se'), W - C, H - C);
  const whole = document.createElement('canvas');
  whole.width = W;
  whole.height = H;
  whole.getContext('2d')!.drawImage(c, 0, 0);
  grade(c, ctx, whole);
  recesses.set(id, c);
  return c;
}

const cuts = new Map<string, HTMLCanvasElement>();
/** A kit mask (white where the wall is cut away) as a canvas that is opaque exactly there, the size of its frame. */
export function maskCut(scene: Phaser.Scene, maskKey: string): HTMLCanvasElement {
  let cut = cuts.get(maskKey);
  if (cut) return cut;
  const src = kitImage(scene, maskKey), w = src.width, h = src.height;
  cut = document.createElement('canvas');
  cut.width = w;
  cut.height = h;
  const ctx = cut.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(src, 0, 0);
  const img = ctx.getImageData(0, 0, w, h), d = img.data;
  for (let i = 0; i < d.length; i += 4) { d[i + 3] = d[i]; d[i] = d[i + 1] = d[i + 2] = 0; }
  ctx.putImageData(img, 0, 0);
  cuts.set(maskKey, cut);
  return cut;
}

const glasses = new Map<string, HTMLCanvasElement>();
/** A faint sheen in the shape of a window's opening, to lay back into the hole once the wall is cut. */
export function windowGlass(scene: Phaser.Scene, maskKey: string): HTMLCanvasElement {
  let glass = glasses.get(maskKey);
  if (glass) return glass;
  const cut = maskCut(scene, maskKey), w = cut.width, h = cut.height;
  glass = document.createElement('canvas');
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
  glasses.set(maskKey, glass);
  return glass;
}

// ---- small canvas helpers for the art above ----

function canvasOf(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = 'high';
  return [c, ctx];
}

/**
 * The districts kit's lattice, opening frames and recess frame came out paler and bluer than the window frames they
 * stand beside. This multiplies them down to the window frames' own green-teal; alpha is left as it was.
 */
const STRUCTURE_GRADE = 'rgb(184,219,194)';
function grade(c: HTMLCanvasElement, ctx: CanvasRenderingContext2D, src: CanvasImageSource) {
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = STRUCTURE_GRADE;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.globalCompositeOperation = 'destination-in';
  ctx.drawImage(src, 0, 0, c.width, c.height);
  ctx.restore();
}

const openings = new Map<string, HTMLCanvasElement>();
/** An opening's frame, graded to sit with the window frames. */
export function openingFrame(scene: Phaser.Scene, key: string): HTMLCanvasElement {
  let c = openings.get(key);
  if (c) return c;
  const src = kitImage(scene, key);
  const made = canvasOf(src.width, src.height);
  c = made[0];
  made[1].drawImage(src, 0, 0);
  grade(c, made[1], src);
  openings.set(key, c);
  return c;
}

/** Keeps only the parts of a sprite that stand on its bottom edge: a burst frame without the chips still in the air. */
export function grounded(src: Drawable): HTMLCanvasElement {
  const w = src.width, h = src.height;
  const [c, ctx] = canvasOf(w, h);
  ctx.drawImage(src, 0, 0);
  const img = ctx.getImageData(0, 0, w, h), d = img.data;
  const keep = new Uint8Array(w * h), stack: number[] = [];
  const solid = (i: number) => d[i * 4 + 3] > 40;
  for (let y = h - 3; y < h; y++) for (let x = 0; x < w; x++) if (solid(y * w + x)) { keep[y * w + x] = 1; stack.push(y * w + x); }
  while (stack.length) {
    const i = stack.pop()!, x = i % w, y = (i - x) / w;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const j = ny * w + nx;
        if (!keep[j] && d[j * 4 + 3] > 8) { keep[j] = 1; stack.push(j); }
      }
    }
  }
  for (let i = 0; i < w * h; i++) if (!keep[i]) d[i * 4 + 3] = 0;
  ctx.putImageData(img, 0, 0);
  return c;
}

/** The box around the basin's fill, in art pixels: x0, y0, x1, y1. */
export function basinBox(): [number, number, number, number] {
  const xs = ANCHOR.basinFill.map(p => p[0]), ys = ANCHOR.basinFill.map(p => p[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

/**
 * Every prop sprite scaled to `pxPerCell`, keyed as in SPRITES, plus what the game derives from them: the wreck a
 * broken prop leaves behind (its burst frame, grounded) and the fill of the medical basin.
 */
export function kitSprites(scene: Phaser.Scene, pxPerCell: number): Record<string, HTMLCanvasElement> {
  const k = pxPerCell / TILE, out: Record<string, HTMLCanvasElement> = {};
  const scaled = (src: Drawable) => {
    const [c, ctx] = canvasOf(src.width * k, src.height * k);
    ctx.drawImage(src, 0, 0, c.width, c.height);
    return c;
  };
  for (const key in SPRITES) out[key] = scaled(kitImage(scene, expKey(SPRITES[key])));
  for (const kind of ['crate', 'barrel', 'urn']) out[`p_${kind}_wreck`] = scaled(grounded(kitImage(scene, expKey(SPRITES[`p_${kind}_burst`]))));
  // the basin is drawn dry: this is what stands in it until the hero drinks
  const [bx0, by0, bx1, by1] = basinBox();
  const [water, wctx] = canvasOf((bx1 - bx0) * k, (by1 - by0) * k);
  const fill = wctx.createLinearGradient(0, 0, 0, water.height);
  fill.addColorStop(0, 'rgba(150,240,205,0.95)');
  fill.addColorStop(0.22, 'rgba(70,190,155,0.9)');
  fill.addColorStop(1, 'rgba(18,84,74,0.9)');
  wctx.fillStyle = fill;
  wctx.beginPath();
  ANCHOR.basinFill.forEach(([x, y], i) => (i ? wctx.lineTo((x - bx0) * k, (y - by0) * k) : wctx.moveTo((x - bx0) * k, (y - by0) * k)));
  wctx.closePath();
  wctx.fill();
  out.p_fountainWater = water;
  return out;
}

const doorways = new Map<string, HTMLCanvasElement>();
/** A gate (`lock`) or a breakable bulkhead (`secret`) for a doorway `hCells` tall: top cap, middles, bottom cap. */
export function doorway(scene: Phaser.Scene, kind: keyof typeof DOORWAYS, hCells: number, pxPerCell: number): HTMLCanvasElement {
  const id = kind + hCells + '@' + pxPerCell;
  let c = doorways.get(id);
  if (c) return c;
  const made = canvasOf(pxPerCell, hCells * pxPerCell);
  c = made[0];
  for (let i = 0; i < hCells; i++) {
    // a doorway one cell tall is only the bottom cap, which carries the lock
    const part = i === hCells - 1 ? 'bottom' : i === 0 ? 'top' : 'middle';
    made[1].drawImage(kitImage(scene, expKey(DOORWAYS[kind] + '-' + part)), 0, i * pxPerCell, pxPerCell, pxPerCell);
  }
  doorways.set(id, c);
  return c;
}

// ---- district colours: the same art, repainted ----

/**
 * Fills `ctx` (a canvas of w x h device pixels) with `src` repainted: hue and saturation pulled toward `wash` by `amt`,
 * light and dark kept, then multiplied by `tone`. Transparent stays transparent.
 */
export function washInto(ctx: CanvasRenderingContext2D, w: number, h: number, src: CanvasImageSource, wash: string, amt: number, tone: string) {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'copy';
  ctx.drawImage(src, 0, 0, w, h);
  if (amt > 0) {
    ctx.globalCompositeOperation = 'color';
    ctx.globalAlpha = Math.min(1, amt);
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;
  }
  if (tone.toLowerCase() !== '#ffffff') {
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = tone;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.globalCompositeOperation = 'destination-in';
  ctx.drawImage(src, 0, 0, w, h);
  ctx.restore();
}

/** A texture repainted with a wash, made once and kept: the key of the copy, or the texture's own key when nothing would change. */
export function washedTexture(scene: Phaser.Scene, key: string, wash: string, amt: number, tone = '#ffffff'): string {
  if (amt <= 0 && tone.toLowerCase() === '#ffffff') return key;
  const id = `${key}~${wash}~${amt}~${tone}`;
  if (scene.textures.exists(id)) return id;
  const src = kitImage(scene, key);
  const [c, ctx] = canvasOf(src.width, src.height);
  washInto(ctx, c.width, c.height, src, wash, amt, tone);
  scene.textures.addCanvas(id, c);
  return id;
}

/** One flat colour put through the same wash. */
export function washedColor(color: number, wash: string, amt: number, tone = '#ffffff'): number {
  const [c, ctx] = canvasOf(1, 1), [s, sctx] = canvasOf(1, 1);
  sctx.fillStyle = '#' + color.toString(16).padStart(6, '0');
  sctx.fillRect(0, 0, 1, 1);
  washInto(ctx, 1, 1, s, wash, amt, tone);
  const d = ctx.getImageData(0, 0, 1, 1).data;
  void c;
  return (d[0] << 16) | (d[1] << 8) | d[2];
}
