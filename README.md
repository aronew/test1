# Emberwake

A painterly roguelite action-platformer for the browser. Every run builds a new derelict station out of designed rooms;
you carry a sword in the main hand and whatever you find in the other: a bow, a gun or a spell.

Everything on screen is original. The station (terrain, walls, windows, catwalks, ladders, props, doors and the far
station) is hand-made art kits under `public/assets`; the characters and effects are painted to canvases in code at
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

| | Keyboard and mouse | Gamepad (Xbox names) |
|---|---|---|
| Move | A / D | left stick or D-pad |
| Jump, again in the air; a jump that lands just short of a catwalk or ledge pulls up onto it | Space | A |
| Roll through danger (a dash in the air) | Shift | B |
| Drop through a platform, or slam from the air | S + Space | down + A |
| Ladders | W / S | up / down |
| Sword, the way you face (three-stroke combo) | left mouse | X |
| Off-hand weapon, the way you face | right mouse | RT |
| The two skills | Q, E | LB, RB |
| Flask | F | LT |
| Open, take, use (pedestals, chests, gates, waystones, the way down) | R | Y |
| Map | Tab (hold) | View (hold) |
| Pause | Esc or P | Menu |

Without a mouse: J sword, K off-hand, L roll. The arrow keys work as WASD does.

On the pause screen: R a new run, 1 to 5 a new run in that district, Delete forgets all saved progress (each asks for a
second press), M sound, - and + volume, V screen shake (full, half, off), O oil-paint filter, B bloom. M works in play
too. Sound and shake are remembered by the browser (`src/game/settings.ts`), apart from the save. The game pauses itself
when its window or tab is left.

Nothing is aimed with the cursor. The sword strikes the way the hero faces, and a held direction turns the blow.
Off-hand shots leave the same way and bend toward the nearest foe ahead, up to about 45 degrees above or below level and
15 cells out, as long as it is in plain sight; they lead a moving foe and allow for the arrow's or coal's fall. A foe
straight ahead is preferred to one above or below, and with nobody in that cone the shot flies level.

You wake with the sword alone. By the first level's entrance wait the **Thornbow** (hold to draw, a full draw pierces)
and the **Hatchplate**, a shield: take one and the other goes dark. Hold the off-hand button to raise the shield. It
soaks most of a blow from the front (a fifth still gets through), and raised just as a blow lands (within 0.2 s) it turns
the blow aside: the attacker reels, stunned and open to a counter, and an arrow or spit is sent back harder than it came.
The **Emberlock** (two loud barrels with recoil) and the **Cinder Sigil** (a coal that bursts) are finds: the chest in
each level's secret room always holds one, a plain chest does one time in four, and the ember shrine sells one.

### Gear, effects and tiers

Beyond the plain piece of each kind there are better ones, each with one rule of its own:

| Piece | Kind | What it does |
|---|---|---|
| Gutting Rasp | blade | 80% damage; every cut bleeds, and bleeding stacks three deep |
| Mire Fang | blade | 90% damage; poisons, and cuts half again as deep into the poisoned |
| Slagbrand | blade | the third stroke sets foes alight and leaves the floor burning |
| Longarm | blade | a third more reach, 90% damage |
| Backbiter | blade | twice the damage in the back, 90% to the face |
| Bramblebow, Mirebow | bow | 85% damage; arrows leave a bleed, or poison |
| Twinstring | bow | two arrows at once, each at 62% |
| Slaglock | gun | 85% damage; what it hits catches fire |
| Pyre Sigil, Blight Sigil | sigil | a weaker burst that leaves a burning, or poisoned, floor |
| Thornplate | shield | a parried foe is left bleeding two deep |
| Pyre Brand, Blight Brand | slam | your slam (S + Space in the air) leaves fire, or poison, on the floor |

**Bleed** does 6 a second for 4 s and stacks to three; **poison** 4 a second for 7 s; **burn** 9 a second for 3 s. They
tick twice a second, go through a warden's guard, and a new dose tops the timer up. Burning and poisoned floor lasts
about 5 s, re-applies its effect to foes standing on it, and never hurts you.

A found piece can be plain, **+** (125% damage) or **++** (155%); the tier also strengthens its effect. Tiers come up
more often on deeper levels, and pieces from secret-room chests, cursed chests and elite foes roll one tier higher.
Where they come from: the secret-room chest still always holds a gun or sigil (now any of them); a plain chest that
holds neither holds a blade, bow, shield or slam brand about two times in three; a cursed chest always adds one; an
elite foe drops one six times in ten. Taking a piece leaves the one you held in its place, so nothing is lost by trying.
The names of what you carry are listed beside the weapon slots.

### Stats and Marks

The hero has three stats, shown under the life bar:

| Stat | Colour | Gear that follows it | Life from the first point |
|---|---|---|---|
| **Ire** | red | Wakeblade, Gutting Rasp, Slagbrand; also Mire Fang, Longarm, Bramblebow, Slaglock, Pyre Sigil, Thornplate | 22 |
| **Guile** | purple | Backbiter, every bow, gun and sigil; also Mire Fang | 14 |
| **Grit** | green | both shields, the slam and both slam brands; also Longarm, Blight Sigil | 34 |

Every point in a stat multiplies the damage of the gear that follows it by 1.13, and the points multiply each other:
five points is 1.84 times, ten is 3.39 times. A piece that follows two stats uses the higher. The same multiplier
strengthens the bleed, poison or burn the piece leaves. Each point also adds life, but 15% less each time within the
same stat (Grit: 34, 29, 25, 21...), so one stat stacked high hits hardest and three stats spread wide live longest.

Points come from **Marks**. Each level holds one Mark that offers all three stats and two **Split Marks** that offer
two; they lie in fight rooms, the full one in the deepest. Taking one stops the world and shows a card for each stat on
offer, with what a point would do to the gear in hand and how much life it gives (A/D and R, the number keys, or the
mouse; Esc leaves the Mark where it is). Loose **slivers** lie in levels, drop from every elite foe and come two at a
time from a cursed chest; four of them knit into a full Mark.

So that a hero who gathers Marks is still tested, foes have 1.3 times the life for every level down, on top of the
tier scaling that was already there. All of these numbers are in `MARKS` in `src/config.ts`; which stats a piece follows
is in the gear table.

The pieces, their numbers and the effects are one table in `src/game/gear.ts`. The rules above them live in `LOADOUT`
in `src/config.ts` (starting off-hand, the opening choice, what counts as a find, chest and elite odds, tier odds,
shrine price, parry window, block strength), so any of them can be changed or put back on its own.

## The run

Each depth is a district: a place of its own, with its own layout:

| Depth | Place | Layout | What it is |
|---|---|---|---|
| I | The Transfer Decks | mixed: bays, shafts, halls, a few open decks | inside the station: teal steel, cyan strip lamps and amber cages, the art kit as painted |
| II | The Windward Heath | towers and open ground only, tall | outside, an hour before dark: stone and turf, broken walls, trees, a low sun behind streaked cloud, torches |
| III | The Glimmer Hollows | tight cells only: small chambers, low passages, many loops | a cave: cold slate, teeth of stone overhead, slab ledges, and light only from crystals and tall mushrooms |
| IV | The Drowned Fen | long hallways only, wide and flat | a marsh at night: black mud under moss, standing water, reeds, dead trees on arched roots, log walks, rope ladders, jar lanterns, a moon in the mist |
| V | The Vermilion Ward | mixed, as the Transfer Decks | catwalks under a red sky: lanterns, steam and a sealed gate |

About two thirds of a district's floor area is rooms of its own style; the rest is the service rooms every level
needs (waystones, shops, vaults, the ways in and out). The boss's Ash Pit is the station burnt grey under its fires,
and a rest stop is in the place that comes next.

A district is one entry in `src/level/districts.ts`: the generator style, and a look. There are two kinds of look.

- **The station** is painted from the art kits. Its look can repaint the kit (`wash`, `washAmt`: 0 leaves the walls
  as the kit painted them) and sets which wall faces the rooms are built from, what is set into the back walls, the
  backdrop scenes, the lamps, the fog and the air. The Transfer Decks and the Ash Pit are station looks.
- **A place of its own** has a `wild` block. Its ground is its own 47-shape tileset (`terrain`, under
  `public/assets/places`, the source-painted release: near-black inside, the colour in bands along floors, walls and
  ceilings), laid by the same lookup as the station's. Tufts of the ground kit's growth stand along the floor's edge
  (`tufts`, and `tuftRate` for how many floor cells get one; with tufts no grass is brushed on in code), and its steel
  panels are stamped into the rock and cut to its outline (`plates`: each lies flush with the top of a floor, the
  underside of a ledge or ceiling, or a wall's face, with a `rate`; `placePlates` in `src/level/Level.ts` decides where).
  The older surface patches laid over the ground's top edge are still supported (`patches`, `patchRate`) but no place
  uses them now. The rest comes from the place's art
  kit (`kit`, under `public/assets/places/<id>/kit`): the view in four layers, the wall behind a room and the framed
  breaches through it, platforms, ladders, spikes, lights, breakables, hanging growth, the big growth (trees,
  mangroves, reeds, stalagmites, crystals, mushrooms) and old machinery left standing. Only what hangs under ledges
  is still brushed on in code. Take a place's `kit` line out and all of that is painted
  in code instead:
  `src/render/wild.ts` paints the platforms, ladders, the backs of rooms and the big growth straight onto
  the level, and `src/render/wildart.ts` paints its sky and far
  country in three layers, something in front of the playfield, and its own lamps, hanging things, breakables and
  spikes. The `wild` block is what to change: the ground tileset (take the `terrain` line out and the ground is
  painted in code instead, from `rock`, `warm` and `ground`), the colours of what grows, how much of the place is open to the sky (`open`) and how many
  breaches are broken through the rest, what platforms and ladders are made of, what hangs under ledges, how much
  floor lies under water (`wet`, code-painted ground only), and which big growth stands where (`flora`, per 100 cells of floor).
  The station's own fixtures (doors, chests, the waystone, the fountain) stand in these places too, weathered to the
  place's colour (`relic`).

The kits were made from the briefs in `docs/prompt-book/places.md`, which also says where each piece plugs in. The
kits' foreground cable runs are not used (no hanging wires), and the station's own doors, chests and waystone still
serve in all three places.

Blood, the hero, the foes and the things you pick up keep their own colours everywhere. How pure each layout style
is, and how many fight rooms it gets, is `THEMES` in `tools/levelkit/scripts/themes.js` (`npm run levelkit` after
changing it).

After the fifth the run loops with harder foes, and after every third level a boss bars the way. A level holds an entrance, fight rooms, a key chest and the locked gate
it opens (the sealed exit behind it heals you), ember shrines that sell boons, chests (plain and cursed), a paid door
with a strongbox behind it, a fountain, trap rooms with spike pits cut into the floor, an elite, a walled-up doorway to break through, waystones to
travel between, and two ways down.

Foes that stand on the decks (husks, archers and wardens) only know of the hero on their own level: they don't
notice, strike at or keep after a hero on a ladder, pulling up onto a ledge, or standing on another deck, so climbing
up through a deck past one is safe until you step off onto it (`onLevel` and `LEVEL_STEP` in `src/game/enemies.ts`;
a step or a crate's height still counts as the same level). Moths fly and go by sight alone, and the boss's arena is one
floor.

### The boss at the fourth door

After every third level a boss bars the way. A run goes level, rest stop, level, rest stop, level, rest stop, **boss**,
rest stop, and then on down; the three districts before it are one stretch, and the Drowned Fen opens the next. The
rest stop before the boss is an ordinary one (fountain, smith, a knack), so the fight starts whole.

The boss is **the Clinker**, in **the Ash Pit**: one wide, flat room with a few catwalks. It lies banked until the hero
is well inside, then the doors shut, and they open again when it falls. Its life is the bar across the top of the
screen. It has four blows, each announced before it lands:

| Blow | What it is | The answer |
|---|---|---|
| Rake | an overhead sweep that reaches a long way in front of it | roll through it or step back; a shield's parry turns it and leaves the thing reeling for a second |
| Pound | both fists on the floor: a blast close by, and a wave of fire along the deck each way | jump the wave, or be up on a catwalk |
| Charge | head down, wall to wall | roll through it or get up on a catwalk; it stuns itself on the far wall, and takes half again as much while it reels |
| Cinders | lobbed at where the hero stands; the floor glows where each will come down | step off the marks; each leaves the floor burning for a few seconds |

It never throws the same blow twice running, and it picks by how far off the hero is. At half its life it roars and
burns hotter: every blow comes about a fifth sooner, the pound sends a second wave, four cinders fly instead of two,
and the stagger on the wall is shorter.

It leaves a full Mark, a `++` piece, 110 to 150 embers and six kindling. The rest stop after it asks two things of the
fight. The **swift door** wants the boss down inside 1:40, timed from the moment it rises to the moment it falls. And
in place of the unscathed door stands **the untouched door**, which opens only if nothing wounded you in the arena (a
blow soaked or turned by the shield does not count; standing in the fire does). Its vault holds a full Mark, a `++`
piece, two slivers, embers and twice a vault's kindling.

Everything about it is `BOSS` in `src/config.ts`: how often it comes (`every`), its life (5,400 the first time, and 1.3 times
that for each level further down the next one stands), where it turns (`phaseAt`), the damage of each blow, the time allowed and
what it drops. `enabled: false` there takes the boss out and the run goes level, rest stop, level as before. The fight
is `src/game/boss.ts`; the three arena layouts are `src/data/rooms-arena.json`, strung together by the `arena` script
in `tools/levelkit/scripts/recipes.js`.

### Rest stops, doors and knacks

Between every two levels the way down passes through a rest stop, **the Still Lock**: a short level with no foes,
dressed like the district that comes next. It holds:

- a **fountain** (full life, full flask);
- **the Temperer**, a smith who lifts the blade or the off-hand piece one tier for embers: 60 to `+` and 120 to `++`
  after the first level, 25 and 40 more for each level down. A plain shield has nothing to temper;
- **the Old Hand**, who lays out three **knacks** and teaches one, free, at each stop. A knack is a small standing rule
  that stays for the run; the pause screen lists the ones learned. The hero holds four at most: with four learned, a
  new one takes the place of one you pick;
- **the Stoker**, by the way in, who keeps what lasts between runs (see *What lasts* below);
- **the swift door**, which opens only if the level before was finished inside its time, six seconds for each of its
  rooms (a little over three minutes for a usual level). Its vault holds a full Mark and embers;
- **the unscathed door**, which opens only if the level before saw a run of kills with no wound between them: 10 on the
  first level, two more for each level down. A blow soaked or turned by the shield does not break the run; any wound,
  spikes included, does. Its vault holds a `++` piece, two slivers and embers.

The clock and the run of kills show under the place name while a level is played, and the rest stop shows how the level
went. The eight knacks the Old Hand always knows:

| Knack | What it does |
|---|---|
| Harvest | a kill with the blade gives back 4% of your life |
| Quick Hands | bow, gun and sigil are ready again 30% sooner |
| Thick Hide | every wound is 15% lighter |
| Long Fuse | bleeding, poison and burning last half again as long |
| First Blood | a blow on a foe that is still unhurt does 50% more |
| Deep Draught | one more flask, and each draught heals 30% more |
| Magpie | foes drop 35% more embers |
| Cornered | under a third of your life, your blows do 30% more |
| Open Wounds | the blade does 25% more to a foe that is bleeding, poisoned or burning |
| Long Shot | arrows, shots and sigils do 30% more from beyond eight paces |
| Hard Landing | the slam does 40% more |

Five more have to be bought from the Stoker before the Old Hand will teach them:

| Knack | What it does |
|---|---|
| Wildfire | a foe that dies burning leaves the floor burning |
| Riposte | after a parry or a roll through a blow, the next blade hit within three seconds does double |
| Grudge | after a wound you have three times as long to win the life back by striking |
| Second Wind | once a level, a blow that would kill leaves you standing on a sliver of life |
| Tailwind | after a kill you run a quarter faster for four seconds |

In each level one side passage is shut by a **paid door** (60 embers on the first level, 25 more per level down); the
strongbox behind it always holds a gun or a sigil, at `+` or better.

The door prices, the time allowed, the run asked for, the smith's prices and the vaults' embers are in `REST` in
`src/config.ts` (`enabled: false` there sends the hero straight from level to level, as before). The knacks and their
numbers are one table in `src/game/perks.ts`; the most that can be held is `REST.knackCap`. The rest stop's layout and the paid door's place in a level are level
scripts: `rest` in `tools/levelkit/scripts/recipes.js`, and `paid` in `themes.js`.

### What lasts

Foes sometimes drop **kindling**, a pale blue flame (about one in seven; an elite always drops three, and cursed chests
and the two vaults hold two). Carried kindling is lost if you fall. Handed to the Stoker at a rest stop it goes into
the fire and stays there, and the fire buys things that hold for every run after:

| What | Kindling | What it gives |
|---|---|---|
| A Deeper Flask, then II | 6, 12 | every run starts with one more flask (two with both) |
| Ember Purse, then II and III | 5, 9, 14 | up to 60, 120, 200 embers stay with you when you fall, and start the next run |
| A Longer Lesson | 10 | the Old Hand lays out four knacks instead of three |
| ten pieces of gear | 5 each | the piece can turn up in chests from then on: Slagbrand, Longarm, Backbiter, Mirebow, Twinstring, Slaglock, Pyre Sigil, Blight Sigil, Thornplate, Blight Brand |
| five knacks | 6 each | the Old Hand can teach it: Wildfire, Riposte, Grudge, Second Wind, Tailwind |

All of it comes to 136 kindling. Until a piece is bought it does not drop, so a first run finds a narrower set of gear
than before this step.

The kindling in the fire, what has been bought, the purse and the deepest level reached are saved. In the artifact they
are kept in the artifact's own store, private to each person who plays; anywhere else they are kept in the browser on
that device. The title and death screens say which. On the pause screen, Delete pressed twice forgets all of it.

The drop odds, the prices and the lists of what is locked are `META` in `src/config.ts`. Emptying `lockedGear` and
`lockedKnacks` there puts every piece and knack back in play from the start; `enabled: false` takes kindling, the
Stoker and the saved boons out altogether. The save itself is `src/game/save.ts`, and the list of what the Stoker sells
is `src/game/unlocks.ts`.

There is no door for a level finished without a wound yet: that one waits for bosses.

Behind the rooms the station shows in three ways: through window frames cut into the wall, past open bays where a
section of wall is gone, and in gantry rooms that have no wall at all, only framework. Open decks stand right out in it.

The art is painted with brushwork to begin with; the oil-paint filter (O on the pause screen, or `?paint=1`) smears the
whole frame further and is off by default because it softens the characters.

Useful addresses while working on it: `?seed=7` fixes the level, `?depth=1` starts on a later level, `?rest=1` starts
at the rest stop after that level, `?depth=2&boss=1` at the first boss and `?depth=2&rest=2` at the rest stop past it, `?autostart=1` skips the title, `?slow=0.25` runs at quarter speed, `?nopost=1` turns post-processing off.

## The art kits

| Folder | Kit | Used for |
|---|---|---|
| `public/assets/pt` | Pressure Transfer: a 47-shape blob tileset (128 px tiles, four finishes), surface runs, corner inserts, backdrop pieces | all terrain; the exit hatch, airlock, cooling bays and shafts |
| `public/assets/places` | Three Biomes, source-painted: a 47-shape blob tileset in four finishes for each of the heath, the hollows and the fen (`terrain.png`), three growth tufts (`patches/`) and four steel panels (`plates/`) for each | the ground of districts II to IV; the tufts stand on its floors, the panels are set into it |
| `public/assets/places/<id>/kit` | Futuristic industrial kit for each of the three places (with, since, its own door and two windows): four parallax layers, a seamless room wall, breach frames in three sizes with masks, platform and ladder pieces (the platforms since replaced by the armored service set, graded to each place), spikes, four lights and a cord, breakables with burst frames, three hanging strips, nine growth sprites, a machine, a pipe stump and a broken railing | everything in districts II to IV except the ground |
| `public/assets/bg` | Relay Zero window kit: a seamless 12 x 7 cell wall base, two window frames and their masks | the main indoor wall; observation windows, triple ports and single portholes cut into any wall |
| `public/assets/par` | Relay Zero open-deck parallax: one far layer, and a mid and near layer for each of two scenes | the far station, at the kit's scroll factors (0.13, 0.34, 0.61) |
| `public/assets/dist` | Relay Zero districts and openings: four more wall bases, the gantry lattice, open-bay frames in three sizes with masks, a 9-slice recess frame | one wall per room; gantry rooms; open bays; machinery recesses |
| `public/assets/exp` | Relay Zero transfer deck expansion, painted edition, with the layered catwalk: catwalk and ladder pieces, lamps, wall fittings, breakables with burst frames, locker, plinth, basin, relay pylon, pressure gate, breakable bulkhead, spikes, the open hatch, three more parallax scenes, an amber far layer and a foreground layer | everything the hero walks on, breaks or uses; five far-station scenes in all; the amber far layer behind the Ash Pit; silhouettes in front of the hero on open decks |
| `public/assets/props/waystone` | Waystone pads: one for the station, one for the Vermilion Ward, one for the wilds (heath, hollows, fen), each asleep and lit; 512 x 256, 128 px a cell, floor line at 232 | the waystones (`src/game/waypad.ts`) |

`src/render/kit.ts` is the index of all five. The kits are drawn for a 12 x 7 cell camera; the game shows about
27 x 15.5 cells, so the parallax layers are scaled up to fill the view.

The game's copies differ from the kits as delivered in a few places (a repaired wall edge, a completed tank, supports
added under background structures that stood in mid-air, a colour grade on the framework). Each folder's
`GAME-NOTES.txt` lists them. The heath's three growth tufts came with the sky painted in behind the grass; the
game's copies have that sky cut away (the grass and its orange glints are kept).
The platforms in `public/assets/places/<id>/kit/traversal` are the armored service platforms (left, right, and three
middles: plain, reinforced and collar, mixed by `middles` in each kit's settings). They were colour-graded toward each
place's ground with `tools/art/grade_platforms.py`: the body turned to the ground's hue and saturation, the lights to
its glow (the fen's from pale green to its yellow-olive; the heath's orange and the hollows' cyan already matched).
Lightness and the shapes are untouched, and the tool can be run again on a new delivery.
Each place's kit also has its own door and windows (`doors/`, `windows/`, from the doors-and-windows delivery). The
way out of a level, and the door the hero came in by, are the place's door, 2 x 3 cells: the exit's two leaves slide
apart behind its open frame, cut to the doorway's mask, as the hero comes up to it (drawn in `DOOR_FRAMES` steps in
`src/render/wildart.ts`) and close again when they walk off. Behind the leaves is the way on: a hazy glow in the
place's far-light colour, cut to the doorway, that fades in as they open, lights the floor and the hero, and lets haze
drift out (`air.door` in a place's look sets how bright it is: 1 as painted, 0.55 in the fen, whose air is already pale).
No window or breach is put in the wall behind the start door or the exit. The kits' observation (4 x 2) and inspection (2 x 2)
windows are among the openings in the wall behind a room: the wall is cut to the window's mask, the glass laid in and
the frame over it, so the place's view shows through (`windows` and `windowShare`, the share of openings that are
windows, in each kit's settings). The gates between rooms are still the station's, weathered: they are a cell wide in
the wall and the door is two.

Each place has its own air (`air` in its look, `src/level/districts.ts`; drawn by `src/render/air.ts`), and any part can
be left out: mist lying on the floors with headroom over them (thick in the fen, thin in the hollows, none on the heath),
lit by the lamps it drifts past; shafts of light, in the place's own colour, falling from its windows and from the sky
over its open rooms as far as the floor, with dust turning in them; fireflies in the fen that light what they pass;
drops let go from the same few places on a ceiling, splashing where they land; seeds and torn leaves on the heath's
wind; and spray where the hero runs or lands in standing water. The station keeps its old shafts through the viewports.
A hidden panel tunes all of it while playing: press ` (the key left of 1). Its sliders scale each effect of the place
the hero is in (light shafts, their dust, floor mist and its height, fireflies and their light, drips, seeds, splashes,
the specks in the air, the drifting fog and the ambient light) on top of that place's own settings, take effect at once
and are kept in the browser; "Copy values" gives them back as text to be written into the settings (`src/ui/tune.ts`). A
slider for something the place has none of (mist on the heath, say) is greyed out. The heath's settings already carry
one round of tuning from the panel: more dust in its shafts, more seeds and specks on the wind, and thicker drifting fog.

Each place's kit also has its own gates and breakable walls (`gate/`, `breakable/`, one cell wide and 3, 4 or 5 cells
tall, from the side-gates delivery; `walls` and `sideDoorShare` in its settings). The locked and paid gates are its gate:
two blades meeting across the doorway, with a light where they meet in the colour of what opens it, that slide up into
the ceiling and down into the floor when it opens, cut off where they go into the stone. Half of the plain doorways
between rooms get one too, opening as the hero (or an awake mob) comes near and shutting once nobody is in the doorway;
those never block the way. The walled-up way is its breakable wall: the first blow cracks it, the next brings it down,
leaving the stubs at top and bottom and throwing the kit's loose pieces, which bounce, settle and fade. The Transfer
Decks have their own set too (`public/assets/places/decks/kit`, from the Transfer Decks side-gates delivery), in
the station's teal steel: the station look's `gates` setting points at it, and the Transfer Decks use it the same way in
place of the old pressure gate and cracked bulkhead (take `gates` out of its look to put those back). The Ash Pit keeps
the old ones. `docs/prompt-book` holds the briefs the last two kits were made from, how each page
turned out, and prompts for a second pass.

Still drawn in code: the hero, the enemies, the two figures at the rest stop, the weapon icons and every effect.

## How the levels are made

The level generator is the roguevania level kit under `tools/levelkit/scripts`, with this game's own level scripts added
(`themes.js`, and the paid door, the `rest` script and the boss's `arena` script in `recipes.js`):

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
| `src/game/player.ts`, `body.ts`, `poses.ts` | movement, the sword combo, the off-hand weapons, the hero's poses |
| `src/game/stats.ts` | the three stats: names, colours, damage per point, life per point |
| `src/game/perks.ts` | the knacks taught at rest stops, and their numbers |
| `src/game/save.ts`, `unlocks.ts` | what is kept between runs, and what the Stoker sells |
| `src/game/gear.ts`, `hazards.ts` | the table of blades, bows, guns, sigils, shields and slam brands; lasting effects; burning and poisoned floor |
| `src/game/enemies.ts` | the husk, archer, warden and moth |
| `src/game/boss.ts` | the Clinker: its blows, its second phase, its fall |
| `src/game/fx.ts` | blood that lands and stays, sparks, slashes, gibs, shake, hit-stop |
| `src/game/pickups.ts` | chests, shrines, gates, waystones, shards, breakables |
| `src/level/districts.ts` | the districts: each one's layout style and its look (the station's colours, walls, lamps and backdrop; or a place of its own) |
| `src/render/wild.ts`, `wildart.ts` | the places that are not the station: the ground from each place's tileset, and in code the growth, platforms, big plants; skies and far country, lamps and fittings |
| `src/render/kit.ts` | index of the art kits: tile shapes, walls, windows and bays, catwalks, props, doorways, parallax |
| `src/render/chunks.ts` | paints the level into chunk textures: tiles, wall skins, windows, bays, catwalks, ladders, blood |
| `src/render/paint.ts`, `rig.ts` | brushwork toolkit, effects, jointed characters |
| `src/render/lighting.ts`, `postfx.ts`, `background.ts` | baked lamp light and far-station light, bloom, paint filter, grade, parallax |
| `docs/prompt-book` | the briefs for the station art, how each came back, and second-pass prompts; `places.md`: briefs for the heath, the hollows and the fen |
| `src/game/settings.ts` | sound and screen shake, as this browser last had them |
| `src/game/audio.ts` | every sound, synthesised |
| `tools/` | the level kit, the room-library builder and the bundler |

Built with Phaser 4, TypeScript and Vite.
