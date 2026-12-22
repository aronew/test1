// The districts, one per depth: what each is built like, and what each looks like.
//
// A district is a layout (one of the level generator's styles) and a look. A look is either the station, painted from
// its art kit, or a place of its own (`wild`): open ground, a cave, a marsh, each with a ground tileset and an art kit
// of its own, and painted in code from the palettes and habits listed here wherever a kit is left out. Everything that tells one district from another is in this file.

import wardKit from '../data/ward-kit.json';

export type Theme = 'keep' | 'warren' | 'galleries' | 'ramparts' | 'rest' | 'arena';
export type RGB = [number, number, number];
/** Things set into a back wall. Windows: `obs`, `ports`, `port`. `open`: a section left open to the far station. */
export type BayName = 'obs' | 'ports' | 'port' | 'open' | 'deep' | 'cooling' | 'shaft';
/** Big things that stand behind the action in a place that is not the station. */
export type FloraKind = 'tree' | 'bush' | 'mangrove' | 'reeds' | 'column' | 'shroom' | 'crystal' | 'machine' | 'stump' | 'railing';

/**
 * A place's own art kit (public/assets/places/<id>/kit): the view, the back of a room and the breaches through it, platforms,
 * ladders, spikes, lights, breakables, hanging growth and the big growth. Sizes are the station kits': 128 px is one cell.
 */
export interface PlaceKit {
  /** The kit's folder under public/. */
  dir: string;
  /** The sprites for each kind of big growth, small to large (paths in the kit, no extension). `machine`, `stump` and `railing` exist only as kit art. */
  growth: Partial<Record<FloraKind, string[]>>;
  /** Files in lights/: the wall light in the strip colour, the wall light in the caged colour, the hanging light, the floor light. */
  lights: [string, string, string, string];
  /** The sizes (cells) its breach frames come in: breaches/<w>x<h>-frame.png with <w>x<h>-opening-mask.png. */
  breaches: [number, number][];
  /**
   * The middle pieces of a platform (files in traversal/) and the share of middle cells each takes; the first is the plain
   * one and takes what is left. Two collars never stand side by side.
   */
  middles: { file: string; share: number }[];
  /**
   * Glazed windows in the wall behind a room (windows/<name>-frame, -glass and -opening-mask.png, `w` x `h` cells), and the
   * share of the wall's openings that are windows rather than breaches.
   */
  windows: { name: string; w: number; h: number }[]; windowShare: number;
  /** Whether the kit has its own door (doors/: an open frame, two leaves and the doorway's mask, 2 x 3 cells) for the way out. */
  door: boolean;
  /**
   * Whether the kit has its own gates and breakable walls (gate/, breakable/: one cell wide, 3, 4 and 5 cells tall). The
   * locked and paid gates are then its gate, whose two blades slide into the ceiling and the floor when it opens; the
   * walled-up way is its breakable wall, which cracks at the first blow and breaks at the second; and `sideDoorShare`
   * of the plain doorways between rooms get a gate of their own that opens as anyone comes near and never blocks.
   */
  walls: boolean; sideDoorShare: number;
}

/** A place that is not the station: what its ground is, what grows on it, and what it is built with. */
/**
 * A panel of the ground kit, stamped into the rock and cut to its outline. `size` is its art in pixels (128 to a cell).
 * `at` is the edge of the rock it lies flush with: the top of a floor, the underside of a ledge or ceiling, or a wall's face.
 * `open` is the side of the art drawn to face the open (a corner piece, or a face panel); it is mirrored for the other side.
 * `inset` moves it down into the rock (cells; negative lifts it, for art whose own floor line sits below its top edge).
 * `rate` is the chance that a place it fits gets one.
 */
export interface Plate { file: string; size: [number, number]; at: 'top' | 'under' | 'side'; open?: 'left' | 'right'; inset?: number; rate: number }

export interface Wild {
  /** The ground, dark to light, a second family mixed into it, and how it lies: packed stones, bedded earth, or laid blocks. */
  rock: string[]; warm: string[]; ground: 'boulder' | 'earth' | 'blocks';
  /** What stands behind a room that has a back at all: old masonry, living rock, or a tangle of trunks and roots. */
  back: string[]; backing: 'blocks' | 'rock' | 'tangle';
  /** Share of the ordinary rooms that have nothing behind them but the open; and how many breaches are broken through the rest. */
  open: number; breaches: number;
  /** The colour of ground too deep to see. With `terrain` set, this is the flat colour at the heart of its tiles. */
  deep: string;
  /**
   * The place's own ground art, if it has any: a 47-shape tileset in a 16 x 12 phase atlas, the same layout as the station's
   * (public/assets/places). Without it the ground is painted in code from `rock`, `warm` and `ground`.
   */
  terrain?: string;
  /**
   * Patches of surface art laid over the tops of the tileset's ground, clipped to it, and the share of floor cells that
   * get one (0 to 1). Each is under a cell wide with a flat top edge, drawn at the tileset's scale. They change nothing but the look.
   */
  patches?: string[]; patchRate?: number;
  /**
   * Tufts of the ground kit's growth standing on the floor's edge (bottom-centre on the surface, at the tileset's scale),
   * and the share of floor cells that get one. With tufts the grass blades are not painted in code.
   */
  tufts?: string[]; tuftRate?: number;
  /** Steel panels from the ground kit, stamped into the rock and cut to its outline. */
  plates?: Plate[];
  /** The place's art kit. Take the line out and everything but the ground is painted in code again. */
  kit?: PlaceKit;
  /** What grows: its colours (dark to light), how much of the floor it covers, how tall it stands (px), how far it creeps down faces, and the flowers in it. */
  growth: string[]; cover: number; blades: number; creep: number; flowers: string[];
  /** What hangs under ledges, and under how many of them. */
  hang: 'teeth' | 'roots' | 'vines'; hangRate: number;
  /** Timber, dark to light; what a platform is, and what a ladder is. */
  wood: string[]; deck: 'plank' | 'log' | 'slab'; ladder: 'wood' | 'rope';
  /** Two tints that drift across the ground, the light on edges that face the open (all 'r,g,b'), and how much of the floor lies under standing water. */
  stain: [string, string]; rim: string; wet: number;
  /** The colour the station's own fixtures (doors, chests, the waystone) have weathered to here; as dark as the ground. */
  relic: string;
  /** The big growth: how many of each for every 100 cells of floor, how tall (cells), whether it needs the open above it, and the light it gives. */
  /** `span`: how many cells of level floor it needs on each side of where it stands. */
  flora: { kind: FloraKind; rate: number; h: [number, number]; sky?: boolean; glow?: RGB; span?: number }[];
}

const tufts = (id: string) => [1, 2, 3].map(i => `assets/places/${id}/patches/growth-${i}.png`);
const plate = (id: string, name: string) => `assets/places/${id}/plates/${name}.png`;
const three = (name: string) => [1, 2, 3].map(i => `growth/${name}-${i}`);
const placeKit = (id: string, machine: string, lights: PlaceKit['lights'], growth: PlaceKit['growth']): PlaceKit => ({
  dir: `assets/places/${id}/kit`, lights, breaches: [[4, 3], [6, 4], [8, 5]],
  middles: [{ file: 'platform-middle', share: 0 }, { file: 'platform-middle-reinforced', share: 0.25 }, { file: 'platform-middle-collar', share: 0.15 }],
  windows: [{ name: 'observation', w: 4, h: 2 }, { name: 'inspection', w: 2, h: 2 }], windowShare: 0.45, door: true,
  walls: true, sideDoorShare: 0.5,
  growth: { ...growth, machine: ['set-dressing/' + machine], stump: ['foreground/pipe-stump'], railing: ['foreground/broken-railing'] },
});
/** Old machinery left standing in every place: a big machine at the back of a room, a pipe stump, a run of broken railing. */
const RELICS: Wild['flora'] = [{ kind: 'machine', rate: 1.4, h: [4, 4], span: 2 }, { kind: 'stump', rate: 1.4, h: [2, 2], span: 1 }, { kind: 'railing', rate: 1.4, h: [1.6, 1.6], span: 2 }];

export interface Look {
  id: string;
  /**
   * The colour the district is painted in. The art's hue and saturation are pulled toward `wash` by `washAmt`
   * (0 leaves it as painted, 1 makes it one hue); its light and dark stay. Then everything is multiplied by `tone`.
   * Pick `wash` as dark as the walls themselves (the kit's steel is around #16302e): paint darker than the wash comes
   * out more saturated than it, paint lighter comes out greyer, so a bright wash turns every shadow to pure colour.
   */
  wash: string; washAmt: number; tone: string;
  /** Shares of the wall faces in ordinary rooms: service deck, plain hull, braced shaft, oxidised panels, machine hall. */
  walls: [number, number, number, number, number];
  /** Share of the big rooms that are open lattice with the far station behind. */
  lattice: number;
  /** How likely each thing is to be set into a back wall (weights), and how many are tried for every 20 cells of room. */
  bays: Record<BayName, number>; bayRate: number;
  /** Lamp light: the strip lamps, the caged lamps, and the share of wall lamps that are caged. */
  strip: RGB; caged: RGB; cagedShare: number;
  /** Light that comes in through windows and open bays, and light under an open sky. */
  farLight: RGB; sky: RGB;
  /** The light that is everywhere, lamp or no lamp. */
  ambient: RGB;
  /** What is seen outside: the far layer, the scenes to pick from, and how the backdrop is repainted. */
  far: 'far' | 'amber'; scenes: string[]; backWash: string; backAmt: number; backTone: string;
  /** The two drifting fog layers. */
  fog: [number, number]; fogAlpha: number;
  /** What hangs in the air: colours, how many a second, how they move (px/s; `grav` pulls down, negative lifts), how long they live, and their size. */
  motes: { colors: number[]; rate: number; vx: [number, number]; vy: [number, number]; grav: number; life: number; size: number; alpha: number };
  /** Set for a place that is not the station. The kit fields above (wash, walls, bays, scenes) are then unused. */
  wild?: Wild;
  /** Mist on the floors, light falling in through the openings, fireflies, drips and spray (src/render/air.ts). */
  air?: AirLook;
  /**
   * A gate-and-wall kit for a station look (gate/ and breakable/ under `dir`, laid out as in a place's kit; see
   * PlaceKit.walls): its locked and paid gates slide into the ceiling and floor, its walled-up way cracks and breaks, and
   * `sideDoorShare` of the plain doorways between rooms get a gate that opens as anyone comes near. Leave it out to keep
   * the station's pressure gate and bulkhead.
   */
  gates?: { dir: string; sideDoorShare: number };
  /**
   * A station look's own ground: a 47-shape tileset in the 16 x 12 phase atlas (the station's own layout), drawn as it
   * is painted in place of the station's tiles, with none of the station's trims or corner pieces over it and no wash;
   * `deep` is the flat colour at the heart of its tiles. Leave it out to keep the station's ground, washed.
   */
  ground?: { file: string; deep: string };
  /**
   * A station look's own view, in place of the station's washed scenes: the far, middle and near layers (2048 x 1024,
   * repeating side to side, the far one opaque) and the layer over the play in the open. Leave it out for the station's.
   */
  view?: { far: string; mid: string; near: string; front?: string };
  /**
   * A station look's own back walls: the same pieces as the station's (render/kit.ts BACK_PIECES), painted for the place,
   * in `dir`. `have` lists the pieces that have come back; every other piece is the station's, washed in the look's
   * colours one piece at a time, so a set can arrive piece by piece. Leave it out for the station's walls, washed whole.
   */
  back?: { dir: string; have: BackPiece[] };
  /**
   * A station look's own lamps, banners, breakables, spikes, catwalks, ladder, exit door and set dressing, in place of
   * the station's washed ones. A piece it has not got stays the station's. Leave it out for the station's own.
   */
  pieces?: LookPieces;
}

/** One of a station look's own pieces (render/lookkit.ts), at 128 px a cell: its file in the look's folder (no extension),
 *  its size, and the fractions of it the game hangs it by; `light`, for a hanging lantern, is how far below its top
 *  (cells) the light is; the ladder's `rails`, `plain` and `stub` are as TRAVERSAL's. */
export interface KitPieceDef { file: string; w: number; h: number; ox: number; oy: number; light?: number; rails?: number[][]; plain?: number[]; stub?: number }
/** A station look's own fittings, platforms, breakables, door and set dressing (tools/art/cut_ward_kit.py writes them). */
/** pack: the small pieces (and the back wall's recess parts) come on one sheet, pack.png with pack.json (tools/art/pack_look.py). */
export interface LookPieces { dir: string; pack?: boolean; pieces: Record<string, KitPieceDef>; dress: Record<string, { file: string; w: number; h: number; wall: boolean }> }

/** The pieces of a set of back walls (see render/kit.ts BACK_PIECES for their files and sizes). */
export type BackPiece = 'hull' | 'green' | 'brace' | 'deep' | 'service' | 'truss' | 'open_6x4' | 'open_8x5' | 'open_11x6' | 'obs' | 'ports' | 'recess' | 'cooling' | 'shaft';

/**
 * The air of a place, each part of it optional: leave a part out and the place goes without it.
 * Alphas are how strong it is at its thickest; `share` is the chance any one floor stretch or opening gets it.
 */
export interface AirLook {
  /** Mist lying on the floors: its colour, strength, the share of floor stretches it lies on, and how high it stands (cells). */
  mist?: { color: number; alpha: number; share: number; height: number };
  /** Light falling in through windows and openings: colour, strength, the share of openings with a shaft, and specks of dust a second in each. */
  shafts?: { color: number; alpha: number; share: number; dust: number };
  /** Fireflies about the hero: how many at once, their colours, how far each one lights (cells) and how brightly. */
  flies?: { count: number; colors: number[]; light: number; intensity: number };
  /** Drops falling from the ceilings: how many a second over the view, and their colour. */
  drips?: { rate: number; color: number };
  /** Spray where the hero runs or lands in standing water: its colour, and how big (1 as painted). */
  splash?: { color: number; size?: number };
  /** Seeds and torn leaves on the wind: how many a second, their colours, and the wind (px/s, + is to the right). */
  seeds?: { rate: number; colors: number[]; wind: number };
  /** How bright the light through an opened exit door is (1 as painted; lower for a place whose air is already pale and bright). */
  door?: number;
}

export interface Biome { theme: Theme; size: 'short' | 'normal' | 'long'; name: string; line: string; look: Look }

/** The kit as it was painted: teal steel, cyan strips and amber cages. */
const DECKS: Look = {
  id: 'decks',
  wash: '#2fa89a', washAmt: 0, tone: '#ffffff',
  walls: [0.56, 0.18, 0.13, 0.13, 0], lattice: 0.18,
  bays: { obs: 0.17, ports: 0.15, port: 0.18, open: 0.16, deep: 0.16, cooling: 0.07, shaft: 0.11 }, bayRate: 1,
  strip: [0.6, 1.0, 0.9], caged: [1.0, 0.68, 0.34], cagedShare: 0.36,
  farLight: [0.4, 0.85, 0.8], sky: [0.3, 0.5, 0.52], ambient: [0.23, 0.33, 0.37],
  far: 'far', scenes: ['transfer-span', 'tank-farm'], backWash: '#2fa89a', backAmt: 0, backTone: '#ffffff',
  fog: [0x7fb4c8, 0xc8a078], fogAlpha: 1,
  motes: { colors: [0x9fb8e0, 0x9fb8e0, 0xffc890], rate: 30, vx: [-14, 14], vy: [-4, 22], grav: -70, life: 3.2, size: 0.55, alpha: 0.35 },
  gates: { dir: 'assets/places/decks/kit', sideDoorShare: 0.5 },
};

/** A station look's fields, for places that are not the station and use none of them. */
const NO_KIT = {
  wash: '#000000', washAmt: 0, tone: '#ffffff',
  walls: [1, 0, 0, 0, 0] as [number, number, number, number, number], lattice: 0,
  bays: { obs: 0, ports: 0, port: 0, open: 0, deep: 0, cooling: 0, shaft: 0 }, bayRate: 0,
  far: 'far' as const, scenes: [] as string[], backWash: '#000000', backAmt: 0, backTone: '#ffffff',
};

/** Outside, late in the day: warm stone and turf, broken walls, trees against a low sun, seed-fluff on the wind. */
const HEATH: Look = {
  ...NO_KIT, id: 'heath',
  strip: [1.0, 0.66, 0.32], caged: [1.0, 0.5, 0.22], cagedShare: 0.4,
  farLight: [1.0, 0.72, 0.46], sky: [0.5, 0.47, 0.52], ambient: [0.5, 0.46, 0.5],
  fog: [0xe0a070, 0xa080a0], fogAlpha: 0.95,
  motes: { colors: [0xfff0c8, 0xffe0a0, 0xffffff], rate: 45, vx: [30, 90], vy: [-14, 12], grav: -4, life: 4, size: 0.5, alpha: 0.55 },
  air: {
    shafts: { color: 0xffb47a, alpha: 0.62, share: 0.45, dust: 9 },
    seeds: { rate: 15.75, colors: [0xd8d0a0, 0xc8a868, 0xe8dcb8, 0xa8b060], wind: 70 },
  },
  wild: {
    rock: ['#4a4038', '#5a4e44', '#6c5e50', '#80705e', '#958470'], warm: ['#6e5a48', '#7a6a50'], ground: 'boulder',
    back: ['#2e2a34', '#383340', '#423c4a', '#4a4452'], backing: 'blocks',
    open: 0.78, breaches: 0.9, deep: '#0b0c12', terrain: 'assets/places/heath/terrain.png',
    tufts: tufts('heath'), tuftRate: 0.42,
    plates: [
      { file: plate('heath', 'raised-deck-face'), size: [595, 219], at: 'top', rate: 0.12 },
      { file: plate('heath', 'tower-shoulder'), size: [224, 400], at: 'side', open: 'right', rate: 0.2 },
      { file: plate('heath', 'stepped-panel'), size: [204, 62], at: 'top', inset: 0.3, rate: 0.1 },
      { file: plate('heath', 'inset-indicator'), size: [105, 29], at: 'under', rate: 0.07 },
    ],
    growth: ['#28402a', '#36582f', '#4a7034', '#66883c', '#869c4a'], cover: 0.86, blades: 14, creep: 0.34, flowers: ['#f2c14e', '#e8e2d0', '#d86a5a'],
    hang: 'roots', hangRate: 0.26,
    wood: ['#573f33', '#6f503c', '#8a6348', '#a57854', '#45322a'], deck: 'plank', ladder: 'wood',
    stain: ['70,110,70', '150,104,70'], rim: '255,224,190', wet: 0, relic: '#3c2e24',
    flora: [{ kind: 'tree', rate: 5, h: [4.5, 9], sky: true }, { kind: 'bush', rate: 7, h: [1, 1.7] }, ...RELICS],
    kit: placeKit('heath', 'weather-relay', ['wall-torch-arm', 'wall-torch-cup', 'hanging-iron-lamp', 'floor-campfire'], { tree: three('broadleaf-tree'), bush: three('bush') }),
  },
};

/** Underground: cold slate in tight caves, teeth of stone overhead, and the only light is what grows there. */
const HOLLOW: Look = {
  ...NO_KIT, id: 'hollow',
  strip: [0.45, 0.95, 1.0], caged: [0.76, 0.52, 1.0], cagedShare: 0.4,
  farLight: [0.4, 0.8, 0.95], sky: [0.22, 0.42, 0.52], ambient: [0.36, 0.4, 0.52],
  fog: [0x5080b0, 0x8060c0], fogAlpha: 0.7,
  motes: { colors: [0x9fe8ff, 0xc8b0ff, 0xffffff], rate: 20, vx: [-8, 8], vy: [-10, 6], grav: -5, life: 4.5, size: 0.5, alpha: 0.5 },
  air: {
    mist: { color: 0x6a86b4, alpha: 0.22, share: 0.36, height: 1.6 },
    shafts: { color: 0x8fd8ff, alpha: 0.7, share: 0.4, dust: 3 },
    drips: { rate: 7.5, color: 0xa8dcff },
    splash: { color: 0xa8d0f0, size: 1.4 },
  },
  wild: {
    rock: ['#2c3140', '#383f50', '#465064', '#566178', '#6a7690'], warm: ['#4a4458', '#3c4a52'], ground: 'boulder',
    back: ['#161a24', '#1c2130', '#232a3a', '#2a3244'], backing: 'rock',
    open: 0.16, breaches: 0.35, deep: '#04060f', terrain: 'assets/places/hollow/terrain.png',
    tufts: tufts('hollow'), tuftRate: 0.42,
    plates: [
      { file: plate('hollow', 'asymmetric-ceiling-armour'), size: [1920, 517], at: 'under', rate: 0.5 },
      { file: plate('hollow', 'lower-step-plate'), size: [689, 271], at: 'top', inset: -0.66, rate: 0.12 },
      { file: plate('hollow', 'stepped-panel'), size: [248, 97], at: 'under', rate: 0.1 },
      { file: plate('hollow', 'inset-indicator'), size: [106, 27], at: 'under', rate: 0.07 },
    ],
    growth: ['#1c3c40', '#25544f', '#327064', '#4a8c78', '#6aa890'], cover: 0.3, blades: 0, creep: 0.16, flowers: [],
    hang: 'teeth', hangRate: 0.5,
    wood: ['#3a3230', '#4a403a', '#5c5046', '#70604f', '#2c2624'], deck: 'slab', ladder: 'wood',
    stain: ['50,90,110', '90,70,110'], rim: '190,214,240', wet: 0.1, relic: '#262c3c',
    flora: [
      { kind: 'crystal', rate: 3.2, h: [0.9, 2], glow: [0.45, 0.95, 1.0] }, { kind: 'shroom', rate: 3, h: [1.2, 3.2], glow: [0.76, 0.52, 1.0] },
      { kind: 'column', rate: 6, h: [1.4, 3.6] }, ...RELICS,
    ],
    kit: placeKit('hollow', 'extraction-skid', ['wall-cyan-crystals', 'wall-violet-crystals', 'hanging-violet-crystal', 'floor-cyan-mushrooms'],
      { column: three('stalagmite'), crystal: three('crystal-cluster'), shroom: three('glowing-mushroom') }),
  },
};

/** A marsh at night: black mud under moss, dead trees on stilted roots, hanging weed, mist, and lights that wander. */
const FEN: Look = {
  ...NO_KIT, id: 'fen',
  strip: [0.8, 0.96, 0.6], caged: [1.0, 0.7, 0.32], cagedShare: 0.6,
  farLight: [0.55, 0.8, 0.7], sky: [0.3, 0.42, 0.4], ambient: [0.38, 0.44, 0.44],
  fog: [0x70a090, 0xa0b090], fogAlpha: 1.5,
  motes: { colors: [0xd8ff60, 0xa8ff80, 0xffe880], rate: 14, vx: [-16, 16], vy: [-14, 14], grav: 0, life: 5, size: 0.75, alpha: 0.9 },
  air: {
    mist: { color: 0x8eac98, alpha: 0.34, share: 0.85, height: 2.1 },
    shafts: { color: 0xc8f0c8, alpha: 0.68, share: 0.35, dust: 3 },
    flies: { count: 14, colors: [0xd8ff60, 0xb8ff70, 0xffe880], light: 2.6, intensity: 0.9 },
    drips: { rate: 2.3, color: 0xb0d8b8 },
    door: 0.55,
    splash: { color: 0xb8d8c0, size: 1.4 },
  },
  wild: {
    rock: ['#2b2a20', '#383626', '#46432c', '#575235', '#6a6440'], warm: ['#4a3a28', '#3a4028'], ground: 'earth',
    back: ['#141a14', '#1a2218', '#20291c', '#283222'], backing: 'tangle',
    open: 0.58, breaches: 0.8, deep: '#050b0d', terrain: 'assets/places/fen/terrain.png',
    tufts: tufts('fen'), tuftRate: 0.5,
    plates: [
      { file: plate('fen', 'pier-recess-panel'), size: [174, 542], at: 'side', rate: 0.3 },
      { file: plate('fen', 'bank-corner-armour'), size: [346, 224], at: 'top', open: 'left', rate: 0.5 },
      { file: plate('fen', 'stepped-panel'), size: [104, 172], at: 'under', rate: 0.07 },
      { file: plate('fen', 'inset-indicator'), size: [97, 45], at: 'under', rate: 0.07 },
    ],
    growth: ['#1e3018', '#2a4220', '#3a5626', '#4c682c', '#627a36'], cover: 0.8, blades: 17, creep: 0.6, flowers: ['#e8e0a0'],
    hang: 'vines', hangRate: 0.55,
    wood: ['#3a3026', '#4a3c2c', '#5e4c36', '#746042', '#2a221a'], deck: 'log', ladder: 'rope',
    stain: ['60,96,40', '90,70,40'], rim: '196,226,206', wet: 0.75, relic: '#2a3024',
    flora: [{ kind: 'mangrove', rate: 4.5, h: [4.5, 8.5] }, { kind: 'reeds', rate: 9, h: [1.3, 2.4] }, { kind: 'shroom', rate: 1.2, h: [0.8, 1.5], glow: [0.75, 1.0, 0.45] }, ...RELICS],
    kit: placeKit('fen', 'sunken-pump', ['wall-green-jar', 'wall-amber-jar', 'hanging-amber-jar', 'floor-green-jar'],
      { mangrove: three('dead-mangrove'), reeds: three('reed-bed'), shroom: three('glowing-mushroom') }),
  },
};

/** The boss's pit: everything burnt to ash-grey, lit only by its fires, with ash coming down. */
const ASH: Look = {
  id: 'ash',
  wash: '#2e2824', washAmt: 0.94, tone: '#f0e8e2',
  walls: [0, 0, 0.3, 0, 0.7], lattice: 0,
  bays: { obs: 0, ports: 0, port: 0, open: 0, deep: 0.6, cooling: 0.2, shaft: 0.2 }, bayRate: 0.8,
  strip: [1.0, 0.55, 0.22], caged: [1.0, 0.34, 0.14], cagedShare: 0.6,
  farLight: [0.95, 0.5, 0.25], sky: [0.5, 0.36, 0.22], ambient: [0.45, 0.43, 0.43],
  far: 'amber', scenes: ['tank-farm', 'pipe-mains'], backWash: '#3a2a20', backAmt: 0.7, backTone: '#d8c8bc',
  fog: [0xa07050, 0xd08050], fogAlpha: 1.2,
  motes: { colors: [0x9a8f88, 0xc8beb6, 0xff8a40], rate: 44, vx: [-16, 16], vy: [20, 70], grav: 50, life: 3, size: 0.75, alpha: 0.6 },
};

/**
 * The shrine ward: the station's steel gone dark and warm under a red city sky, with red neon strips, paper lanterns,
 * steam lying on the floors and embers in the air. From the creative lead's concept (docs/prompt-book/ref/
 * area-red-shrine-concept.jpg); painted with the station's kit, washed, until it has a kit of its own.
 */
const WARD: Look = {
  id: 'ward',
  wash: '#3c2c2c', washAmt: 0.62, tone: '#fff0e8',
  walls: [0.4, 0.14, 0.16, 0.1, 0.2], lattice: 0.32,
  bays: { obs: 0.2, ports: 0.12, port: 0.14, open: 0.26, deep: 0.1, cooling: 0.06, shaft: 0.12 }, bayRate: 1.1,
  strip: [1.0, 0.34, 0.28], caged: [1.0, 0.84, 0.56], cagedShare: 0.55,
  farLight: [0.82, 0.68, 0.6], sky: [0.2, 0.17, 0.17], ambient: [0.56, 0.44, 0.44],
  far: 'far', scenes: ['transfer-span', 'tank-farm', 'pipe-mains'], backWash: '#b8503e', backAmt: 0.7, backTone: '#ffe2d4',
  fog: [0xe07a5c, 0xe8c4a0], fogAlpha: 0.55,
  motes: { colors: [0xff8a5a, 0xffc890, 0xd8b0a4], rate: 34, vx: [-12, 12], vy: [-30, 6], grav: -24, life: 3.6, size: 0.55, alpha: 0.6 },
  air: {
    mist: { color: 0xe8c6a8, alpha: 0.24, share: 0.5, height: 1.8 },
    shafts: { color: 0xff8466, alpha: 0.22, share: 0.4, dust: 5 },
  },
  gates: { dir: 'assets/places/decks/kit', sideDoorShare: 0.5 },
  ground: { file: 'assets/places/ward/terrain.png', deep: '#08101e' },
  back: { dir: 'assets/places/ward/back', have: ['hull', 'green', 'brace', 'deep', 'service', 'truss', 'open_6x4', 'open_8x5', 'open_11x6', 'obs', 'ports', 'recess', 'cooling', 'shaft'] },
  // the creative lead's returned kit (tools/art/cut_ward_kit.py): the view, the fittings, the gate and the dressing
  view: { far: 'assets/places/ward/view/far.webp', mid: 'assets/places/ward/view/mid.webp', near: 'assets/places/ward/view/near.webp', front: 'assets/places/ward/view/front.webp' },
  pieces: { dir: 'assets/places/ward', pack: true, ...(wardKit as Omit<LookPieces, 'dir' | 'pack'>) },
};

/** The Vermilion Ward's gate hall (src/data/rooms-ward.json): on false its levels end in the ordinary exit rooms. */
export const WARD_HALL = {
  on: true, id: 'ward-gate-hall',
  /**
   * The hall's backdrop, painted as one picture (card GH1 of the ward's book), 2048 x 1152 at 64 px a cell, laid over
   * the back of the room: null until it is painted. With it, the props and lamps the level would set in the hall are
   * left out and `lights` (cells from the room's top-left: x, y, radius, colour) light the painted lanterns instead.
   */
  art: 'assets/places/ward/gate-hall.webp' as string | null,
  lights: [[4.5, 5, 6, [1.0, 0.84, 0.56]], [25.5, 5, 6, [1.0, 0.84, 0.56]], [16, 3, 7, [1.0, 0.3, 0.26]], [15.5, 11, 6, [1.0, 0.36, 0.3]]] as [number, number, number, [number, number, number]][],
};

/** One generator style and one look per depth. After the last the run loops, with harder foes. */
export const BIOMES: Biome[] = [
  { theme: 'keep', size: 'short', name: 'The Transfer Decks', line: 'Bays, shafts and sealed doors', look: DECKS },
  { theme: 'ramparts', size: 'short', name: 'The Windward Heath', line: 'Open ground and broken walls under a low sun', look: HEATH },
  { theme: 'warren', size: 'short', name: 'The Glimmer Hollows', line: 'Tight caves, cold stone, and things that glow', look: HOLLOW },
  { theme: 'galleries', size: 'normal', name: 'The Drowned Fen', line: 'Mud, mist and hanging moss, and no end to it', look: FEN },
  { theme: 'keep', size: 'normal', name: 'The Vermilion Ward', line: 'Catwalks under a red sky, lanterns, steam, and a sealed gate', look: WARD },
];
export const biomeOf = (depth: number) => BIOMES[depth % BIOMES.length];
export const BOSS_LOOK = ASH;
