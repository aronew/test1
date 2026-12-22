// Global constants. World space is pixels; gameplay logic is in cells (1 cell = CELL px).

export const CELL = 48;
/** Vertical size of the camera view, in cells (it was 15.5 until the camera came in closer). */
export const VIEW_CELLS_H = 13.5;
/**
 * A soft light that rides on every fighter (the hero and each foe), so they read in the dark corners of a room: the
 * room's light map multiplies them like the walls, and this lifts them out of it without lighting the whole room.
 * Radius in world px, centred `up` px above the feet; intensity on the light map's scale (the hero's wide carried
 * light is 0.46). Set `on` false to go back to how it was.
 */
export const FIGHTER_LIGHT = { on: true, color: 0xffeede, hero: { r: 150, i: 0.5, up: 40 }, foe: { r: 160, i: 0.6 } };
/** Fixed logic step (seconds). */
export const STEP = 1 / 60;
/** The internal render height is capped so post-processing stays cheap on 4K screens. */
/**
 * Each run's map. freshEachOpen: opening the game starts a run on a new random seed, as a new run after a death does
 * (false: the first run is always `fixedSeed`, the same level every time the game is opened). `?seed=N` in the
 * address always plays seed N; the pause screen shows the seed of the run being played.
 */
export const RUNS = { freshEachOpen: true, fixedSeed: 20261217 };

export const MAX_RENDER_HEIGHT = 1440;
/** And its width: a canvas smaller than the window is stretched by the browser, which blurs the whole picture
 *  (both were 1080 and 1920 before, which softened it on 1440p screens). */
export const MAX_RENDER_WIDTH = 2560;

/** Collision codes, as in the room template format. */
export const enum T {
  Air = 0,
  Wall = 1,
  OneWay = 2,
  Ladder = 3,
  Invisible = 4,
  RollGap = 5,
  /** A shut gate or a walled-up doorway: blocks like a wall, drawn as its own sprite, can be opened. */
  Gate = 6,
}

export const DEPTH = {
  sky: 0,
  parallax: 2,
  backWall: 10,
  backProps: 12,
  ladders: 14,
  interact: 16,
  corpses: 18,
  enemies: 20,
  hero: 22,
  projectiles: 24,
  frontWall: 26,
  frontProps: 28,
  particles: 30,
  foreground: 34,
  lightmap: 40,
  glow: 42,
  emissive: 44,
  fog: 46,
  numbers: 48,
};

/** The station palette: oxidised green and deep teal under cyan service light, with amber lamps for warmth. */
export const PAL = {
  ambient: [0.23, 0.33, 0.37] as [number, number, number],
  torch: [1.0, 0.55, 0.2] as [number, number, number],
  hero: [0.75, 0.82, 1.0] as [number, number, number],
  rock: ['#55565f', '#656670', '#767782', '#898992', '#a09fa5', '#515259', '#70737b', '#91949c'],
  rockWarm: ['#766d65', '#908073', '#635d5d'],
  moss: ['#3f644e', '#52835e', '#6fa567', '#96c873', '#39564c'],
  back: ['#2c2d35', '#363842', '#404350', '#484c5a', '#33353e', '#434650'],
  wood: ['#573f33', '#6f503c', '#8a6348', '#a57854', '#45322a'],
  blood: ['#7a0c12', '#93101a', '#a8141c', '#5c070d', '#c01a22'],
  sky: ['#04080b', '#07131a', '#0b2227', '#113538', '#1b4f4b'],
};

/** What the off-hand can hold. Three of them shoot; the shield guards. */
export type RangedKind = 'bow' | 'gun' | 'cast' | 'shield';

/** Loadout rules, kept in one place so each can be changed or put back on its own. */
export const LOADOUT = {
  /** Off-hand the hero wakes with; null is the sword alone. */
  start: null as RangedKind | null,
  /** Offered side by side at the first level's entrance; taking one takes the others away. Empty for no offer. */
  firstChoice: ['bow', 'shield'] as RangedKind[],
  /** One of these skills waits at the first level's entrance, beside the choice. Empty for none. */
  firstSkill: ['charge', 'sentry'],
  /** Found in the level, never at the entrance. */
  finds: ['gun', 'cast'] as RangedKind[],
  /** Chance that a plain chest holds one of the finds. Chests in secret rooms and paid strongboxes always do. */
  chestFindChance: 0.25,
  /** Embers the shrine asks for one of the finds on the first level; it rises with depth. */
  findPrice: 90,
  /** The most flasks the shrine will deepen the hero's stock to. */
  shopFlaskMax: 6,
  /** A plain chest that holds no gun or sigil holds a blade, bow, shield or slam brand this often. */
  chestGearChance: 0.65,
  /** Share of those that are a slam brand. */
  brandChance: 0.22,
  /** Of the rest, the share that is a grenade or a deployable for the Q and E slots. */
  skillChance: 0.4,
  /** An elite foe drops a piece of gear this often. */
  eliteGearChance: 0.6,
  /** Each of two rolls that lifts a found piece one tier succeeds this often, plus this much per level down. */
  tierChance: 0.18,
  tierPerDepth: 0.14,
  /** Seconds after the shield comes up in which a blow is turned aside outright. */
  parryWindow: 0.2,
  /** Share of a blocked blow's damage that still gets through the shield. */
  blockChip: 0.2,
};

/**
 * Step 3: the three stats (Ire, Guile, Grit) and the Marks that raise them. Change a number here and the rule changes
 * with it; setting dmgPerPoint and foeHpPerDepth to 1 and the three per-level counts to 0 takes the system out.
 */
export const MARKS = {
  /** Damage of gear that follows a stat is multiplied by this for every point in it. */
  dmgPerPoint: 1.13,
  /** Life the first point in each stat gives. Each further point in the same stat gives hpFalloff times the last, never under hpMin. */
  hp: { ire: 22, guile: 14, grit: 34 },
  hpFalloff: 0.85,
  hpMin: 4,
  /** Per level: Marks that offer all three stats, Marks that offer two of them, and loose slivers. */
  perLevel: 1,
  splitPerLevel: 2,
  sliversPerLevel: 2,
  /** The number shown for a stat with no points in it: the HUD, the cards and the messages count from here (1: a
   *  fresh hero reads 1 / 1 / 1). Only what is shown; the damage and life above count points from 0. */
  shownFrom: 1,
  /** This many slivers knit into a Mark. An elite foe and a cursed chest give slivers too. */
  sliversPerMark: 4,
  eliteSlivers: 1,
  cursedSlivers: 2,
  /** Foes' life is multiplied by this for every level down, to keep pace with a hero who gathers Marks. */
  foeHpPerDepth: 1.3,
};

/**
 * Step 4: the rest stop between levels, its two earned doors, the smith, the knacks, and the paid door in each level.
 * `enabled: false` sends the hero straight from one level to the next, as before; the paid door is a part of the level
 * script (`paid` in tools/levelkit/scripts/themes.js).
 */
export const REST = {
  enabled: true,
  /** The paid door in a level: embers on the first level, and this many more per level down. The strongbox behind it is free. */
  paidDoor: 60,
  paidDoorPerDepth: 25,
  /** The swift door opens if the level before was finished within this many seconds for each of its rooms. */
  speedPerRoom: 6,
  /** The unscathed door opens if the level before saw this many kills in a row without a wound, plus this many per level down. */
  streak: 10,
  streakPerDepth: 2,
  /** What the smith asks to lift a piece to `+` and to `++`, and how much more per level down. */
  smith: [60, 120],
  smithPerDepth: [25, 40],
  /** Knacks the tutor lays out; one may be learned at each stop. */
  knackOffers: 3,
  /** Knacks a hero can hold at once; past that, a new one takes the place of an old one. 0 for no limit. */
  knackCap: 4,
  /** Embers in each of the two vaults, least and most. */
  vaultEmbers: [40, 55],
};

/**
 * The boss. After every `every` levels the way down goes through a boss level: a way in, one arena whose doors shut
 * for the fight, and the way on. `enabled: false` leaves the run as it was, level after level.
 */
export const BOSS = {
  enabled: true,
  /** A boss stands behind every this-many-th level: 3 puts it at the fourth door. */
  every: 3,
  name: 'The Clinker',
  place: 'The Ash Pit',
  line: 'What the fires left behind',
  /** Life at the first meeting; like every foe's it grows with `MARKS.foeHpPerDepth` per level down. */
  hp: 5400,
  /** Below this share of its life it burns hotter: faster, more cinders, a second wave. */
  phaseAt: 0.5,
  /** What each blow does before the level's tier is counted in. */
  dmg: { rake: 17, pound: 21, wave: 13, charge: 22, glob: 11, pool: 4 },
  /** The swift door after the fight opens for a kill inside this many seconds. */
  par: 100,
  /** What it leaves: embers (least, most), kindling, and a piece of gear this many tiers up. */
  embers: [110, 150],
  kindling: 6,
  gearTier: 2,
};

/**
 * Step 5: what lasts from one run to the next. Foes drop kindling; kindling carried is lost with the hero, and what
 * reaches the Stoker at a rest stop is kept for good and buys unlocks there. `enabled: false` takes all of it out:
 * nothing is locked, nothing drops, the Stoker stays away.
 */
export const META = {
  enabled: true,
  /** A foe drops one kindling this often; an elite always drops `eliteDrop`; each vault chest and cursed chest holds `chestDrop`. */
  dropChance: 0.15,
  eliteDrop: 3,
  chestDrop: 2,
  /** Gear that is not found until it has been unlocked (ids in the gear table), and what one costs. */
  lockedGear: ['slag', 'pike', 'shiv', 'mirebow', 'twin', 'slaglock', 'pyre', 'blight', 'thorn', 'slam_poison'],
  gearPrice: 5,
  /** Knacks the Old Hand does not teach until they have been unlocked, and what one costs. */
  lockedKnacks: ['wildfire', 'riposte', 'grudge', 'second', 'tailwind'],
  knackPrice: 6,
  /** One more flask at the start of every run, twice over. */
  flaskPrice: [6, 12],
  /** Embers kept through a death, in three sizes. */
  purse: [60, 120, 200],
  pursePrice: [5, 9, 14],
  /** A fourth knack laid out by the Old Hand. */
  lessonPrice: 10,
};
