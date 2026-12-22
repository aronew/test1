"""The cards of the Vermilion Ward's kit book: the prompts for SOL, card by card.

The fifth district, from the creative lead's concept (docs/prompt-book/ref/area-red-shrine-concept.jpg): the station's
steel gone dark and warm under a red city sky, red railings and neon, paper lanterns, steam on the floors, and a
sealed brass shrine gate. Until these come back the game paints it with the station's kit, washed red (WARD in
src/level/districts.ts). Each card asks for one piece of its own kit, at the station kits' scale: 128 px is one cell
of the game's grid, and the Cat stands about 1.6 cells (205 px) tall at that scale.

The view and the back of a room are single images; the rest are sheets of pieces, one piece to a 512-px cell.
"""

EIGHT = "2048×1024 px, 4 columns × 2 rows of 512-px cells"
VIEW = "2048×1024 px, one image"
BACK = "1536×896 px, one image"
HALL = "2048×1152 px, one image"
ROWS = {EIGHT: 2, VIEW: 1, BACK: 1, HALL: 1}

LINE = "4 px at this canvas size (128 px is one cell of the game's grid)"

WHO = {
    "ward": {
        "place": "",
        "text": [
            "THE PLACE: THE VERMILION WARD (match attached concept C: its shapes, palette, line and finish)",
            "- What it is: a district of a derelict deep-space station built like an old shrine quarter: dark gunmetal decks, catwalks and stairs with red-painted railings, riveted wall plates, big round fan vents, tall cabinets of red indicator lights, thick pipes, cloth banners with gold emblems, paper lanterns, and a sealed shrine gate of brass and grey stone carved with a maze pattern. Beyond the openings, a red city under a red sky: tall towers, bridges and pipe runs fading into haze, and banks of steam rolling along the floors.",
            "- Colours: ink #120E18; steel dark #1E2232, steel #2C3040, steel light #3C3A46; warm wall plate #4E3A40 and #5E4448; muted teal-green machine panels #3E5048 and #4A564C (a few, at the sides, as in C); brass #A8823E (shadow #7A5A2A); the gate's stone #55444A; red paint and neon #C8382E, the neon's brightest #FF5A44; lantern paper #F2D49A with red tassels #B8322A; banners #7A2A24 with gold #C89A4A; steam #E6C6A0 shading to #B87A62. The sky runs from #5A2E3E at the top through #C44A3C to #E8705A at the horizon; far towers #8E3E44 to #A84A48.",
            "- Signs and banners carry only simple emblems (a cat's head, a maze square, a ring), never letters, numbers or glyphs of any script.",
            "- Never: cables, wires or chains hanging loose or sagging between things (pipes are rigid and fixed at both ends); characters, enemies or creatures; wine red (the hero's robe, #722F37); a cast shadow on the ground.",
        ],
    },
}

TEXT = {
    "store": "emberwake-ward-kit-book",
    "rules": [
        "STYLE AND TECHNICAL RULES (they apply to everything in this request)",
        "Project: \"Emberwake\", an original 2D side-view roguelite action-platformer for the browser, set in a derelict deep-space station. Its hero is a sturdy black cat in a wine-red robe (attached image A, for scale and style only; never draw him). These images become one district's art kit, cut into pieces and laid out by the game, so the technical rules matter as much as the look.",
        "",
        "Look",
        "- Hand-inked, cel-shaded 2D game art matching attached concept C exactly: bold, even dark outlines, flat colour fills with one hard-edged shadow tone per colour and a small highlight on top edges, simple shapes that read at a small size. Wear is a few flat, hard-edged patches of rust and scuffed paint, never painted texture or grime. No soft gradients or airbrushing on objects (the sky and the haze may grade smoothly). NOT pixel art: no pixel grid, no blocky pixels, no dithering.",
        "- A dark outline #120E18 round every object and its main shapes, one even weight: {outline}.",
        "- View: an orthographic side view, straight on, like a 2D platformer: no perspective, no camera tilt, no floor plane seen from above, no vanishing points. Tops of things are seen edge-on.",
        "- Light: even, from the front and a little above. Paint lights (lantern paper, neon, indicator lamps) as flat bright colour with no glow, halo, bloom or light spilling onto other things: the game adds all light. No cast shadows.",
        "",
        "Canvas",
        "- Exact canvas: {canvas}.",
        "- Background: fully transparent (alpha) PNG, unless the task says the image is opaque. Never paint a checkerboard, paper texture or white behind the pieces. If transparency is impossible, use one flat pure blue #0000FF background with no gradient, noise or shadow.",
        "- No grid lines, frames, borders, labels, numbers, captions, swatches, logos, signatures or watermarks. No text of any kind.",
        "- No characters, enemies or creatures.",
    ],
    "motion": [],
    "styleLock": [
        "MATCH THE CONCEPT",
        "- Attached concept C is canon for the district's shapes, palette, line weight and finish: these pieces must look cut out of it.",
        "- Attached image G is the district's ground, already made: the dark steel deck the hero runs on. Everything here must sit with it: the same steel, line weight and wear, a little warmer and lighter than the ground so the ground stays the darkest thing in front.",
        "- 128 px is one cell of the game's grid: a doorway is 3 cells (384 px) tall, the hero 1.6 cells (205 px). Keep every piece at that scale, as the task gives it.",
        "- Draw by hand in the inked, cel-shaded style; never soft painted shading or grime, never pixel art.",
    ],
    "fxLock": [],
    "sheet": [],
}


def card(id, group, file, title, about, canvas, game, text, attach=("C", "G", "A"), pilot=False, whole=False):
    return {"id": id, "group": group, "who": "ward", "file": file, "title": title, "about": about,
            "canvas": canvas, "game": game, "attach": list(attach), "outline": LINE, "text": text,
            "ticks": None, "model": False, "pilot": pilot, "still": True, "whole": whole}


def pieces(task, rows):
    out = [task, ""]
    for i, words in enumerate(rows, 1):
        out.append("%d. %s" % (i, words))
    return out


SHEET = ("Each piece stands in its own 512-px cell, left to right and top to bottom in the order listed, its bottom on "
         "the line y = 480 and centred on x = 256 unless the piece says otherwise; nothing crosses a cell's edge (keep 16 px clear).")

CARDS = []

# ---- First: the gate hall, the mockup itself ---------------------------------------------------
CARDS += [
    card("GH1", "hall", "ward_gate_hall", "The gate hall: your mockup, repainted clean",
         "The last room of every level in the ward, built to the mockup's shape: this one picture is its whole background, so the hall looks just like your concept.",
         HALL, "The backdrop of the gate hall, the room with the way out, at 0.75 of this size", [
             "TASK: the backdrop of the gate hall, one OPAQUE image, 2048×1152 px. Repaint attached concept C as the same scene, as close to it as you can: the same shrine building with the great fan and the red sign, the brass and stone gate, the catwalk with red railings, the crossing steel stairs, the paper lanterns, the banners, the pipes and machines at the sides, the red city through the openings, and the banks of steam. But with NO characters, enemies, weapons, slash or hit effects, sparks or blood anywhere: an empty hall.",
             "Fit it to attached layout guide L, which is the room exactly as the game builds it, at 64 px to one cell of its grid. L's flat colours, grid lines and marks are a guide only: never draw them.",
             "- The dark grey cells are covered by the game's ground: the ceiling along the top (y 0 to 128), the floor along the bottom (y 960 to 1152) and the side walls (x 0 to 128 and x 1920 to 2048, down to y 704). Paint the ceiling's beams, the floor's slabs and the side machinery there, but put nothing that matters in them.",
             "- The floor line is y = 960: the gate, the stairs and everything else stand on it.",
             "- The red bars are where the hero walks: the catwalk at y = 512 from x = 640 to x = 1792, the landing on the left at y = 640 from x = 128 to x = 448, and the steps between. Paint the catwalk, the landing and the stairs so that their walking surfaces lie exactly along the bars' top edges, with their red railings rising above them, as in C.",
             "- The gate stands centred on x = 992, under the catwalk, as in C. Its doorway, where the leaves meet, is exactly the green box (x = 928 to 1056, y = 768 to 960: 2 cells wide and 3 tall), the game's door stands in it; the brass surround, the emblems and the neon round it are as grand as in C.",
             "- The two paper lanterns hang at the yellow dots (x = 288 and x = 1632, y = 320) from short rigid rods, and the red sign is centred on the red dot (x = 1024, y = 192), with cat's-head emblems and a maze pattern, never letters or glyphs.",
             "- At floor level on both sides (x 0 to 128 and x 1920 to 2048, y 704 to 960) the hall opens into passages: paint them as dark, empty openings leading out.",
             "- The blue bar is the hero's size for scale (109 px tall): never draw it.",
             "- This one image keeps the painted light of C: the lanterns, the sign and the neon may glow and warm the surfaces near them, as in C. No cables hang loose.",
         ], attach=("C", "L", "G", "A"), pilot=True, whole=True),
]

# ---- The view: the red city, in four layers that slide past at different speeds --------------
CARDS += [
    card("VW1", "view", "ward_view_far", "The view: the far layer (the sky and the city)",
         "The furthest layer, behind everything: the red sky and the city's far towers. It moves least of all.",
         VIEW, "Seen through every window and opening; it repeats side to side", [
             "TASK: the far layer of the district's view, one OPAQUE image that repeats seamlessly side to side (its left and right edges must join).",
             "Taken from concept C, where its sky and far city show past the buildings: the same red sky, #5A2E3E at the top, through #C44A3C, to a hazy coral #E8705A along a horizon at about y = 700. Long low banks of cloud lit warm from below. Across the lower half, the far city as flat silhouettes in #8E3E44 to #A84A48, paler and hazier with distance: tall square towers with stepped tops and a few spires, a long bridge on arches, a few lit windows as tiny flat #FFB48A squares. Below y = 820, haze the colour of the horizon. Nothing sharp or dark: this is the furthest thing seen.",
         ], pilot=True, whole=True),
    card("VW2", "view", "ward_view_middle", "The view: the middle layer (the near city)",
         "In front of the far layer: the city's nearer towers, bridges and pipe runs, as darker shapes.",
         VIEW, "Slides past slowly over the far layer; it repeats side to side", [
             "TASK: the middle layer of the district's view, one image on a TRANSPARENT background that repeats seamlessly side to side.",
             "Taken from concept C: the city just past its buildings, the same towers, bridges and pipes, as darker red-violet silhouettes (#6A3040 to #7E3A44), with a little flat detail: block towers with ribs and setbacks, two long trussed bridges crossing at different heights, thick pipes running between towers, water tanks on legs, a few lit windows as small flat #FFB48A squares. Their bases fade into a band of haze #C8604E at the bottom. The top third of the image is mostly empty sky (transparent) with only a few tower tops reaching into it.",
         ], whole=True),
    card("VW3", "view", "ward_view_near", "The view: the near layer (the close structures and steam)",
         "The closest layer behind the rooms: steel structures and banks of steam, the darkest of the view.",
         VIEW, "Slides past faster, just behind the rooms; it repeats side to side", [
             "TASK: the near layer of the district's view, one image on a TRANSPARENT background that repeats seamlessly side to side.",
             "Taken from concept C: its big dark structures and steam, as near-black shapes with a thin warm rim on their upper edges (#2A1E2A filled, rim #E06A50): the legs of a great gantry, a trussed catwalk on brackets at about y = 600, a cluster of vertical pipes, a square machine housing with a round vent. Along the bottom, banks of rolling steam as in concept C (#E6C6A0 lit, #B87A62 in shadow), lumpy and cel-shaded with hard-edged shadow shapes, rising to about y = 760. The top half is mostly transparent.",
         ], whole=True),
    card("VW4", "view", "ward_view_front", "The view: the front layer (over the play)",
         "Drawn in front of the action where the hero is out in the open: a few dark shapes at the top and bottom edges only.",
         VIEW, "Over the playfield in the open: only its top and bottom edges show", [
             "TASK: the front layer of the district's view, one image on a TRANSPARENT background that repeats seamlessly side to side. It is drawn over the play, so the middle MUST stay clear: nothing between y = 145 and y = 910.",
             "Along the top edge (y = 0 to 145): the underside of a huge dark beam with rivets, the ends of rigid pipes and a hanging paper lantern on a short rigid rod, all near-black #120E18 to #2A1E2A with a thin warm rim. Along the bottom edge (y = 910 to 1024): the tops of railings in red #C8382E gone dark, a pipe, and puffs of steam. Everything here is dark and simple: it sits in front of the hero.",
         ], whole=True),
]

# ---- The rooms ---------------------------------------------------------------------------------
CARDS += [
    card("RB1", "rooms", "ward_room_back", "The back of a room",
         "The wall behind the rooms: riveted plates, vents and pipes, quiet so the play stands out.",
         BACK, "Fills the back of every room, tiled both ways", [
             "TASK: the back wall of the district's rooms, one OPAQUE image that tiles seamlessly in both directions (left joins right, top joins bottom).",
             "The wall of concept C's shrine building, the plate wall round its great fan, made into a repeating wall: large riveted steel plates in its warm colours (#4E3A40, #5E4448, darker seams #2C2430), set in a grid with thick frames, a few plates of muted teal-green #3E5048, a run of rigid horizontal pipe, two square vent grilles, a small cabinet of tiny red indicator lights (flat #C8382E). Low in contrast and a little dark, with no bright spots: the play happens in front of it. No windows, doors or openings.",
         ], pilot=True, whole=True),
    card("SG1", "rooms", "ward_shrine_gate", "The shrine gate: the way out",
         "The level's exit door: the sealed brass-and-stone gate of the concept, opened by sliding its two leaves apart.",
         EIGHT, "The way out of every level, 2 × 3 cells (256 × 384 px)", pieces(
             "TASK: the shrine gate, the way out of each level, as separate pieces. " + SHEET + " The gate's doorway is 2 cells wide and 3 tall: 256 px wide and 384 px tall.",
             [
                 "The frame, closed: the gate as in concept C seen straight on, 256 px wide and 384 px tall: a heavy surround of olive-brass #A8823E plates with an inset red neon line round the inside (#C8382E), a round red emblem on each side post, a brass lintel with a cat's-head emblem in the middle. The doorway inside it is filled by the two closed leaves.",
                 "The frame alone, open: the same surround with the doorway empty (fully transparent inside its inner edge).",
                 "The left leaf alone: the left half of the doorway's fill, 128 px wide and 352 px tall, grey stone #55444A carved with a square maze pattern in shallow relief, its right edge straight where the leaves meet.",
                 "The right leaf alone: the mirror of the left leaf's maze, with a small red diamond #C8382E at the middle of its left edge where the leaves meet.",
                 "The doorway's mask: the shape of the opening inside the frame, filled flat white #FFFFFF, exactly where the leaves sit, on transparent.",
                 "A sealed gate, for a locked way: the same frame as piece 1, closed, with two crossed brass bars bolted over the leaves and the red line dark.",
                 "A cloth banner to hang beside the gate: a long deep-red #7A2A24 banner, 96 px wide and 300 px tall, with a gold #C89A4A emblem, hanging straight from a rigid brass rod at its top, its bottom edge cut in a swallowtail.",
                 "A shorter banner: 80 px wide and 200 px tall, the same cloth with a different simple gold emblem.",
             ])),
    card("LT1", "rooms", "ward_lights", "The lights: lanterns and neon",
         "The district's lights, painted flat for the game to light: paper lanterns, red neon and indicator lamps.",
         EIGHT, "On the walls, under ceilings and on floors; the game adds each one's light", pieces(
             "TASK: the district's lights, as separate pieces. " + SHEET + " Paint every light-giving part as flat bright colour with no glow round it.",
             [
                 "A wall lantern: a paper lantern as in concept C (cream #F2D49A paper in ribs, a dark cap and base, a red tassel #B8322A below), 64 px wide and 112 px tall, hanging from a rigid iron wall arm that comes in from the left, the arm's wall plate at x = 160. Its centre at about y = 300.",
                 "The same wall lantern a little larger and rounder, 80 px wide and 120 px tall, on the same arm.",
                 "A hanging lantern: the paper lantern hanging straight down from a rigid iron rod 200 px long that comes down from the top of the cell (the rod's top at y = 16). No chain, no cord.",
                 "A red neon strip: a short horizontal wall lamp 160 px wide and 24 px tall, a dark steel housing with a flat bright red tube #FF5A44 in it, centred at y = 256.",
                 "A floor lantern: a squat stone lantern 110 px tall with a cream paper window, standing on y = 480.",
                 "A cabinet of red indicator lights: a tall dark steel cabinet 110 px wide and 300 px tall with rows of small flat red and amber lamps and vent slots, standing on y = 480.",
                 "A sign: a long dark steel box 400 px wide and 120 px tall with a flat red #D83935 face and two cat's-head emblems at its ends, its middle filled with a simple maze pattern. Never letters or glyphs.",
                 "A small brass wall lamp: a cage of brass bars round a flat amber #FFB65A bulb, 56 px wide and 80 px tall, on a short wall bracket.",
             ])),
    card("DR1", "rooms", "ward_dressing", "Set dressing: the big things at the back",
         "The large furniture of the district, set at the backs of rooms behind the play: the fan, the machines, the steam.",
         EIGHT, "Behind the play, standing on floors or set into walls", pieces(
             "TASK: the district's set dressing, as separate pieces. " + SHEET,
             [
                 "The great fan vent: a round vent 380 px across in a square riveted steel frame, its eight dark blades still, as in concept C, centred in the cell.",
                 "A pipe stack: three thick rigid vertical pipes with flanges and two elbows, 220 px wide and 440 px tall, standing on y = 480.",
                 "A machine housing: a squat block of muted teal-green #3E5048 machinery with a hatch, gauges and a short pipe, 360 px wide and 300 px tall, standing on y = 480.",
                 "A steam vent: a low grille set in the floor 200 px wide and 40 px tall, with a bank of rolling cel-shaded steam rising from it to about y = 160, as in concept C.",
                 "A bank of steam alone, to lie along floors: a long low cloud 440 px wide and 150 px tall, flat-bottomed on y = 480.",
                 "A run of red railing on its own, for the edge of a deck: two posts and three rails in red #C8382E with a dark underside, 400 px wide and 110 px tall, standing on y = 480.",
                 "A short flight of steel stairs going up to the right, 4 steps of open steel tread between two stringers with a red handrail, 380 px wide and 300 px tall, standing on y = 480 (dressing only).",
                 "A cluster of crates and a barrel stacked against a wall, 300 px wide and 220 px tall, standing on y = 480.",
             ])),
    card("PT1", "rooms", "ward_platforms", "Platforms, ladder and spikes",
         "The pieces the hero stands on and climbs, at the game's exact sizes.",
         EIGHT, "Laid by the game one cell at a time: 128 px wide each", pieces(
             "TASK: the district's traversal pieces, as separate pieces. " + SHEET + " These are laid out by the game one 128-px cell at a time, so their sizes are exact.",
             [
                 "A catwalk's left end: 128 px wide and 36 px thick, its top edge flat at y = 444 (the hero stands on it): a dark steel grating with a riveted edge, a bracket under its left end.",
                 "A catwalk's middle: 128 px wide and 36 px thick, the same grating, its left and right ends cut straight so copies join side by side.",
                 "A catwalk's middle with a support: the same middle with a steel bracket and a short strut under it, so the run does not look all the same.",
                 "A catwalk's right end: 128 px wide and 36 px thick, the mirror of the left end.",
                 "A ladder: one 128 × 128 px cell (the cell's middle 128 px square, from y = 192 to y = 320) of a steel ladder, two rails and two rungs, whose rails run straight off its top and bottom edges so copies join one above another.",
                 "Spikes: a row of red-tipped steel spikes 128 px wide sitting in a pit 128 px deep (from y = 352 to y = 480), the spikes' tips at y = 380: dangerous at a glance.",
                 "A wall plate: a 128 × 128 px riveted steel panel in the warm wall colours with a flat red stripe, to set into a wall's face.",
                 "A ceiling plate: a 256 × 64 px riveted steel band with a row of small red lamps, to set under a ceiling.",
             ])),
    card("BK1", "rooms", "ward_breakables", "Things to break",
         "What the hero smashes: each whole and burst, about one cell each.",
         EIGHT, "About one cell each, standing on floors; the burst frame shows as it breaks", pieces(
             "TASK: the district's breakables, as separate pieces. " + SHEET + " Each whole one is about 110 px tall (a little under one cell).",
             [
                 "A crate: a wooden crate bound with dark steel corners and a red stencilled stripe, 110 px wide and 100 px tall.",
                 "The crate burst: its boards splintered apart and falling, the corners flying, about the same footprint.",
                 "A barrel: a dark steel barrel with two red bands, 90 px wide and 110 px tall.",
                 "The barrel burst: split open, its staves bent out, a dent in its lid.",
                 "An urn: a squat glazed pot in deep red #7A2A24 with a gold rim, 80 px wide and 100 px tall.",
                 "The urn burst: shattered into curved shards.",
                 "Scattered bones: a few small pale bones and a skull lying on the floor, 140 px wide and 40 px tall.",
                 "Loose stones: broken pieces of the gate's grey stone and a bent rivet plate, 140 px wide and 50 px tall.",
             ])),
]
