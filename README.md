# Emberwake

A painterly roguelite action-platformer for the browser. Every run builds a new derelict station out of designed rooms;
you carry a sword in the main hand and whatever you find in the other: a bow, a gun or a spell.

Everything on screen is original. The terrain, the service-deck wall with its windows and the far station are hand-made
art kits under `public/assets`; the characters, effects, props and the other walls are painted to canvases in code at
start-up; the sound is synthesised; and the rooms are designed by the level generator. No room is copied from any game.

## Run it

```bash
npm install
```

```bash
npm run dev
```

Then open the address Vite prints. `npm run build` type-checks and writes a static site to `dist/`.

## Controls

| | |
|---|---|
| A / D | move |
| Space | jump, again in the air |
| Shift | roll through danger (a dash in the air) |
| S + Space | drop through a platform, or slam from the air |
| W / S | ladders |
| Left mouse | sword, toward the cursor (three-stroke combo) |
| Right mouse | off-hand weapon, aimed at the cursor |
| E | use (pedestals, chests, gates, waystones, the way down) |
| Q | flask |
| Esc | pause (O oil-paint filter, B bloom, M mute, R restart) |

Without a mouse: J sword, K off-hand, L roll, F use.

Off-hand weapons: the **Thornbow** (hold to draw, a full draw pierces), the **Emberlock** (two loud barrels with
recoil) and the **Cinder Sigil** (a coal that bursts). One of each waits by the entrance; chests and shrines offer more.

## The run

Each depth is one style of the generator:

| Depth | Place | Style |
|---|---|---|
| I | The Transfer Decks | mixed: bays, shafts, halls, a few open decks |
| II | The Outer Gantries | open decks joined by towers, many gantry rooms |
| III | The Underworks | tight crawlways and low hatches |
| IV | The Long Conduits | long hallways with galleries |

After the fourth the run loops with harder foes. A level holds an entrance, fight rooms, a key chest and the locked gate
it opens (the sealed exit behind it heals you), ember shrines that sell boons, chests (plain, paid and cursed), a
fountain, trap rooms, an elite, a walled-up doorway to break through, waystones to travel between, and two ways down.

Behind the rooms the station shows in three ways: through window frames cut into the wall, past open bays where a
section of wall is gone, and in gantry rooms that have no wall at all, only framework. Open decks stand right out in it.

The art is painted with brushwork to begin with; the oil-paint filter (O on the pause screen, or `?paint=1`) smears the
whole frame further and is off by default because it softens the characters.

Useful addresses while working on it: `?seed=7` fixes the level, `?depth=1` starts on a later level, `?autostart=1`
skips the title, `?slow=0.25` runs at quarter speed, `?nopost=1` turns post-processing off.

## The art kits

| Folder | Kit | Used for |
|---|---|---|
| `public/assets/pt` | Pressure Transfer: a 47-shape blob tileset (128 px tiles, four finishes), surface runs, corner inserts, backdrop pieces | all terrain; the exit hatch, airlock, cooling bays and shafts |
| `public/assets/bg` | Relay Zero window kit: a seamless 12 x 7 cell wall base, two window frames and their masks | the main indoor wall; observation windows, triple ports and single portholes cut into any wall |
| `public/assets/par` | Relay Zero open-deck parallax: one far layer, and a mid and near layer for each of two scenes | the far station, at the kit's scroll factors (0.13, 0.34, 0.61) |

`src/render/kit.ts` is the index of all three. The kits are drawn for a 12 x 7 cell camera; the game shows about
27 x 15.5 cells, so the parallax layers are scaled up to fill the view.

What is still drawn in code (`src/render/station.ts`): four more wall skins, the gantry lattice, bay frames, catwalks,
ladders, lamps and props. `docs/prompt-book` has a reference image and a ready prompt for each, for replacing them
with real art in the same style.

## How the levels are made

The level generator is the roguevania level kit, kept unchanged under `tools/levelkit/scripts`:

1. `arch.js` designs each room as a building (storeys, chambers, then doors, ladder hatches, ledges and atria), in four
   families: cells, halls, towers and open-air ramparts, plus the service rooms. Every room is proven with the hero's
   jump before it is kept. `npm run rooms` bakes the library to `src/data/rooms-keep.json` (223 rooms).
2. `themes.js` strings rooms into a level in one of four styles, on the kit's standard level script, and walks the result
   from the start: every room and object must be reachable and every exit must lead back.
3. `npm run levelkit` bundles the generator into `src/level/levelkit.gen.js`, so the game builds a fresh level in the
   browser for every seed.

`src/level/Level.ts` turns a generated level into the game's world: collision, the open decks, wall skins, windows and
bays, the far station's light, lamps and props, gates, and the enemy roster placed by the kit's own placement rules.

To use rooms of your own, write them in the kit's template format (rows of `#` wall, `.` air, `=` one-way platform,
`H` ladder, `i` invisible wall, `r` roll gap, with `links`, `markers` and `rnd` blocks) and add them to
`src/data/rooms-keep.json`, or change what `tools/build-rooms.mjs` writes there.

## Where things are

| Path | What |
|---|---|
| `src/scenes/GameScene.ts` | the loop: fixed 60 Hz step, hit-stop, slow motion, camera, level changes |
| `src/game/player.ts`, `body.ts`, `poses.ts` | movement, the sword combo, the three off-hand weapons, the hero's poses |
| `src/game/enemies.ts` | the husk, archer, warden and moth |
| `src/game/fx.ts` | blood that lands and stays, sparks, slashes, gibs, shake, hit-stop |
| `src/game/pickups.ts` | chests, shrines, gates, waystones, shards, breakables |
| `src/render/kit.ts` | index of the art kits: tile shapes, runs, corners, wall base, windows, parallax |
| `src/render/chunks.ts` | paints the level into chunk textures: tiles, wall skins, windows, bays, blood |
| `src/render/station.ts` | the station art drawn in code: wall skins, gantry lattice, frames, catwalks, props |
| `src/render/paint.ts`, `rig.ts` | brushwork toolkit, effects, jointed characters |
| `src/render/lighting.ts`, `postfx.ts`, `background.ts` | baked lamp light and far-station light, bloom, paint filter, grade, parallax |
| `docs/prompt-book` | prompts and reference images for the art that is still drawn in code |
| `src/game/audio.ts` | every sound, synthesised |
| `tools/` | the level kit, the room-library builder and the bundler |

Built with Phaser 4, TypeScript and Vite.
