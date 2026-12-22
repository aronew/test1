// Everything in a room that is not a mob: torches and clutter, things to break, ember shards to collect,
// and the fixtures the hero can use (weapon pedestals, chests, the fountain, waystones, the way down).

import * as Phaser from 'phaser';
import { BOSS, CELL, DEPTH, LOADOUT, MARKS, META, REST } from '../config';
import { Rng, TAU, clamp01, hash2, lerp, pick, rnd, rndInt } from '../core/util';
import { STAT, STATS, Stat, statShown } from './stats';
import { GEAR, TIER_MULT, gearName, lootIds } from './gear';
import { KNACKS } from './perks';
import { ARRIVAL } from './arrival';
import { WAYPAD, Waypad } from './waypad';
import type { Look } from '../level/districts';
import { bakeLookPieces, dressKey, ownPiece } from '../render/lookkit';
import { save } from './save';
import { boon, forSale, gearOpen, knackOpen } from './unlocks';
import { Card, clock } from '../ui/hud';
import { ANCHOR, DRESS, GATE_SIZES, HATCH_OPEN, HOUSING, U, WALL_DEBRIS, basinBox, doorway, placeKey, washedTexture } from '../render/kit';
import { DOOR_FRAMES, gateSprites, wildSprites } from '../render/wildart';
import type { Gate } from '../level/Level';
import markArt from '../data/mark-art.json';
import npcArt from '../data/npc-art.json';
import shopArt from '../data/workshop-art.json';
import npcPoses from '../data/npc-poses.json';
import type { RGB } from '../level/districts';
import type { World } from './world';

type ThingKind = 'pedestal' | 'chest' | 'fountain' | 'tele' | 'door' | 'loot' | 'shop' | 'gate' | 'mark' | 'sliver' | 'smith' | 'tutor' | 'stoker' | 'kindle';
interface Thing {
  kind: ThingKind;
  x: number; y: number; // centre, floor line (cells)
  used: boolean;
  imgs: Phaser.GameObjects.Image[];
  /** A Mark's name over it, and the stats it offers. */
  tags?: Phaser.GameObjects.Text[];
  /** The piece of gear lying here (an id in GEAR) and its tier. */
  weapon: string | null;
  tier: number;
  icon: Phaser.GameObjects.Image | null;
  halo: Phaser.GameObjects.Image | null;
  t: number;
  /** Embers it costs to use. */
  price: number;
  /** What a chest holds ('key', 'paid', 'cursed', a rest stop's 'speed' and 'streak'), what a shrine sells ('flask', 'vigor', 'edge'), or 'sealed' for the better exit. */
  item: string;
  gate: Gate | null;
  /** A place's own sliding door: the textures it steps through, how far open it is (0 to 1), and whether it is opening. */
  door?: { key: string; k: number; want: boolean; color: number; glow: number };
  /** A gate in a place's own art (see Slide). */
  slide?: Slide;
  /** The stats a Mark offers. */
  offer: Stat[];
  /** A keeper's play: what he is doing, the beat of it he is on, how long it has left, and when he last greeted. */
  act?: Act;
}
type Beat = [pose: string, secs: number, cue?: 'blow'];
interface Act { mode: 'work' | 'greet' | 'idle' | 'talk' | 'deal'; seq: Beat[]; i: number; left: number; greeted: number; pop: number; f0: boolean }
/**
 * A gate in a place's own art: two blades that meet across the doorway and slide apart into the ceiling and the floor,
 * cut off where they go into the stone. `k` is how far open it is (0 shut, 1 open) and `want` where it is going. An
 * `auto` gate stands in a plain doorway, opens as anyone comes near and never blocks the way.
 */
interface Slide { imgs: Phaser.GameObjects.Image[]; up: Phaser.GameObjects.Image; lo: Phaser.GameObjects.Image; x: number; y0: number; h: number; th: number; tw: number; k: number; want: number; auto: boolean; seen: boolean }
/** The kit's art comes in a few heights; a doorway of another height takes the nearest, stretched to fit. */
const gateSize = (h: number) => GATE_SIZES.reduce((a, b) => (Math.abs(b - h) < Math.abs(a - h) ? b : a));
/** An automatic gate opens for the hero this near (cells), or for an awake mob this near, and shuts again past the second. */
const SIDE_OPEN = [3.2, 2.6], SIDE_SHUT = [4.2, 3.4];

interface Offer { item: string; name: string; blurb: string; price: number; tint: number }
interface Shard { img: Phaser.GameObjects.Image; x: number; y: number; vx: number; vy: number; t: number; rest: boolean }
/** A lamp's glow: an additive halo that hums, and for the bigger lamps a little moving light of its own. */
interface Flame { halo: Phaser.GameObjects.Image; x: number; y: number; s: number; ph: number; big: boolean; tint: number; amber: boolean }
interface Breakable { img: Phaser.GameObjects.Image; x: number; y: number; w: number; h: number; kind: string }
interface Deco { img: Phaser.GameObjects.Image; x: number; y: number }

/** The prop sprites hold U art pixels per cell. */
const PS = CELL / U;
/**
 * A look's own set dressing (Look.pieces.dress) along the floors of its rooms: on average one piece to `every` cells of
 * floor, kept `clear` cells from doors, chests and the like, never in the gate hall (it has its painting). `wallUp` is
 * how high (cells, to its middle) a piece set into the wall hangs. on: false leaves the rooms undressed.
 */
export const LOOK_DRESS = { on: true, every: 10, clear: 2.5, wallUp: 3.2, weights: { machine: 3, pipes: 3, crates: 3, cabinet: 2, railing: 2, stairs: 1, vent: 2, steam: 2, fan: 2 } as Record<string, number> };
/** What flies off each thing that breaks: chips, dust. */
const BREAK_TINT: Record<string, [number, number]> = { crate: [0x66704e, 0x7d8468], barrel: [0x4a7f7c, 0x5f8280], urn: [0xc9a45a, 0xb89a60] };
/** The same outside the station, where they are timber and clay. */
const WILD_BREAK_TINT: Record<string, [number, number]> = { crate: [0x8a6348, 0xa57854], barrel: [0x6f503c, 0xa57854], urn: [0x8a6046, 0xb08060] };
/** A tint halfway to white, so a coloured piece still reads as the thing it is. */
const lerpTint = (c: number) => ((((c >> 16) & 255) + 255) >> 1) << 16 | ((((c >> 8) & 255) + 255) >> 1) << 8 | (((c & 255) + 255) >> 1);
/** Pickup picture by the kind of weapon a piece handles like. */
/** The light in each door's lock: a key's, a paid door's, and the two a rest stop keeps for the swift and the unscathed. */
const GATE_TINT: Record<string, number> = { lock: 0xffc060, paid: 0xffa030, speed: 0x8fffe0, streak: 0xff7a6a, flawless: 0xfff2c8, arena: 0xff7030 };
/** The colour of kindling, and of the fire the Stoker carries. */
const KINDLE = 0xa8d0ff;
/**
 * Waystones (teleporters). Each sleeps until the hero comes this near (cells across, cells up or down); only woken
 * ones can be travelled to, and using one opens the map to choose which. `sleepTint`/`sleepAlpha`: the slot light of a
 * sleeping one. (Before: every waystone worked from the start, and using one went to the next in the level's list.)
 */
/** A Mark names itself from a distance: its name fades in from `showAt` cells away and is clear by `fullAt`, and it
 *  can be taken from `reach` (the other fixtures: 1.7). */
export const MARK_TAG = { showAt: 8, fullAt: 4.5, reach: 2.6, split: 0.88 };

/** Loads the Mark's cradle and crystal (SOL art, cut by tools/art/cut_mark_cradle.py). */
export function preloadMarkArt(scene: Phaser.Scene) {
  scene.load.image('mark_machine', `assets/props/mark/${markArt.machine.file}`);
  scene.load.image('mark_crystal', `assets/props/mark/${markArt.crystal.file}`);
}

export const WAYSTONE = { wakeX: 3, wakeY: 2.5, sleepTint: 0x5a6478, sleepAlpha: 0.14, wakeTint: 0x7fb0ff };
/** The rest stop's figures are painted larger than they stand. */
const NPC_SCALE = 0.56;
/**
 * The keepers drawn in SOL (cut by tools/art/cut_npc_pick.py) stand in for the code drawings; drawn false brings the
 * code drawings back. anvil: where the Temperer's anvil stands from his middle (world px, toward where he faces).
 * unlit: drawn over the light map, as the Mark's holder is, so the room's warm lamps keep their true colours (the code
 * drawings were dark and needed the light); tint sits them into the room (the Old Hand, all in black, untinted so he
 * stands off the dark walls), and their own glow still falls over them.
 */
export const NPC_ART = { drawn: true, anvil: 50, unlit: true, tint: { temperer: 0xd6d8de, stoker: 0xd6d8de, oldhand: 0xffffff } as Record<string, number> };
const NPC_DRAWN: Partial<Record<string, keyof typeof npcArt>> = { smith: 'temperer', tutor: 'oldhand', stoker: 'stoker' };
/**
 * The keepers act out their days in the poses cut from their model sheets (tools/art/cut_npc_poses.py) until their own
 * moves are drawn: on false they stand still in their picked designs. Each mode is a loop of beats (a pose and how
 * long it holds); 'blow' rings the anvil as the beat starts. work plays while the hero is away, greet once as he
 * comes within greetAt cells (again only after he has been gone again a while), idle while he stands near, talk while
 * his menu is open, deal once when he takes what is offered. pop: how hard a pose lands (a little squash that
 * settles), breathe and sway how much he breathes and rocks on his feet.
 */
export const NPC_PLAY = { on: true, greetAt: 4.5, greetAgain: 12, pop: 0.06, breathe: 0.014, sway: 0.018 };
export const NPC_MOVES: Record<string, Record<Act['mode'], Beat[]>> = {
  temperer: {
    work: [['raise', 0.5], ['idle', 0.62, 'blow'], ['raise', 0.5], ['idle', 0.62, 'blow'], ['raise', 0.5], ['idle', 1.5, 'blow'], ['lean', 2.2]],
    greet: [['greet', 1.4]], idle: [['lean', 3.5], ['idle', 2.5]], talk: [['talk', 1.6], ['lean', 1.4], ['greet', 1.1], ['lean', 1.5]],
    deal: [['raise', 0.45], ['idle', 0.55, 'blow'], ['raise', 0.4], ['idle', 0.9, 'blow'], ['lean', 1]],
  },
  oldhand: {
    work: [['idle', 3.2], ['talk', 2], ['idle', 2.4], ['offer', 1.4]],
    greet: [['bow', 1.5]], idle: [['idle', 4], ['talk', 1.6]], talk: [['talk', 1.3], ['offer', 1.4], ['idle', 1.1], ['raise', 1.2]],
    deal: [['raise', 1.1], ['offer', 1.1]],
  },
  stoker: {
    work: [['idle', 3.4], ['rest', 2.2], ['idle', 2.6], ['talk', 1.2]],
    greet: [['tip', 1.4]], idle: [['idle', 4], ['rest', 2]], talk: [['talk', 1.4], ['idle', 1.2], ['wave', 0.9], ['idle', 1]],
    deal: [['wave', 1.2], ['tip', 1]],
  },
};
const posed = (a: string) => NPC_PLAY.on && a in npcPoses;
const npcLook = (kind: string): [string, number] => {
  const a = NPC_ART.drawn ? NPC_DRAWN[kind] : undefined;
  if (a && posed(a)) return [`npc_pose_${a}_idle`, npcPoses[a as keyof typeof npcPoses].scale];
  return a ? [`npc_art_${a}`, npcArt[a].scale] : [`npc_${kind}`, NPC_SCALE];
};
/** A drawn keeper over the light map (under the glow, so his own light still falls on him), tinted into the room. */
const npcSet = (fig: Phaser.GameObjects.Image) => {
  const key = fig.texture.key, who = key.startsWith('npc_pose_') ? key.slice(9).split('_')[0] : key.startsWith('npc_art_') ? key.slice(8) : '';
  if (who) fig.setData('who', who);
  if (who && NPC_ART.unlit) fig.setDepth(DEPTH.glow - 0.5).setTint(NPC_ART.tint[who] ?? 0xffffff);
  return fig;
};
/** Loads the keepers drawn in SOL. */
export function preloadNpcArt(scene: Phaser.Scene) {
  for (const [name, a] of Object.entries(npcArt)) scene.load.image(`npc_art_${name}`, `assets/npc/${a.file}`);
  for (const [name, e] of Object.entries(npcPoses)) for (const [pose, a] of Object.entries(e.poses)) scene.load.image(`npc_pose_${name}_${pose}`, `assets/npc/poses/${a.file}`);
  for (const [name, a] of Object.entries(shopArt)) if (typeof a === 'object') scene.load.image(`ws_${name}`, `assets/props/workshop/${a.file}`);
}
/**
 * The workshop's props (SOL art, cut by tools/art/cut_props.py), set round the drawn Temperer: his anvil with the hot
 * bar on its face, and the rest (cells from his middle, + toward where he faces) where the floor allows. bar: the bar's
 * size on the anvil, against its size on the sheet.
 */
export const WORKSHOP = { bar: 0.6, dress: [['rack', -1.7], ['bin', -2.9], ['tub', 2.35]] as [keyof typeof shopArt, number][] };
const css = (c: number) => '#' + c.toString(16).padStart(6, '0');
/** A light's colour as a tint, at full brightness. */
const rgbInt = (c: RGB) => { const m = Math.max(c[0], c[1], c[2], 0.01), f = (v: number) => Math.round(255 * Math.min(1, v / m)); return (f(c[0]) << 16) | (f(c[1]) << 8) | f(c[2]); };
const ICON_KEY: Record<string, string> = { sword: 'w_sword', bow: 'w_bow', gun: 'w_gun', cast: 'w_cast', shield: 'w_shield', slam: 'w_brand', grenade: 'w_grenade', deploy: 'w_deploy' };

export class Pickups {
  private things: Thing[] = [];
  private shards: Shard[] = [];
  private flames: Flame[] = [];
  private breakables: Breakable[] = [];
  private deco: Deco[] = [];
  private cullT = 0;
  private teles: Thing[] = [];
  /** The waystones drawn as pads (WAYPAD.on), by their thing. */
  private pads = new Map<Thing, Waypad>();
  private spikeHurtT = 0;
  /** A walled-up way. In a place's own art (`key`) it cracks at the first blow and breaks at the next. */
  private secrets: { gate: Gate; img: Phaser.GameObjects.Image; hits?: number; at?: number; key?: string }[] = [];
  private slides: Slide[] = [];
  /** What is left standing of the broken walls. */
  private wrecks: Phaser.GameObjects.Image[] = [];
  private placeId: string | null = null;
  /** A dressing texture in this district's colours. */
  private wtex: (key: string) => string = k => k;
  private chips = BREAK_TINT;
  /** A station fixture as it stands in this district: its own colours in the station, weathered to the place outside it. */
  private ftex: (key: string) => string = k => k;
  private lampTint: [number, number] = [0x8ff5dc, 0xffb65a];
  /** An arena's doors: open until the fight starts, shut until it is won. */
  private arenaGates: { gate: Gate; img: Phaser.GameObjects.Image | null; glow: Phaser.GameObjects.Image; slide?: Slide }[] = [];
  private denyT = 0;
  onExit: (() => void) | null = null;
  onTeleport: (() => void) | null = null;
  /** The hero used a woken waystone: the scene shows the map with the other woken ones, and calls `go` with the pick. */
  onWaystone: ((from: { x: number; y: number }, to: { x: number; y: number }[], go: (i: number) => void) => void) | null = null;
  /** The waystones the hero has come near (only these can be travelled to). */
  private woken = new Set<Thing>();
  /** The hero reached for a Mark: the scene asks which of the offered stats to raise, then calls `taken` with the answer. */
  onMark: ((offer: Stat[], taken: (s: Stat, hp: number) => void) => void) | null = null;
  /** The hero spoke to someone with something to offer: the scene stops the world, `show` puts up the cards and calls `done` once one is picked. */
  onAsk: ((show: (done: () => void) => void) => void) | null = null;
  /** The keeper whose menu is open. */
  private talking: Thing | null = null;
  /** Opens a keeper's menu, and has him talk while it is open. */
  private talk(t: Thing, show: (done: () => void) => void) {
    this.onAsk?.(done => { this.talking = t; show(() => { if (this.talking === t) this.talking = null; done(); }); });
  }
  /** Starts a keeper on one of his modes, from its first beat. */
  private cue(t: Thing, mode: Act['mode']) {
    const who = t.imgs[0]?.getData('who') as string, play = NPC_MOVES[who];
    if (!t.act || !play) return;
    t.act.mode = mode;
    t.act.seq = play[mode];
    t.act.i = -1;
    t.act.left = 0;
  }
  private knackOffer: string[] | null = null;

  constructor(private w: World) {
    const scene = w.scene, L = w.level;
    const img = (key: string, x: number, y: number, depth: number, ox = 0.5, oy = 1) => scene.add.image(x * CELL, y * CELL, key).setOrigin(ox, oy).setDepth(depth);
    const prop = (key: string, x: number, y: number, depth: number, ox = 0.5, oy = 1) => img(key, x, y, depth, ox, oy).setScale(PS);

    // ---- dressing, in the district's colours: fittings take the wash the walls took, lamps the colour of their light
    const look = L.look;
    // a place that is not the station has fittings of its own, already in its colours
    const own = look.wild ? wildSprites(scene, look) : null;
    const relic = look.wild?.relic;
    // a station look with pieces of its own (render/lookkit.ts) has them brought to size here; each stands in for the station's
    bakeLookPieces(scene, look);
    const mine = (key: string) => ownPiece(scene, look, key);
    const placeDoor = ((own && look.wild?.kit?.door) || look.pieces) && scene.textures.exists(`${look.id}_door0`) ? `${look.id}_door` : null;
    // a station look with a gate kit of its own bakes it here; a place's kit was baked with its other fittings
    if (!own && look.gates && scene.textures.exists(placeKey(look.id, `gate/${GATE_SIZES[0]}-cells/upper-blade`))) gateSprites(scene, look.id);
    const pw = this.placeId = (own ? look.wild?.kit?.walls : look.gates) && scene.textures.exists(`${look.id}_gateU${GATE_SIZES[0]}`) ? look.id : null;
    const ftex = this.ftex = relic ? (key: string) => washedTexture(scene, key, relic, 0.8) : (key: string) => key;
    this.chips = own ? WILD_BREAK_TINT : BREAK_TINT;
    const wtex = this.wtex = own ?? ((key: string) => mine(key) ?? washedTexture(scene, key, look.wash, look.washAmt, look.tone));
    const lampTex = (key: string, c: RGB) => own ? own(key) : mine(key) ?? (look.id === 'decks' ? key : washedTexture(scene, key, css(rgbInt(c)), 0.92));
    this.lampTint = [rgbInt(look.strip), rgbInt(look.caged)];
    for (const p of L.props) {
      if (p.kind === 'torch') {
        // a look's own lamps may come in more than one kind: the warm one is chosen by where it hangs
        const alt = ['p_lamp1', 'p_lamp1b', 'p_lamp2'].filter(k => mine(k)), warm = alt.length ? alt[Math.floor(hash2(Math.round(p.x * 4), Math.round(p.y * 4), 51) * alt.length)] : 'p_lamp1';
        this.deco.push({ img: prop(lampTex(p.variant ? warm : 'p_lamp0', p.variant ? look.caged : look.strip), p.x, p.y, DEPTH.backProps, 0.5, p.variant && !own && !mine('p_lamp1') ? ANCHOR.cagedLampY : 0.5), x: p.x, y: p.y });
        this.addLamp(p.x, p.y, 1, true, p.variant === 1);
      } else if (p.kind === 'chain' && mine('p_lantern') && look.pieces?.pieces.lantern?.light) {
        // a look's own hanging lantern comes on its own rigid rod: no chain
        this.deco.push({ img: prop(mine('p_lantern')!, p.x, p.y, DEPTH.backProps, 0.5, 0), x: p.x, y: p.y });
        this.addLamp(p.x, p.y + look.pieces.pieces.lantern.light, 0.5, false, true);
      } else if (p.kind === 'chain') {
        const len = p.len ?? 2;
        for (let i = 0; i < len; i++) this.deco.push({ img: prop(wtex('p_chain'), p.x, p.y + i, DEPTH.backProps, 0.5, 0), x: p.x, y: p.y + i });
        this.deco.push({ img: prop(lampTex('p_lantern', look.caged), p.x, p.y + len, DEPTH.backProps, 0.5, 0), x: p.x, y: p.y + len });
        this.addLamp(p.x, p.y + len + ANCHOR.workLampDrop, 0.5, false, true);
      } else if (p.kind === 'banner') {
        this.deco.push({ img: prop(wtex('p_banner' + (p.variant % 3)), p.x, p.y, DEPTH.backProps, 0.5, 0), x: p.x, y: p.y });
      } else if (p.kind === 'candles') {
        this.deco.push({ img: prop(lampTex('p_candles', look.strip), p.x, p.y, DEPTH.backProps), x: p.x, y: p.y });
        this.addLamp(p.x, p.y - 0.2, 0.4, false, false);
      } else if (p.kind === 'crate' || p.kind === 'barrel' || p.kind === 'urn') {
        const i = prop(wtex('p_' + p.kind), p.x, p.y, DEPTH.backProps + 0.5).setFlipX(p.flip);
        this.breakables.push({ img: i, x: p.x, y: p.y, w: i.displayWidth / CELL, h: i.displayHeight / CELL, kind: p.kind });
      } else {
        this.deco.push({ img: prop(wtex('p_' + p.kind), p.x, p.y, DEPTH.backProps).setFlipX(p.flip), x: p.x, y: p.y });
      }
    }
    for (const s of L.spikes) this.deco.push({ img: prop(wtex('p_spikes'), s.x + 0.5, s.y + 1, DEPTH.frontProps), x: s.x + 0.5, y: s.y + 1 });

    if (look.pieces && LOOK_DRESS.on) this.dressRooms(look, (k, x, y, d, ox, oy) => img(k, x, y, d, ox, oy));

    // ---- fixtures
    for (const m of L.markers) {
      const x = m.x + 0.5, y = m.y + 1;
      if (m.type === 'Chest' || m.type === 'KeyChest' || m.type === 'PaidChest' || m.type === 'CursedChest' || m.type === 'SpeedChest' || m.type === 'StreakChest' || m.type === 'FlawlessChest') {
        const t = this.thing('chest', x, y, [prop(ftex('p_chest'), x, y, DEPTH.interact)]);
        t.item = m.type === 'KeyChest' ? 'key' : m.type === 'PaidChest' ? 'paid' : m.type === 'CursedChest' ? 'cursed' : m.type === 'SpeedChest' ? 'speed' : m.type === 'StreakChest' ? 'streak' : m.type === 'FlawlessChest' ? 'flawless'
          : L.roomByUid.get(m.room)?.hidden ? 'secret' : '';
        // a strongbox with no paid door in front of it asks for the embers itself
        if (t.item === 'paid' && !L.gates.some(g => g.kind === 'paid')) t.price = 30 + w.depthIndex * 10;
        if (t.item === 'speed' || t.item === 'streak' || t.item === 'flawless') t.imgs.push(img('glow', x, y - 0.75, DEPTH.glow, 0.5, 0.5).setBlendMode(Phaser.BlendModes.ADD).setTint(GATE_TINT[t.item]).setScale(1.7).setAlpha(0.26));
        if (t.item === 'cursed') t.imgs[0].setTint(0xc8a0ff);
        if (t.item === 'key') t.imgs.push(img('glow', x, y - 0.75, DEPTH.glow, 0.5, 0.5).setBlendMode(Phaser.BlendModes.ADD).setTint(0xffd27a).setScale(1.5).setAlpha(0.22));
        this.things.push(t);
      } else if (m.type === 'HealFountain') {
        // the basin is drawn dry; its fill is a sprite of its own, which drains when the hero drinks
        const [bx0, by0, bx1, by1] = basinBox();
        const water = prop('p_fountainWater', x + ((bx0 + bx1) / 2 - 160) / 128, y - (224 - (by0 + by1) / 2) / 128, DEPTH.interact + 0.1, 0.5, 0.5);
        this.things.push(this.thing('fountain', x, y, [prop(ftex('p_fountain'), x, y, DEPTH.interact), water]));
      } else if (m.type === 'Teleporter') {
        // the pylon's slot light is a white overlay on the same canvas, tinted and added over it
        let t: Thing;
        if (WAYPAD.on) {
          // the painted dais in the floor (game/waypad.ts)
          const pad = new Waypad(scene, x, y, look);
          t = this.thing('tele', x, y, pad.imgs);
          this.pads.set(t, pad);
        } else {
          const rune = prop('p_teleRune', x, y, DEPTH.emissive).setBlendMode(Phaser.BlendModes.ADD).setTint(WAYSTONE.sleepTint).setAlpha(WAYSTONE.sleepAlpha);
          t = this.thing('tele', x, y, [prop(ftex('p_tele'), x, y, DEPTH.interact), rune]);
        }
        this.things.push(t);
        this.teles.push(t);
      } else if (m.type === 'ExitDoor' || m.type === 'ExitDoorSealed') {
        const sealed = m.type === 'ExitDoorSealed';
        // the kit's pressure hatch, a little over two cells tall
        const doorLight = placeDoor ? rgbInt(look.farLight) : sealed ? 0xffd48a : 0x8fffe0;
        const glow = img('glow', x, y - 1.2, DEPTH.emissive, 0.5, 0.5).setBlendMode(Phaser.BlendModes.ADD).setTint(doorLight).setScale(2.1).setAlpha(0.16);
        // a place with a door of its own uses it: two cells wide, three tall, its leaves sliding apart as the hero comes,
        // and behind the leaves the light of the way on, which shows as they part and spills out over the floor
        const kd = placeDoor ? prop(placeDoor + '0', x, y + 0.04, DEPTH.interact) : null;
        const beyond = placeDoor ? prop(`${look.id}_doorlit`, x, y + 0.04, DEPTH.interact - 0.05).setAlpha(0) : null;
        const t = this.thing('door', x, y, [kd ?? img(ftex(DRESS.hatch.key), x, y + 0.06, DEPTH.interact).setScale(0.52), glow, ...(beyond ? [beyond] : [])]);
        if (placeDoor) t.door = { key: placeDoor, k: 0, want: false, color: doorLight, glow: look.air?.door ?? 1 };
        if (sealed) t.item = 'sealed';
        this.things.push(t);
      } else if (m.type === 'Start') {
        // the airlock the hero came in by (in a place with a door of its own, that door, shut behind them)
        // (with the arrival on, there is none: he comes in out of a ball of light, game/arrival.ts)
        if (ARRIVAL.on) continue;
        if (placeDoor) this.deco.push({ img: prop(placeDoor + '0', x, y + 0.04, DEPTH.backProps - 0.5), x, y });
        else this.deco.push({ img: img(ftex(DRESS.airlock.key), x, y + 0.04, DEPTH.backProps - 0.5).setScale(0.6), x, y });
      } else if (m.type === 'Merchant' && L.rest) {
        // the workshop: the Temperer at an anvil, and the Old Hand a few steps along under a lamp
        const row = m.y, ok = (cx: number) => L.standable(cx, row) && L.solid(cx, row + 1) && L.roomOf(cx, row)?.uid === m.room;
        const spots: number[] = [];
        for (let cx = m.x - 12; cx <= m.x + 12; cx++) if (ok(cx - 1) && ok(cx) && ok(cx + 1)) spots.push(cx);
        const nearest = (want: number, list: number[]) => list.reduce<number | null>((a, c) => (a === null || Math.abs(c - want) < Math.abs(a - want) ? c : a), null);
        const sx = nearest(m.x - 3, spots) ?? m.x;
        const tx = nearest(m.x + 4, spots.filter(c => Math.abs(c - sx) >= 6)) ?? nearest(m.x + 4, spots.filter(c => Math.abs(c - sx) >= 3)) ?? sx + 3;
        for (const [kind, cx] of [['smith', sx], ['tutor', tx]] as ['smith' | 'tutor', number][]) {
          const [key, s] = npcLook(kind);
          const fig = npcSet(img(key, cx + 0.5, y + 0.04, DEPTH.interact).setScale(s).setData('s', s));
          // each faces the other across the room
          if ((kind === 'smith') === (tx < sx)) fig.setFlipX(true);
          // (the drawn Old Hand's light is his goggles' lenses, not a lamp: a small glow)
          const glow = img('glow', cx + 0.5, y - 1, DEPTH.glow, 0.5, 0.5).setBlendMode(Phaser.BlendModes.ADD).setTint(kind === 'smith' ? 0xff9a40 : 0x8ff5dc).setScale(kind === 'tutor' && key !== 'npc_tutor' ? 0.4 : 1.2).setAlpha(0.3);
          const imgs = [fig, glow];
          // a drawn Temperer works at an anvil of its own, standing on the side he faces
          if (kind === 'smith' && key !== 'npc_smith') {
            const f = fig.flipX ? -1 : 1, ax = cx + 0.5 + f * NPC_ART.anvil / CELL;
            if (NPC_ART.unlit) {
              // the drawn anvil, over the light map like him and in front of him, with the hot bar on its face
              imgs.push(img('ws_anvil', ax, y + 0.04, DEPTH.glow - 0.4).setScale(shopArt.scale).setFlipX(fig.flipX).setTint(NPC_ART.tint.temperer));
              imgs.push(img('ws_bar_hot', ax - f * 0.06, y + 0.04 - shopArt.anvil.h / CELL, DEPTH.glow - 0.35, 0.5, 0.7).setScale(shopArt.scale * WORKSHOP.bar).setFlipX(fig.flipX));
              for (const [name, off] of WORKSHOP.dress) {
                const px = cx + 0.5 + f * off, col = Math.floor(px);
                const other = Math.abs(px - (tx + 0.5)) < 1.6 || (kind === 'smith' && Math.abs(px - (sx + 0.5)) < 0.9);
                if (other || !L.standable(col, row) || !L.solid(col, row + 1) || L.roomOf(col, row)?.uid !== m.room) continue;
                this.deco.push({ img: img(`ws_${name}`, px, y + 0.04, DEPTH.lightmap + 0.2).setScale(shopArt.scale).setFlipX(fig.flipX).setTint(NPC_ART.tint.temperer), x: px, y });
              }
            } else imgs.push(img('npc_anvil', ax, y + 0.04, DEPTH.interact + 0.1).setScale(NPC_SCALE).setFlipX(fig.flipX));
          }
          this.things.push(this.thing(kind, cx + 0.5, y, imgs));
        }
      } else if (m.type === 'Merchant') {
        // an ember shrine: three boons, paid for in embers
        const d = w.depthIndex;
        const offers: Offer[] = [
          { item: 'flask', name: 'A deeper flask', blurb: 'One more draught, and the flask is filled.', price: 45 + d * 15, tint: 0x7dffb0 },
          { item: 'vigor', name: 'Vigor', blurb: 'More life to lose.', price: 40 + d * 15, tint: 0xff6a5a },
          { item: 'edge', name: 'A whetstone', blurb: 'The Wakeblade bites deeper.', price: 55 + d * 15, tint: 0xcfe4ff },
          { item: 'arms', name: 'Salvaged arms', blurb: 'Something that shoots, pulled from the wreck.', price: LOADOUT.findPrice + d * 20, tint: 0xffb060 },
        ];
        offers.forEach((o, i) => {
          const ox = m.x + (i - 1) * 2; // the fourth stands past the third, where there is room
          if (L.standable(ox, m.y) && L.solid(ox, m.y + 1)) this.addOffer(ox + 0.5, y, o);
        });
      }
    }
    // gates: a pressure gate for every door that opens (for a key, for embers, or for how the last level went),
    // a cracked bulkhead for the walled-up doorway
    for (const g of L.gates) {
      const hCells = g.y1 - g.y0 + 1;
      if (pw) {
        // the place's own: its breakable wall for the walled-up way, its gate for the rest
        if (g.kind === 'secret') {
          const n = gateSize(hCells), key = `${pw}_wall${n}_`;
          const gi = scene.add.image(g.x * CELL, g.y0 * CELL, key + 'intact').setOrigin(0).setScale(PS, (PS * hCells) / n).setDepth(DEPTH.frontWall + 0.1);
          this.secrets.push({ gate: g, img: gi, hits: 0, at: -9, key });
          continue;
        }
        const s = this.slide(pw, g.x, g.y0, hCells, g.kind === 'arena', false);
        if (g.kind === 'arena') {
          const glow = img('glow', g.x + 0.5, (g.y0 + g.y1 + 1) / 2, DEPTH.glow, 0.5, 0.5).setBlendMode(Phaser.BlendModes.ADD).setTint(GATE_TINT.arena).setScale(0.8, 2.2).setAlpha(0.5).setVisible(false);
          this.arenaGates.push({ gate: g, img: null, glow, slide: s });
          continue;
        }
        // where the blades meet, a light in the colour of what opens it
        const seam = img('glow', g.x + 0.5, g.y0 + hCells / 2, DEPTH.glow, 0.5, 0.5).setBlendMode(Phaser.BlendModes.ADD).setTint(GATE_TINT[g.kind]).setScale(g.kind === 'lock' ? 0.42 : 0.6).setAlpha(0.6);
        const t = this.thing('gate', g.x + 0.5, g.y1 + 1, [seam]);
        t.gate = g;
        t.slide = s;
        this.things.push(t);
        continue;
      }
      const art = g.kind === 'secret' ? 'secret' : 'lock';
      const key = `gate_${art}_${hCells}`;
      if (!scene.textures.exists(key)) scene.textures.addCanvas(key, doorway(scene, art, hCells, U));
      const gi = scene.add.image(g.x * CELL, g.y0 * CELL, ftex(key)).setOrigin(0).setScale(PS).setDepth(art === 'lock' ? DEPTH.interact + 0.2 : DEPTH.frontWall + 0.1);
      if (g.kind === 'arena') {
        // an arena's doors hang open, out of sight, until the fight shuts them
        gi.setTint(lerpTint(GATE_TINT.arena)).setVisible(false);
        const glow = img('glow', g.x + 0.5, (g.y0 + g.y1 + 1) / 2, DEPTH.glow, 0.5, 0.5).setBlendMode(Phaser.BlendModes.ADD).setTint(GATE_TINT.arena).setScale(0.8, 2.2).setAlpha(0.5).setVisible(false);
        this.arenaGates.push({ gate: g, img: gi, glow });
      } else if (g.kind !== 'secret') {
        if (g.kind !== 'lock') gi.setTint(lerpTint(GATE_TINT[g.kind]));
        const hole = img('glow', g.x + ANCHOR.gateLock[0], g.y1 + ANCHOR.gateLock[1], DEPTH.glow, 0.5, 0.5).setBlendMode(Phaser.BlendModes.ADD).setTint(GATE_TINT[g.kind]).setScale(g.kind === 'lock' ? 0.42 : 0.6).setAlpha(0.6);
        const t = this.thing('gate', g.x + 0.5, g.y1 + 1, [gi, hole]);
        t.gate = g;
        this.things.push(t);
      } else this.secrets.push({ gate: g, img: gi });
    }
    // and a gate of its own in some of the plain doorways between rooms
    if (pw) for (const d of L.sideDoors) this.slide(pw, d.x, d.y0, d.y1 - d.y0 + 1, false, true);
    // an arena holds nothing but what waits in it
    if (L.boss) return;
    // a rest stop holds no Marks of its own and hands out no weapons; the Stoker waits just inside its door
    if (L.rest) {
      const sy = Math.round(L.start.y) - 1, sx = Math.floor(L.start.x), home = L.roomOf(sx, sy);
      const ok = (cx: number) => L.standable(cx, sy) && L.solid(cx, sy + 1) && L.at(cx, sy - 1) === 0 && L.roomOf(cx, sy) === home;
      const off = META.enabled ? [5, 6, 7, 4, -5, -6, -7, -4, 8, -8, 3, -3].find(o => ok(sx + o - 1) && ok(sx + o) && ok(sx + o + 1)) : undefined;
      if (off !== undefined) {
        const x = sx + off + 0.5, y = sy + 1;
        // the furnace is on the Stoker's back, away from whoever comes in
        const [key, s] = npcLook('stoker');
        const fig = npcSet(img(key, x, y + 0.04, DEPTH.interact).setScale(s).setData('s', s).setFlipX(off > 0));
        const glow = img('glow', x, y - 1, DEPTH.glow, 0.5, 0.5).setBlendMode(Phaser.BlendModes.ADD).setTint(KINDLE).setScale(1.3).setAlpha(0.3);
        this.things.push(this.thing('stoker', x, y, [fig, glow]));
      }
      return;
    }
    // Marks and slivers lie at the loot spots the level kit leaves in its fight rooms: the full Mark in the deepest room,
    // the rest spread over as many other rooms as there are
    const rng = new Rng((L.seed ^ 0x5bd1e995) >>> 0);
    const loots = L.markers.filter(m => m.type === 'RandomLoot' && !L.spikes.some(s => s.x === m.x && s.y === m.y))
      .map(m => ({ m, depth: L.roomByUid.get(m.room)?.depth ?? 0, r: rng.next() }));
    loots.sort((a, b) => b.depth - a.depth || a.r - b.r);
    const order: typeof loots = [];
    if (loots.length) order.push(loots.shift()!);
    loots.sort((a, b) => a.r - b.r);
    for (const pass of [0, 1]) for (const s of loots) {
      const fresh = !order.some(o => o.m.room === s.m.room);
      if (!order.includes(s) && (pass === 1 || fresh)) order.push(s);
    }
    // a level short of loot spots still gets its Marks: a clear patch of floor in some other fight room will do
    const need = MARKS.perLevel + MARKS.splitPerLevel;
    if (order.length < need) {
      const rooms = L.rooms.filter(r => !r.hidden && r.type === 'Combat' && !order.some(o => o.m.room === r.uid)).map(r => ({ r, k: rng.next() })).sort((a, b) => a.k - b.k);
      for (const { r } of rooms) {
        if (order.length >= need) break;
        for (let i = 0; i < 60; i++) {
          const cx = r.x + 2 + Math.floor(rng.next() * Math.max(1, r.w - 4)), cy = r.y + 1 + Math.floor(rng.next() * Math.max(1, r.h - 2));
          if (L.roomOf(cx, cy) !== r || !L.standable(cx, cy) || !L.solid(cx, cy + 1) || L.at(cx, cy - 1) !== 0 || L.at(cx, cy - 2) !== 0) continue;
          if (L.spikes.some(sp => Math.abs(sp.x - cx) < 2 && sp.y === cy) || L.markers.some(m => Math.abs(m.x - cx) < 3 && Math.abs(m.y - cy) < 3)) continue;
          order.push({ m: { type: 'RandomLoot', x: cx, y: cy, room: r.uid }, depth: r.depth, r: 0 });
          break;
        }
      }
    }
    const pairs: Stat[][] = [['ire', 'guile'], ['ire', 'grit'], ['guile', 'grit']];
    let pairAt = rng.int(0, 2), oi = 0;
    for (let i = 0; i < MARKS.perLevel && oi < order.length; i++, oi++) this.addMark(order[oi].m.x + 0.5, order[oi].m.y + 1, STATS);
    for (let i = 0; i < MARKS.splitPerLevel && oi < order.length; i++, oi++) this.addMark(order[oi].m.x + 0.5, order[oi].m.y + 1, pairs[pairAt++ % 3]);
    for (let i = 0; i < MARKS.sliversPerLevel && oi < order.length; i++, oi++) this.addSliver(order[oi].m.x + 0.5, order[oi].m.y + 1);

    // the first level's entrance offers the opening choice of off-hand; after that, weapons are found, not handed out
    if (w.depthIndex > 0 || !LOADOUT.firstChoice.length) return;
    const sy = Math.round(L.start.y) - 1, sx = Math.floor(L.start.x);
    const spots: number[] = [];
    for (const off of [3, 5, 7, -3, -5, -7, 9, -9, 2, -2, 4, -4]) {
      const cx = sx + off;
      if (!L.standable(cx, sy) || !L.solid(cx, sy + 1) || L.at(cx, sy - 1) !== 0 || L.at(cx, sy - 2) !== 0) continue;
      if (spots.some(s => Math.abs(s - cx) < 2)) continue;
      if (L.roomOf(cx, sy) !== L.roomOf(sx, sy)) continue;
      spots.push(cx);
      if (spots.length === LOADOUT.firstChoice.length + (LOADOUT.firstSkill.length ? 1 : 0)) break;
    }
    // and one skill for Q, apart from the choice (it is free, and taking it takes nothing away)
    const skillAt = LOADOUT.firstSkill.length && spots.length > LOADOUT.firstChoice.length ? spots.pop()! : null;
    spots.sort((a, b) => a - b);
    spots.forEach((cx, i) => { this.addPedestal(cx + 0.5, sy + 1, LOADOUT.firstChoice[i]).item = 'choice'; });
    if (skillAt !== null) this.addPedestal(skillAt + 0.5, sy + 1, pick(LOADOUT.firstSkill));
  }

  /** What the map shows: exits, waystones, chests not yet opened, gear left lying, and the people of a rest stop. */
  mapMarks(): { x: number; y: number; kind: 'door' | 'tele' | 'teleAsleep' | 'chest' | 'gear' | 'shop' | 'npc' | 'gate' | 'mark' }[] {
    const out: { x: number; y: number; kind: 'door' | 'tele' | 'teleAsleep' | 'chest' | 'gear' | 'shop' | 'npc' | 'gate' | 'mark' }[] = [];
    for (const t of this.things) {
      if (t.used) continue;
      const k = t.kind === 'door' ? 'door' : t.kind === 'tele' ? 'tele' : t.kind === 'chest' ? 'chest' : (t.kind === 'pedestal' || t.kind === 'loot') && t.weapon ? 'gear'
        : t.kind === 'shop' ? 'shop' : t.kind === 'smith' || t.kind === 'tutor' || t.kind === 'stoker' || t.kind === 'fountain' ? 'npc' : t.kind === 'gate' ? 'gate' : t.kind === 'mark' ? 'mark' : null;
      if (k) out.push({ x: t.x, y: t.y, kind: k === 'tele' && !this.woken.has(t) ? 'teleAsleep' : k });
    }
    return out;
  }

  private thing(kind: ThingKind, x: number, y: number, imgs: Phaser.GameObjects.Image[]): Thing {
    return { kind, x, y, used: false, imgs, weapon: null, tier: 0, icon: null, halo: null, t: Math.random() * 6, price: 0, item: '', gate: null, offer: [] };
  }

  private addPedestal(x: number, y: number, weapon: string, bare = false, tier = 0) {
    const scene = this.w.scene;
    const imgs = bare ? [] : [scene.add.image(x * CELL, y * CELL, this.ftex('p_pedestal')).setOrigin(0.5, 1).setScale(PS).setDepth(DEPTH.interact)];
    const t = this.thing(bare ? 'loot' : 'pedestal', x, y, imgs);
    t.icon = scene.add.image(x * CELL, (y - 1.5) * CELL, 'w_bow').setDepth(DEPTH.emissive - 0.5).setScale(0.8);
    t.halo = scene.add.image(x * CELL, (y - 1.5) * CELL, 'glow').setDepth(DEPTH.glow).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.5);
    this.show(t, weapon, tier);
    this.things.push(t);
    return t;
  }

  /**
   * A Mark: an ember crystal floating in the arms of its cradle (a machine on the floor), ringed by a light for each
   * stat it offers. Taken, the crystal goes and the cradle stays, dark. `cradle` false: the crystal alone (a Mark the
   * slivers knit into, where no machine stood).
   */
  private addMark(x: number, y: number, offer: Stat[], cradle = true) {
    const scene = this.w.scene, k = markArt.scale * (offer.length > 2 ? 1 : MARK_TAG.split), C = markArt.crystal;
    const cx = x * CELL + C.dx * k / markArt.scale, cy = y * CELL + C.dy * k / markArt.scale;
    const imgs = [scene.add.image(cx, cy, 'mark_crystal').setDepth(DEPTH.emissive - 0.5).setScale(k)];
    for (const s of offer) imgs.push(scene.add.image(cx, cy, 'glow').setDepth(DEPTH.glow).setBlendMode(Phaser.BlendModes.ADD).setTint(STAT[s].color).setScale(0.22).setAlpha(0));
    imgs.push(scene.add.image(x * CELL, y * CELL, 'mark_machine').setOrigin(0.5, 1).setDepth(DEPTH.emissive - 0.6).setScale(k).setAlpha(cradle ? 1 : 0));
    imgs.push(scene.add.image(cx, cy, 'glow').setDepth(DEPTH.glow).setBlendMode(Phaser.BlendModes.ADD).setScale(0.5, 0.75).setAlpha(0.5));
    const t = this.thing('mark', x, y, imgs);
    t.offer = offer.slice();
    t.item = cradle ? 'cradle' : '';
    const font = { fontFamily: 'Cinzel, Georgia, serif', stroke: '#06070b', align: 'center' };
    t.tags = [
      scene.add.text(x * CELL, (y - 2.55) * CELL, offer.length > 2 ? 'A MARK' : 'A SPLIT MARK', { ...font, fontSize: '17px', fontStyle: '700', color: '#ffe2a0', strokeThickness: 4 }),
      scene.add.text(x * CELL, (y - 2.2) * CELL, `+1 to ${offer.map(s => STAT[s].name).join(offer.length > 2 ? ', ' : ' or ').replace(/, ([^,]*)$/, ' or $1')}: you choose`, { ...font, fontSize: '12px', fontStyle: '500', color: '#e9e2d2', strokeThickness: 3 }),
    ];
    for (const g of t.tags) g.setOrigin(0.5, 1).setDepth(DEPTH.emissive).setAlpha(0).setResolution(2);
    this.things.push(t);
    return t;
  }

  /** A sliver of a Mark, picked up by walking over it. */
  private addSliver(x: number, y: number) {
    const scene = this.w.scene;
    const t = this.thing('sliver', x, y, [
      scene.add.image(x * CELL, (y - 0.8) * CELL, 'sliver').setDepth(DEPTH.emissive - 0.5).setScale(0.7),
      scene.add.image(x * CELL, (y - 0.8) * CELL, 'glow').setDepth(DEPTH.glow).setBlendMode(Phaser.BlendModes.ADD).setScale(0.5).setAlpha(0.6),
    ]);
    this.things.push(t);
  }

  /** A gate in the place's own art, shut or open, at column x from row y0 down, h cells. */
  private slide(id: string, x: number, y0: number, h: number, open: boolean, auto: boolean): Slide {
    const scene = this.w.scene, n = gateSize(h), sy = (PS * h) / n;
    const up = scene.add.image(x * CELL, y0 * CELL, `${id}_gateU${n}`).setOrigin(0).setScale(PS, sy).setDepth(DEPTH.interact + 0.2);
    const lo = scene.add.image(x * CELL, y0 * CELL, `${id}_gateL${n}`).setOrigin(0).setScale(PS, sy).setDepth(DEPTH.interact + 0.2);
    const ceil = scene.add.image(x * CELL, (y0 - HOUSING) * CELL, `${id}_gateCeil`).setOrigin(0).setScale(PS).setDepth(DEPTH.frontWall + 0.2);
    const floor = scene.add.image(x * CELL, (y0 + h) * CELL, `${id}_gateFloor`).setOrigin(0).setScale(PS).setDepth(DEPTH.frontWall + 0.2);
    const k = open ? 1 : 0;
    const s: Slide = { imgs: [up, lo, ceil, floor], up, lo, x, y0, h, th: up.frame.height, tw: up.frame.width, k, want: k, auto, seen: true };
    this.slides.push(s);
    this.setSlide(s);
    return s;
  }

  /** Draws a gate as far open as it is: each blade moved half the doorway and cut where it goes into the stone. */
  private setSlide(s: Slide) {
    const e = s.k * s.k * (3 - 2 * s.k), cut = e * s.th, half = (s.h * CELL) / 2, shut = s.seen && e < 0.995;
    s.up.setCrop(0, cut, s.tw, s.th - cut).setY(s.y0 * CELL - e * half).setVisible(shut);
    s.lo.setCrop(0, 0, s.tw, s.th - cut).setY(s.y0 * CELL + half + e * half).setVisible(shut);
  }

  /** Shuts or opens an arena's doors. */
  arena(closed: boolean) {
    const w = this.w, fx = w.fx;
    for (const a of this.arenaGates) {
      const g = a.gate;
      if (closed) w.level.closeGate(g); else w.level.openGate(g);
      if (a.slide) a.slide.want = closed ? 0 : 1;
      else a.img!.setVisible(closed);
      a.glow.setVisible(closed);
      const gx = (g.x + 0.5) * CELL;
      for (let y = g.y0; y <= g.y1; y++) fx.sparks(gx, (y + 0.5) * CELL, 0, closed ? 1 : -1, 6, lerpTint(GATE_TINT.arena), 0.7);
      fx.dust(gx, (g.y1 + 1) * CELL, 8, 0, 1.5, 0x6a6a74);
      fx.light(gx, (g.y0 + g.y1 + 1) / 2 * CELL, 420, GATE_TINT.arena, 1, 0.5);
    }
    if (this.arenaGates.length) {
      fx.shake(0.35);
      w.sfx.play('clang', 1, closed ? 0.55 : 0.75);
      w.sfx.play('door', 0.8, closed ? 0.7 : 1);
    }
  }

  /** What a boss leaves behind, in a row on the arena floor at (x, y). */
  bossSpoils(x: number, y: number) {
    this.addMark(x, y, STATS);
    this.dropGear(x + 2.5, y - 1, ['sword', 'bow', 'shield'], BOSS.gearTier);
    this.dropShards(x, y - 1.5, rndInt(BOSS.embers[0], BOSS.embers[1]));
    if (META.enabled) this.dropKindling(x - 2.5, y - 1, BOSS.kindling);
  }

  /** Kindling let go at (x, y): it settles on the floor below and is picked up by walking over it. */
  dropKindling(x: number, y: number, n: number) {
    const scene = this.w.scene;
    for (let i = 0; i < n; i++) {
      const at = this.floorAt(x + (i - (n - 1) / 2) * 0.7, y);
      this.things.push(this.thing('kindle', at.x, at.y, [
        scene.add.image(at.x * CELL, (at.y - 0.7) * CELL, 'kindle').setDepth(DEPTH.emissive - 0.5).setScale(0.55).setTint(KINDLE),
        scene.add.image(at.x * CELL, (at.y - 0.7) * CELL, 'glow').setDepth(DEPTH.glow).setBlendMode(Phaser.BlendModes.ADD).setTint(KINDLE).setScale(0.5).setAlpha(0.5),
      ]));
    }
  }

  /** Slivers shaken loose at (x, y): they come to rest on the floor below, a step apart. */
  dropSlivers(x: number, y: number, n: number) {
    for (let i = 0; i < n; i++) {
      const at = this.floorAt(x + (i - (n - 1) / 2) * 1.1, y);
      this.addSliver(at.x, at.y);
    }
  }

  /** Where something dropped at (x, y) comes to rest: on the floor below, clear of walls. */
  private floorAt(x: number, y: number): { x: number; y: number } {
    const L = this.w.level;
    let fy = Math.floor(y - 0.01);
    if (L.solid(Math.floor(x), fy)) x = Math.floor(x) + (L.solid(Math.floor(x) - 1, fy) ? 1.5 : -0.5);
    for (let i = 0; i < 14 && !(L.solid(Math.floor(x), fy + 1) || L.oneWayTop(Math.floor(x), fy + 1)); i++) fy++;
    return { x, y: fy + 1 };
  }

  /** Puts a piece of gear on a pedestal: its picture, tinted by what it does, under a halo that grows with its tier. */
  private show(t: Thing, id: string, tier: number) {
    const g = GEAR[id];
    t.weapon = id;
    t.tier = tier;
    t.icon!.setTexture(ICON_KEY[g.kind]).setTint(g.base ? 0xffffff : g.slot === 'slam' || g.slot === 'skill' ? g.tint : lerpTint(g.tint)).setVisible(true);
    t.halo!.setTint(g.base ? 0xffb060 : g.tint).setScale(1.1 + tier * 0.35).setVisible(true);
  }

  /** Rolls the tier of a found piece: deeper levels and better sources roll higher. */
  private rollTier(bonus = 0): number {
    const q = LOADOUT.tierChance + LOADOUT.tierPerDepth * this.w.depthIndex;
    return Math.min(2, bonus + (Math.random() < q ? 1 : 0) + (Math.random() < q ? 1 : 0));
  }

  /** Drops a piece of gear the hero does not hold, of one of these kinds, on the floor at (x, y). False if there is none to give. */
  dropGear(x: number, y: number, kinds: string[], bonus = 0, plain = false): boolean {
    const p = this.w.player;
    const ids = Object.keys(GEAR).filter(id => kinds.includes(GEAR[id].kind) && (plain || !GEAR[id].base) && gearOpen(id) && id !== p.blade && id !== p.off && id !== p.slam && !p.skills.includes(id));
    if (!ids.length) return false;
    const id = pick(ids);
    const at = this.floorAt(x, y);
    this.addPedestal(at.x, at.y, id, true, GEAR[id].slot === 'slam' ? 0 : this.rollTier(bonus));
    return true;
  }

  /** A spot on the same floor to one side of a fixture, for what it gives up. */
  private beside(t: Thing): number {
    const L = this.w.level, row = Math.round(t.y);
    const ok = (x: number) => !L.solid(Math.floor(x), row - 1) && (L.solid(Math.floor(x), row) || L.oneWayTop(Math.floor(x), row));
    const sides = Math.random() < 0.5 ? [t.x - 1.6, t.x + 1.6] : [t.x + 1.6, t.x - 1.6];
    return sides.find(ok) ?? t.x;
  }

  /** What a chest or an elite gives when it gives gear: now and then a slam brand, else a blade, bow or shield. */
  dropLoot(x: number, y: number, bonus = 0): boolean {
    if (Math.random() < LOADOUT.brandChance && this.dropGear(x, y, ['slam'])) return true;
    if (Math.random() < LOADOUT.skillChance && this.dropGear(x, y, ['grenade', 'deploy'], bonus)) return true;
    return this.dropGear(x, y, ['sword', 'bow', 'shield'], bonus);
  }

  private offers = new Map<Thing, Offer>();
  private addOffer(x: number, y: number, o: Offer) {
    const scene = this.w.scene;
    const t = this.thing('shop', x, y, [scene.add.image(x * CELL, y * CELL, this.ftex('p_pedestal')).setOrigin(0.5, 1).setScale(PS).setDepth(DEPTH.interact)]);
    t.item = o.item;
    t.price = o.price;
    t.icon = scene.add.image(x * CELL, (y - 1.5) * CELL, 'orb').setDepth(DEPTH.emissive - 0.5).setScale(0.62).setTint(o.tint).setBlendMode(Phaser.BlendModes.ADD);
    t.halo = scene.add.image(x * CELL, (y - 1.5) * CELL, 'glow').setDepth(DEPTH.glow).setBlendMode(Phaser.BlendModes.ADD).setTint(o.tint).setScale(1).setAlpha(0.45);
    this.offers.set(t, o);
    this.things.push(t);
  }

  /** Not enough embers, or no key: a dull knock and a line, at most once a second. */
  private deny(text: string) {
    if (this.denyT > 0) return;
    this.denyT = 1;
    this.w.sfx.play('deny');
    this.w.hud.toast(text, 2);
  }

  private addLamp(x: number, y: number, s: number, big: boolean, amber: boolean) {
    const tint = this.lampTint[amber ? 1 : 0];
    const halo = this.w.scene.add.image(x * CELL, y * CELL, 'glow').setDepth(DEPTH.glow).setBlendMode(Phaser.BlendModes.ADD).setTint(tint).setScale(s * (amber ? 2.2 : 2.8), s * (amber ? 2.2 : 1.7)).setAlpha(0.26);
    this.flames.push({ halo, x, y, s, ph: Math.random() * 10, big, tint, amber });
  }

  // ---- shards ----------------------------------------------------------------------------------------------------------

  dropShards(x: number, y: number, n: number, dirX = 0) {
    const scene = this.w.scene;
    for (let i = 0; i < n; i++) {
      const img = scene.add.image(x * CELL, y * CELL, 'shard').setDepth(DEPTH.emissive - 0.4).setTint(pick([0xffb054, 0xffd08a, 0xff8a3a])).setScale(rnd(0.55, 0.85)).setRotation(rnd(0, TAU));
      this.shards.push({ img, x, y, vx: dirX * rnd(2, 7) + rnd(-4, 4), vy: -rnd(6, 13), t: 0, rest: false });
    }
  }

  /** Breaks crates, barrels and urns inside a box. */
  smash(x0: number, y0: number, x1: number, y1: number, dir: number): boolean {
    let any = false;
    const fx = this.w.fx;
    for (let i = this.secrets.length - 1; i >= 0; i--) {
      const sc = this.secrets[i], g = sc.gate;
      if (g.x + 1 < x0 || g.x > x1 || g.y1 + 1 < y0 || g.y0 > y1) continue;
      any = true;
      if (sc.key) {
        // one blow cracks it; the next, a moment later, brings it down and leaves the stubs at top and bottom
        if (this.w.time - sc.at! < 0.25) continue;
        sc.at = this.w.time;
        const px = (g.x + 0.5) * CELL, mid = ((g.y0 + g.y1 + 1) / 2) * CELL, rk = this.w.level.look.wild?.rock ?? ['#7a7f90', '#8a8f98', '#7a7f90', '#8a8f98'];
        const chip = parseInt(rk[2].slice(1), 16), dustTint = parseInt(rk[3].slice(1), 16);
        if (sc.hits === 0) {
          sc.hits = 1;
          sc.img.setTexture(sc.key + 'cracked');
          fx.debris(px, mid, 6, chip, 1);
          fx.dust(px, mid, 6, dir, 1.2, dustTint);
          fx.sparks(px, mid, dir, -0.3, 6, 0xffe0b0, 0.6);
          fx.shake(0.22);
          fx.hitstop(0.04);
          this.w.sfx.play('clang', 0.7, 0.75);
          this.w.hud.toast('It cracks.', 1.6);
          continue;
        }
        sc.img.setTexture(sc.key + 'broken');
        this.wrecks.push(sc.img);
        this.w.level.openGate(g);
        const id = this.placeId!;
        fx.rubble(Array.from({ length: WALL_DEBRIS }, (_, k) => `${id}_debris${k + 1}`), px, g.y0 * CELL, (g.y1 - g.y0 + 1) * CELL, 9, dir, PS);
        for (let y = g.y0; y <= g.y1; y++) fx.dust(px, (y + 0.5) * CELL, 4, dir, 1.6, dustTint);
        fx.sparks(px, (g.y1 - 0.5) * CELL, dir, -0.4, 10, 0xffe0b0, 0.8);
        fx.shake(0.5);
        fx.hitstop(0.07);
        this.w.sfx.play('slam', 0.9, 1.1);
        this.w.hud.toast('A walled-up way.', 2.4);
        this.secrets.splice(i, 1);
        continue;
      }
      this.w.level.openGate(g);
      for (let y = g.y0; y <= g.y1; y++) {
        const px = (g.x + 0.5) * CELL, py = (y + 0.5) * CELL;
        fx.debris(px, py, 7, 0x66806f, 1.5);
        fx.dust(px, py, 4, dir, 1.6, 0x7f9488);
      }
      fx.sparks((g.x + 0.5) * CELL, (g.y1 - 0.5) * CELL, dir, -0.4, 10, 0xffe0b0, 0.8);
      fx.shake(0.5);
      fx.hitstop(0.07);
      this.w.sfx.play('slam', 0.9, 1.1);
      this.w.hud.toast('A walled-up way.', 2.4);
      this.secrets[i].img.destroy();
      this.secrets.splice(i, 1);
    }
    for (let i = this.breakables.length - 1; i >= 0; i--) {
      const b = this.breakables[i];
      if (b.x + b.w / 2 < x0 || b.x - b.w / 2 > x1 || b.y < y0 || b.y - b.h > y1) continue;
      any = true;
      const px = b.x * CELL, py = (b.y - b.h / 2) * CELL;
      const [chips, dust] = this.chips[b.kind];
      fx.debris(px, py, b.kind === 'urn' ? 9 : 12, chips, 1.1);
      fx.dust(px, py, 5, dir, 1.2, dust);
      // a gas bottle lets go of what it held
      if (b.kind === 'urn') fx.dust(px, py, 7, dir, 1.9, 0xd8e8e0);
      fx.sparks(px, py, dir, -0.6, 4, 0xffe0b0, 0.5);
      fx.shake(0.1);
      fx.hitstop(0.025);
      this.w.sfx.play('hit', 0.5, b.kind === 'urn' ? 1.9 : 0.7);
      if (Math.random() < 0.7) this.dropShards(b.x, b.y - 0.5, rndInt(1, 3), dir);
      // the kit's burst frame for a moment, then what is left of it stays on the floor
      const wreck = b.img;
      wreck.setTexture(this.wtex(`p_${b.kind}_burst`));
      this.w.scene.time.delayedCall(90, () => { if (wreck.active) wreck.setTexture(this.wtex(`p_${b.kind}_wreck`)).setDepth(DEPTH.backProps); });
      this.deco.push({ img: wreck, x: b.x, y: b.y });
      this.breakables.splice(i, 1);
    }
    return any;
  }

  // ---- use ---------------------------------------------------------------------------------------------------------------

  private use(t: Thing) {
    const w = this.w, p = w.player, fx = w.fx;
    const px = t.x * CELL, py = (t.y - 1) * CELL;
    if (t.kind === 'mark') {
      this.onMark?.(t.offer, (s, hp) => {
        t.used = true;
        // the crystal is taken; its cradle stays where it stood, dark
        const machine = t.item === 'cradle' ? t.imgs[t.offer.length + 1] : null;
        for (const i of t.imgs) if (i !== machine) i.destroy();
        machine?.setTint(0x6a6a72);
        for (const g of t.tags ?? []) g.destroy();
        t.imgs.length = 0;
        const c = STAT[s].color;
        fx.ring(px, py - 20, 170, c, 0.5, 0.9);
        fx.glow(px, py - 20, 2.6, c, 0.5, 1);
        for (let i = 0; i < 22; i++) fx.ember(px + rnd(-26, 26), py + rnd(-50, 10), rnd(-90, 90), -rnd(60, 240), 1.1, c, 1.6);
        fx.light(px, py, 480, c, 1.2, 0.5);
        w.sfx.play('pickup', 1, 0.8);
        w.hud.toast(`${STAT[s].name} ${statShown(p.stats[s])}. Gear that follows it hits harder, and you have ${hp} more life.`, 3.4);
      });
    } else if (t.kind === 'pedestal' || t.kind === 'loot') {
      if (!t.weapon) return;
      const g = GEAR[t.weapon];
      const si = g.slot === 'skill' ? p.skillSlotFor(t.weapon) : 0;
      const had = g.slot === 'main' ? p.blade : g.slot === 'slam' ? p.slam : g.slot === 'skill' ? p.skills[si] : p.off;
      const hadTier = g.slot === 'main' ? p.bladeTier : g.slot === 'slam' ? 0 : g.slot === 'skill' ? p.skillTier[si] : p.offTier;
      p.equip(t.weapon, t.tier, si);
      w.hud.toast(`${gearName(t.weapon, t.tier)}. ${g.blurb}`, 3.4);
      fx.ring(px, py - 20, 120, 0xffd9a0, 0.35, 0.8);
      fx.glow(px, py - 20, 2, 0xffb060, 0.4, 0.9);
      for (let i = 0; i < 14; i++) fx.ember(px + rnd(-20, 20), py + rnd(-40, 10), rnd(-80, 80), -rnd(60, 200), 0.9, 0xffc080, 1.4);
      fx.light(px, py, 380, 0xffc080, 1, 0.4);
      w.sfx.play('pickup');
      // an opening choice is one or the other: what was not taken goes dark
      if (t.item === 'choice') {
        for (const o of this.things) {
          if (o.item !== 'choice') continue;
          o.item = '';
          if (o === t || !o.weapon) continue;
          o.weapon = null; o.used = true; o.icon!.setVisible(false); o.halo!.setVisible(false);
          fx.dust(o.x * CELL, (o.y - 1.5) * CELL, 6, 0, 1, 0x6a7a80);
        }
      }
      // whatever was in the hand is left in its place
      t.weapon = null;
      if (had) this.show(t, had, hadTier);
      else { t.icon!.setVisible(false); t.halo!.setVisible(false); t.used = true; }
    } else if (t.kind === 'shop') {
      const o = this.offers.get(t)!;
      if (p.shards < t.price) { this.deny(`${o.name} costs ${t.price} embers.`); return; }
      const arms = LOADOUT.finds.filter(k => k !== p.off);
      if (o.item === 'arms' && !arms.length) { this.deny('Nothing here you do not already carry.'); return; }
      if (o.item === 'flask' && p.maxFlasks >= LOADOUT.shopFlaskMax) { this.deny('Your flask can go no deeper.'); return; }
      p.shards -= t.price;
      t.used = true;
      if (o.item === 'arms') this.addPedestal(t.x, t.y - 0.02, pick(arms), true);
      else if (o.item === 'flask') { p.maxFlasks++; p.flasks = p.maxFlasks; }
      else if (o.item === 'vigor') { p.maxHp += 20; p.heal(20); }
      else p.edge += 0.15;
      w.hud.toast(`${o.name}. ${o.blurb}`, 3);
      t.icon!.setVisible(false);
      t.halo!.setVisible(false);
      fx.ring(px, py - 20, 130, o.tint, 0.4, 0.8);
      fx.glow(px, py - 20, 2.2, o.tint, 0.4, 0.9);
      for (let i = 0; i < 16; i++) fx.ember(px + rnd(-20, 20), py + rnd(-40, 10), rnd(-80, 80), -rnd(60, 200), 0.9, o.tint, 1.4);
      fx.light(px, py, 400, o.tint, 1, 0.4);
      w.sfx.play('pickup');
    } else if (t.kind === 'smith') {
      this.askSmith(t);
    } else if (t.kind === 'tutor') {
      this.askTutor(t);
    } else if (t.kind === 'stoker') {
      this.askStoker(t);
    } else if (t.kind === 'gate') {
      const kind = t.gate!.kind, last = w.last;
      let said = 'The gate gives.';
      if (kind === 'paid') {
        const price = this.paidPrice();
        if (p.shards < price) { this.deny(`The door wants ${price} embers. You have ${p.shards}.`); return; }
        p.shards -= price;
        said = 'The door takes its due.';
      } else if (kind === 'speed') {
        if (!last || last.time > last.par) { this.deny(last ? `Shut. It wanted the last level in ${clock(last.par)}; you took ${clock(last.time)}.` : 'Shut. It opens for a level run fast enough.'); return; }
        said = `${clock(last.time)}, with ${clock(last.par)} allowed. The swift door opens.`;
      } else if (kind === 'streak') {
        if (!last || last.streak < last.need) { this.deny(last ? `Shut. It wanted ${last.need} kills in a row without a wound; your best was ${last.streak}.` : 'Shut. It opens for a level fought without a wound.'); return; }
        said = `${last.streak} kills without a wound. The unscathed door opens.`;
      } else if (kind === 'flawless') {
        if (!last || !last.boss || last.wounds > 0) { this.deny(last && last.boss ? `Shut. It wanted ${BOSS.name} beaten without a wound; you took ${last.wounds}.` : 'Shut. It opens for a boss beaten without a wound.'); return; }
        said = `Not a mark on you. The untouched door opens.`;
      } else {
        if (p.keys < 1) { this.deny('Locked. A chest somewhere holds its key.'); return; }
        p.keys--;
      }
      t.used = true;
      w.level.openGate(t.gate!);
      if (t.slide) t.slide.want = 1;
      const gx = t.x * CELL, glint = lerpTint(GATE_TINT[kind]);
      for (let y = t.gate!.y0; y <= t.gate!.y1; y++) fx.sparks(gx, (y + 0.5) * CELL, 0, -1, 5, glint, 0.6);
      fx.dust(gx, t.y * CELL, 8, 0, 1.4, 0x6a6a74);
      fx.shake(0.3);
      fx.light(gx, py, 420, glint, 1, 0.5);
      w.sfx.play('clang', 0.9, 0.7);
      w.sfx.play('door', 0.7);
      w.hud.toast(said, 3);
      for (const i of t.imgs) i.destroy();
      t.imgs.length = 0;
    } else if (t.kind === 'chest') {
      if (t.price > 0 && p.shards < t.price) { this.deny(`This one wants ${t.price} embers.`); return; }
      p.shards -= t.price;
      t.used = true;
      if (t.imgs[1]) { t.imgs[1].destroy(); t.imgs.length = 1; }
      if (t.item === 'key') {
        p.keys++;
        w.hud.toast('A key of cold iron. Some gate is waiting for it.', 3.2);
        w.sfx.play('pickup', 0.8, 1.3);
      } else if (t.item === 'cursed') {
        // a hard bargain: a third of the life you have, for a whetted blade and a heap of embers
        p.hp = Math.max(1, Math.round(p.hp * 0.65));
        p.hurtFlash = 1;
        p.edge += 0.15;
        this.dropLoot(this.beside(t), t.y, 1);
        this.dropSlivers(t.x, t.y, MARKS.cursedSlivers);
        if (META.enabled) this.dropKindling(t.x, t.y, META.chestDrop);
        this.dropShards(t.x, t.y - 0.8, rndInt(30, 40));
        fx.blood(px, py - 30, 0, -1, 1.2, 1);
        fx.ring(px, py, 220, 0xc080ff, 0.5, 0.9);
        w.sfx.play('hurt', 0.7, 0.8);
        w.hud.toast('It bites. The Wakeblade drinks it in.', 3);
      } else if (t.item === 'speed') {
        // the swift door's vault: a whole Mark
        this.addMark(this.beside(t), t.y, STATS);
        this.dropShards(t.x, t.y - 0.8, rndInt(REST.vaultEmbers[0], REST.vaultEmbers[1]));
        if (META.enabled) this.dropKindling(t.x, t.y, META.chestDrop);
        w.hud.toast('For the quick: a Mark, and embers.', 3);
      } else if (t.item === 'streak') {
        // the unscathed door's vault: a piece of the finest make, and half a Mark in slivers
        this.dropGear(this.beside(t), t.y, ['sword', 'bow', 'shield'], 2);
        this.dropSlivers(t.x, t.y, 2);
        this.dropShards(t.x, t.y - 0.8, rndInt(REST.vaultEmbers[0], REST.vaultEmbers[1]));
        if (META.enabled) this.dropKindling(t.x, t.y, META.chestDrop);
        w.hud.toast('For the unhurt: arms of the finest make.', 3);
      } else if (t.item === 'flawless') {
        // the untouched door's vault, behind a boss beaten without a wound: the best the run gives
        this.addMark(this.beside(t), t.y, STATS);
        this.dropGear(t.x - (this.beside(t) - t.x), t.y, ['sword', 'bow', 'shield'], 2);
        this.dropSlivers(t.x, t.y, 2);
        this.dropShards(t.x, t.y - 0.8, rndInt(REST.vaultEmbers[0] * 2, REST.vaultEmbers[1] * 2));
        if (META.enabled) this.dropKindling(t.x, t.y, META.chestDrop * 2);
        w.hud.toast('For the untouched: a Mark, and arms of the finest make.', 3.4);
      }
      t.imgs[0].setTexture(this.ftex('p_chestOpen'));
      this.dropShards(t.x, t.y - 0.8, rndInt(22, 32));
      fx.ring(px, py, 150, 0xffd9a0, 0.4, 0.8);
      fx.glow(px, py, 2.6, 0xffc070, 0.5, 1);
      fx.sparks(px, py, 0, -1, 18, 0xffd9a0, 0.8);
      fx.light(px, py, 460, 0xffc880, 1.2, 0.5);
      fx.shake(0.16);
      w.sfx.play('chest');
      // the gun and the sigil are finds: always in a secret room's chest or a paid strongbox, now and then in a plain one
      // then, in a plain chest, more often than not a blade, bow, shield or slam brand
      const sure = t.item === 'paid' || t.item === 'secret';
      const side = this.beside(t);
      if (t.item === 'key' || t.item === 'cursed' || t.item === 'speed' || t.item === 'streak' || t.item === 'flawless') { /* nothing more */ }
      else if ((sure || Math.random() < LOADOUT.chestFindChance) && this.dropGear(side, t.y, LOADOUT.finds, sure ? 1 : 0, true)) { /* a find */ }
      else if (Math.random() < LOADOUT.chestGearChance && this.dropLoot(side, t.y)) { /* gear */ }
      else if (p.maxFlasks < 4) { p.maxFlasks++; p.flasks = p.maxFlasks; w.hud.toast('The flask deepens. One more draught.', 2.6); }
      else { p.heal(40); w.hud.toast('Warmth returns.', 2); }
    } else if (t.kind === 'fountain') {
      t.used = true;
      p.heal(p.maxHp);
      p.flasks = p.maxFlasks;
      t.imgs[1].setAlpha(0); // drunk dry
      fx.ring(px, py, 170, 0x7dffb0, 0.5, 0.8);
      for (let i = 0; i < 26; i++) fx.ember(px + rnd(-50, 50), py + rnd(-20, 50), 0, -rnd(80, 220), 1.3, 0x7dffb0, 1.5);
      fx.light(px, py, 520, 0x60ffa0, 1.2, 0.7);
      w.sfx.play('heal');
      w.hud.toast('Wounds close. The flask is full.', 2.4);
    } else if (t.kind === 'tele') {
      const others = this.teles.filter(o => o !== t && this.woken.has(o));
      if (!others.length) { w.hud.toast('No other waystone is awake yet. Find one and walk up to it.', 2.6); return; }
      if (this.onWaystone) this.onWaystone({ x: t.x, y: t.y }, others.map(o => ({ x: o.x, y: o.y })), i => this.travel(t, others[i]));
      else this.travel(t, others[0]);
    } else if (t.kind === 'door') {
      t.used = true;
      if (t.item === 'sealed') { p.heal(p.maxHp); p.flasks = p.maxFlasks; w.hud.toast('The sealed way is kinder. Wounds close.', 2.4); }
      w.sfx.play('door');
      this.onExit?.();
    }
  }

  /** Steps the hero from one waystone to another, with the light of it at both ends. */
  private travel(from: Thing, to: Thing) {
    const w = this.w, p = w.player, fx = w.fx;
    const px = from.x * CELL, py = (from.y - 1) * CELL;
    fx.ring(px, py, 160, 0x8fb8ff, 0.4, 0.9);
    fx.glow(px, py, 2.4, 0x6090ff, 0.4, 1);
    this.pads.get(from)?.flare();
    this.pads.get(to)?.flare();
    p.teleport(to.x, w.level.stepAt(to.x, to.y)?.top ?? to.y);
    const tx = to.x * CELL, ty = (to.y - 1) * CELL;
    fx.ring(tx, ty, 180, 0x8fb8ff, 0.5, 0.9);
    fx.glow(tx, ty, 2.8, 0x6090ff, 0.5, 1);
    for (let i = 0; i < 20; i++) fx.ember(tx + rnd(-30, 30), ty + rnd(-50, 40), rnd(-60, 60), -rnd(40, 200), 1, 0x9fc0ff, 1.5);
    fx.light(tx, ty, 520, 0x7fa8ff, 1.3, 0.5);
    w.sfx.play('tele');
    this.onTeleport?.();
  }

  /** A waystone the hero has come near wakes: its slot lights, and from now on it can be travelled to. */
  private wake(t: Thing) {
    const w = this.w, fx = w.fx, x = t.x * CELL, y = (t.y - 1.2) * CELL;
    this.woken.add(t);
    const pad = this.pads.get(t);
    if (pad) pad.wake();
    else t.imgs[1].setTint(WAYSTONE.wakeTint);
    fx.ring(x, y, 130, 0x8fb8ff, 0.35, 0.8);
    fx.light(x, y, 420, 0x7fa8ff, 1, 0.6);
    for (let i = 0; i < 12; i++) fx.ember(x + rnd(-24, 24), y + rnd(-30, 30), rnd(-40, 40), -rnd(40, 160), 1, 0x9fc0ff, 1.2);
    w.sfx.play('tele', 0.35, 1.4);
    w.hud.toast(this.woken.size === 1 ? 'Waystone awake. Wake another, and you can travel between them.' : 'Waystone awake.', 2.6);
  }

  /** The waystones, woken or not, for the map. */
  waystones(): { x: number; y: number; awake: boolean }[] {
    return this.teles.map(t => ({ x: t.x, y: t.y, awake: this.woken.has(t) }));
  }

/** What the paid door in this level costs. */
  private paidPrice(): number {
    return REST.paidDoor + REST.paidDoorPerDepth * this.w.depthIndex;
  }

  /** The Temperer lifts the blade or the off-hand one tier, for embers. */
  private askSmith(t: Thing) {
    const w = this.w, p = w.player, d = w.depthIndex;
    const rows = [p.blade, p.off].filter((id): id is string => !!id).map(id => {
      const g = GEAR[id], main = g.slot === 'main', tier = main ? p.bladeTier : p.offTier;
      const price = tier < 2 ? REST.smith[tier] + REST.smithPerDepth[tier] * d : 0;
      const off = tier >= 2 ? 'As fine as it can be made' : g.kind === 'shield' && !g.rule ? 'A plain plate has nothing to temper' : p.shards < price ? `${price - p.shards} embers short` : '';
      return { id, g, main, tier, price, off };
    });
    const cards: Card[] = rows.map(r => ({
      title: r.g.name,
      css: r.g.base ? '#ffd9a0' : css(lerpTint(r.g.tint)),
      off: r.off,
      body: r.tier >= 2 ? `<div class="pts"><b>${gearName(r.id, r.tier)}</b></div><p>${r.g.blurb}</p>`
        : `<div class="pts">${gearName(r.id, r.tier)} &rarr; <b>${gearName(r.id, r.tier + 1)}</b></div><p>${r.g.blurb}</p>
          <div class="what">Its damage${r.g.effect ? ', and what it leaves on a foe' : ''}</div><ul><li><b>&times;${TIER_MULT[r.tier].toFixed(2)} &rarr; &times;${TIER_MULT[r.tier + 1].toFixed(2)}</b></li></ul>
          <div class="life cost">${r.price} embers <span>you have ${p.shards}</span></div>`,
    }));
    this.talk(t, done => w.hud.cards('The Temperer', 'Embers for a finer make: a tempered piece hits harder.', cards, i => {
      done();
      const r = rows[i];
      p.shards -= r.price;
      if (r.main) p.bladeTier = r.tier + 1; else p.offTier = r.tier + 1;
      this.cue(t, 'deal');
      const px = (t.x + 0.9) * CELL, py = (t.y - 0.9) * CELL, fx = w.fx;
      fx.sparks(px, py, 0, -1, 26, 0xffd9a0, 1.2);
      fx.ring(px, py, 120, 0xffb060, 0.3, 0.8);
      fx.light(px, py, 460, 0xffb060, 1.3, 0.5);
      fx.shake(0.25);
      w.sfx.play('clang', 1, 1.2);
      w.sfx.play('pickup', 0.8, 0.9);
      w.hud.toast(`${gearName(r.id, r.tier + 1)}. It will not go back.`, 3);
    }));
  }

  /** The Old Hand teaches one knack of the few laid out; the same few however often the hero asks. */
  private askTutor(t: Thing) {
    const w = this.w, p = w.player;
    if (!this.knackOffer) {
      const rng = new Rng((w.level.seed ^ 0x2545f491) >>> 0);
      this.knackOffer = Object.keys(KNACKS).filter(k => !p.has(k) && knackOpen(k)).map(k => ({ k, r: rng.next() })).sort((a, b) => a.r - b.r).slice(0, REST.knackOffers + (boon('lesson') ? 1 : 0)).map(o => o.k);
    }
    const offer = this.knackOffer;
    if (!offer.length) { this.deny('The Old Hand has nothing left to teach you.'); return; }
    const cards: Card[] = offer.map(k => ({ title: KNACKS[k].name, css: css(KNACKS[k].tint), off: '', body: `<p>${KNACKS[k].blurb}</p>` }));
    const full = REST.knackCap > 0 && p.knacks.length >= REST.knackCap;
    const sub = full ? `You hold ${REST.knackCap} knacks, as many as anyone can. Learn another and one of them gives way.`
      : `One knack, and it stays with you. You know ${p.knacks.length ? p.knacks.map(k => KNACKS[k].name).join(', ') : 'none yet'}.`;
    this.talk(t, done => w.hud.cards('The Old Hand', sub, cards, i => {
      const k = offer[i];
      // a full head: choose which knack makes room
      if (full) {
        const held = p.knacks.slice();
        w.hud.cards('Which gives way?', `To make room for ${KNACKS[k].name}.`, held.map(h => ({ title: KNACKS[h].name, css: css(KNACKS[h].tint), off: '', body: `<p>${KNACKS[h].blurb}</p>` })), j => {
          p.forget(held[j]);
          taught(k, done);
        }, 'keep them all');
      } else taught(k, done);
    }));
    const taught = (k: string, done: () => void) => {
      done();
      const c = KNACKS[k].tint, px = t.x * CELL, py = (t.y - 1.2) * CELL, fx = w.fx;
      p.learn(k);
      t.used = true;
      this.cue(t, 'deal');
      fx.ring(px, py, 170, c, 0.5, 0.9);
      for (let n = 0; n < 22; n++) fx.ember(px + rnd(-30, 30), py + rnd(-50, 40), rnd(-80, 80), -rnd(60, 220), 1.1, c, 1.5);
      fx.light(px, py, 480, c, 1.2, 0.5);
      w.sfx.play('pickup', 1, 0.75);
      w.hud.toast(`${KNACKS[k].name}. ${KNACKS[k].blurb}`, 3.6);
    };
  }

  /** The Stoker takes the kindling carried into the fire, for good, and sells what the fire has earned. */
  private askStoker(t: Thing) {
    const w = this.w, p = w.player, fx = w.fx, px = t.x * CELL, py = (t.y - 1.1) * CELL;
    const brought = p.kindling;
    if (brought > 0) {
      save.bank(brought);
      p.kindling = 0;
      this.cue(t, 'deal');
      fx.ring(px, py, 150, KINDLE, 0.45, 0.9);
      for (let n = 0; n < 18; n++) fx.ember(px + rnd(-26, 26), py + rnd(-30, 40), rnd(-60, 60), -rnd(60, 220), 1.1, KINDLE, 1.5);
      fx.light(px, py, 460, KINDLE, 1.2, 0.5);
      w.sfx.play('pickup', 0.9, 0.7);
    }
    const said = brought > 0 ? `${brought} kindling goes into the fire, and stays there whatever becomes of you. ` : '';
    const show = (done: () => void, lead: string) => {
      const list = forSale(), have = save.data.kindling;
      if (!list.length) { done(); w.hud.toast(`${lead}The fire holds ${have} kindling, and there is nothing left to buy with it.`, 3.4); return; }
      const cards: Card[] = list.map(u => ({
        title: u.name, css: css(lerpTint(u.tint)), off: have < u.price ? `${u.price - have} short` : '',
        body: `<div class="tag">${u.tag}</div><p>${u.blurb}</p><div class="life cost">${u.price} kindling</div>`,
      }));
      w.hud.cards('The Stoker', `${lead}The fire holds <b>${have}</b> kindling. What it buys is yours in every run to come.`, cards, i => {
        const u = list[i];
        if (!save.buy(u.id, u.price)) return;
        this.cue(t, 'deal');
        fx.ring(px, py, 190, u.tint, 0.5, 0.9);
        fx.light(px, py, 520, u.tint, 1.3, 0.6);
        w.sfx.play('pickup', 1, 0.6);
        w.sfx.play('clang', 0.5, 1.5);
        // the stall stays open: the list is laid out again without what was bought
        show(done, `${u.name}, for good. `);
      }, 'leave', true);
    };
    this.talk(t, done => show(done, said));
    if (!this.onAsk && brought > 0) w.hud.toast(said, 3);
  }

  private takeSliver(t: Thing) {
    const w = this.w, p = w.player, fx = w.fx, px = t.x * CELL, py = (t.y - 0.8) * CELL;
    t.used = true;
    for (const i of t.imgs) i.destroy();
    t.imgs.length = 0;
    p.slivers++;
    fx.ring(px, py, 70, 0xfff0d0, 0.3, 0.8);
    for (const s of STATS) for (let i = 0; i < 4; i++) fx.ember(px + rnd(-10, 10), py + rnd(-10, 10), rnd(-70, 70), -rnd(40, 160), 0.8, STAT[s].color, 1.3);
    w.sfx.play('pickup', 0.7, 1.5);
    if (p.slivers >= MARKS.sliversPerMark) {
      // enough of them knit into a Mark where the last one lay
      p.slivers -= MARKS.sliversPerMark;
      this.addMark(t.x, t.y, STATS, false);
      fx.glow(px, py - 20, 2.2, 0xfff0d0, 0.5, 0.9);
      fx.light(px, py, 420, 0xfff0d0, 1.1, 0.5);
      w.hud.toast('The slivers knit into a Mark.', 2.6);
    } else w.hud.toast(`A sliver of a Mark: ${p.slivers} of ${MARKS.sliversPerMark}.`, 2.2);
  }

  private label(t: Thing): string {
    const p = this.w.player;
    switch (t.kind) {
      case 'pedestal':
      case 'loot':
        if (!t.weapon) return '';
        else {
          const g = GEAR[t.weapon];
          if (g.slot === 'skill') {
            const si = p.skillSlotFor(t.weapon), had = p.skills[si], key = si ? 'E' : 'Q';
            return `${had ? `Swap the ${GEAR[had].name} in ${key} for` : `Take into ${key}`} the ${gearName(t.weapon, t.tier)} (${g.stats.map(s => STAT[s].name).join(' or ')}): ${g.blurb}`;
          }
          const had = g.slot === 'main' ? p.blade : g.slot === 'slam' ? p.slam : p.off;
          return `${had ? 'Swap for' : 'Take'} the ${gearName(t.weapon, t.tier)} (${g.stats.map(s => STAT[s].name).join(' or ')}): ${g.blurb}`;
        }
      case 'chest': return t.item === 'cursed' ? 'Open the cursed chest (it will hurt)' : t.price ? `Open for ${t.price} embers` : t.item === 'speed' || t.item === 'streak' || t.item === 'flawless' ? 'Open the vault chest' : 'Open';
      case 'shop': { const o = this.offers.get(t)!; return `${o.name} for ${t.price} embers`; }
      case 'gate': {
        const kind = t.gate!.kind, last = this.w.last;
        if (kind === 'paid') return `Open for ${this.paidPrice()} embers`;
        if (kind === 'speed') return last && last.time <= last.par ? 'Open the swift door' : last ? `The swift door: ${clock(last.par)} or better, and you took ${clock(last.time)}` : 'The swift door: shut';
        if (kind === 'streak') return last && last.streak >= last.need ? 'Open the unscathed door' : last ? `The unscathed door: ${last.need} kills without a wound, and your best was ${last.streak}` : 'The unscathed door: shut';
        if (kind === 'flawless') return last && last.boss && last.wounds === 0 ? 'Open the untouched door' : last && last.boss ? `The untouched door: ${BOSS.name} without a wound, and you took ${last.wounds}` : 'The untouched door: shut';
        return p.keys > 0 ? 'Unlock' : 'Locked';
      }
      case 'smith': return 'Have the Temperer work on your arms';
      case 'tutor': return 'Learn a knack from the Old Hand';
      case 'stoker': return p.kindling > 0 ? `Hand ${p.kindling} kindling to the Stoker` : 'See what the Stoker keeps';
      case 'kindle': return '';
      case 'fountain': return 'Drink';
      case 'tele': return this.woken.has(t) ? (this.woken.size > 1 ? 'Travel to another waystone' : 'Waystone (wake another to travel)') : '';
      case 'door': return t.item === 'sealed' ? 'Descend by the sealed way' : 'Descend';
      case 'mark': return `Take the Mark: ${t.offer.map(s => STAT[s].name).join(t.offer.length > 2 ? ', ' : ' or ')}`;
      case 'sliver': return '';
    }
  }

  // ---- frame ---------------------------------------------------------------------------------------------------------------

  update(dt: number) {
    const w = this.w, p = w.player, b = p.body, L = w.level, fx = w.fx, time = w.time;

    // the place's gates: the automatic ones open for whoever comes near, and shut once nobody is in the doorway
    for (const s of this.slides) {
      // only the ones near the hero are drawn
      const seen = Math.abs(b.x - s.x) < 34 && Math.abs(b.y - s.y0) < 22;
      if (seen !== s.seen) { s.seen = seen; s.imgs[2].setVisible(seen); s.imgs[3].setVisible(seen); this.setSlide(s); }
      if (s.auto) {
        const cx = s.x + 0.5, open = s.k > 0 ? 1 : 0;
        const near = (x: number, y: number, r: number) => Math.abs(x - cx) < r && y > s.y0 - 0.5 && y - 1.8 < s.y0 + s.h + 0.5;
        let want = 0;
        if (Math.abs(b.x - cx) < 40) {
          if (!p.dead && near(b.x, b.y, open ? SIDE_SHUT[0] : SIDE_OPEN[0])) want = 1;
          else for (const e of w.enemies) if (!e.dead && e.awake && near(e.body.x, e.body.y, open ? SIDE_SHUT[1] : SIDE_OPEN[1])) { want = 1; break; }
        }
        if (want !== s.want && Math.abs(b.x - cx) < 16 && Math.abs(b.y - s.y0) < 10) w.sfx.play('door', want ? 0.22 : 0.16, want ? 1.6 : 1.3);
        s.want = want;
      }
      if (s.k !== s.want) {
        s.k = s.want > s.k ? Math.min(s.want, s.k + dt / 0.3) : Math.max(s.want, s.k - dt / 0.45);
        this.setSlide(s);
      }
    }

    // shards fall, settle, then fly to the hero
    for (let i = this.shards.length - 1; i >= 0; i--) {
      const s = this.shards[i];
      s.t += dt;
      const dx = b.x - s.x, dy = b.y - 0.9 - s.y, d = Math.hypot(dx, dy);
      if (!p.dead && (s.t > 0.55 || s.rest) && d < 6.5) {
        const pull = 70 * clamp01(1.2 - d / 6.5) + 30;
        s.vx = lerp(s.vx, (dx / d) * 24, clamp01(pull * dt * 0.1));
        s.vy = lerp(s.vy, (dy / d) * 24, clamp01(pull * dt * 0.1));
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.rest = false;
        if (d < 0.6) {
          p.shards++;
          fx.glow(s.x * CELL, s.y * CELL, 0.5, 0xffc070, 0.16, 0.8);
          w.sfx.play('shard', 0.7, 1 + Math.random() * 0.4);
          s.img.destroy();
          this.shards.splice(i, 1);
          continue;
        }
      } else if (!s.rest) {
        s.vy += 46 * dt;
        const nx = s.x + s.vx * dt, ny = s.y + s.vy * dt;
        if (L.solid(Math.floor(nx), Math.floor(s.y))) s.vx *= -0.5; else s.x = nx;
        if (L.solid(Math.floor(s.x), Math.floor(ny)) || (s.vy > 0 && Math.floor(s.y) < Math.floor(ny) && L.oneWayTop(Math.floor(s.x), Math.floor(ny)))) {
          if (s.vy > 0) { s.vy *= -0.4; s.vx *= 0.6; if (Math.abs(s.vy) < 2.5) { s.rest = true; s.vy = 0; s.vx = 0; } } else s.vy = 0;
        } else s.y = ny;
      }
      s.img.setPosition(s.x * CELL, s.y * CELL - (s.rest ? 6 + Math.sin(time * 5 + i) * 2 : 0));
      s.img.rotation += dt * (s.rest ? 1.5 : 9);
      if (Math.random() < 0.04) fx.ember(s.x * CELL, s.y * CELL - 6, 0, -30, 0.5, 0xffb054, 0.8);
    }

    // waystones wake as the hero comes near
    if (!p.dead) for (const t of this.teles) if (!this.woken.has(t) && Math.abs(t.x - b.x) < WAYSTONE.wakeX && Math.abs(t.y - b.y) < WAYSTONE.wakeY) this.wake(t);

    // fixtures in reach
    this.denyT -= dt;
    let best: Thing | null = null, bestD = Infinity;
    for (const t of this.things) {
      if (t.used || p.dead) continue;
      if (t.kind === 'sliver') {
        if (Math.abs(t.x - b.x) < 0.9 && Math.abs(t.y - b.y) < 1.4) this.takeSliver(t);
        continue;
      }
      if (t.kind === 'kindle') {
        if (Math.abs(t.x - b.x) < 0.9 && Math.abs(t.y - b.y) < 1.4) {
          t.used = true;
          for (const i of t.imgs) i.destroy();
          t.imgs.length = 0;
          p.kindling++;
          fx.ring(t.x * CELL, (t.y - 0.7) * CELL, 60, KINDLE, 0.3, 0.8);
          for (let n = 0; n < 6; n++) fx.ember(t.x * CELL + rnd(-8, 8), (t.y - 0.7) * CELL, rnd(-50, 50), -rnd(40, 150), 0.8, KINDLE, 1.2);
          w.sfx.play('pickup', 0.6, 1.8);
          if (p.kindling === 1) w.hud.toast('Kindling. Carry it to a rest stop and it is kept; fall, and it is lost.', 3.6);
        }
        continue;
      }
      const d = Math.abs(t.x - b.x) + Math.abs(t.y - b.y) * 0.6;
      if (d < (t.kind === 'mark' ? MARK_TAG.reach : 1.7) && d < bestD && Math.abs(t.y - b.y) < 1.6) { bestD = d; best = t; }
    }
    if (best) {
      const text = this.label(best);
      if (text) {
        w.hud.prompt(text);
        if (w.input.hit('interact')) this.use(best);
      }
    }

    // spikes
    this.spikeHurtT -= dt;
    if (!p.dead && this.spikeHurtT <= 0) {
      for (const s of L.spikes) {
        if (Math.abs(b.x - (s.x + 0.5)) < 0.7 && b.y > s.y + 0.5 && b.y <= s.y + 1.02 && !p.rolling) {
          if (p.damage(14, b.x - p.facing, w, 6)) { b.vy = -13; this.spikeHurtT = 0.5; }
          break;
        }
      }
    }
  }

  /**
   * A keeper's play (NPC_PLAY): works while the hero is away, greets him as he comes near, turns to him (all but the
   * Temperer, who keeps to his anvil), talks while his menu is open and acts out the deal; each pose lands with a
   * little squash, and he breathes and rocks on his feet throughout.
   */
  private perform(t: Thing, dt: number) {
    const fig = t.imgs[0], who = fig?.getData('who') as string, play = NPC_MOVES[who];
    if (!play || !fig.texture.key.startsWith('npc_pose_')) return;
    const w = this.w, b = w.player.body, s = fig.getData('s') as number, now = w.time;
    const a = (t.act ??= { mode: 'work', seq: play.work, i: -1, left: 0, greeted: -1e9, pop: 0, f0: fig.flipX });
    const close = Math.abs(t.x - b.x) < NPC_PLAY.greetAt && Math.abs(t.y - b.y) < 3;
    // a menu left with Esc closes without a word to him
    if (this.talking === t && !w.hud.choosing) this.talking = null;
    const rest = (): Act['mode'] => (this.talking === t ? 'talk' : close ? 'idle' : 'work');
    if (this.talking === t) { if (a.mode !== 'talk' && a.mode !== 'deal') this.cue(t, 'talk'); }
    else if (a.mode === 'talk') this.cue(t, rest());
    else if (close) { if (a.mode === 'work') this.cue(t, now - a.greeted > NPC_PLAY.greetAgain ? 'greet' : 'idle'); }
    else if (a.mode === 'idle') this.cue(t, 'work');
    if (close) a.greeted = now;
    a.left -= dt;
    if (a.left <= 0) {
      a.i++;
      if (a.i >= a.seq.length) {
        if (a.mode === 'greet' || a.mode === 'deal') this.cue(t, rest());
        a.i = 0;
      }
      const [pose, secs, cue] = a.seq[a.i];
      a.left = secs * (a.mode === 'work' || a.mode === 'idle' ? rnd(0.85, 1.2) : 1);
      const key = `npc_pose_${who}_${pose}`;
      if (fig.texture.key !== key) { fig.setTexture(key); a.pop = 0.7; }
      if (cue === 'blow') { this.blow(t); a.pop = 1; }
    }
    if (who !== 'temperer') fig.setFlipX(a.mode === 'work' ? a.f0 : b.x < t.x);
    a.pop = Math.max(0, a.pop - dt / 0.18);
    const sq = NPC_PLAY.pop * a.pop * a.pop;
    fig.setScale(s * (1 + sq), s * (1 - sq + NPC_PLAY.breathe * Math.sin(t.t * 1.6)));
    fig.setRotation(NPC_PLAY.sway * Math.sin(t.t * 0.7));
  }

  /** The Temperer's hammer lands on the anvil: sparks off its face, a flash, and a ring the hero hears from near by. */
  private blow(t: Thing) {
    const w = this.w, f = t.imgs[0].flipX ? -1 : 1, hx = t.x * CELL + f * (NPC_ART.anvil - 3), hy = t.y * CELL - shopArt.anvil.h - 2;
    const d = Math.hypot(t.x - w.player.body.x, t.y - w.player.body.y);
    w.fx.sparks(hx, hy, 0, -1, 9, 0xffd9a0, 0.7);
    w.fx.light(hx, hy, 240, 0xffb060, 0.7, 0.2);
    if (d < 14) w.sfx.play('clang', 0.2 * (1 - d / 14), rnd(1.3, 1.5));
  }

  /** Stands a look's own set dressing along its rooms' floors (LOOK_DRESS). */
  private dressRooms(look: Look, img: (key: string, x: number, y: number, depth: number, ox: number, oy: number) => Phaser.GameObjects.Image) {
    const L = this.w.level, dress = look.pieces!.dress, D = LOOK_DRESS, scene = this.w.scene;
    const names = Object.keys(dress).filter(n => scene.textures.exists(dressKey(look.id, n)) && (D.weights[n] ?? 1) > 0);
    if (!names.length) return;
    const total = names.reduce((a, n) => a + (D.weights[n] ?? 1), 0);
    const halls = new Set(L.halls().map(h => h.uid));
    const busy = [...L.markers.map(m => ({ x: m.x + 0.5, y: m.y + 1 })), ...L.props.filter(p => p.kind !== 'torch' && p.kind !== 'banner' && p.kind !== 'chain').map(p => ({ x: p.x, y: p.y }))];
    const free = (x0: number, x1: number, y: number) => !busy.some(b => Math.abs(b.y - y) < 3 && b.x > x0 - D.clear && b.x < x1 + D.clear);
    const air = (x0: number, x1: number, y0: number, y1: number) => {
      for (let y = Math.floor(y0); y <= Math.floor(y1); y++) for (let x = Math.floor(x0); x <= Math.floor(x1 - 0.01); x++) if (!L.standable(x, y) && L.solid(x, y)) return false;
      return true;
    };
    for (let y = 1; y < L.h - 1; y++) {
      let x = 0;
      while (x < L.w) {
        const floor = (cx: number) => L.standable(cx, y) && L.solid(cx, y + 1) && !L.solid(cx, y);
        if (!floor(x)) { x++; continue; }
        let end = x;
        while (end < L.w && floor(end)) end++;
        const room = L.roomOf(x, y);
        if (room && !halls.has(room.uid) && end - x >= 4) {
          for (let c = x + 1; c < end - 1; c++) {
            if (hash2(c, y, 707) > 1 / D.every) continue;
            let r = hash2(c, y, 709) * total, name = names[0];
            for (const n of names) { r -= D.weights[n] ?? 1; if (r <= 0) { name = n; break; } }
            const d = dress[name], wc = d.w / 128, hc = d.h / 128;
            const x0 = c, x1 = c + wc, foot = y + 1;
            if (x1 > end || !free(x0, x1, foot)) continue;
            const wall = d.wall, cy = foot - D.wallUp;
            if (!(wall ? air(x0, x1, cy - hc / 2, cy + hc / 2) : air(x0, x1, foot - hc, foot - 0.01))) continue;
            const im = img(dressKey(look.id, name), (x0 + x1) / 2, wall ? cy : foot, DEPTH.backProps - 0.6, 0.5, wall ? 0.5 : 1).setScale(CELL / 128).setFlipX(hash2(c, y, 711) < 0.5 && name !== 'stairs');
            this.deco.push({ img: im, x: (x0 + x1) / 2, y: foot });
            busy.push({ x: (x0 + x1) / 2, y: foot });
            c += Math.ceil(wc) + 3;
          }
        }
        x = end;
      }
    }
  }

  /** Per-frame animation and lights (the simulation may step zero or several times a frame). */
  render(dt: number) {
    const w = this.w, p = w.player, b = p.body, fx = w.fx, time = w.time;
    for (const t of this.things) {
      t.t += dt;
      const near = Math.abs(t.x - b.x) < 26 && Math.abs(t.y - b.y) < 16;
      if (t.icon && (t.weapon || (t.kind === 'shop' && !t.used))) {
        const bob = Math.sin(t.t * 2.2) * 0.1;
        t.icon.setPosition(t.x * CELL, (t.y - 1.55 + bob) * CELL).setRotation(Math.sin(t.t * 1.1) * 0.12);
        t.halo!.setPosition(t.x * CELL, (t.y - 1.55 + bob) * CELL).setAlpha(0.4 + 0.15 * Math.sin(t.t * 3));
        if (near) w.lighting.add(t.x * CELL, (t.y - 1.5) * CELL, 220, 0xffc080, 0.26);
      }
      if (t.kind === 'mark' && !t.used && near) {
        // the crystal bobs in its cradle's arms; a light for each stat it offers circles it
        const n = t.offer.length, k = markArt.scale * (n > 2 ? 1 : MARK_TAG.split), C = markArt.crystal;
        const cx = t.x * CELL + C.dx * k / markArt.scale, cy = t.y * CELL + C.dy * k / markArt.scale + Math.sin(t.t * 1.8) * 3;
        t.imgs[0].setPosition(cx, cy).setRotation(Math.sin(t.t * 0.9) * 0.05);
        for (let i = 0; i < n; i++) {
          const a = t.t * 1.7 + (i / n) * TAU;
          t.imgs[i + 1].setPosition(cx + Math.cos(a) * 24, cy + Math.sin(a) * 10).setAlpha(0.8 + 0.2 * Math.sin(a)).setScale(0.2 + 0.06 * Math.sin(a));
          if (Math.random() < 0.1) fx.ember(cx + Math.cos(a) * 24, cy + Math.sin(a) * 10, 0, -30, 0.7, STAT[t.offer[i]].color, 1.1);
        }
        w.lighting.add(cx, cy, 230, n > 2 ? 0xffe8c8 : STAT[t.offer[Math.floor(t.t * 0.8) % n]].color, 0.3);
        // the crystal's glow breathes through its stats' colours, and sparks of them rise off it
        const now = STAT[t.offer[Math.floor(t.t * 1.3) % n]].color;
        t.imgs[n + 2].setPosition(cx, cy).setTint(now).setAlpha(0.4 + 0.15 * Math.sin(t.t * 5.3));
        if (Math.random() < 0.5) fx.ember(cx + rnd(-8, 8), cy + rnd(-16, 16), rnd(-12, 12), -rnd(40, 110), 0.6, STAT[t.offer[Math.floor(Math.random() * n)]].color, 1.6);
        w.lighting.add(cx, cy, 200, now, 0.35);
        // its name, clearer the closer he comes
        const dist = Math.hypot(t.x - b.x, (t.y - b.y) * 1.4), vis = Math.min(1, Math.max(0, (MARK_TAG.showAt - dist) / (MARK_TAG.showAt - MARK_TAG.fullAt)));
        const top = t.item === 'cradle' ? t.y * CELL - markArt.height * k / markArt.scale - 6 : cy - 30;
        t.tags?.forEach((g, i) => g.setPosition(cx, top - 16 + i * 16).setAlpha(vis * (i ? 0.85 : 1)));
      } else if (t.kind === 'sliver' && !t.used && near) {
        const cx = t.x * CELL, cy = (t.y - 0.8 + Math.sin(t.t * 2.6) * 0.08) * CELL, c = STAT[STATS[Math.floor(t.t * 1.5) % 3]].color;
        t.imgs[0].setPosition(cx, cy).setRotation(t.t * 1.2);
        t.imgs[1].setPosition(cx, cy).setTint(c).setAlpha(0.45 + 0.2 * Math.sin(t.t * 4));
      }
      if (t.kind === 'kindle' && !t.used && near) {
        const cx = t.x * CELL, cy = (t.y - 0.7 + Math.sin(t.t * 3) * 0.07) * CELL;
        t.imgs[0].setPosition(cx, cy).setScale(0.55, 0.55 * (1 + 0.1 * Math.sin(t.t * 9)));
        t.imgs[1].setPosition(cx, cy).setAlpha(0.4 + 0.2 * Math.sin(t.t * 5));
      } else if (t.kind === 'stoker' && near) {
        // the furnace breathes on the Stoker's back
        const drawn = t.imgs[0].texture.key !== 'npc_stoker', s = t.imgs[0].getData('s') as number;
        const f = t.imgs[0].flipX ? -1 : 1, hx = t.x * CELL - f * (drawn ? 18 : 25), hy = t.y * CELL - (drawn ? 65 : 53), k = 0.8 + 0.2 * Math.sin(t.t * 3.1) * Math.sin(t.t * 1.3);
        t.imgs[0].setScale(s, s * (1 + 0.012 * Math.sin(t.t * 1.5)));
        t.imgs[1].setPosition(hx, hy).setAlpha(0.34 * k);
        w.lighting.add(hx, hy, 280, KINDLE, 0.32 * k);
        if (Math.random() < 0.1) fx.ember(hx + rnd(-10, 10), hy - 30, rnd(-14, 14), -rnd(40, 110), 1, KINDLE, 1);
      }
      if (t.kind === 'smith' && near) {
        // breathing, and the bar on the anvil throwing its light
        const s = t.imgs[0].getData('s') as number, drawnAnvil = t.imgs[2]?.texture.key === 'ws_anvil';
        const onAnvil = t.imgs.length > 2 ? NPC_ART.anvil + (drawnAnvil ? -3 : 4) : 42, faceH = drawnAnvil ? shopArt.anvil.h + 2 : 43;
        const f = t.imgs[0].flipX ? -1 : 1, hx = t.x * CELL + f * onAnvil, hy = t.y * CELL - faceH, k = 0.75 + 0.25 * Math.sin(t.t * 7) * Math.sin(t.t * 2.3);
        t.imgs[0].setScale(s, s * (1 + 0.012 * Math.sin(t.t * 1.7)));
        t.imgs[1].setPosition(hx, hy).setAlpha(0.32 * k);
        w.lighting.add(hx, hy, 260, 0xff9a40, 0.34 * k);
        if (Math.random() < 0.1) fx.ember(hx + rnd(-10, 10), hy, rnd(-30, 30), -rnd(40, 130), 0.7, 0xffb060, 1.1);
      } else if (t.kind === 'tutor' && near) {
        const f = t.imgs[0].flipX ? -1 : 1, hx = t.x * CELL + f * 10, hy = t.y * CELL - 100, k = 0.85 + 0.15 * Math.sin(t.t * 2.1);
        const s = t.imgs[0].getData('s') as number;
        t.imgs[0].setScale(s, s * (1 + 0.01 * Math.sin(t.t * 1.3)));
        t.imgs[1].setPosition(hx, hy).setAlpha((t.used ? 0.16 : 0.34) * k);
        w.lighting.add(hx, hy, 280, 0x8ff5dc, (t.used ? 0.14 : 0.3) * k);
        if (!t.used && Math.random() < 0.06) fx.ember(hx + rnd(-14, 14), hy + rnd(-10, 20), 0, -30, 1.1, 0x8ff5dc, 0.9);
      }
      if ((t.kind === 'smith' || t.kind === 'tutor' || t.kind === 'stoker') && near) this.perform(t, dt);
      if (t.kind === 'door' && near) {
        // the hatch stands open while the hero is at it; a place's own door slides open over a third of a second
        const d = Math.abs(t.x - b.x) + Math.abs(t.y - b.y);
        let open: boolean;
        if (t.door) {
          const dr = t.door;
          if (!dr.want && d < 2.4) { dr.want = true; w.sfx.play('door', 0.3, 1.6); }
          else if (dr.want && d > 3.4) { dr.want = false; w.sfx.play('door', 0.22, 1.3); }
          const k = clamp01(dr.k + (dr.want ? dt : -dt) / 0.35);
          if (k !== dr.k) { dr.k = k; t.imgs[0].setTexture(dr.key + Math.round(k * (DOOR_FRAMES - 1))); t.imgs[2]?.setAlpha(k * k * (3 - 2 * k) * Math.min(1, 0.35 + 0.65 * dr.glow)); }
          open = dr.k > 0.5;
          // the light of the way on, coming out over the floor and the hero, and haze drifting out with it
          if (dr.k > 0) {
            const e = dr.k * dr.k * (3 - 2 * dr.k);
            w.lighting.add(t.x * CELL, (t.y - 1.1) * CELL, 170 + 90 * e, dr.color, (0.75 + 0.1 * Math.sin(t.t * 2.1)) * e * dr.glow);
            if (Math.random() < 0.5 * e) {
              const m = fx.ember(t.x * CELL + rnd(-34, 34), (t.y - rnd(0.2, 2.6)) * CELL, rnd(-36, 36), rnd(-12, 4), 2, dr.color, 0.9);
              m.grav = -8; m.a0 = 0.7;
            }
          }
        } else {
          open = t.imgs[0].texture.key === this.ftex(HATCH_OPEN);
          if (!open && d < 2.4) { t.imgs[0].setTexture(this.ftex(HATCH_OPEN)); w.sfx.play('door', 0.3, 1.6); }
          else if (open && d > 3.4) t.imgs[0].setTexture(this.ftex(DRESS.hatch.key));
          open = t.imgs[0].texture.key === this.ftex(HATCH_OPEN);
        }
        // an open hatch is lit from inside by its own trim, so the halo over it stays faint
        const lit = t.door ? 0.3 + 0.12 * t.door.k : open ? 0.14 : 0.42;
        t.imgs[1].setAlpha(lit * (1 + 0.3 * Math.sin(t.t * 2.4)));
        if (Math.random() < 0.3) fx.ember(t.x * CELL + rnd(-40, 40), (t.y - rnd(0.2, 3)) * CELL, 0, -50, 1.4, t.door?.color ?? 0x8fffe0, 1);
      } else if (t.kind === 'tele' && this.pads.has(t)) {
        if (near) this.pads.get(t)!.update(dt, t.t, (x, y, r, c, i) => w.lighting.add(x, y, r, c, i), (x, y) => {
          const m = fx.ember(x, y, (Math.random() - 0.5) * 12, -rnd(50, 110), rnd(1.2, 2), WAYPAD.color, rnd(0.8, 1.4)); m.drag = 0.4;
        });
      } else if (t.kind === 'tele' && near && !this.woken.has(t)) {
        t.imgs[1].setAlpha(WAYSTONE.sleepAlpha * (0.8 + 0.2 * Math.sin(t.t * 1.2)));
      } else if (t.kind === 'tele' && near) {
        t.imgs[1].setAlpha(0.6 + 0.4 * Math.sin(t.t * 3));
        if (Math.random() < 0.12) fx.ember(t.x * CELL + rnd(-24, 24), (t.y - rnd(0.2, 2.4)) * CELL, 0, -40, 1.2, 0x8fb8ff, 0.9);
      } else if (t.kind === 'fountain' && near && !t.used) {
        t.imgs[1].setAlpha(0.75 + 0.2 * Math.sin(t.t * 4));
        if (Math.random() < 0.16) fx.ember(t.x * CELL + rnd(-36, 36), (t.y - 1.2) * CELL, 0, -60, 1.1, 0x7dffb0, 0.9);
      } else if (t.kind === 'chest' && near && !t.used) {
        if (Math.random() < 0.05) fx.ember(t.x * CELL + rnd(-30, 30), (t.y - 0.9) * CELL, 0, -40, 1, 0xffd08a, 0.9);
      }
    }

    // lamps: the strips hum, the amber ones gutter now and then
    for (const f of this.flames) {
      if (Math.abs(f.x - b.x) > 24 || Math.abs(f.y - b.y) > 15) continue;
      let k = 0.5 + 0.5 * Math.sin(time * 3.1 + f.ph);
      if (f.amber && Math.sin(time * 1.3 + f.ph * 7) > 0.96) k *= 0.3 + 0.7 * Math.abs(Math.sin(time * 41 + f.ph));
      f.halo.setAlpha(0.2 + 0.1 * k);
      if (f.big) w.lighting.add(f.x * CELL, f.y * CELL, 200 + 30 * k, f.tint, 0.05 + 0.08 * k);
    }

    // hide what is far away so it is not drawn
    this.cullT -= dt;
    if (this.cullT <= 0) {
      this.cullT = 0.25;
      const vis = (x: number, y: number) => Math.abs(x - b.x) < 26 && Math.abs(y - b.y) < 17;
      for (const d of this.deco) d.img.setVisible(vis(d.x, d.y));
      for (const d of this.breakables) d.img.setVisible(vis(d.x, d.y));
      for (const f of this.flames) f.halo.setVisible(vis(f.x, f.y));
      for (const t of this.things) {
        const v = vis(t.x, t.y);
        for (const i of t.imgs) i.setVisible(v);
        if (t.icon && (t.weapon || (t.kind === 'shop' && !t.used))) { t.icon.setVisible(v); t.halo!.setVisible(v); }
      }
    }
  }

  destroy() {
    for (const t of this.things) { t.imgs.forEach(i => i.destroy()); t.tags?.forEach(g => g.destroy()); t.icon?.destroy(); t.halo?.destroy(); }
    for (const s of this.slides) s.imgs.forEach(i => i.destroy());
    for (const i of this.wrecks) i.destroy();
    for (const s of this.shards) s.img.destroy();
    for (const f of this.flames) f.halo.destroy();
    for (const b of this.breakables) b.img.destroy();
    for (const d of this.deco) d.img.destroy();
    for (const g of this.secrets) g.img.destroy();
  }
}

export { hash2 };
