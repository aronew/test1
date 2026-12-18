# Emberwake prompt book: the places outside the station

Districts II, III and IV are not the station. They are an open heath at dusk, a cave, and a marsh at night. All
eleven pieces below have come back for all three and are in the game: the ground tilesets (`public/assets/places`,
now the source-painted release with growth tufts and steel panels)
and a "futuristic industrial" kit for each place (`public/assets/places/<id>/kit`), which took the briefs toward
old station machinery overgrown by each place. The code-painted versions (`src/render/wild.ts`,
`src/render/wildart.ts`) are kept as the fallback: take a place's `kit` line out of `src/level/districts.ts` and they
return. This is the brief for
painting each one properly, in the same form as the station pages in [README.md](README.md).

The reference images are screenshots of the game before the ground tilesets arrived. They show what goes where and in what colours. The
finish should be the painted finish of the station kits, not the finish of the screenshots.

Each place is a kit of its own. A kit can arrive one piece at a time: any piece that is missing stays code-painted.

## What every place needs

Sizes follow the station kits, so the loader can take them with little new code: **128 px is one cell**, a person is
1.6 cells tall, see-through art has real alpha.

| # | Piece | Size and form | Notes |
|---|---|---|---|
| 1 | Ground tileset (**delivered**, with three surface patches per place) | the 47-shape blob sheet, 128 px tiles, laid out like the Pressure Transfer tileset | the top edge carries the growth (turf, lichen, moss); the inside of a deep mass is one flat dark colour |
| 2 | Back of a room | 1536 x 896, opaque, seamless on both axes | quiet and low in contrast; it is only seen in the rooms that have a back |
| 3 | Breach edge | a ring of ragged edge pieces, or three whole breaches (4 x 3, 6 x 4, 8 x 5 cells) with alpha masks, like the open-bay frames | where the back of a room is broken through to the view |
| 4 | Platform | left end, middle, right end, 128 px wide each, about 36 px thick, alpha | one-way: the hero stands on the top edge and drops through |
| 5 | Ladder | one 128 x 128 cell that tiles vertically, alpha | rails or ropes run on from cell to cell |
| 6 | Big growth | separate sprites on alpha, anchored at the bottom centre, 2 to 9 cells tall | drawn behind the hero; three or four variants of each kind |
| 7 | Lights | two wall lights, one hanging light with its cord or chain segment, one small floor light | the light itself is added by the game; paint the thing that glows |
| 8 | Hanging growth | three strips, 160 px wide, 250 to 400 px tall, alpha, hanging from their top edge | for tall backs of rooms |
| 9 | Breakables | a crate, a barrel, a pot, each with a burst frame, plus bones and loose stones | about one cell each |
| 10 | Spikes | 128 px wide, alpha, sitting in a pit one cell deep | must read as dangerous at a glance |
| 11 | The view | far 2048 x 1024 opaque; middle, near and a front layer 2048 x 1024 with alpha; all seamless left to right | the front layer is drawn over the playfield where the hero is out in the open: keep it to the bottom and top edges |

---

## The Windward Heath

![heath](ref/place-heath.jpg)

Outside, an hour before dark. Rough warm stone under thick turf, broken walls of old masonry, trees, a low sun.

```text
2D side-view game art, open country at dusk. Orthographic, no perspective. Hand-inked look: confident dark ink
outlines (#0d0e14), flat fills with one gentle shade, visible brush grain, no airbrush glow.
Ground: packed boulders and earth in warm grey-brown (#4a4038 #5a4e44 #6c5e50 #80705e #958470), lit from the upper
left, edges facing the sky catching a warm rim (#ffe0be). Thick turf on every top edge, grass standing 10 to 20 px
above it (#28402a #36582f #4a7034 #66883c #869c4a), a few small flowers (#f2c14e #e8e2d0 #d86a5a). Fine roots
hanging under ledges. Old masonry behind some rooms, dusky violet-grey and quiet (#2e2a34 #383340 #423c4a #4a4452),
broken open in ragged breaches. Timber is warm brown plank (#573f33 #6f503c #8a6348 #a57854): plank platforms on
iron brackets, plain wooden ladders. Light: torches in iron cups (#ffa852), a campfire.
Sky: dusty blue (#232c50) falling through mauve (#8f7688) to peach and gold at the horizon (#d69a72 #f6c890), a
low sun, long thin clouds lit from below. Far violet ridges with stubs of ruined wall, nearer hills with trees and a
run of broken arches, close trees as dark shapes with the sun picking out their top leaves.
No text, no people. 128 pixels is one grid cell.
```

Big growth: broadleaf trees 4.5 to 9 cells tall with a clear trunk and a round crown (they stand only under open
sky); bushes 1 to 1.7 cells.

## The Glimmer Hollows

![hollows](ref/place-hollows.jpg)

A cave of tight passages. Cold slate, teeth of stone overhead, and no light but what grows there.

```text
2D side-view game art, a cave. Orthographic, no perspective. Hand-inked look: confident dark ink outlines
(#0a0c12), flat fills with one gentle shade, visible brush grain, no airbrush glow.
Ground: rounded slate boulders in cold blue-grey (#2c3140 #383f50 #465064 #566178 #6a7690), a pale cold rim on
edges (#bed6f0), almost bare on top with thin patches of teal lichen (#1c3c40 #25544f #327064 #4a8c78). Stalactites
under every ledge, 10 to 30 px. Behind the rooms, darker living rock that leans one way (#161a24 #1c2130 #232a3a
#2a3244). Platforms are thin slabs of the same stone, chipped under their free ends. Ladders are old grey wood
(#3a3230 #4a403a #5c5046 #70604f).
Light comes only from growth: clusters of six-sided crystals in cyan (#73f2ff) and violet (#c285ff), each a dark
face, a lit face and a bright spine; tall mushrooms with glowing violet caps and pale stems; small cyan mushrooms.
The view: a cavern too large to see across, near-black blue (#04060b to #11293a), columns joining roof and floor,
teeth of stone above and below, distant crystal light.
No text, no people. 128 pixels is one grid cell.
```

Big growth: stalagmites 1.4 to 3.6 cells; crystal clusters 0.9 to 2 cells; mushrooms 1.2 to 3.2 cells in groups of
three. Crystals and mushrooms give light.

## The Drowned Fen

![fen](ref/place-fen.jpg)

A marsh at night. Black mud under heavy moss, standing water, dead trees on arched roots, mist, a moon.

```text
2D side-view game art, a marsh at night. Orthographic, no perspective. Hand-inked look: confident dark ink
outlines (#0c0e0a), flat fills with one gentle shade, visible brush grain, no airbrush glow.
Ground: dark bedded earth and mud (#2b2a20 #383626 #46432c #575235 #6a6440) with roots and a few stones in it,
heavy moss over every top edge and creeping down the faces (#1e3018 #2a4220 #3a5626 #4c682c #627a36), reeds and
grass standing 10 to 24 px. Shallow standing water lies along stretches of floor: a dark sheet (#0e2628) with
broken pale light along its top (#c4e2ce). Vines in leaf hang under ledges. Behind some rooms, a dark tangle of
trunks and roots (#141a14 #1a2218 #20291c #283222). Platforms are single lashed logs, round at their free ends;
ladders are rope with wooden rungs. Timber is grey-brown and soaked (#3a3026 #4a3c2c #5e4c36 #746042).
Light: glass jars on cords with something alight in them, amber (#ffb252) and pale green (#d5ffa0); small glowing
fungus on stumps.
The view: a dark teal sky (#070e10 to #56766a at the waterline), a pale moon in mist, flat water with broken
reflections, a far line of trees, then dead trees standing in the water on arched roots with weed hanging from
bare branches, as dark shapes.
No text, no people. 128 pixels is one grid cell.
```

Big growth: dead trees on arched roots 4.5 to 8.5 cells tall, hung with weed; reed beds with cattails 1.3 to 2.4
cells; small glowing mushrooms.

## Where a kit would plug in

| Piece | Today | With a kit |
|---|---|---|
| Ground | **the kit**: `tiled()` in `src/render/wild.ts` lays the sheet named by `terrain` in the district's `wild` block | done |
| Platforms, ladders, backs of rooms, breaches | `WildPainter` in `src/render/wild.ts`, from the district's `wild` block | the station's tile path in `src/render/chunks.ts`, pointed at the place's own sheets |
| Big growth | `plant()` in `src/render/wild.ts`; placed by `placeFlora` in `src/level/Level.ts` | sprites drawn at the same spots |
| Lights, hanging growth, breakables, spikes | `wildSprites` in `src/render/wildart.ts` | loaded under the same names (`heath_lamp0`, `n_crate`, ...) |
| The view | `VIEWS` in `src/render/wildart.ts` | four images per place, as the station's parallax scenes are |
