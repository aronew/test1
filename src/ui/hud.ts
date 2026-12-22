// The interface is plain DOM laid over the canvas: crisp at any resolution and cheap to restyle.

import type { Player } from '../game/player';
import { GEAR, gearName } from '../game/gear';
import { SKILL } from '../game/skills';
import { STAT, STATS, Stat, hpGain, statMul, statShown } from '../game/stats';
import { KNACKS } from '../game/perks';
import { MARKS, META } from '../config';
import { save } from '../game/save';
import { clamp01 } from '../core/util';
import { UNLOCKS } from '../game/unlocks';

const ICON: Record<string, string> = {
  sword: '<svg viewBox="0 0 48 48"><g fill="none" stroke="#ffe2a8" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M38 6 16 30l-3-3L37 5z" fill="rgba(255,226,168,.25)"/><path d="m10 26 10 10M15 31 7 39M5 41l2-2"/></g></svg>',
  bow: '<svg viewBox="0 0 48 48"><g fill="none" stroke="#ffe2a8" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M10 6c20 4 28 16 28 32"/><path d="M10 6 38 38" stroke-width="1.2"/><path d="M8 40 30 18M30 18l-6 1M30 18l-1 6"/></g></svg>',
  gun: '<svg viewBox="0 0 48 48"><g fill="none" stroke="#ffe2a8" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 16h34v7H20l-3 5h-6" fill="rgba(255,226,168,.25)"/><path d="M11 23c0 8-2 12-5 16h8c2-4 4-8 4-11"/><path d="M40 14v11"/></g></svg>',
  shield: '<svg viewBox="0 0 48 48"><g fill="none" stroke="#ffe2a8" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="11" y="6" width="26" height="36" rx="8" fill="rgba(255,226,168,.25)"/><path d="M11 18h26M11 30h26"/><path d="M24 21v6" stroke-width="3.4"/></g></svg>',
  cast: '<svg viewBox="0 0 48 48"><g fill="none" stroke="#ffe2a8" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="24" cy="24" r="8" fill="rgba(255,176,84,.45)"/><path d="M24 4v7M24 37v7M4 24h7M37 24h7M10 10l5 5M33 33l5 5M38 10l-5 5M15 33l-5 5"/></g></svg>',
};
/** The skill slots' icons, drawn in the colour of what is in them. */
const SKILL_ICON: Record<string, string> = {
  grenade: '<svg viewBox="0 0 48 48"><g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="22" cy="28" r="13" fill="rgba(255,255,255,.12)"/><path d="M22 15v-5c3-5 9-5 13-2"/><path d="M38 6l2-2M40 10h3M36 3V1" stroke-width="1.8"/></g></svg>',
  deploy: '<svg viewBox="0 0 48 48"><g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="12" y="10" width="18" height="13" rx="3" fill="rgba(255,255,255,.12)"/><path d="M30 16h10M21 23 10 42M21 23l11 19M21 23v19"/></g></svg>',
};
/** The depth's numeral, counted from 0. */
export const roman = (n: number) => {
  let left = Math.max(0, Math.floor(n)) + 1, s = '';
  for (const [v, r] of [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']] as [number, string][]) {
    while (left >= v) { s += r; left -= v; }
  }
  return s;
};

/** Seconds as m:ss. */
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
/** One card of a choice: a title, what it says (HTML), its colour, and, if it cannot be taken, why not. */
export interface Card { title: string; body: string; css: string; off: string }

/** What the pause screen shows. `sure` is what a second press would do, once a first has asked for it. */
export interface PauseInfo { painterly: boolean; bloom: boolean; muted: boolean; volume: number; shake: string; sure: '' | 'wipe' | 'restart' | number; seed: number; districts: string[]; pad: boolean }

const el = <T extends HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector(sel) as T;

export class Hud {
  private root = el<HTMLElement>('#hud');
  private overlay = el<HTMLElement>('#overlay');
  private cursor: HTMLElement;
  private hpFill!: HTMLElement;
  private hpLag!: HTMLElement;
  private hpRally!: HTMLElement;
  private hpText!: HTMLElement;
  private hpBar!: HTMLElement;
  private flasks!: HTMLElement;
  private statsEl!: HTMLElement;
  private knacksEl!: HTMLElement;
  private kindleEl!: HTMLElement;
  private trialEl!: HTMLElement;
  private restStop = false;
  private knackIds: string[] = [];
  private shards!: HTMLElement;
  private keysEl!: HTMLElement;
  private placeEl!: HTMLElement;
  private foes!: HTMLElement;
  private slot!: HTMLElement;
  private slotIcon!: HTMLElement;
  private slotName!: HTMLElement;
  private mainName!: HTMLElement;
  private brandName!: HTMLElement;
  private slotCd!: HTMLElement;
  private slotAmmo!: HTMLElement;
  private promptEl!: HTMLElement;
  private promptText!: HTMLElement;
  private bannerEl!: HTMLElement;
  private hintsEl!: HTMLElement;
  private hurtEl!: HTMLElement;
  private lowEl!: HTMLElement;
  private fadeEl!: HTMLElement;
  private depthEl!: HTMLElement;
  private depthLine!: HTMLElement;
  private screen: HTMLElement | null = null;
  /** The Q and E slots: the slot, its icon, cooldown shade, seconds left, and its line in the kit list. */
  private sk: { slot: HTMLElement; icon: HTMLElement; cd: HTMLElement; secs: HTMLElement; name: HTMLElement; id: string; cdq: number }[] = [];
  private last = { keys: -1, hp: -1, rally: -1, flasks: -1, maxFlasks: -1, shards: -1, ranged: '' as string, gear: '', stats: '', knacks: '', trial: '', boss: '', kindle: '', ammo: -1, foes: -1, prompt: '', cd: -1 };
  private toastT = 0;
  private promptWanted = '';

  constructor() {
    this.root.innerHTML = `
      <div class="vitals">
        <div class="sigil"><span data-depth>I</span></div>
        <div class="bars">
          <div class="bar" data-hp><i class="lag"></i><i class="rally"></i><i class="fill"></i><i class="gloss"></i><b></b></div>
          <div class="flasks" data-flasks></div>
          <div class="stats" data-stats></div>
          <div class="knacks" data-knacks></div>
        </div>
      </div>
      <div class="place">
        <h3 data-place>The Hollow Keep</h3>
        <p data-depthline>First descent</p>
        <div><span class="keys" data-keys></span><span class="kindle" data-kindle></span><span class="shards" data-shards>0</span></div>
        <div class="foes" data-foes></div>
        <div class="trial" data-trial></div>
      </div>
      <div class="arms">
        <div class="slot"><kbd>LMB</kbd>${ICON.sword}</div>
        <div class="slot empty" data-slot><kbd>RMB</kbd><span data-icon>${ICON.bow}</span><div class="cd"></div><div class="ammo"></div></div>
        <div class="slot skill empty" data-sk="0"><kbd>Q</kbd><span data-icon>${SKILL_ICON.grenade}</span><div class="cd"></div><div class="secs"></div></div>
        <div class="slot skill empty" data-sk="1"><kbd>E</kbd><span data-icon>${SKILL_ICON.deploy}</span><div class="cd"></div><div class="secs"></div></div>
        <div class="kit"><div data-main></div><div data-off></div><div data-brand></div><div data-skn="0"></div><div data-skn="1"></div></div>
      </div>
      <div class="prompt"><kbd>R</kbd><span></span></div>
      <div class="banner"><h2></h2><p></p></div>
      <div class="bossbar"><b></b><div class="track"><div class="lag"></div><div class="fill"></div><i></i></div></div>
      <div class="hints">
        <div><kbd>A</kbd><kbd>D</kbd> move</div>
        <div><kbd>Space</kbd> jump, again in the air</div>
        <div><kbd>Shift</kbd> roll through danger</div>
        <div><kbd>S</kbd>+<kbd>Space</kbd> drop, or slam from the air</div>
        <div><kbd>F</kbd> flask &nbsp; <kbd>R</kbd> open, take</div>
        <div><kbd>Q</kbd><kbd>E</kbd> skills &nbsp; <kbd>Tab</kbd> map</div>
      </div>
      <div class="vignette-hurt"></div>
      <div class="vignette-low"></div>
      <div class="fade"></div>`;
    const r = this.root;
    this.hpBar = el('[data-hp]', r);
    this.hpFill = el('.fill', this.hpBar);
    this.hpLag = el('.lag', this.hpBar);
    this.hpRally = el('.rally', this.hpBar);
    this.hpText = el('b', this.hpBar);
    this.flasks = el('[data-flasks]', r);
    this.statsEl = el('[data-stats]', r);
    this.knacksEl = el('[data-knacks]', r);
    this.kindleEl = el('[data-kindle]', r);
    this.trialEl = el('[data-trial]', r);
    this.shards = el('[data-shards]', r);
    this.keysEl = el('[data-keys]', r);
    this.placeEl = el('[data-place]', r);
    this.foes = el('[data-foes]', r);
    this.slot = el('[data-slot]', r);
    this.slotIcon = el('[data-icon]', this.slot);
    this.slotName = el('[data-off]', r);
    this.mainName = el('[data-main]', r);
    this.brandName = el('[data-brand]', r);
    this.slotCd = el('.cd', this.slot);
    for (const i of [0, 1]) {
      const slot = el(`[data-sk="${i}"]`, r);
      this.sk.push({ slot, icon: el('[data-icon]', slot), cd: el('.cd', slot), secs: el('.secs', slot), name: el(`[data-skn="${i}"]`, r), id: '?', cdq: -1 });
    }
    this.slotAmmo = el('.ammo', this.slot);
    this.promptEl = el('.prompt', r);
    this.promptText = el('.prompt span', r);
    this.bannerEl = el('.banner', r);
    this.hintsEl = el('.hints', r);
    this.hurtEl = el('.vignette-hurt', r);
    this.lowEl = el('.vignette-low', r);
    this.fadeEl = el('.fade', r);
    this.depthEl = el('[data-depth]', r);
    this.depthLine = el('[data-depthline]', r);

    let cursor = document.getElementById('cursor');
    if (!cursor) {
      cursor = document.createElement('div');
      cursor.id = 'cursor';
      document.body.appendChild(cursor);
    }
    this.cursor = cursor;
    window.addEventListener('mousemove', e => {
      this.cursor.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
    });
  }

  show(on: boolean) { this.root.classList.toggle('on', on); }

  /** `rest` is the stop after level `depth`: it is named for the descent still to come. */
  setDepth(depth: number, place?: string, rest = false, boss = false, bossNext = false) {
    if (place) this.placeEl.textContent = place;
    if (rest && !bossNext) depth++;
    this.depthEl.textContent = roman(depth);
    const line = ['First descent', 'Second descent', 'Third descent', 'Fourth descent', 'Fifth descent'][depth] ?? `Descent ${depth + 1}`;
    this.depthLine.textContent = boss ? 'Behind the barred door' : rest && bossNext ? 'Before the barred door' : rest ? 'Before the ' + line.toLowerCase() : line;
    this.restStop = rest;
    this.last.foes = -1;
  }

  /**
   * The two things a rest stop's doors ask about. In a level: the clock against the time allowed, and the run of kills
   * without a wound against the run wanted. At a rest stop: how the level before went.
   */
  trial(time: number, par: number, streak: number, best: number, need: number, past: boolean, wounds = -1) {
    const k = `${Math.floor(time)}|${par}|${streak}|${best}|${need}|${past}|${wounds}`;
    if (k === this.last.trial) return;
    this.last.trial = k;
    if (par <= 0) { this.trialEl.innerHTML = ''; return; }
    if (wounds >= 0) {
      // a boss: the clock, and whether it has drawn blood yet
      this.trialEl.innerHTML = `<span class="${time <= par ? 'ok' : 'late'}">${past ? 'The boss ' : ''}${clock(time)} <i>/ ${clock(par)}</i></span>`
        + `<span class="${wounds === 0 ? 'ok' : 'late'}">${wounds === 0 ? 'Untouched' : wounds === 1 ? '1 wound' : wounds + ' wounds'}</span>`;
      return;
    }
    const run = past ? `Best run unhurt ${best}` : `Unhurt ${streak}${best > streak ? ` <i>best ${best}</i>` : ''}`;
    this.trialEl.innerHTML = `<span class="${time <= par ? 'ok' : 'late'}">${past ? 'Last level ' : ''}${clock(time)} <i>/ ${clock(par)}</i></span>`
      + `<span class="${best >= need ? 'ok' : ''}">${run} <i>/ ${need}</i></span>`;
  }

  update(p: Player, foes: number, dt: number) {
    const L = this.last;
    const hp = Math.ceil(p.hp);
    if (hp !== L.hp || Math.round(p.rally) !== L.rally) {
      const k = p.hp / p.maxHp;
      this.hpFill.style.transform = `scaleX(${k})`;
      this.hpLag.style.transform = `scaleX(${k})`;
      this.hpRally.style.transform = `scaleX(${Math.min(1, (p.hp + p.rally) / p.maxHp)})`;
      this.hpText.textContent = `${hp} / ${p.maxHp}`;
      this.lowEl.classList.toggle('on', k < 0.3 && hp > 0);
      L.hp = hp;
      L.rally = Math.round(p.rally);
    }
    if (p.flasks !== L.flasks || p.maxFlasks !== L.maxFlasks) {
      let h = '';
      for (let i = 0; i < p.maxFlasks; i++) h += `<div class="flask${i < p.flasks ? '' : ' empty'}"></div>`;
      this.flasks.innerHTML = h + '<kbd>F</kbd>';
      L.flasks = p.flasks;
      L.maxFlasks = p.maxFlasks;
    }
    if (p.keys !== L.keys) {
      this.keysEl.textContent = p.keys > 1 ? 'Keys ' + p.keys : p.keys === 1 ? 'Key' : '';
      this.keysEl.classList.toggle('on', p.keys > 0);
      L.keys = p.keys;
    }
    if (p.shards !== L.shards) {
      this.shards.textContent = String(p.shards);
      if (L.shards >= 0) {
        this.shards.classList.remove('bump');
        void this.shards.offsetWidth;
        this.shards.classList.add('bump');
      }
      L.shards = p.shards;
    }
    // kindling: what is carried and still at risk, and what the fire already holds
    const kept = save.data.kindling, kd = META.enabled ? `${p.kindling}|${kept}` : '';
    if (kd !== L.kindle) {
      this.kindleEl.innerHTML = META.enabled && (p.kindling > 0 || kept > 0) ? `<b>${p.kindling}</b><i>${kept} kept</i>` : '';
      this.kindleEl.classList.toggle('on', META.enabled && (p.kindling > 0 || kept > 0));
      if (L.kindle) { this.kindleEl.classList.remove('bump'); void this.kindleEl.offsetWidth; this.kindleEl.classList.add('bump'); }
      L.kindle = kd;
    }
    if (foes !== L.foes) {
      this.foes.textContent = this.restStop ? 'Nothing hunts here' : foes > 0 ? `${foes} still walk` : 'The keep is quiet';
      L.foes = foes;
    }
    // the three stats, and slivers toward the next Mark
    const sk = `${p.stats.ire}|${p.stats.guile}|${p.stats.grit}|${p.slivers}`;
    if (sk !== L.stats) {
      this.statsEl.innerHTML = STATS.map(s => `<span style="--c:${STAT[s].css}" title="${STAT[s].name}"><i></i>${STAT[s].name} <b>${statShown(p.stats[s])}</b></span>`).join('')
        + (p.slivers > 0 ? `<span class="sl">Slivers <b>${p.slivers}/${MARKS.sliversPerMark}</b></span>` : '');
      if (L.stats) { this.statsEl.classList.remove('bump'); void this.statsEl.offsetWidth; this.statsEl.classList.add('bump'); }
    }
    const kk = p.knacks.join('|');
    if (kk !== L.knacks) {
      this.knacksEl.innerHTML = p.knacks.map(k => `<span style="--c:#${KNACKS[k].tint.toString(16).padStart(6, '0')}" title="${KNACKS[k].blurb}">${KNACKS[k].name}</span>`).join('');
      if (L.knacks || kk) { this.knacksEl.classList.remove('bump'); void this.knacksEl.offsetWidth; this.knacksEl.classList.add('bump'); }
      L.knacks = kk;
      this.knackIds = p.knacks.slice();
    }
    // what is carried, by name: blade, off-hand, slam brand, each with the stats it follows and what they multiply it by
    const gk = `${p.blade}${p.bladeTier}|${p.off}${p.offTier}|${p.slam}|${sk}`;
    L.stats = sk;
    if (gk !== L.gear) {
      const line = (el: HTMLElement, id: string | null, tier: number, none: string) => {
        el.textContent = id ? gearName(id, tier) : none;
        el.classList.toggle('none', !id);
        el.style.setProperty('--c', id && !GEAR[id].base ? '#' + GEAR[id].tint.toString(16).padStart(6, '0') : '');
        if (!id) return;
        const mul = p.gearMul(id);
        el.insertAdjacentHTML('beforeend', GEAR[id].stats.map(s => `<i style="background:${STAT[s].css}"></i>`).join('') + (mul > 1.001 ? `<em>&times;${mul.toFixed(2)}</em>` : ''));
      };
      line(this.mainName, p.blade, p.bladeTier, '');
      line(this.slotName, p.off, p.offTier, 'Empty hand');
      line(this.brandName, p.slam, 0, '');
      if (L.gear && L.gear.split('|').slice(0, 3).join('|') !== gk.split('|').slice(0, 3).join('|')) { this.slot.classList.remove('pulse'); void this.slot.offsetWidth; this.slot.classList.add('pulse'); }
      L.gear = gk;
    }
    const rk = p.ranged ?? '';
    if (rk !== L.ranged) {
      this.slot.classList.toggle('empty', !p.ranged);
      if (p.ranged) {
        this.slotIcon.innerHTML = ICON[p.ranged];
        this.slot.classList.remove('pulse');
        void this.slot.offsetWidth;
        this.slot.classList.add('pulse');
      }
      L.ranged = rk;
      L.ammo = -1;
    }
    if (p.ranged) {
      const ammo = p.ammoMax > 0 ? p.ammo : -2;
      if (ammo !== L.ammo) {
        this.slotAmmo.textContent = ammo >= 0 ? String(ammo) : '';
        L.ammo = ammo;
      }
      const cd = Math.round((1 - p.rangedReady) * 40);
      if (cd !== L.cd) {
        this.slotCd.style.height = `${(cd / 40) * 100}%`;
        L.cd = cd;
      }
    }
    // the skill slots
    for (let i = 0; i < 2; i++) {
      const s = this.sk[i], id = p.skills[i] ?? '', key = `${id}${p.skillTier[i]}|${L.stats}`;
      if (key !== s.id) {
        const was = s.id;
        s.id = key;
        s.slot.classList.toggle('empty', !id);
        if (id) {
          const g = GEAR[id], col = '#' + g.tint.toString(16).padStart(6, '0');
          s.icon.innerHTML = SKILL_ICON[g.kind];
          s.icon.style.color = col;
          s.name.textContent = gearName(id, p.skillTier[i]);
          s.name.style.setProperty('--c', col);
          const mul = p.gearMul(id);
          s.name.insertAdjacentHTML('beforeend', g.stats.map(st => `<i style="background:${STAT[st].css}"></i>`).join('') + (mul > 1.001 ? `<em>&times;${mul.toFixed(2)}</em>` : ''));
          if (was !== '?' && was.split('|')[0] !== key.split('|')[0]) { s.slot.classList.remove('pulse'); void s.slot.offsetWidth; s.slot.classList.add('pulse'); }
        } else { s.name.textContent = ''; s.icon.style.color = ''; }
        s.cdq = -1;
      }
      if (id) {
        const left = p.skillCd[i], full = SKILL[id].cd, q = Math.ceil(left * 10);
        if (q !== s.cdq) {
          s.cdq = q;
          s.cd.style.height = `${clamp01(left / full) * 100}%`;
          s.secs.textContent = left > 0 ? (left < 10 ? left.toFixed(1) : String(Math.ceil(left))) : '';
          if (left <= 0 && q === 0 && s.slot.classList.contains('cooling')) { s.slot.classList.remove('pulse'); void s.slot.offsetWidth; s.slot.classList.add('pulse'); }
          s.slot.classList.toggle('cooling', left > 0);
        }
      }
    }
    // prompt
    if (this.toastT > 0) {
      this.toastT -= dt;
      if (this.toastT <= 0) this.promptEl.classList.remove('on');
    } else if (this.promptWanted !== L.prompt) {
      L.prompt = this.promptWanted;
      if (this.promptWanted) {
        this.promptEl.firstElementChild!.textContent = this.pad ? 'Y' : 'R';
        (this.promptEl.firstElementChild as HTMLElement).style.display = '';
        this.promptText.textContent = this.promptWanted;
      }
      this.promptEl.classList.toggle('on', !!this.promptWanted);
    }
  }

  /** Whether prompts name the gamepad's button. */
  pad = false;

  /** What is in reach, or '' for nothing. It stands until the next call: a drawn frame may hold no step of the game. */
  prompt(text: string) { this.promptWanted = text; }

  toast(text: string, seconds = 1.8) {
    (this.promptEl.firstElementChild as HTMLElement).style.display = 'none';
    this.promptText.textContent = text;
    this.promptEl.classList.add('on');
    this.toastT = seconds;
    this.last.prompt = '\u0000';
  }

  /** The boss's life, across the top of the screen while the fight is on. `null` puts it away. */
  boss(name: string | null, frac = 0, hot = false) {
    const k = name === null ? '' : `${name}|${Math.round(frac * 500)}|${hot}`;
    if (k === this.last.boss) return;
    this.last.boss = k;
    const bar = el('.bossbar', this.root);
    bar.classList.toggle('on', name !== null);
    if (name === null) return;
    bar.classList.toggle('hot', hot);
    el('b', bar).textContent = name;
    const s = `scaleX(${Math.max(0, Math.min(1, frac))})`;
    el<HTMLElement>('.fill', bar).style.transform = s;
    el<HTMLElement>('.lag', bar).style.transform = s;
  }

  banner(title: string, sub: string) {
    el('h2', this.bannerEl).textContent = title;
    el('p', this.bannerEl).textContent = sub;
    this.bannerEl.classList.remove('show');
    void this.bannerEl.offsetWidth;
    this.bannerEl.classList.add('show');
  }

  hurt(k: number) {
    this.hurtEl.style.transition = 'none';
    this.hurtEl.style.opacity = String(Math.min(1, 0.45 + k * 2));
    void this.hurtEl.offsetWidth;
    this.hurtEl.style.transition = '';
    this.hurtEl.style.opacity = '0';
    this.hpBar.classList.remove('hurt');
    void this.hpBar.offsetWidth;
    this.hpBar.classList.add('hurt');
  }

  hideHints() { this.hintsEl.classList.add('fade'); }

  fade(on: boolean) { this.fadeEl.classList.toggle('on', on); }

  // ---- screens -------------------------------------------------------------------------------------------------------------

  private setScreen(html: string | null, cls = '') {
    if (this.screen) {
      const old = this.screen;
      old.classList.remove('on');
      old.style.pointerEvents = 'none';
      setTimeout(() => old.remove(), 700);
      this.screen = null;
    }
    // nothing is aimed with the mouse, so the pointer only shows while a screen is up
    this.cursor.classList.toggle('on', html !== null);
    if (html === null) return;
    const s = document.createElement('div');
    s.className = 'screen ' + cls;
    s.innerHTML = html;
    this.overlay.appendChild(s);
    void s.offsetWidth;
    s.classList.add('on');
    this.screen = s;
  }

  /** What the fire holds and where it is kept, for the title and death screens. */
  private kept(): string {
    if (!META.enabled) return '';
    const d = save.data, n = UNLOCKS.filter(u => d.unlocked.includes(u.id)).length;
    const where = { loading: 'Looking for your saved progress', cloud: 'Progress is saved', device: 'Progress is saved in this browser', none: 'Progress cannot be saved here: it lasts until this page is closed' }[save.status];
    return `<p class="kept"><b>${d.kindling}</b> kindling in the fire &nbsp;&middot;&nbsp; <b>${n}</b> of ${UNLOCKS.length} unlocked${d.best ? ` &nbsp;&middot;&nbsp; deepest descent <b>${roman(d.best - 1)}</b>` : ''}<span>${where}</span></p>`;
  }

  /** Redraws the saved-progress line of whatever screen is up, when the save changes under it. */
  refreshKept() {
    const k = this.screen?.querySelector('.kept');
    if (k) k.outerHTML = this.kept();
  }

  /** `districts`: the names the number keys start in (none: no picker). */
  title(districts: string[] = []) {
    this.setScreen(`<div>
      <h1>Emberwake</h1>
      <p class="sub">The keep fell in a night. Its fires did not.</p>
      <div class="keys">
        <div><kbd>A</kbd><kbd>D</kbd> Move</div><div><kbd>Space</kbd> Jump</div><div><kbd>Shift</kbd> Roll</div><div><kbd>W</kbd><kbd>S</kbd> Ladders</div>
        <div><kbd>LMB</kbd> Sword</div><div><kbd>RMB</kbd> Off-hand</div><div><kbd>F</kbd> Flask</div><div><kbd>R</kbd> Open, take</div><div><kbd>Q</kbd><kbd>E</kbd> Skills</div><div><kbd>Tab</kbd> Map</div>
      </div>
      <p class="go">Press any key</p>
      ${districts.length ? `<p class="pick">Or start in a district: ${districts.map((n, i) => `<span><kbd>${i + 1}</kbd> ${n.replace(/^The /, '')}</span>`).join('')}</p>` : ''}
      ${this.kept()}
    </div>`, 'title');
  }

  /** `lost` is the kindling that fell with the hero, `purse` the embers kept for the next run. */
  death(kills: number, shards: number, depth: number, seconds: number, lost = 0, purse = 0) {
    const m = Math.floor(seconds / 60), s = Math.floor(seconds % 60);
    this.setScreen(`<div>
      <h1>The fire goes out</h1>
      <p class="sub">The keep keeps what it kills. You, it gives back.</p>
      <div class="tally">
        <div><b>${roman(depth)}</b>Depth</div><div><b>${kills}</b>Slain</div><div><b>${shards}</b>Embers</div><div><b>${m}:${String(s).padStart(2, '0')}</b>Time</div>
      </div>
      ${lost > 0 || purse > 0 ? `<p class="sub lost">${lost > 0 ? `${lost} kindling never reached the fire.` : ''} ${purse > 0 ? `Your purse holds on to ${purse} embers.` : ''}</p>` : ''}
      <p class="go">Press R to rise again</p>
      ${this.kept()}
    </div>`, 'death');
  }

  /** `null` puts the pause screen away. */
  pause(o: PauseInfo | null) {
    if (!o) { this.setScreen(null); return; }
    const sure = typeof o.sure === 'number' ? 'pick' : o.sure;
    const html = `<div>
      <h1 style="font-size:clamp(40px,6vw,88px)">Paused</h1>
      <div class="keys" style="grid-template-columns:repeat(3,auto)">
        <div><kbd>Esc</kbd> Resume</div><div><kbd>R</kbd> New run</div><div><kbd>S</kbd>+<kbd>Space</kbd> Drop / slam</div>
        <div><kbd>M</kbd> Sound: ${o.muted ? 'off' : 'on'}</div><div><kbd>-</kbd><kbd>+</kbd> Volume: ${Math.round(o.volume * 100)}%</div><div><kbd>V</kbd> Screen shake: ${o.shake}</div>
        <div><kbd>O</kbd> Oil-paint filter: ${o.painterly ? 'on' : 'off'}</div><div><kbd>B</kbd> Bloom: ${o.bloom ? 'on' : 'off'}</div>
      </div>
      ${sure === 'restart' ? `<p class="wipe sure">Press ${o.pad ? 'Y' : 'R'} again to give up this run and begin a new one.</p>` : ''}
      ${o.districts.length ? `<p class="pick">New run in a district: ${o.districts.map((n, i) => `<span><kbd>${i + 1}</kbd> ${n.replace(/^The /, '')}</span>`).join('')}</p>` : ''}
      ${sure === 'pick' ? `<p class="wipe sure">Press ${o.sure as number + 1} again to give up this run and begin in ${o.districts[o.sure as number]}.</p>` : ''}
      ${META.enabled ? `<p class="wipe${sure === 'wipe' ? ' sure' : ''}"><kbd>Del</kbd> ${sure === 'wipe' ? 'Press again to forget every unlock and all kindling. This cannot be undone.' : 'Forget all saved progress'}</p>` : ''}
      ${o.pad ? '<p class="seed">Gamepad: A jump, B roll, X sword, RT off-hand, LT flask, LB and RB skills, Y open and take, View map</p>' : ''}
      ${o.seed ? `<p class="seed">Run seed ${o.seed}</p>` : ''}
      ${this.knackIds.length ? `<ul class="known">${this.knackIds.map(k => `<li><b>${KNACKS[k].name}</b>${KNACKS[k].blurb}</li>`).join('')}</ul>` : ''}
    </div>`;
    // a change made on the pause screen is written into it, rather than fading a second one in over the first
    if (this.screen?.classList.contains('pause')) this.screen.innerHTML = html;
    else this.setScreen(html, 'pause');
  }

  clearScreen() { this.setScreen(null); this.choiceN = 0; }

  // ---- choosing a stat ----------------------------------------------------------------------------------------------------

  private choiceN = 0;
  /** Whether a row of cards is up to choose from. */
  get choosing() { return this.choiceN > 0; }
  private choiceAt = 0;
  private choiceOff: boolean[] = [];
  private choicePicked: ((i: number) => void) | null = null;

  /** A Mark is in hand: one card for each stat it offers, saying what a point in it would do for this hero. */
  choice(p: Player, offer: Stat[], onPick: (i: number) => void) {
    const pct = Math.round((MARKS.dmgPerPoint - 1) * 100);
    const cards = offer.map(s => {
      const n = p.stats[s], hp = hpGain(s, n);
      // what this point would do to each piece carried: it only counts where this stat becomes (or stays) the piece's highest
      const rows = [p.blade, p.off, p.slam].filter((id): id is string => !!id && GEAR[id].stats.includes(s)).map(id => {
        const now = p.gearMul(id), then = Math.max(now, statMul(n + 1));
        return `<li>${GEAR[id].name}<b>${then > now + 0.001 ? `&times;${now.toFixed(2)} &rarr; &times;${then.toFixed(2)}` : 'no change, its other stat is higher'}</b></li>`;
      });
      if (s === 'grit') rows.push(`<li>Your slam<b>&times;${statMul(n).toFixed(2)} &rarr; &times;${statMul(n + 1).toFixed(2)}</b></li>`);
      if (!rows.length) rows.push('<li class="none">Nothing you carry follows it yet</li>');
      return { title: STAT[s].name, css: STAT[s].css, off: '', body: `<div class="pts">${statShown(n)} &rarr; <b>${statShown(n + 1)}</b></div>
        <p>${STAT[s].blurb}</p>
        <div class="what">+${pct}% damage with</div><ul>${rows.join('')}</ul>
        <div class="life">+${hp} life <span>${p.maxHp} &rarr; ${p.maxHp + hp}</span></div>` };
    });
    this.cards(offer.length > 2 ? 'A Mark' : 'A Split Mark', 'Choose what it strengthens. Points in one stat multiply each other; life from it shrinks each time.', cards, onPick, 'leave it for now');
  }

  /** Puts up a row of cards to choose one from. A card with a reason in `off` is shown but cannot be taken. */
  cards(head: string, sub: string, cards: Card[], onPick: (i: number) => void, leave = 'leave', grid = false) {
    grid = grid || cards.length > 3;
    const html = cards.map((c, i) => `<button class="card${c.off ? ' off' : ''}" data-ui data-i="${i}" style="--c:${c.css}">
        ${i < 9 ? `<kbd>${i + 1}</kbd>` : ''}<h4${c.title.length > 8 ? ' class="long"' : ''}>${c.title}</h4>${c.body}${c.off ? `<div class="why">${c.off}</div>` : ''}
      </button>`).join('');
    this.setScreen(`<div>
      <h2>${head}</h2>
      <p class="sub">${sub}</p>
      <div class="cards${grid ? ' grid' : ''}">${html}</div>
      <p class="go"><kbd>A</kbd><kbd>D</kbd>${grid ? '<kbd>W</kbd><kbd>S</kbd>' : ''} choose &nbsp; <kbd>R</kbd> take &nbsp; <kbd>Esc</kbd> ${leave}</p>
    </div>`, grid ? 'choice wide' : 'choice');
    this.choiceN = cards.length;
    this.choiceOff = cards.map(c => !!c.off);
    this.choiceAt = Math.max(0, this.choiceOff.indexOf(false));
    this.choicePicked = onPick;
    this.screen!.querySelectorAll<HTMLElement>('.card').forEach((c, i) => {
      c.addEventListener('click', () => this.choicePick(i));
      c.addEventListener('mouseenter', () => { this.choiceAt = i; this.choiceMove(0); });
    });
    this.choiceMove(0);
  }

  choiceMove(d: number) {
    if (!this.choiceN || !this.screen) return;
    this.choiceAt = (this.choiceAt + d + this.choiceN) % this.choiceN;
    this.screen.querySelectorAll('.card').forEach((c, i) => {
      c.classList.toggle('sel', i === this.choiceAt);
      // a long list scrolls to keep the chosen card in sight
      if (i === this.choiceAt && c.parentElement?.classList.contains('grid')) c.scrollIntoView({ block: 'nearest' });
    });
  }

  /** Moves a row up or down in a grid of cards. */
  choiceRow(d: number) {
    if (!this.choiceN || !this.screen) return;
    const cs = [...this.screen.querySelectorAll<HTMLElement>('.card')];
    const cols = Math.max(1, cs.filter(c => c.offsetTop === cs[0].offsetTop).length), to = this.choiceAt + d * cols;
    if (to < 0 || to >= this.choiceN) return;
    this.choiceAt = to;
    this.choiceMove(0);
  }

  choicePick(i = this.choiceAt) {
    if (!this.choiceN || i < 0 || i >= this.choiceN) return;
    if (this.choiceOff[i]) {
      // not to be had: the card shakes its head
      const c = this.screen?.querySelectorAll<HTMLElement>('.card')[i];
      if (c) { c.classList.remove('no'); void c.offsetWidth; c.classList.add('no'); }
      return;
    }
    const f = this.choicePicked;
    this.choicePicked = null;
    this.choiceN = 0;
    f?.(i);
  }

}
