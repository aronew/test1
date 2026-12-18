// The districts of the station, one per depth: what each is built like, and what each looks like.
//
// A district is a layout (one of the level generator's styles) and a look. The look repaints the same art kit in the
// district's own colours, chooses which wall faces, windows and recesses it is built from, the colour of its lamps,
// what is seen through its windows, and what hangs in its air. Everything that tells one district from another is in
// this file; set a look's `washAmt` to 0 and its walls stay as the kit painted them.

export type Theme = 'keep' | 'warren' | 'galleries' | 'ramparts' | 'rest' | 'arena';
export type RGB = [number, number, number];
/** Things set into a back wall. Windows: `obs`, `ports`, `port`. `open`: a section left open to the far station. */
export type BayName = 'obs' | 'ports' | 'port' | 'open' | 'deep' | 'cooling' | 'shaft';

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
};

/** Outside, on the hull, at night: cold blue steel under white lamps, mostly open to the well, with grit on the wind. */
const GANTRIES: Look = {
  id: 'gantries',
  wash: '#222e48', washAmt: 0.88, tone: '#ffffff',
  walls: [0.1, 0.5, 0.4, 0, 0], lattice: 0.62,
  bays: { obs: 0.24, ports: 0.06, port: 0.08, open: 0.5, deep: 0.04, cooling: 0, shaft: 0.08 }, bayRate: 1.1,
  strip: [0.78, 0.9, 1.0], caged: [1.0, 0.9, 0.74], cagedShare: 0.3,
  farLight: [0.5, 0.62, 0.95], sky: [0.36, 0.44, 0.66], ambient: [0.3, 0.34, 0.42],
  far: 'far', scenes: ['crane-well', 'transfer-span'], backWash: '#1c2a50', backAmt: 0.82, backTone: '#e8ecff',
  fog: [0x8098c8, 0xb0c0e0], fogAlpha: 0.6,
  motes: { colors: [0xdfe8ff, 0xbcd0ff, 0xffffff], rate: 60, vx: [120, 260], vy: [10, 60], grav: 20, life: 1.6, size: 0.5, alpha: 0.5 },
};

/** Under everything: rust and scale, sodium lamps, no window anywhere, heat coming up through the floor. */
const UNDERWORKS: Look = {
  id: 'underworks',
  wash: '#4c2614', washAmt: 0.9, tone: '#ffffff',
  walls: [0.3, 0.08, 0.36, 0, 0.26], lattice: 0,
  bays: { obs: 0, ports: 0, port: 0.05, open: 0, deep: 0.45, cooling: 0.28, shaft: 0.22 }, bayRate: 1.25,
  strip: [1.0, 0.74, 0.42], caged: [1.0, 0.44, 0.2], cagedShare: 0.45,
  farLight: [1.0, 0.56, 0.28], sky: [0.5, 0.3, 0.18], ambient: [0.66, 0.48, 0.39],
  far: 'amber', scenes: ['pipe-mains', 'tank-farm'], backWash: '#4c2614', backAmt: 0.45, backTone: '#f4dcc8',
  fog: [0xc07848, 0xe89858], fogAlpha: 0.9,
  motes: { colors: [0xff8a30, 0xffb060, 0xff5a20], rate: 46, vx: [-18, 18], vy: [-90, -30], grav: -90, life: 2.2, size: 0.7, alpha: 0.7 },
};

/** The long halls: violet dusk, rows of ports, magenta strip light, slow motes that never settle. */
const CONDUITS: Look = {
  id: 'conduits',
  wash: '#30224c', washAmt: 0.88, tone: '#ffffff',
  walls: [0.62, 0.24, 0, 0.14, 0], lattice: 0.08,
  bays: { obs: 0.1, ports: 0.42, port: 0.3, open: 0.04, deep: 0.1, cooling: 0, shaft: 0.04 }, bayRate: 1.3,
  strip: [1.0, 0.5, 0.86], caged: [1.0, 0.86, 0.62], cagedShare: 0.26,
  farLight: [0.7, 0.52, 0.95], sky: [0.44, 0.36, 0.64], ambient: [0.42, 0.36, 0.52],
  far: 'far', scenes: ['cable-line'], backWash: '#34204e', backAmt: 0.82, backTone: '#f0e4ff',
  fog: [0x9070c0, 0xc878b0], fogAlpha: 0.75,
  motes: { colors: [0xd8a0ff, 0xff90e0, 0xb8b0ff], rate: 34, vx: [-10, 10], vy: [-12, 8], grav: -8, life: 4.2, size: 0.65, alpha: 0.5 },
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

/** One generator style and one look per depth. After the last the run loops, with harder foes. */
export const BIOMES: Biome[] = [
  { theme: 'keep', size: 'short', name: 'The Transfer Decks', line: 'Bays, shafts and sealed doors', look: DECKS },
  { theme: 'ramparts', size: 'short', name: 'The Outer Gantries', line: 'Open steel over the transfer well', look: GANTRIES },
  { theme: 'warren', size: 'short', name: 'The Underworks', line: 'Tight cells and low hatches, and the heat', look: UNDERWORKS },
  { theme: 'galleries', size: 'normal', name: 'The Long Conduits', line: 'Halls that do not end, under violet light', look: CONDUITS },
];
export const biomeOf = (depth: number) => BIOMES[depth % BIOMES.length];
export const BOSS_LOOK = ASH;
