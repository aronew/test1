// Everything in a room that is not a mob: torches and clutter, things to break, ember shards to collect,
// and the fixtures the hero can use (weapon pedestals, chests, the fountain, waystones, the way down).

import * as Phaser from 'phaser';
import { CELL, DEPTH, RangedKind } from '../config';
import { TAU, clamp01, hash2, lerp, pick, rnd, rndInt } from '../core/util';
import { RANGED } from './player';
import { ctxOf, makeCanvas } from '../render/paint';
import { registerArt } from '../render/textures';
import type { Gate } from '../level/Level';
import type { World } from './world';

type ThingKind = 'pedestal' | 'chest' | 'fountain' | 'tele' | 'door' | 'loot' | 'shop' | 'gate';
interface Thing {
  kind: ThingKind;
  x: number; y: number; // centre, floor line (cells)
  used: boolean;
  imgs: Phaser.GameObjects.Image[];
  weapon: RangedKind | null;
  icon: Phaser.GameObjects.Image | null;
  halo: Phaser.GameObjects.Image | null;
  t: number;
  /** Embers it costs to use. */
  price: number;
  /** What a chest holds ('key', 'paid', 'cursed'), what a shrine sells ('flask', 'vigor', 'edge'), or 'sealed' for the better exit. */
  item: string;
  gate: Gate | null;
}
interface Offer { item: string; name: string; blurb: string; price: number; tint: number }
interface Shard { img: Phaser.GameObjects.Image; x: number; y: number; vx: number; vy: number; t: number; rest: boolean }
interface Flame { img: Phaser.GameObjects.Image; halo: Phaser.GameObjects.Image; x: number; y: number; s: number; ph: number; big: boolean }
interface Breakable { img: Phaser.GameObjects.Image; x: number; y: number; w: number; h: number; kind: string }
interface Deco { img: Phaser.GameObjects.Image; x: number; y: number }

const ALL_RANGED: RangedKind[] = ['bow', 'gun', 'cast'];
const ICON_KEY: Record<RangedKind, string> = { bow: 'w_bow', gun: 'w_gun', cast: 'w_cast' };

export class Pickups {
  private things: Thing[] = [];
  private shards: Shard[] = [];
  private flames: Flame[] = [];
  private breakables: Breakable[] = [];
  private deco: Deco[] = [];
  private cullT = 0;
  private teles: Thing[] = [];
  private spikeHurtT = 0;
  private secrets: { gate: Gate; img: Phaser.GameObjects.Image }[] = [];
  private denyT = 0;
  onExit: (() => void) | null = null;
  onTeleport: (() => void) | null = null;

  constructor(private w: World) {
    const scene = w.scene, L = w.level;
        const img = (key: string, x: number, y: number, depth: number, ox = 0.5, oy = 1) => scene.add.image(x * CELL, y * CELL, key).setOrigin(ox, oy).setDepth(depth);

    // ---- dressing
    for (const p of L.props) {
      if (p.kind === 'torch') {
        this.deco.push({ img: img('p_torch', p.x, p.y, DEPTH.backProps, 0.5, 0.5), x: p.x, y: p.y });
        this.addFlame(p.x, p.y - 0.3, 1, true);
      } else if (p.kind === 'chain') {
        const len = p.len ?? 2;
        for (let i = 0; i < len; i++) this.deco.push({ img: img('p_chain', p.x, p.y + i, DEPTH.backProps, 0.5, 0).setTint(0xc8c8d0), x: p.x, y: p.y + i });
        if (p.variant % 3 === 0) {
          this.deco.push({ img: img('p_lantern', p.x, p.y + len, DEPTH.backProps, 0.5, 0), x: p.x, y: p.y + len });
          this.addFlame(p.x, p.y + len + 0.62, 0.34, false);
        }
      } else if (p.kind === 'roots') {
        this.deco.push({ img: img('p_roots', p.x, p.y, DEPTH.frontProps, 0.5, 0.04).setFlipX(p.flip).setScale(0.8 + (p.variant % 5) * 0.08), x: p.x, y: p.y });
      } else if (p.kind === 'banner') {
        this.deco.push({ img: img('p_banner' + (p.variant % 3), p.x, p.y, DEPTH.backProps, 0.5, 0), x: p.x, y: p.y });
      } else if (p.kind === 'candles') {
        this.deco.push({ img: img('p_candles', p.x, p.y, DEPTH.backProps), x: p.x, y: p.y });
        this.addFlame(p.x, p.y - 0.62, 0.3, false);
      } else if (p.kind === 'crate' || p.kind === 'barrel' || p.kind === 'urn') {
        const i = img('p_' + p.kind, p.x, p.y, DEPTH.backProps + 0.5).setFlipX(p.flip);
        this.breakables.push({ img: i, x: p.x, y: p.y, w: i.width / CELL, h: i.height / CELL, kind: p.kind });
      } else {
        this.deco.push({ img: img('p_' + p.kind, p.x, p.y, DEPTH.backProps).setFlipX(p.flip), x: p.x, y: p.y });
      }
    }
    for (const s of L.spikes) this.deco.push({ img: img('p_spikes', s.x + 0.5, s.y + 1, DEPTH.frontProps), x: s.x + 0.5, y: s.y + 1 });

    // ---- fixtures
    for (const m of L.markers) {
      const x = m.x + 0.5, y = m.y + 1;
      if (m.type === 'Chest' || m.type === 'KeyChest' || m.type === 'PaidChest' || m.type === 'CursedChest') {
        const t = this.thing('chest', x, y, [img('p_chest', x, y, DEPTH.interact)]);
        t.item = m.type === 'KeyChest' ? 'key' : m.type === 'PaidChest' ? 'paid' : m.type === 'CursedChest' ? 'cursed' : '';
        if (t.item === 'paid') t.price = 30 + w.depthIndex * 10;
        if (t.item === 'cursed') t.imgs[0].setTint(0xc8a0ff);
        if (t.item === 'key') t.imgs.push(img('glow', x, y - 0.75, DEPTH.glow, 0.5, 0.5).setBlendMode(Phaser.BlendModes.ADD).setTint(0xffd27a).setScale(1.5).setAlpha(0.4));
        this.things.push(t);
      } else if (m.type === 'HealFountain') {
        const water = img('p_fountainWater', x, y - 1.2, DEPTH.interact + 0.1, 0.5, 0.5).setTint(0x7dffc0);
        this.things.push(this.thing('fountain', x, y, [img('p_fountain', x, y, DEPTH.interact), water]));
      } else if (m.type === 'Teleporter') {
        const rune = img('p_teleRune', x, y - 1.3, DEPTH.emissive, 0.5, 0.5).setBlendMode(Phaser.BlendModes.ADD).setTint(0x7fb0ff);
        const t = this.thing('tele', x, y, [img('p_tele', x, y, DEPTH.interact), rune]);
        this.things.push(t);
        this.teles.push(t);
      } else if (m.type === 'ExitDoor' || m.type === 'ExitDoorSealed') {
        const sealed = m.type === 'ExitDoorSealed';
        const glow = img('p_doorGlow', x, y - 0.05, DEPTH.emissive, 0.5, 1).setBlendMode(Phaser.BlendModes.ADD).setTint(sealed ? 0xffd48a : 0x8fffe0).setAlpha(0.8);
        const t = this.thing('door', x, y, [img('p_door', x, y, DEPTH.interact), glow]);
        if (sealed) t.item = 'sealed';
        this.things.push(t);
      } else if (m.type === 'Merchant') {
        // an ember shrine: three boons, paid for in embers
        const d = w.depthIndex;
        const offers: Offer[] = [
          { item: 'flask', name: 'A deeper flask', blurb: 'One more draught, and the flask is filled.', price: 45 + d * 15, tint: 0x7dffb0 },
          { item: 'vigor', name: 'Vigor', blurb: 'More life to lose.', price: 40 + d * 15, tint: 0xff6a5a },
          { item: 'edge', name: 'A whetstone', blurb: 'The Wakeblade bites deeper.', price: 55 + d * 15, tint: 0xcfe4ff },
        ];
        offers.forEach((o, i) => {
          const ox = m.x + (i - 1) * 2;
          if (L.standable(ox, m.y) && L.solid(ox, m.y + 1)) this.addOffer(ox + 0.5, y, o);
        });
      }
    }
    // gates: iron for the lock, stone for the walled-up doorway
    for (const g of L.gates) {
      const hCells = g.y1 - g.y0 + 1;
      const key = `gate_${g.kind}_${g.x}_${g.y0}`;
      if (!scene.textures.exists(key)) scene.textures.addCanvas(key, g.kind === 'lock' ? paintGate(hCells) : paintSecret(registerArt(scene).rock, g.x, g.y0, hCells));
      const gi = scene.add.image(g.x * CELL, g.y0 * CELL, key).setOrigin(0).setDepth(g.kind === 'lock' ? DEPTH.interact + 0.2 : DEPTH.frontWall + 0.1);
      if (g.kind === 'lock') {
        const hole = img('glow', g.x + 0.5, g.y1 - 0.45, DEPTH.glow, 0.5, 0.5).setBlendMode(Phaser.BlendModes.ADD).setTint(0xffc060).setScale(0.55).setAlpha(0.7);
        const t = this.thing('gate', g.x + 0.5, g.y1 + 1, [gi, hole]);
        t.gate = g;
        this.things.push(t);
      } else this.secrets.push({ gate: g, img: gi });
    }
    // the armoury by the entrance: one of each off-hand weapon to choose from
    const sy = Math.round(L.start.y) - 1, sx = Math.floor(L.start.x);
    const spots: number[] = [];
    for (const off of [3, 5, 7, -3, -5, -7, 9, -9, 2, -2, 4, -4]) {
      const cx = sx + off;
      if (!L.standable(cx, sy) || !L.solid(cx, sy + 1) || L.at(cx, sy - 1) !== 0 || L.at(cx, sy - 2) !== 0) continue;
      if (spots.some(s => Math.abs(s - cx) < 2)) continue;
      if (L.roomOf(cx, sy) !== L.roomOf(sx, sy)) continue;
      spots.push(cx);
      if (spots.length === 3) break;
    }
    spots.sort((a, b) => a - b);
    spots.forEach((cx, i) => this.addPedestal(cx + 0.5, sy + 1, ALL_RANGED[i]));
  }

  private thing(kind: ThingKind, x: number, y: number, imgs: Phaser.GameObjects.Image[]): Thing {
    return { kind, x, y, used: false, imgs, weapon: null, icon: null, halo: null, t: Math.random() * 6, price: 0, item: '', gate: null };
  }

  private addPedestal(x: number, y: number, weapon: RangedKind, bare = false) {
    const scene = this.w.scene;
    const imgs = bare ? [] : [scene.add.image(x * CELL, y * CELL, 'p_pedestal').setOrigin(0.5, 1).setDepth(DEPTH.interact)];
    const t = this.thing(bare ? 'loot' : 'pedestal', x, y, imgs);
    t.weapon = weapon;
    t.icon = scene.add.image(x * CELL, (y - 1.5) * CELL, ICON_KEY[weapon]).setDepth(DEPTH.emissive - 0.5).setScale(0.8);
    t.halo = scene.add.image(x * CELL, (y - 1.5) * CELL, 'glow').setDepth(DEPTH.glow).setBlendMode(Phaser.BlendModes.ADD).setTint(0xffb060).setScale(1.1).setAlpha(0.5);
    this.things.push(t);
    return t;
  }

  private offers = new Map<Thing, Offer>();
  private addOffer(x: number, y: number, o: Offer) {
    const scene = this.w.scene;
    const t = this.thing('shop', x, y, [scene.add.image(x * CELL, y * CELL, 'p_pedestal').setOrigin(0.5, 1).setDepth(DEPTH.interact)]);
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

  private addFlame(x: number, y: number, s: number, big: boolean) {
    const scene = this.w.scene;
    const img = scene.add.image(x * CELL, y * CELL, 'flame0').setOrigin(0.5, 1).setScale(s).setDepth(DEPTH.emissive - 1).setBlendMode(Phaser.BlendModes.ADD);
    const halo = scene.add.image(x * CELL, (y - 0.3 * s) * CELL, 'glow').setDepth(DEPTH.glow).setBlendMode(Phaser.BlendModes.ADD).setTint(0xff8a3a).setScale(s * 2.4).setAlpha(0.3);
    this.flames.push({ img, halo, x, y, s, ph: Math.random() * 10, big });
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
      const g = this.secrets[i].gate;
      if (g.x + 1 < x0 || g.x > x1 || g.y1 + 1 < y0 || g.y0 > y1) continue;
      any = true;
      this.w.level.openGate(g);
      for (let y = g.y0; y <= g.y1; y++) {
        const px = (g.x + 0.5) * CELL, py = (y + 0.5) * CELL;
        fx.debris(px, py, 7, 0x8a8a94, 1.5);
        fx.dust(px, py, 4, dir, 1.6, 0x8c8a90);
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
      const col = b.kind === 'urn' ? 0x9a8a78 : 0x8a6344;
      fx.debris(px, py, b.kind === 'urn' ? 9 : 12, col, 1.1);
      fx.dust(px, py, 5, dir, 1.2, b.kind === 'urn' ? 0xa09888 : 0x6a5a4a);
      fx.sparks(px, py, dir, -0.6, 4, 0xffe0b0, 0.5);
      fx.shake(0.1);
      fx.hitstop(0.025);
      this.w.sfx.play('hit', 0.5, b.kind === 'urn' ? 1.9 : 0.7);
      if (Math.random() < 0.7) this.dropShards(b.x, b.y - 0.5, rndInt(1, 3), dir);
      b.img.destroy();
      this.breakables.splice(i, 1);
    }
    return any;
  }

  // ---- use ---------------------------------------------------------------------------------------------------------------

  private use(t: Thing) {
    const w = this.w, p = w.player, fx = w.fx;
    const px = t.x * CELL, py = (t.y - 1) * CELL;
    if (t.kind === 'pedestal' || t.kind === 'loot') {
      if (!t.weapon) return;
      const had = p.ranged;
      p.equip(t.weapon);
      w.hud.toast(`${RANGED[t.weapon].name}. ${RANGED[t.weapon].blurb}`, 3);
      fx.ring(px, py - 20, 120, 0xffd9a0, 0.35, 0.8);
      fx.glow(px, py - 20, 2, 0xffb060, 0.4, 0.9);
      for (let i = 0; i < 14; i++) fx.ember(px + rnd(-20, 20), py + rnd(-40, 10), rnd(-80, 80), -rnd(60, 200), 0.9, 0xffc080, 1.4);
      fx.light(px, py, 380, 0xffc080, 1, 0.4);
      w.sfx.play('pickup');
      // whatever was in the hand is left in its place
      t.weapon = had;
      if (had) t.icon!.setTexture(ICON_KEY[had]);
      else { t.icon!.setVisible(false); t.halo!.setVisible(false); t.used = true; }
    } else if (t.kind === 'shop') {
      const o = this.offers.get(t)!;
      if (p.shards < t.price) { this.deny(`${o.name} costs ${t.price} embers.`); return; }
      p.shards -= t.price;
      t.used = true;
      if (o.item === 'flask') { p.maxFlasks = Math.min(6, p.maxFlasks + 1); p.flasks = p.maxFlasks; }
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
    } else if (t.kind === 'gate') {
      if (p.keys < 1) { this.deny('Locked. A chest somewhere holds its key.'); return; }
      p.keys--;
      t.used = true;
      w.level.openGate(t.gate!);
      const gx = t.x * CELL;
      for (let y = t.gate!.y0; y <= t.gate!.y1; y++) fx.sparks(gx, (y + 0.5) * CELL, 0, -1, 5, 0xffd9a0, 0.6);
      fx.dust(gx, t.y * CELL, 8, 0, 1.4, 0x6a6a74);
      fx.shake(0.3);
      fx.light(gx, py, 420, 0xffc880, 1, 0.5);
      w.sfx.play('clang', 0.9, 0.7);
      w.sfx.play('door', 0.7);
      w.hud.toast('The gate gives.', 2.2);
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
        this.dropShards(t.x, t.y - 0.8, rndInt(30, 40));
        fx.blood(px, py - 30, 0, -1, 1.2, 1);
        fx.ring(px, py, 220, 0xc080ff, 0.5, 0.9);
        w.sfx.play('hurt', 0.7, 0.8);
        w.hud.toast('It bites. The Wakeblade drinks it in.', 3);
      }
      t.imgs[0].setTexture('p_chestOpen');
      this.dropShards(t.x, t.y - 0.8, rndInt(22, 32));
      fx.ring(px, py, 150, 0xffd9a0, 0.4, 0.8);
      fx.glow(px, py, 2.6, 0xffc070, 0.5, 1);
      fx.sparks(px, py, 0, -1, 18, 0xffd9a0, 0.8);
      fx.light(px, py, 460, 0xffc880, 1.2, 0.5);
      fx.shake(0.16);
      w.sfx.play('chest');
      const others = ALL_RANGED.filter(k => k !== p.ranged);
      if (t.item === 'key' || t.item === 'cursed') { /* nothing more */ }
      else if (!p.ranged || Math.random() < 0.5) this.addPedestal(t.x + (Math.random() < 0.5 ? -1.6 : 1.6), t.y, pick(others), true);
      else if (p.maxFlasks < 4) { p.maxFlasks++; p.flasks = p.maxFlasks; w.hud.toast('The flask deepens. One more draught.', 2.6); }
      else { p.heal(40); w.hud.toast('Warmth returns.', 2); }
    } else if (t.kind === 'fountain') {
      t.used = true;
      p.heal(p.maxHp);
      p.flasks = p.maxFlasks;
      t.imgs[1].setTint(0x4a6a60).setAlpha(0.5);
      fx.ring(px, py, 170, 0x7dffb0, 0.5, 0.8);
      for (let i = 0; i < 26; i++) fx.ember(px + rnd(-50, 50), py + rnd(-20, 50), 0, -rnd(80, 220), 1.3, 0x7dffb0, 1.5);
      fx.light(px, py, 520, 0x60ffa0, 1.2, 0.7);
      w.sfx.play('heal');
      w.hud.toast('Wounds close. The flask is full.', 2.4);
    } else if (t.kind === 'tele') {
      if (this.teles.length < 2) return;
      const to = this.teles[(this.teles.indexOf(t) + 1) % this.teles.length];
      fx.ring(px, py, 160, 0x8fb8ff, 0.4, 0.9);
      fx.glow(px, py, 2.4, 0x6090ff, 0.4, 1);
      p.teleport(to.x, to.y);
      const tx = to.x * CELL, ty = (to.y - 1) * CELL;
      fx.ring(tx, ty, 180, 0x8fb8ff, 0.5, 0.9);
      fx.glow(tx, ty, 2.8, 0x6090ff, 0.5, 1);
      for (let i = 0; i < 20; i++) fx.ember(tx + rnd(-30, 30), ty + rnd(-50, 40), rnd(-60, 60), -rnd(40, 200), 1, 0x9fc0ff, 1.5);
      fx.light(tx, ty, 520, 0x7fa8ff, 1.3, 0.5);
      w.sfx.play('tele');
      this.onTeleport?.();
    } else if (t.kind === 'door') {
      t.used = true;
      if (t.item === 'sealed') { p.heal(p.maxHp); p.flasks = p.maxFlasks; w.hud.toast('The sealed way is kinder. Wounds close.', 2.4); }
      w.sfx.play('door');
      this.onExit?.();
    }
  }

  private label(t: Thing): string {
    const p = this.w.player;
    switch (t.kind) {
      case 'pedestal':
      case 'loot':
        return t.weapon ? (p.ranged ? `Swap for the ${RANGED[t.weapon].name}` : `Take the ${RANGED[t.weapon].name}`) : '';
      case 'chest': return t.item === 'cursed' ? 'Open the cursed chest (it will hurt)' : t.price ? `Open for ${t.price} embers` : 'Open';
      case 'shop': { const o = this.offers.get(t)!; return `${o.name} for ${t.price} embers`; }
      case 'gate': return p.keys > 0 ? 'Unlock' : 'Locked';
      case 'fountain': return 'Drink';
      case 'tele': return this.teles.length > 1 ? 'Step through the waystone' : '';
      case 'door': return t.item === 'sealed' ? 'Descend by the sealed way' : 'Descend';
    }
  }

  // ---- frame ---------------------------------------------------------------------------------------------------------------

  update(dt: number) {
    const w = this.w, p = w.player, b = p.body, L = w.level, fx = w.fx, time = w.time;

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

    // fixtures in reach
    this.denyT -= dt;
    let best: Thing | null = null, bestD = 1.7;
    for (const t of this.things) {
      if (t.used || p.dead) continue;
      const d = Math.abs(t.x - b.x) + Math.abs(t.y - b.y) * 0.6;
      if (d < bestD && Math.abs(t.y - b.y) < 1.6) { bestD = d; best = t; }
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
      if (t.kind === 'door' && near) {
        t.imgs[1].setAlpha(0.6 + 0.25 * Math.sin(t.t * 2.4));
        if (Math.random() < 0.3) fx.ember(t.x * CELL + rnd(-40, 40), (t.y - rnd(0.2, 3)) * CELL, 0, -50, 1.4, 0x8fffe0, 1);
      } else if (t.kind === 'tele' && near) {
        t.imgs[1].setAlpha(0.55 + 0.4 * Math.sin(t.t * 3)).setY((t.y - 1.3 + Math.sin(t.t * 1.6) * 0.06) * CELL);
        if (Math.random() < 0.12) fx.ember(t.x * CELL + rnd(-24, 24), (t.y - rnd(0.2, 2.4)) * CELL, 0, -40, 1.2, 0x8fb8ff, 0.9);
      } else if (t.kind === 'fountain' && near && !t.used) {
        t.imgs[1].setAlpha(0.7 + 0.25 * Math.sin(t.t * 4)).setScale(1 + 0.03 * Math.sin(t.t * 6), 1);
        if (Math.random() < 0.16) fx.ember(t.x * CELL + rnd(-36, 36), (t.y - 1.2) * CELL, 0, -60, 1.1, 0x7dffb0, 0.9);
      } else if (t.kind === 'chest' && near && !t.used) {
        if (Math.random() < 0.05) fx.ember(t.x * CELL + rnd(-30, 30), (t.y - 0.9) * CELL, 0, -40, 1, 0xffd08a, 0.9);
      }
    }

    // flames
    for (const f of this.flames) {
      if (Math.abs(f.x - b.x) > 24 || Math.abs(f.y - b.y) > 15) continue;
      const frame = Math.floor(time * 11 + f.ph) % 4;
      f.img.setTexture('flame' + frame).setScale(f.s * (0.92 + 0.14 * Math.sin(time * 17 + f.ph)), f.s * (0.92 + 0.16 * Math.sin(time * 13 + f.ph * 2)));
      const k = 0.5 + 0.5 * Math.sin(time * 9 + f.ph) * Math.sin(time * 5.7 + f.ph * 1.3);
      f.halo.setAlpha(0.22 + 0.12 * k).setScale(f.s * (2.2 + 0.4 * k));
      if (f.big) {
        w.lighting.add(f.x * CELL, f.y * CELL, 210 + 50 * k, 0xff8a3a, 0.1 + 0.16 * k);
        if (Math.random() < 0.07) fx.ember(f.x * CELL + rnd(-6, 6), (f.y - 0.5) * CELL, rnd(-10, 10), -rnd(50, 110), 1.6, 0xffa94d, 0.9);
      }
    }

    // hide what is far away so it is not drawn
    this.cullT -= dt;
    if (this.cullT <= 0) {
      this.cullT = 0.25;
      const vis = (x: number, y: number) => Math.abs(x - b.x) < 26 && Math.abs(y - b.y) < 17;
      for (const d of this.deco) d.img.setVisible(vis(d.x, d.y));
      for (const d of this.breakables) d.img.setVisible(vis(d.x, d.y));
      for (const f of this.flames) { const v = vis(f.x, f.y); f.img.setVisible(v); f.halo.setVisible(v); }
      for (const t of this.things) {
        const v = vis(t.x, t.y);
        for (const i of t.imgs) i.setVisible(v);
        if (t.icon && (t.weapon || (t.kind === 'shop' && !t.used))) { t.icon.setVisible(v); t.halo!.setVisible(v); }
      }
    }
  }

  destroy() {
    for (const t of this.things) { t.imgs.forEach(i => i.destroy()); t.icon?.destroy(); t.halo?.destroy(); }
    for (const s of this.shards) s.img.destroy();
    for (const f of this.flames) { f.img.destroy(); f.halo.destroy(); }
    for (const b of this.breakables) b.img.destroy();
    for (const d of this.deco) d.img.destroy();
    for (const g of this.secrets) g.img.destroy();
  }
}

/** An iron portcullis one cell wide, with a lock plate near the floor. */
function paintGate(hCells: number): HTMLCanvasElement {
  const W = CELL, H = hCells * CELL;
  const c = makeCanvas(W, H), ctx = ctxOf(c);
  ctx.fillStyle = 'rgba(4,5,9,0.55)';
  ctx.fillRect(4, 0, W - 8, H);
  for (let i = 0; i < 4; i++) {
    const x = 5 + i * 11;
    const g = ctx.createLinearGradient(x, 0, x + 7, 0);
    g.addColorStop(0, '#191b22'); g.addColorStop(0.35, '#6d7080'); g.addColorStop(0.6, '#3a3d48'); g.addColorStop(1, '#101116');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 7, H - 6);
    ctx.beginPath(); ctx.moveTo(x, H - 6); ctx.lineTo(x + 3.5, H); ctx.lineTo(x + 7, H - 6); ctx.fill();
  }
  for (let y = 14; y < H - 10; y += 44) {
    const g = ctx.createLinearGradient(0, y, 0, y + 9);
    g.addColorStop(0, '#7b7f90'); g.addColorStop(0.4, '#3b3e49'); g.addColorStop(1, '#0d0e13');
    ctx.fillStyle = g;
    ctx.fillRect(1, y, W - 2, 9);
    ctx.fillStyle = '#9a9eb0';
    for (let i = 0; i < 4; i++) ctx.fillRect(7 + i * 11, y + 3, 3, 3);
  }
  // lock plate
  const ly = H - CELL * 1.45;
  ctx.fillStyle = '#0c0d12'; ctx.fillRect(8, ly - 2, W - 16, 34);
  const g = ctx.createLinearGradient(0, ly, 0, ly + 30);
  g.addColorStop(0, '#8d7448'); g.addColorStop(1, '#3e3020');
  ctx.fillStyle = g; ctx.fillRect(10, ly, W - 20, 30);
  ctx.fillStyle = '#ffd68a'; ctx.beginPath(); ctx.arc(W / 2, ly + 12, 4, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(W / 2 - 1.6, ly + 12, 3.2, 11);
  return c;
}

/** A walled-up doorway: the level's own masonry, a shade paler, with a crack running through it. */
function paintSecret(rock: HTMLCanvasElement, cellX: number, cellY: number, hCells: number): HTMLCanvasElement {
  const W = CELL, H = hCells * CELL;
  const c = makeCanvas(W, H), ctx = ctxOf(c);
  ctx.save();
  ctx.translate(-cellX * CELL, -cellY * CELL);
  ctx.fillStyle = ctx.createPattern(rock, 'repeat')!;
  ctx.fillRect(cellX * CELL, cellY * CELL, W, H);
  ctx.restore();
  ctx.fillStyle = 'rgba(190,196,214,0.09)';
  ctx.fillRect(0, 0, W, H);
  // mortar lines of a later, hastier hand
  ctx.strokeStyle = 'rgba(8,9,14,0.5)'; ctx.lineWidth = 2;
  for (let y = 16; y < H; y += 24) { ctx.beginPath(); ctx.moveTo(0, y + hash2(cellX, y, 3) * 4); ctx.lineTo(W, y + hash2(cellX, y, 4) * 4); ctx.stroke(); }
  // the crack
  ctx.strokeStyle = 'rgba(3,4,8,0.9)'; ctx.lineWidth = 2.6; ctx.lineJoin = 'round';
  ctx.beginPath();
  let x = W * (0.35 + hash2(cellX, cellY, 9) * 0.3);
  ctx.moveTo(x, 0);
  for (let y = 12; y <= H; y += 12) { x = Math.min(W - 6, Math.max(6, x + (hash2(cellX + y, cellY, 11) - 0.5) * 20)); ctx.lineTo(x, y); }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,236,200,0.16)'; ctx.lineWidth = 1; ctx.stroke();
  // shadow where it meets the passage on either side
  for (const [x0, x1] of [[0, 7], [W, W - 7]]) { const g = ctx.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, 'rgba(4,5,10,0.7)'); g.addColorStop(1, 'rgba(4,5,10,0)'); ctx.fillStyle = g; ctx.fillRect(Math.min(x0, x1), 0, 7, H); }
  return c;
}

export { hash2 };
