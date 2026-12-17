# Emberwake

A painterly roguelite action-platformer for the browser. Every run builds a new keep out of designed rooms; you carry a
sword in the main hand and whatever you find in the other: a bow, a gun or a spell.

Everything on screen is original and made in code: the art is painted to canvases at start-up, the sound is synthesised,
and the rooms are designed by the level generator. Nothing is loaded from disk and no room is copied from any game.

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
| I | The Hollow Keep | mixed: cells, towers, halls, open ramparts |
| II | The Underwarren | tight cells and low doors |
| III | The Long Galleries | long hallways with galleries |
| IV | The Wakeful Ramparts | open walls joined by towers |

After the fourth the run loops with harder foes. A level holds an entrance, fight rooms, a key chest and the locked gate
it opens (the sealed exit behind it heals you), ember shrines that sell boons, chests (plain, paid and cursed), a
fountain, trap rooms, an elite, a walled-up doorway to break through, waystones to travel between, and two ways down.

The art is painted with brushwork to begin with; the oil-paint filter (O on the pause screen, or `?paint=1`) smears the
whole frame further and is off by default because it softens the characters.

Useful addresses while working on it: `?seed=7` fixes the level, `?autostart=1` skips the title, `?slow=0.25` runs at
quarter speed, `?nopost=1` turns post-processing off.

## How the levels are made

The level generator is the roguevania level kit, kept unchanged under `tools/levelkit/scripts`:

1. `arch.js` designs each room as a building (storeys, chambers, then doors, ladder hatches, ledges and atria), in four
   families: cells, halls, towers and open-air ramparts, plus the service rooms. Every room is proven with the hero's
   jump before it is kept. `npm run rooms` bakes the library to `src/data/rooms-keep.json` (223 rooms).
2. `themes.js` strings rooms into a level in one of four styles, on the kit's standard level script, and walks the result
   from the start: every room and object must be reachable and every exit must lead back.
3. `npm run levelkit` bundles the generator into `src/level/levelkit.gen.js`, so the game builds a fresh level in the
   browser for every seed.

`src/level/Level.ts` turns a generated level into the game's world: collision, open sky above the keep, moonlight,
torches and props, gates, and the enemy roster placed by the kit's own placement rules.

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
| `src/render/paint.ts`, `rig.ts`, `chunks.ts` | the painted art: brushwork toolkit, jointed characters, level masonry |
| `src/render/lighting.ts`, `postfx.ts`, `background.ts` | baked torchlight and moonlight, bloom, paint filter, grade, parallax |
| `src/game/audio.ts` | every sound, synthesised |
| `tools/` | the level kit, the room-library builder and the bundler |

Built with Phaser 4, TypeScript and Vite.
