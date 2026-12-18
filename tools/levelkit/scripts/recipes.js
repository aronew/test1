'use strict';
// Biome structure scripts, shaped like the measured game's (reference/biome-scripts.md has the measured room counts).
// Each recipe builds a fixed spine, then drops rooms between named nodes. Teleporters and the elite room come last.
// Numbers marked [m] are measured; the rest are knobs passed in `o`.
const RECIPES = {
  // first biome: entrance -> cross -> 2 exits (one behind an ability gate), ~6.6 combat rooms, a shop, chests   [m]
  start(s, o = {}) { const P = { combat: 5, extraCombatChance: 0.5, elite: 0.05, ...o };
    const start = s.node('Entrance', { id: 'start' }); const x = start.chain(s.cross('cross'));
    x.chain(s.exit(o.exitA || 'next-a', { id: 'exitA' }));
    x.chain(s.node('AbilityGate', { id: 'gateB', lock: o.lockB || 'ability-1' })).chain(s.exit(o.exitB || 'next-b', { id: 'exitB' }));
    s.addRooms('Combat', P.combat + (s.rng.chance(P.extraCombatChance) ? 1 : 0), 'start', ['exitA', 'gateB'], 1);
    s.branchOrAddBetween(s.node('Treasure'), 'start', ['exitA', 'gateB'], 2);                 // [m] multi-chest variant 5%
    s.branchOrAddBetween(s.node('Shop'), 'start', ['exitA', 'gateB'], 1);
    if (s.rng.chance(0.7)) s.branchOrAddBetween(s.node('PaidTreasure'), 'start', ['exitA', 'gateB'], 1);   // [m] 70%
    if (s.rng.chance(0.2)) s.branchOrAddBetween(s.node('PaidTreasure'), 'start', ['exitA', 'gateB'], 1);   // [m] 20%
    if (s.rng.chance(0.05)) s.branchOrAddBetween(s.node('Treasure'), 'start', ['exitA', 'gateB'], 1);      // [m] 5%
    if (s.rng.chance(0.01)) s.branchOrAddBetween(s.node('CursedTreasure'), 'start', ['exitA', 'gateB'], 1);// [m] 1%
    s.addEliteRoom(P.elite); s.addTeleports(2); return s; },
  // a standard mid biome: ~9 combat on the path, ~3 on branches, 2 shops, a chest, traps, a key gate on one exit,
  // a hidden-door pocket and a cursed chest at low odds. Close to the measured second- and third-depth biomes.  [m]
  standard(s, o = {}) { const P = { combat: 10, traps: [0, 3], shops: 2, cursed: 0.1, elite: 0.5, hidden: 1, ...o };
    const start = s.node('Entrance', { id: 'start' }); const x = start.chain(s.cross('cross'));
    x.chain(s.exit(o.exitA || 'next-a', { id: 'exitA' }));
    x.chain(s.node('KeyGate', { id: 'gate', lock: 'key' })).chain(s.exit(o.exitB || 'next-b', { id: 'exitB' }));
    s.addRooms('Combat', P.combat, 'start', ['exitA', 'gate'], 1);
    s.addRooms('Trap', s.rng.range(...P.traps), 'start', ['exitA', 'gate'], 2);
    s.branchBetween(s.node('Treasure', { id: 'key', data: { holds: 'key' } }), 'start', ['cross'], 1);
    for (let i = 0; i < P.shops; i++) s.branchOrAddBetween(s.node('Shop'), 'start', ['exitA', 'gate'], 1);
    s.branchOrAddBetween(s.node('Treasure'), 'start', ['exitA', 'gate'], 2);
    s.branchOrAddBetween(s.node('Healing'), 'start', ['exitA', 'gate'], 3);
    if (s.rng.chance(P.cursed)) s.branchOrAddBetween(s.node('CursedTreasure'), 'start', ['exitA', 'gate'], 2);
    for (let i = 0; i < P.hidden; i++) { const d = s.branchBetween(s.node('HiddenDoor', { flags: ['Hidden'] }), 'start', ['exitA', 'gate'], 2);
      if (d) { const inner = [0, 1, 2][s.rng.weighted([{ v: 0, weight: 15 }, { v: 1, weight: 8 }, { v: 2, weight: 1 }]).v]; let n = d; for (let k = 0; k < inner; k++) n = n.chain(s.node('Combat', { flags: ['Hidden'] })); n.chain(s.node('Treasure', { flags: ['Hidden'] })); } }  // [m] 0/1/2 rooms behind, weights 15/8/1
    // a strongbox room behind a door that opens for payment: a dead-end branch, gate first (the game's own addition)
    for (let i = 0; i < (P.paid || 0); i++) { const g = s.branchBetween(s.node('KeyGate', { id: 'paidGate', lock: 'paid' }), 'start', ['exitA', 'gate'], 2); if (g) g.chain(s.node('PaidTreasure')); }
    s.addEliteRoom(P.elite); s.addTeleports(2); return s; },
  // a boss level: entrance, arena, exit(s)   [m]
  boss(s, o = {}) { s.noTeleport = true; const start = s.node('Entrance', { id: 'start' }); const b = start.chain(s.node('Boss', { id: 'boss', constraint: 'HorizontalOnly' }));
    b.chain(s.exit(o.exit || 'next', { id: 'exit' })); if (o.secondExit) b.chain(s.exit(o.secondExit, { id: 'exit2' })); return s; },
  // a rest stop between biomes: fixed 5-room path, no teleporters   [m]
  transition(s, o = {}) { s.noTeleport = true; let n = s.node('Entrance', { id: 'start' }); for (const t of ['Merchant', 'Shop', 'Healing']) n = n.chain(s.node(t)); n.chain(s.exit(o.exit || 'next', { id: 'exit' })); return s; },
  // the game's rest stop: a quiet run of rooms with a fountain and a workshop, and two vaults off it, each behind a
  // door that opens only for a hero who earned it on the level before (one for speed, one for a streak of kills)
  rest(s) { s.noTeleport = true; const start = s.node('Entrance', { id: 'start' }); const a = start.chain(s.cross('crossA'));
    const works = a.chain(s.node('Healing')).chain(s.node('Shop', { id: 'works' })); const b = works.chain(s.cross('crossB')); b.chain(s.exit('next', { id: 'exit' }));
    a.chain(s.node('KeyGate', { id: 'speedGate', lock: 'speed' })).chain(s.node('Treasure', { id: 'speedVault' }));
    b.chain(s.node('KeyGate', { id: 'streakGate', lock: 'streak' })).chain(s.node('Treasure', { id: 'streakVault' })); return s; },
  // the game's boss level: a way in, the arena, and the way on. The arena's own doors shut for the fight.
  arena(s) { s.noTeleport = true; const start = s.node('Entrance', { id: 'start' }); const b = start.chain(s.node('Boss', { id: 'boss' })); b.chain(s.exit('next', { id: 'exit' })); return s; },
};
module.exports = { RECIPES };
