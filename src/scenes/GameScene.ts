// The run: builds a level, steps the simulation at a fixed rate, and drives the camera, lighting and interface.

import { BIOMES } from '../level/districts';
import * as Phaser from 'phaser';
import { BOSS, CELL, DEPTH, LOADOUT, META, REST, RUNS, STEP, VIEW_CELLS_H } from '../config';
import { save } from '../game/save';
import { SHAKES, settings } from '../game/settings';
import { extraFlasks, purseSize } from '../game/unlocks';
import { clamp, damp, hash2, rnd } from '../core/util';
import { Level, type LevelKind } from '../level/Level';
import { Chunks } from '../render/chunks';
import { Lighting } from '../render/lighting';
import { Background } from '../render/background';
import { Air } from '../render/air';
import { TunePanel, tuneFor, type Knob, type Tune } from '../ui/tune';
import { PostFx } from '../render/postfx';
import { warmShaders } from '../render/warmup';
import { Art, registerArt } from '../render/textures';
import { preloadKit } from '../render/kit';
import { ARRIVAL, Arrival } from '../game/arrival';
import { CAT_HERO, preloadCat, setCatWanted } from '../render/cat';
import { FOE_ART, foeArtOn, preloadFoes, setFoeArt } from '../render/foeart';
import { Input } from '../game/input';
import { Fx } from '../game/fx';
import { Sfx } from '../game/audio';
import { Player } from '../game/player';
import { Enemy, makeEnemy, updateEnemies } from '../game/enemies';
import { Clinker } from '../game/boss';
import { Shots } from '../game/shots';
import { Pools } from '../game/hazards';
import { Skills } from '../game/skills';
import { Minimap } from '../ui/minimap';
import type { Stat } from '../game/stats';
import { Pickups, preloadMarkArt, preloadNpcArt } from '../game/pickups';
import { preloadWaypads } from '../game/waypad';
import { Hud } from '../ui/hud';
import type { World } from '../game/world';

/** The title screen's district picker: 1 to 5 start the run in that district. on: false hides it. */
export const START_PICK = { on: true };

type Mode = 'title' | 'play' | 'dead' | 'descend' | 'paused' | 'choose' | 'warp';
interface Carry { hp: number; maxHp: number; edge: number; flasks: number; maxFlasks: number; shards: number; off: string | null; offTier: number; blade: string; bladeTier: number; slam: string | null; skills: (string | null)[]; skillTier: number[]; stats: Record<Stat, number>; slivers: number; knacks: string[]; kindling: number }

const params = new URLSearchParams(location.search);
/** Where a run started from the address bar begins: a level, the rest stop after it, or the boss. */
const startKind = (): LevelKind => params.has('boss') ? 'boss' : params.has('rest') ? 'rest' : 'level';
/** A boss bars the way after every BOSS.every-th level. */
const bossDue = (depth: number) => BOSS.enabled && (depth + 1) % BOSS.every === 0;
/** ?slow=0.25 runs the whole game at quarter speed, for studying animation and effects frame by frame. */
const SLOW = Math.min(1, Math.max(0.02, +(params.get('slow') || 1)));

export class GameScene extends Phaser.Scene {
  private w!: World;
  private art!: Art;
  private chunks!: Chunks;
  private bg!: Background;
  private post: PostFx | null = null;
  private arrival: Arrival | null = null;
  private air: Air | null = null;
  private minimap: Minimap | null = null;
  /** The hidden tuning panel (` shows it), and its values for the place the hero is in. */
  private tunePanel: TunePanel | null = null;
  private tune: Tune = tuneFor('decks');
  private mode: Mode = 'title';
  /** A district picked on the title (START_PICK), waiting for the next step; and the one new runs start in. */
  private pickDepth: number | null = null;
  private startDepth: number | null = null;
  private acc = 0;
  /** Frames since the scene began; the shaders are built on the fourth (render/warmup.ts). */
  private frameNo = 0;
  private camX = 0;
  private bossPull = 0;
  private moteAcc = 0;
  private camY = 0;
  private lookX = 0;
  private lookY = 0;
  private clock = 0;
  private runTime = 0;
  private modeT = 0;
  private moved = 0;
  private seed = 1;
  private frameMs: number[] = [];
  /** A run has been built but not yet given what the save grants every run. */
  private owed = false;
  /** What the pause screen has been asked to do and waits for a second press of, and until when (`clock`): the save wiped, a new run, or one in a district. */
  private sure: '' | 'wipe' | 'restart' | number = '';
  private sureTill = 0;

  constructor() {
    super('game');
  }

  preload() {
    preloadKit(this);
    preloadCat(this);
    preloadMarkArt(this);
    preloadWaypads(this);
    preloadNpcArt(this);
    preloadFoes(this);
  }

  create() {
    this.art = registerArt(this);
    const input = new Input();
    const hud = new Hud();
    const sfx = new Sfx();
    this.w = { scene: this, input, hud, sfx, time: 0, depthIndex: 0, kills: 0, enemies: [], levelT: 0, par: 0, streak: 0, bestStreak: 0, need: 0, wounds: 0, boss: null, last: null } as unknown as World;
    if (!params.has('nopost')) {
      try {
        this.post = new PostFx(this, this.cameras.main);
        if (params.has('paint')) this.post.setPainterly(true);
      } catch (err) {
        console.warn('post-processing unavailable', err);
      }
    }
    this.seed = Number(params.get('seed')) || (RUNS.freshEachOpen ? (Math.random() * 1e9) | 0 : RUNS.fixedSeed);
    // ?depth=N starts on a later level (for looking at the other districts); ?rest=1 starts at the rest stop after it,
    // ?boss=1 at the boss that follows it, ?rest=2 at the rest stop after that boss
    this.build(Math.max(0, Number(params.get('depth')) || 0), this.seed, null, startKind(), params.get('rest') === '2');
    this.scale.on('resize', () => this.w.lighting.resize());

    window.addEventListener('keydown', e => {
      if (e.code === 'KeyM' && !e.repeat) {
        sfx.setMuted(!sfx.muted);
        this.refreshPause();
        if (this.mode === 'play') this.w.hud.toast(sfx.muted ? 'Sound off' : 'Sound on', 1.2);
      }
      // H swaps the hero between the Cat's drawn frames and the old puppet (see render/cat.ts)
      if (e.code === CAT_HERO.key && !e.repeat && this.w.player) {
        const on = !this.w.player.catOn;
        this.w.player.setCat(on);
        setCatWanted(on);
        this.w.hud.toast(on ? 'The Cat (H for the old hero)' : 'The old hero (H for the Cat)', 2);
      }
      // G swaps the enemies between their drawn frames and the old puppets (see render/foeart.ts)
      if (e.code === FOE_ART.key && !e.repeat) {
        setFoeArt(!foeArtOn());
        this.w.hud.toast(foeArtOn() ? 'Drawn enemies (G for the old ones)' : 'The old enemies (G for the drawn ones)', 2);
      }
      // on the title or the pause menu, 1 to 5 start a run in that district (for trying one without playing through the others)
      if ((this.mode === 'title' || this.mode === 'paused') && START_PICK.on && /^(Digit|Numpad)[1-9]$/.test(e.code) && !e.repeat) {
        const d = +e.code.slice(-1) - 1;
        if (d < BIOMES.length) this.pickDepth = d;
      }
      if (this.mode === 'warp' && this.modeT > 0.15 && e.code === 'Enter') this.minimap?.pickConfirm();
      if (this.mode === 'choose' && this.modeT > 0.12) {
        if (/^Digit[1-9]$/.test(e.code)) this.w.hud.choicePick(+e.code.slice(5) - 1);
        if (e.code === 'Enter') this.w.hud.choicePick();
      }
      if (this.mode !== 'paused') return;
      if (e.code === 'KeyO' && this.post) { this.post.setPainterly(!this.post.painterly); this.refreshPause(); }
      if (e.code === 'KeyB' && this.post) { this.post.setBloom(!this.post.bloomOn); this.refreshPause(); }
      if (e.code === 'Minus' || e.code === 'NumpadSubtract') { sfx.turn(-0.1); this.refreshPause(); }
      if (e.code === 'Equal' || e.code === 'NumpadAdd') { sfx.turn(0.1); this.refreshPause(); }
      if (e.code === 'KeyV' && !e.repeat) { settings.shakeAt = (settings.shakeAt + 1) % SHAKES.length; settings.save(); this.refreshPause(); }
      // Delete, twice within a few seconds, forgets everything saved
      if (e.code === 'Delete' && META.enabled && !e.repeat && this.certain('wipe')) {
        save.wipe();
        this.w.hud.toast('Forgotten. The fire is cold.', 3);
        this.refreshPause();
      }
    });
    // the game does not play on unseen: it pauses when its window or tab is left
    window.addEventListener('blur', () => this.pause());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.pause(); });
    window.addEventListener('gamepaddisconnected', () => { if (input.pad) this.pause(); });
    const unlock = () => sfx.unlock();
    window.addEventListener('keydown', unlock);
    window.addEventListener('mousedown', unlock);

    if (params.has('autostart')) this.begin();
    else hud.title(START_PICK.on ? BIOMES.map(b => b.name) : []);
    // saved progress can arrive a moment after the game is up: the title shows it, and a run just begun is given its due
    save.onChange = () => { hud.refreshKept(); this.grant(); };
    (window as any).__save = save;
    document.querySelector('.loading')?.classList.add('off');
    (window as any).__w = this.w;
    (window as any).__scene = this;
  }

  // ---- level lifecycle -------------------------------------------------------------------------------------------------

  /** Builds level `depth`, or the rest stop that follows it, or the boss that bars the way on (and `afterBoss`, the rest stop past that). */
  private build(depth: number, seed: number, carry: Carry | null, kind: LevelKind = 'level', afterBoss = false) {
    const rest = kind === 'rest';
    const w = this.w;
    let level: Level | null = null;
    const t0 = performance.now();
    for (let i = 0; i < 6 && !level; i++) {
      try { level = new Level(seed + i * 101, depth, kind, afterBoss); } catch (err) { console.warn(err); }
    }
    const t1 = performance.now();
    if (!level) throw new Error('could not build a level');
    w.level = level;
    w.depthIndex = depth;
    w.time = 0;
    // what the doors of the next rest stop will ask of this level
    w.levelT = 0;
    w.streak = w.bestStreak = 0;
    w.wounds = 0;
    w.boss = null;
    w.par = rest ? 0 : level.boss ? BOSS.par : REST.speedPerRoom * level.rooms.length;
    w.need = REST.streak + REST.streakPerDepth * depth;
    this.chunks = new Chunks(this, level, this.art.skins);
    w.lighting = new Lighting(this, level);
    const tLight = performance.now();
    this.bg = new Background(this, level);
    w.fx = new Fx(this, level, this.chunks, w.lighting, this.art);
    w.player = new Player(this, level.start.x, level.start.y);
    if (carry) {
      w.player.maxHp = carry.maxHp;
      w.player.edge = carry.edge;
      w.player.hp = carry.hp;
      w.player.flasks = carry.flasks;
      w.player.maxFlasks = carry.maxFlasks;
      w.player.shards = carry.shards;
      if (carry.off) w.player.equip(carry.off, carry.offTier);
      w.player.equip(carry.blade, carry.bladeTier);
      if (carry.slam) w.player.equip(carry.slam);
      carry.skills.forEach((id, i) => { if (id) w.player.equip(id, carry.skillTier[i], i); });
      w.player.stats = { ...carry.stats };
      w.player.slivers = carry.slivers;
      w.player.knacks = carry.knacks.slice();
      w.player.kindling = carry.kindling;
    } else {
      if (LOADOUT.start) w.player.equip(LOADOUT.start);
      this.owed = true;
    }
    w.enemies = level.mobs.map(m => m.kind === 'clinker' ? new Clinker(m, depth) : makeEnemy(m, depth));
    w.shots = new Shots(w);
    w.pools = new Pools(w);
    w.skills = new Skills(w);
    this.minimap?.destroy();
    this.minimap = new Minimap(level);
    w.pickups = new Pickups(w);
    w.pickups.onExit = () => this.descend();
    // a Mark stops the world while the hero chooses which stat it goes into; Esc leaves it lying there
    w.pickups.onMark = (offer, taken) => {
      if (this.mode !== 'play') return;
      this.mode = 'choose';
      this.modeT = 0;
      w.hud.choice(w.player, offer, i => {
        this.mode = 'play';
        w.hud.clearScreen();
        taken(offer[i], w.player.gain(offer[i]));
      });
    };
    // so does the smith's bench and the tutor's lesson
    w.pickups.onAsk = show => {
      if (this.mode !== 'play') return;
      this.mode = 'choose';
      this.modeT = 0;
      show(() => { this.mode = 'play'; w.hud.clearScreen(); });
    };
    // a waystone stops the world and opens the map, to choose which woken one to go to
    w.pickups.onWaystone = (from, to, go) => {
      if (this.mode !== 'play' || !this.minimap) return;
      this.mode = 'warp';
      this.modeT = 0;
      this.minimap.pick(from, to, i => { this.mode = 'play'; if (i !== null) go(i); });
    };
    w.pickups.onTeleport = () => { this.snapCamera(); const tv = this.view(); this.chunks.prewarm(tv.x, tv.y, tv.w, tv.h); };

    // mist on the floors, light through the windows, fireflies, drips, seeds and spray
    this.air = new Air(this, level, w.fx, w.lighting);
    this.tune = tuneFor(level.look.id);
    {
      // which of the panel's sliders have anything to scale in this place
      const a = level.look.air, have = new Set<Knob>(['motes', 'fog', 'ambient']);
      if (a?.shafts || !level.look.wild) have.add('shafts');
      if (a?.shafts?.dust) have.add('dust');
      if (a?.mist) { have.add('mist'); have.add('mistHeight'); }
      if (a?.flies) { have.add('flies'); have.add('flyLight'); }
      if (a?.drips) have.add('drips');
      if (a?.seeds) have.add('seeds');
      if (a?.splash && (level.look.wild?.wet ?? 0) > 0) have.add('splash');
      (this.tunePanel ??= new TunePanel()).setPlace(level.look.id, level.biome.name, have);
    }

    // he comes in out of a ball of light, not through a door (game/arrival.ts)
    this.arrival = ARRIVAL.on ? new Arrival(this, w) : null;
    w.hud.setDepth(depth, level.biome.name, rest, level.boss, rest && !afterBoss && bossDue(depth));
    w.hud.boss(null);
    this.snapCamera();
    const v = this.view();
    this.chunks.prewarm(v.x, v.y, v.w, v.h);
    this.acc = 0;
    console.debug(`level ${level.w}x${level.h}, ${level.rooms.length} rooms: generate ${(t1 - t0) | 0} ms, light bake ${(tLight - t1) | 0} ms, all ${(performance.now() - t0) | 0} ms`);
  }

  private teardown() {
    const w = this.w;
    w.pickups.destroy();
    w.shots.destroy();
    w.pools.destroy();
    w.skills.destroy();
    for (const e of w.enemies) e.destroy();
    w.player.destroy();
    w.fx.destroy();
    this.bg.destroy();
    w.lighting.destroy();
    this.chunks.destroy();
    this.air?.destroy();
    this.air = null;
    this.arrival?.destroy();
    this.arrival = null;
  }

  /**
   * What the save grants at the start of every run: more flasks, and the embers a purse held on to. Given once per run,
   * as soon as the save is known, as long as the run is still in its first minute.
   */
  private grant() {
    const w = this.w, p = w.player;
    if (!this.owed || this.mode === 'title' || save.status === 'loading' || !p) return;
    this.owed = false;
    if (!META.enabled || w.depthIndex > 0 || w.level.rest || w.levelT > 60 || p.dead) return;
    const more = extraFlasks(), purse = save.takePurse();
    p.maxFlasks += more;
    p.flasks += more;
    p.shards += purse;
    if (more || purse) w.hud.toast(`The fire remembers: ${[more ? `${more} more flask${more > 1 ? 's' : ''}` : '', purse ? `${purse} embers from your purse` : ''].filter(Boolean).join(', ')}.`, 3.4);
  }

  private begin() {
    const w = this.w;
    this.mode = 'play';
    this.modeT = 0;
    w.sfx.unlock();
    w.hud.clearScreen();
    w.hud.show(true);
    this.grant();
    w.hud.banner(w.level.biome.name, w.depthIndex === 0 && !w.level.rest ? 'Take up a weapon for the off-hand' : w.level.biome.line);
  }

  /** Starts the run over in district `depth` (the title's 1 to 5); new runs then start there too, until the page reloads. */
  private startAt(depth: number) {
    const w = this.w;
    this.pickDepth = null;
    this.startDepth = depth;
    this.teardown();
    w.kills = 0;
    w.last = null;
    this.runTime = 0;
    this.build(depth, this.seed, null, 'level');
    w.hud.fade(false);
    this.begin();
  }

  private restart() {
    const w = this.w;
    this.teardown();
    w.kills = 0;
    w.last = null;
    this.runTime = 0;
    this.seed = (Math.random() * 1e9) | 0;
    if (this.startDepth !== null) this.build(this.startDepth, this.seed, null, 'level');
    else this.build(Math.max(0, Number(params.get('depth')) || 0), this.seed, null, startKind(), params.get('rest') === '2');
    w.hud.fade(false);
    this.begin();
  }

  private descend() {
    if (this.mode !== 'play') return;
    this.mode = 'descend';
    this.modeT = 0;
    this.w.hud.fade(true);
  }

  private pause() {
    if (this.mode !== 'play' || this.w.player.dead) return;
    this.mode = 'paused';
    this.sure = '';
    this.refreshPause();
    this.w.input.endStep();
  }

  private refreshPause() {
    if (this.mode !== 'paused') return;
    const { sfx, input } = this.w;
    this.w.hud.pause({
      painterly: !!this.post?.painterly, bloom: !!this.post?.bloomOn, muted: sfx.muted, volume: sfx.volume, shake: settings.shake.name,
      sure: this.sure, seed: this.seed, districts: START_PICK.on ? BIOMES.map(b => b.name) : [], pad: input.pad,
    });
  }

  /** The pause screen's safeguard: true on the second press for the same thing within a few seconds; the first only asks. */
  private certain(what: 'wipe' | 'restart' | number): boolean {
    const yes = this.sure === what && this.clock < this.sureTill;
    this.sure = yes ? '' : what;
    this.sureTill = this.clock + 4;
    if (!yes) this.refreshPause();
    return yes;
  }

  // ---- camera ----------------------------------------------------------------------------------------------------------------

  private zoom() {
    return this.cameras.main.height / (VIEW_CELLS_H * CELL);
  }

  private view() {
    const cam = this.cameras.main, z = this.zoom();
    const vw = cam.width / z, vh = cam.height / z;
    return { x: this.camX - vw / 2, y: this.camY - vh / 2, w: vw, h: vh };
  }

  private snapCamera() {
    const b = this.w.player.body;
    this.camX = b.x * CELL;
    this.camY = (b.y - 2.2) * CELL;
    this.lookX = this.lookY = 0;
  }

  private updateCamera(dt: number) {
    const w = this.w, p = w.player, b = p.body, fx = w.fx, cam = this.cameras.main;
    const z = this.zoom();
    const vw = cam.width / z, vh = cam.height / z;
    // look a little ahead of the hero
    const lx = p.facing * 70 + clamp(b.vx * 9, -110, 110), ly = clamp(b.vy * 5, -40, 120);
    this.lookX = damp(this.lookX, lx, 2.6, dt);
    this.lookY = damp(this.lookY, ly, 2.6, dt);
    // in a boss fight the camera leans toward the boss, so both stay in the picture
    this.bossPull = damp(this.bossPull, w.boss && !p.dead ? clamp((w.boss.body.x * CELL - p.rx) * 0.42, -6 * CELL, 6 * CELL) : 0, 2.2, dt);
    const tx = p.rx + this.lookX * (w.boss ? 0.4 : 1) + this.bossPull, ty = p.ry - 2.2 * CELL + this.lookY;
    this.camX = damp(this.camX, tx, 9, dt);
    this.camY = damp(this.camY, ty, b.onGround ? 6 : 9, dt);
    if (this.mode === 'title') this.camY = damp(this.camY, ty - 20 + Math.sin(this.clock * 0.4) * 8, 2, dt);

    const shake = settings.shake.k, t2 = fx.trauma * fx.trauma * shake, t = this.clock;
    const ox = (Math.sin(t * 61.3) + Math.sin(t * 37.1 + 1.3)) * 0.5 * t2 * 15 + fx.kickX * shake;
    const oy = (Math.sin(t * 53.7 + 2.1) + Math.sin(t * 29.9 + 0.4)) * 0.5 * t2 * 15 + fx.kickY * shake;
    const zz = z * (1 + fx.zoomPunch + (this.mode === 'title' ? 0.06 : 0));
    cam.setZoom(zz);
    cam.setRotation(Math.sin(t * 43.3) * t2 * 0.012);
    cam.setScroll(this.camX + ox - cam.width / 2, this.camY + oy - cam.height / 2);
    return { x: this.camX + ox - vw / 2, y: this.camY + oy - vh / 2, w: vw, h: vh };
  }

  // ---- frame ---------------------------------------------------------------------------------------------------------------

  private step(dt: number) {
    const w = this.w;
    w.time += dt;
    w.player.update(dt, w);
    updateEnemies(w, dt);
    w.shots.update(dt);
    w.pools.update(dt);
    w.skills.update(dt);
    w.hud.prompt('');
    w.pickups.update(dt);
    w.input.endStep();
  }

  update(_: number, deltaMs: number) {
    if (++this.frameNo === 4) warmShaders(this);
    const w = this.w, fx = w.fx, inp = w.input, p = w.player;
    const real = Math.min(0.05, deltaMs / 1000) * SLOW;
    this.clock += real;
    this.modeT += real;
    inp.poll();
    w.hud.pad = inp.pad;
    this.frameMs.push(deltaMs);
    if (this.frameMs.length > 120) this.frameMs.shift();

    // ---- mode changes
    if (this.mode === 'title') {
      if (this.pickDepth !== null) { inp.endStep(); this.startAt(this.pickDepth); return; }
      else if (inp.anyKey) { inp.endStep(); this.begin(); }
    } else if (this.mode === 'play') {
      if (inp.hit('pause')) this.pause();
      else if (p.dead && p.deadT > 1.5) {
        this.mode = 'dead';
        this.modeT = 0;
        // the run is over: what was carried is gone, but a purse holds on to some embers, and the save remembers how deep it went
        const purse = META.enabled ? Math.min(purseSize(), p.shards) : 0;
        if (META.enabled) save.endRun(w.depthIndex + 1, purse);
        w.hud.death(w.kills, p.shards, w.depthIndex, this.runTime, META.enabled ? p.kindling : 0, purse);
      }
    } else if (this.mode === 'paused') {
      const pick = this.pickDepth;
      this.pickDepth = null;
      // a run is not thrown away by one stray key: a new one is asked for twice
      if (inp.hit('pause') || inp.hit('back')) { this.mode = 'play'; w.hud.pause(null); }
      else if (inp.hit('restart') && this.certain('restart')) { w.hud.pause(null); this.restart(); return; }
      else if (pick !== null && this.certain(pick)) { w.hud.pause(null); inp.endStep(); this.startAt(pick); return; }
      else if (this.sure !== '' && this.clock >= this.sureTill) { this.sure = ''; this.refreshPause(); }
      inp.endStep();
    } else if (this.mode === 'warp') {
      const m = this.minimap!;
      if (inp.hit('left')) m.pickMove(-1, 0);
      if (inp.hit('right')) m.pickMove(1, 0);
      if (inp.hit('up')) m.pickMove(0, -1);
      if (inp.hit('down')) m.pickMove(0, 1);
      if (this.modeT > 0.15 && (inp.hit('interact') || inp.hit('jump'))) m.pickConfirm();
      else if (inp.hit('pause') || inp.hit('back')) m.pickCancel();
      inp.endStep();
    } else if (this.mode === 'choose') {
      if (inp.hit('left')) w.hud.choiceMove(-1);
      if (inp.hit('right')) w.hud.choiceMove(1);
      if (inp.hit('up')) w.hud.choiceRow(-1);
      if (inp.hit('down')) w.hud.choiceRow(1);
      if (this.modeT > 0.12 && (inp.hit('interact') || inp.hit('jump'))) w.hud.choicePick();
      else if (inp.hit('pause') || inp.hit('back')) { this.mode = 'play'; w.hud.clearScreen(); }
      inp.endStep();
    } else if (this.mode === 'dead') {
      if (inp.hit('restart') || (this.modeT > 1 && (inp.hit('jump') || inp.hit('interact')))) { w.hud.clearScreen(); this.restart(); return; }
    } else if (this.mode === 'descend') {
      if (this.modeT > 0.55) {
        const carry: Carry = { maxHp: p.maxHp, edge: p.edge, hp: Math.min(p.maxHp, p.hp + 25), flasks: p.flasks, maxFlasks: p.maxFlasks, shards: p.shards, off: p.off, offTier: p.offTier, blade: p.blade, bladeTier: p.bladeTier, slam: p.slam, skills: p.skills.slice(), skillTier: p.skillTier.slice(), stats: { ...p.stats }, slivers: p.slivers, knacks: p.knacks.slice(), kindling: p.kindling };
        // out of a level and into the rest stop after it, which remembers how the level went; out of that and one level down
        // and after every few levels a boss bars the way: level, rest stop, boss, rest stop, and only then down
        const L = w.level, due = bossDue(w.depthIndex);
        let kind: LevelKind = 'level', after = false;
        if (L.boss) { if (REST.enabled) { kind = 'rest'; after = true; } }
        else if (L.rest) { if (!L.afterBoss && due) kind = 'boss'; }
        else if (REST.enabled) kind = 'rest';
        else if (due) kind = 'boss';
        if (!L.rest) w.last = { time: w.levelT, par: w.par, streak: w.bestStreak, need: w.need, boss: L.boss, wounds: w.wounds };
        else carry.hp = p.hp;
        const depth = kind === 'level' ? w.depthIndex + 1 : w.depthIndex;
        this.teardown();
        this.build(depth, this.seed + depth * 7919 + (kind === 'rest' ? (after ? 6007 : 4001) : kind === 'boss' ? 5003 : 0), carry, kind, after);
        w.hud.fade(false);
        this.begin();
        return;
      }
    }

    // ---- simulation
    const running = this.mode === 'play' || this.mode === 'dead' || this.mode === 'descend';
    let simScale = 0;
    if (running) {
      if (fx.freeze > 0) fx.freeze -= real;
      else {
        simScale = fx.slowT > 0 ? fx.slowRate : 1;
        fx.slowT -= real;
        this.acc += real * simScale;
        let n = 0;
        while (this.acc >= STEP && n++ < 5) { this.step(STEP); this.acc -= STEP; }
        if (n >= 5) this.acc = 0;
        // a boss is timed from the moment it rises to the moment it falls
        if (this.mode === 'play') { this.runTime += real; if (!w.level.boss || w.boss) w.levelT += real * simScale; }
      }
    } else if (this.mode === 'title') {
      w.time += real;
    }
    const alpha = running ? clamp(this.acc / STEP, 0, 1) : 1;
    // the pause screen and the choice of a stat both hold the picture still
    const frozen = this.mode === 'paused' || this.mode === 'choose' || this.mode === 'warp';
    const animDt = frozen ? 0 : fx.freeze > 0 ? 0 : real * (running ? simScale || 1 : 1);

    // ---- presentation
    if (this.mode === 'play' || this.mode === 'dead') this.arrival?.update(animDt);
    p.render(animDt, alpha, w);
    for (const e of w.enemies) if (!e.dead && e.awake) e.render(animDt, alpha, w);
    if (this.mode === 'title') for (const e of w.enemies) if (!e.dead && Math.abs(e.body.x - p.body.x) < 30) e.wake(w);
    w.shots.render();
    w.pools.render();
    w.skills.render();
    w.pickups.render(animDt);
    const v = this.updateCamera(real);
    // what hangs in the district's air: dust, grit on the wind, sparks off the heat, slow motes, ash
    if (!frozen) {
      const m = w.level.look.motes;
      this.moteAcc += m.rate * this.tune.motes * Math.min(real, 0.05);
      while (this.moteAcc >= 1) {
        this.moteAcc--;
        const mote = fx.ember(v.x + Math.random() * v.w, v.y + Math.random() * v.h, rnd(m.vx[0], m.vx[1]) + rnd(-26, 26) * -0.5, rnd(m.vy[0], m.vy[1]), m.life, m.colors[(Math.random() * m.colors.length) | 0], m.size);
        mote.a0 = m.alpha;
        mote.grav = m.grav;
      }
    }
    fx.update(frozen ? 0 : fx.freeze > 0 ? real * 0.12 : real * (running ? simScale || 1 : 1));
    // the sigil's rift keeps moving through its own hit-stops, as the prototype's spell does
    p.riftFx?.update(frozen ? 0 : real * (running ? simScale || 1 : 1));
    const m = 56;
    // masonry is painted a little ahead of the camera, nearest first, so nothing pops in at a run
    const pre = 340;
    this.chunksPending = this.chunks.update(v.x - pre, v.y - pre, v.w + pre * 2, v.h + pre * 2, 2);
    this.bg.update(v.x - m, v.y - m, v.w + m * 2, v.h + m * 2, this.clock, w.level.openAt(Math.floor(w.player.body.x), Math.floor(w.player.body.y - 0.5)));
    this.air?.update(v, frozen ? 0 : real, this.clock, p.dead ? null : p.body);
    const amb = w.level.look.ambient, ka = this.tune.ambient;
    for (let i = 0; i < 3; i++) w.lighting.ambient[i] = amb[i] * ka;
    this.bg.fogScale = this.tune.fog;
    w.lighting.render(v.x - m, v.y - m, v.w + m * 2, v.h + m * 2, this.clock);

    if (this.post) {
      const g = this.post.grade;
      g.time = this.clock;
      g.aberration = fx.aberration;
      g.hurt = damp(g.hurt, p.dead ? 0.7 : p.hurtFlash * 0.55 + (p.hp / p.maxHp < 0.3 ? 0.14 : 0), 12, real);
      g.desat = damp(g.desat, p.dead ? 0.75 : 0, 2.5, real);
    }

    if (this.mode === 'play') {
      this.moved += Math.abs(p.body.vx) * real;
      if (this.moved > 60) w.hud.hideHints();
    }
    let foes = 0;
    for (const e of w.enemies) if (!e.dead) foes++;
    if (w.level.rest) { if (w.last) w.hud.trial(w.last.time, w.last.par, 0, w.last.streak, w.last.need, true, w.last.boss ? w.last.wounds : -1); else w.hud.trial(0, 0, 0, 0, 0, true); }
    else if (w.level.boss) w.hud.trial(w.levelT, w.par, 0, 0, 0, false, w.wounds);
    else w.hud.trial(w.levelT, w.par, w.streak, w.bestStreak, w.need, false);
    if (w.boss) w.hud.boss(BOSS.name, w.boss.hp / w.boss.maxHp, (w.boss as Clinker).hot); else w.hud.boss(null);
    if (!running) w.hud.prompt('');
    w.hud.update(p, foes, real);
    if (this.mode === 'play' || this.mode === 'dead' || this.mode === 'warp') this.minimap?.update(w, this.mode === 'warp' || (w.input.held('map') && this.mode === 'play'));
  }

  /** Chunks still waiting to be painted around the camera, for tests. */
  chunksPending = 0;

  /** Average frame time over the last couple of seconds, for tests. */
  get avgFrameMs() {
    return this.frameMs.reduce((a, b) => a + b, 0) / Math.max(1, this.frameMs.length);
  }
}
