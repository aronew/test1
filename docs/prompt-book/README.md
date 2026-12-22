# Emberwake prompt book

Briefs for the station art, in the style of the first three kits (the Pressure Transfer tileset, the Relay Zero
window kit and the open-deck parallax kit).

Each page has a reference image (rendered from the drawing code the game used to have), a spec, and a prompt to paste.
The specs follow the conventions of the existing kits, so a finished kit drops into the loader without rework.

**All ten pages have been delivered and are in the game**, pages 4 to 9 in their second, painted edition. The pages
stay here as the record of what was asked.
[What came back](#what-came-back) lists how each page turned out, and [Second pass](#second-pass) has the prompts
for the pieces worth redoing.

The hero has a prompt book of its own, [`hero-motion-book.html`](hero-motion-book.html): 33 copy-ready SOL prompts
for the Cat, the sturdy black cat in a wine-red robe the hero is to be redrawn as, from his model sheet through every
move, strike, weapon and effect. Open it in a browser. Its brief is [`hero.md`](hero.md); its cards are in `tools/book/hero_book_data.py`.

The enemies have one too, [`foe-motion-book.html`](foe-motion-book.html): 32 SOL prompts for the Husk, the Archer, the Moth
and the Warden (with the hammer), from the designs in `foe-attach/`, recoloured and resized to stand apart, each move timed
to the game's fight. Its cards are in `tools/book/foe_book_data.py`; build it with `python3 tools/book/build_foe_book.py`.
Its sheets have come back (all but HK9, the hop) and are in the game: `tools/art/cut_foe_sheets.py` cuts them into
`public/assets/foes/`, and G in the game swaps between them and the old puppets.

The rest stop's three keepers have a book too, [`npc-design-book.html`](npc-design-book.html): the Temperer, the Old Hand
and the Stoker stay station people, redrawn in the Cat's style, and this first book asks SOL for four designs of each
to pick from. Its images are in `npc-attach/`; its cards are in `tools/book/npc_book_data.py`; build it with
`python3 tools/book/build_npc_book.py`. The model sheets and motion follow, written from the picks. Picked: the Temperer (TP0, cell 3), the Stoker (SK0, cell 4) and the Old Hand (a design of the creative lead's own, `npc-attach/O-oldhand-pick.webp`), cut into the game by `tools/art/cut_npc_pick.py`.

Their second book is [`keeper-motion-book.html`](keeper-motion-book.html): a model sheet each, the workshop's props with the
Temperer's anvil, and five moves each (idle, work, greeting, talking, and the moment the hero takes the offer), 19 cards
in all. Its cards are in `tools/book/keeper_book_data.py`; build it with `python3 tools/book/build_keeper_book.py`.

The fifth district, the Vermilion Ward, has a kit book, [`ward-kit-book.html`](ward-kit-book.html), written from the creative
lead's concept (`ref/area-red-shrine-concept.jpg`): the red city in four view layers, the back of a room, the shrine gate
as the way out, lanterns and neon, set dressing, catwalks, ladder, spikes and breakables, 10 cards in all. Its cards are
in `tools/book/ward_book_data.py`; build it with `python3 tools/book/build_ward_book.py`. Until they come back the ward
is painted with the station's kit, washed red (`WARD` in `src/level/districts.ts`); `?depth=4` starts there.

## How to use a page

1. Attach two style anchors: the tileset preview and one preview from the window or parallax kit.
2. Attach the page's reference image. It shows layout and content, not finish: the real art should be richer.
3. Paste the **style lock**, then the page's prompt.
4. Send the result back as a zip like the earlier kits (PNGs, a short README, a JSON with sizes and anchors).

## Style lock (paste before every prompt)

```text
2D side-view game art for a derelict industrial station. Orthographic, no perspective, lit softly from above.
Hand-inked look: confident dark ink outlines (#070d10), flat fills with one gentle top-to-bottom shade,
fine painted grain, no airbrush glow. Materials: oxidised sea-green and deep teal steel plate, olive trim
(#8d927c) with cream top edges (#ede8c4), dark gunmetal structure (#1a282a). Bolts at plate corners, 45-degree
mitered corners on frames and plates. Rust (#8a4f2e) starts at bolts and seams and runs downward.
Light sources are small: cyan service strips (#8ff5dc) and a few amber lamps (#ffb65a).
No text, no numbers, no logos, no people. Scale: 128 pixels is one grid cell; a person is 1.6 cells tall.
Match the attached tileset and background kit exactly in line weight, palette and wear.
```

Palette, sampled from the kits:

| Use | Colours |
|---|---|
| Ink, solid fill | `#070d10` `#0d1018` |
| Deep shadow teal | `#0b1617` `#0e1b1b` `#102121` `#142726` |
| Shaft teal | `#162d2a` `#1c3732` `#1e3d36` `#23423c` |
| Oxidised green | `#3e5040` `#3e5d47` `#48664e` `#546e56` |
| Trim, highlight | `#636b5f` `#8d927c` `#ede8c4` |
| Rust, hazard ochre | `#8a4f2e` `#b08a3c` |
| Lights | `#8ff5dc` `#ffb65a` |

Two rules that matter in play:

- **Background walls stay quiet.** Values between `#0b1617` and `#3e5d47`, low contrast, no cream edges. The cream trim belongs to the terrain the hero stands on.
- **Anything see-through needs real alpha**, as in the parallax kit.

---

## 1. Wall bases (seamless back walls)

Four more districts in the family of `service-deck-base.png`. Each is **1536 x 896, opaque, seamless on both axes**, on the same 12 x 7 cell lattice, so the window frames fit them too. A wall only ever tiles with itself: one room, one wall.

### 1a. Hull plating

![hull plating](ref/wall-hull.jpg)

```text
Seamless wall tile, 1536 x 896, wraps on X and Y. Plain station hull seen from inside: large dark teal plates
in two rows per bay, between heavy vertical ribs and horizontal girders (bay about 8 x 5 cells). A pair of pipes
runs the full width under each girder with clamps. Sparse fittings, one per bay at most: a louvred vent,
a small junction box with one cyan or amber indicator, a narrow hazard-striped plate, a short cyan strip light.
A few slack cables under the girders. Light rust at bolts. Quiet and dark; the plainest wall in the set.
```

### 1b. Oxidised green panelling

![green panelling](ref/wall-green.jpg)

```text
Seamless wall tile, 1536 x 896, wraps on X and Y. Old painted panelling in oxidised sea-green: riveted plates of
mixed widths in rows two and three cells tall, some with a cut corner, some with a smaller patch plate welded on.
Heavy rust streaks running down from bolts and seams. Thin conduit: two vertical risers, one main along the wall
that drops into three small junction boxes, one with an amber light. Warmer and more worn than the hull plating,
still darker than the foreground.
```

### 1c. Braced shaft

![braced shaft](ref/wall-brace.jpg)

```text
Seamless wall tile, 1536 x 896, wraps on X and Y. Inside of a lift shaft: teal plates in bays 4 cells wide and
5 tall between thick ribs and girders. Most bays carry a diagonal brace, some an X brace, and every fourth bay has
a louvred vent with a short cyan strip under it instead. Cable swags hang under each girder. Bolts along every
member. Strong regular rhythm, reads as structure.
```

### 1d. Tank hall (deep machinery)

![tank hall](ref/wall-deep.jpg)

```text
Seamless wall tile, 1536 x 896, wraps on X and Y. Looking into a dark machine hall, two storeys: on each, a row of
large horizontal pressure tanks on cradle legs, ribbed bands, a soft cyan-grey highlight along the top of each
tank, two tiny cyan indicator bars per tank. In front of each row a catwalk edge with a thin two-rail handrail.
Far vertical framing barely visible. Very dark, almost silhouette: the darkest wall in the set. Used behind
elite rooms and inside framed recesses.
```

---

## 2. Gantry lattice (see-through wall)

The wall of a gantry room: only framework, with the parallax showing through. In game it tiles behind the whole room.

![gantry lattice over the far layer](ref/gantry-lattice-preview.jpg)

Reference with alpha: [`ref/gantry-lattice.png`](ref/gantry-lattice.png)

```text
Seamless structural lattice with transparent background, 2048 x 1280 RGBA, wraps on X and Y. Dark gunmetal ribs
every 4 cells and girders every 5 cells, bolted gusset plates where they cross. Bays vary: single diagonal brace,
X brace with a centre plate, empty, a low parapet plate with a hazard stripe, and about one bay in eight still
fully plated in teal with a vent and a cyan strip. A handrail with an ochre top rail stands on some girders.
One pipe runs under each girder; cables sag between ribs. Everything between the members is fully transparent.
Lit edge on top of each member so it reads against a bright teal background.
```

---

## 3. Bay frames

Openings set into a wall. Same delivery as the window kit: a frame PNG with alpha, plus a mask (white where the wall is cut).

![recess frame and open bay](ref/bay-frames.jpg)

### 3a. Open bay (a wall section that is gone)

```text
Frame for a large opening in a wall, transparent inside and outside, three sizes: 768 x 512, 1024 x 640,
1408 x 768 (6 x 4, 8 x 5 and 11 x 6 cells). Heavy mitered girder frame. Under the lintel a shallow truss:
one chord and a zig-zag of braces. Vertical posts every three cells with a bolted plate where they meet the chord.
Along the sill a safety rail one cell high: ochre top rail, steel mid rail, a post per cell, and a thin
hazard-striped kick plate. Two slack cables hang from the chord. Deliver each size as frame PNG plus an
opening mask.
```

### 3b. Recess frame

```text
Mitered frame for a machinery recess, transparent inside and outside, as a 9-slice: 48 px corners, tileable
edges, bolts every 80 px, olive trim line on the inner edge. Sits around the tank hall wall or the tileset's
cooling-bay piece. Sizes in use run from 4 x 3 to 7 x 4 cells.
```

---

## 4. Catwalk and ladder

The one-way platforms and the ladders. Reference is at twice game size.

![catwalk and ladder](ref/catwalk-ladder.png)

```text
Catwalk pieces, transparent background, each 128 wide: left end, tileable middle, right end. The deck is 30 px
thick with its top surface on the top edge of the canvas: cream top edge, olive lip, dark slotted face, ink
underside, a soft shadow below. Plus one diagonal wall strut (64 x 64, left and right) for where a catwalk meets
a wall. Must read as walkable next to the tileset's floors, but lighter and thinner.

Ladder segment, 128 x 128, transparent, tiles vertically: two steel rails with a cream edge on the left side
of each, three rungs per cell, ink outline. Rails sit about 25 px in from each side.
```

---

## 5. Lamps and hanging things

![lamps](ref/lamps.png)

```text
Sprite set, transparent background, one PNG each:
- service strip: wall-mounted housing with a cyan light bar, 128 x 64.
- caged lamp: amber bulkhead lamp in a wire cage on a small bracket, 96 x 112.
- cable segment: one cell of hanging cable with a clamp, 48 x 128, tiles vertically.
- work lamp: amber cone lamp that hangs on the end of the cable, 96 x 112.
- chem lights: two cyan glow sticks dropped on the floor, 128 x 96, base on the bottom edge.
Paint the lit parts flat and bright with no glow halo: the game adds the glow.
```

## 6. Wall fittings

Tall pieces hung on long stretches of back wall.

![wall fittings](ref/fittings.png)

```text
Three wall fittings, transparent background, 160 x 400 each: a vent stack (a backing plate with four louvred
vents), a valve riser (a thick vertical pipe with clamps, a thinner branch joining it, and a rust-red hand wheel),
and a hazard placard (cut-corner plate with an ochre hazard panel, five worn blank label bars and one cyan
indicator). Background pieces: keep them as dark as the wall bases.
```

## 7. Breakables and litter

![breakables](ref/breakables.png)

```text
Floor props, transparent background, base on the bottom edge of the canvas:
- supply crate, green with a hazard-striped label plate and a cream top edge, 144 x 128.
- coolant drum, teal with one ochre hazard band and two ribs, 112 x 144.
- gas bottle, ochre with a dark band and a valve cap, 96 x 128.
- scrap: four bent rusted plates and a length of pipe, 160 x 72.
- debris: small broken chunks and loose bolts, 160 x 64.
Give the crate, drum and bottle a second "burst" frame each for when they are smashed.
```

## 8. Things the hero uses

![interactables](ref/interactables.png)

```text
Interactive props, transparent background, base on the bottom edge:
- supply locker, closed and open (same canvas, 224 x 184): green case, ochre latches, hazard stripe, an amber
  lock light when closed; open, the lid is thrown back and warm light shows inside.
- plinth for wares, 160 x 96: low machine block with a cream-edged top slab and a cyan strip.
- medical basin, 320 x 224: a shallow tank on a short column, fed by a pipe from each side, mint-green
  indicator. Leave the liquid surface out: the game draws it.
- relay pylon, 208 x 352: a tapered column with a dark vertical slot, two side fins, an aerial, and a
  hazard-striped foot. Deliver the slot's light as a separate white overlay the same size.
```

## 9. Doorways, hazard and hatch

No reference image: described from the kits.

```text
- pressure gate: a barred security shutter that fills a doorway 1 cell wide and 3 to 5 cells tall, with an
  amber lock housing near the bottom. 128 wide, tiles vertically, plus top and bottom caps.
- breakable bulkhead: the tileset's green pressure wall with a hairline crack, same sizes as the gate.
- floor hazard: a row of four shear spikes rising from a slotted plate, 128 x 80, base on the bottom edge.
- exit hatch states: the tileset's upper pressure hatch, shut and open (lit cyan inside), same canvas.
```

---

## 10. More open-deck scenes

The parallax kit has two scenes on one far layer. These extend it in the same format: **2048 x 1024, `mid.png` and
`near.png` with alpha, wraps on X**, scroll 0.34 and 0.61, sharing `far-transfer-well.png`.

![open deck in game](ref/shot-open-deck.jpg)

```text
New scene "pipe mains": mid layer is three fat horizontal pipes at different heights on bracket hangers, with
flanges, a valve station and one vertical riser; near layer is a single huge pipe elbow crossing a corner and
one support column.

New scene "tank farm": mid layer is a row of tall vertical tanks on a deck with ladders, cage walkways and
indicator lights; near layer is a tank's curved flank and a stair tower in silhouette.

New scene "cable line": mid layer is a slack heavy cable run between two pylons with one hanging cargo cradle;
near layer is a pylon's lattice foot and a run of drooping cables across the top.

In every layer, nothing floats: each structure stands on supports that run off the bottom edge of the canvas, or
hangs from members that run off the top edge. Nothing is cut off by a straight line inside the canvas.

Also a second far layer, same size, opaque: the same megastructure under amber emergency light, for a later
district.
```

A foreground layer would add depth in front of the hero (the game has a slot for it):

```text
Foreground layer, 2048 x 1024 RGBA, wraps on X, almost black silhouettes with a faint teal rim: hanging cables
and a chain from the top edge, a broken railing and a pipe stub from the bottom edge. Keep the middle 70 percent
of the height empty so it never hides the action.
```

---

## What came back

Checked against each page's spec (sizes, alpha, wraps, anchors, masks, stacking) and against the first three kits
(colour, line, finish). Everything was to spec; the notes are about finish.

| Page | In the game as | How it turned out |
|---|---|---|
| 1 Wall bases | `public/assets/dist/*.png` | Right content, right lattice, a good match for the service-deck wall. The outer 35 px of each wall had been cross-faded into the service-deck wall, which showed as a faint grid when tiled. Repaired in the game's copies. |
| 2 Gantry lattice | `dist/open-lattice.png` | Spacing and alpha right. Paler, bluer and flatter than the window frames; the game darkens it at load. |
| 3 Bay frames | `dist/opening-*.png`, `dist/recess/` | Sizes, masks and 9-slice right. Same colour drift as the lattice, same fix. |
| 4 Catwalk, ladder | `exp/traversal/` | The catwalk is on its fourth version: flat vector art, then the painted edition, then a thicker powered deck, and now the layered catwalk (128 x 80, panels with a cyan line, a body up to 68 px deep). It came in blue steel; the game's copies are recoloured to the station's green. It tiles without a seam. The ladder is the painted edition. The wall struts are not used: a catwalk meets a wall flush. |
| 5 Lamps | `exp/lighting/` | Painted edition in use. The cable hank is left out in both editions: hanging wire bundles did not read well, and cables now hang only where they carry a work lamp. |
| 6 Wall fittings | `exp/wall-fittings/` | Painted edition in use: worn and bolted like the walls. The placard's cream label bars are the brightest thing on a back wall. |
| 7 Breakables | `exp/floor-props/` | Painted edition in use; burst frames work. |
| 8 Things the hero uses | `exp/interactives/` | Painted edition in use. The pylon's light overlay follows the new slot exactly; the basin's hollow changed shape, so the game's fill was redrawn to fit. |
| 9 Doorways, hazard, hatch | `exp/doorway-tiles/` | Painted edition in use; the tiles still stack to any height without a seam. The spikes stand in pits the game cuts one cell deep into the floor, not on top of it. The hatch pair is unchanged: the open hatch's inside is a flat blue panel. |
| 10 Scenes | `exp/parallax/` | Painted, and a close match for the first parallax kit (the painted edition ships the same files). Two faults, repaired in the game's copies: the mid-layer structures of all three scenes stood in empty air, and the near tank of the tank farm was cut off by a straight vertical line. |

`GAME-NOTES.txt` in `public/assets/dist` and `public/assets/exp` lists exactly what the game's copies change.

## Second pass

Prompts for redoing the remaining pieces so the repairs are no longer needed. Paste the style lock first, and
attach the tileset preview and one window frame as anchors. (The props have had their second pass: that is the
painted edition.)

```text
Wall bases, second pass. Same four walls, same content and size. Each wall must wrap only with itself: the left
edge continues the right edge and the top continues the bottom of the same image. Do not blend, fade or darken
any edge toward another wall or toward a neutral tone. Plates and ribs run straight through the seam.
```

```text
Gantry lattice, open-bay frames and recess frame, second pass. Same geometry, sizes, masks and alpha. Repaint
the metal to match the attached window frames exactly: dark green-teal gunmetal (about #213a34 on average, not
blue-grey), ink outlines and deepest shadows at #070d10, rust starting at bolts and running down, worn edges,
painted grain. The current versions are too pale, too blue and too clean.
```

```text
Open exit hatch, second pass. Same canvas and frame as the shut hatch. Inside the opening paint depth instead
of a flat panel: a dark shaft going away from the viewer with a ladder or two rails, lit cyan from below.
```

```text
Open-deck scenes, second pass (pipe mains, tank farm, cable line; mid and near layers, 2048 x 1024 RGBA, wraps
on X). Same subjects. Nothing may float: pylons and decks stand on piers or legs that run off the bottom edge
of the canvas, pipe racks hang from rods that run off the top edge. No object may end at a straight cut inside
the canvas; an object may cross the left or right edge only if the opposite edge continues it.
```

---

## Look targets

How the pieces sit together in the game today.

| Gantry room | Open bay |
|---|---|
| ![gantry room](ref/shot-gantry-room.jpg) | ![open bay](ref/shot-open-bay.jpg) |

| Window in the service-deck wall | Open deck |
|---|---|
| ![window](ref/shot-window.jpg) | ![open deck](ref/shot-open-deck.jpg) |

| Catwalk, ladder and props | Emergency light (district IV) |
|---|---|
| ![catwalk and ladder](ref/shot-catwalk.jpg) | ![emergency light](ref/shot-amber.jpg) |

| Spike pits |
|---|
| ![spike pits](ref/shot-spike-pit.jpg) |

## Where each kit plugs in

| Page | Index in `src/render/kit.ts` | Drawn by |
|---|---|---|
| 1 Wall bases, 2 Gantry lattice | `WALLS` | `wallSkins`, then `src/render/chunks.ts` |
| 3 Bay frames | `OPENINGS`, `RECESS` | `chunks.ts` (`cutAndFrame`) |
| 4 Catwalk, ladder | `TRAVERSAL` | `chunks.ts` |
| 5 to 8 Props | `SPRITES`, `ANCHOR` | `kitSprites`, placed by `src/game/pickups.ts` |
| 9 Doorways, hazard, hatch | `DOORWAYS`, `HATCH_OPEN`, `SPRITES` | `doorway`, `pickups.ts` |
| 10 Scenes, far amber, foreground | `PARALLAX` | `src/render/background.ts` |

Not covered here: the hero, the enemies and the combat effects. They are jointed rigs animated in code, so
replacing them needs part sheets or frame animations rather than single images.
