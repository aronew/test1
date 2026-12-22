"""The cards of the Vermilion Ward's kit book: the prompts for SOL, card by card.

The fifth district, from the creative lead's concept (docs/prompt-book/ref/area-red-shrine-concept.jpg): the station's
steel gone dark and warm under a red city sky, red railings and neon, paper lanterns, steam on the floors, and a
sealed brass shrine gate. Until these come back the game paints it with the station's kit, washed red (WARD in
src/level/districts.ts). Each card asks for one piece of its own kit, at the station kits' scale: 128 px is one cell
of the game's grid, and the Cat stands about 1.6 cells (205 px) tall at that scale.

The view and the back walls are single images, each one piece of a set laid out by the game like the station's own:
five walls that repeat both ways, a see-through lattice, framed openings in three sizes, two windows, a recess frame
and two bays, each at the station piece's exact size and painted to a guide made from it. The rest are sheets of
pieces, one piece to a 512-px cell.
"""

EIGHT = "2048×1024 px, 4 columns × 2 rows of 512-px cells"
VIEW = "2048×1024 px, one image"
BACK = "1536×896 px, one image"
LATTICE = "2048×1280 px, one image"
OPEN64 = "768×512 px, one image"
OPEN85 = "1024×640 px, one image"
OPEN116 = "1408×768 px, one image"
WINLONG = "1329×347 px, one image"
WINPORTS = "1329×401 px, one image"
RECESS = "384×384 px, one image"
BAY = "502×616 px, one image"
SHAFT = "176×880 px, one image"
ROWS = {EIGHT: 2, VIEW: 1, BACK: 1, LATTICE: 1, OPEN64: 1, OPEN85: 1, OPEN116: 1, WINLONG: 1, WINPORTS: 1, RECESS: 1, BAY: 1, SHAFT: 1}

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


# Cards whose art has come back and is in the game (all of them, December 2026)
IN_GAME = {"BW7", "VW1", "VW2", "VW3", "VW4", "BW1", "BW2", "BW3", "BW4", "BW5", "BW6", "OP1", "OP2", "OP3", "WN1", "WN2",
           "RC1", "BY1", "BY2", "SG1", "LT1", "DR1", "PT1", "BK1"}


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

# ---- The back walls: a set of tiles, like the station's ------------------------------------------
CARDS += [
    card("BW1", "back", "ward_wall_plain", "Back wall 1: the plate wall (the commonest)",
         "The wall behind most rooms: concept C's warm riveted plates around the great fan, made into a tile.",
         BACK, "Behind about two rooms in five, tiled both ways", [
             "TASK: one OPAQUE wall image, 1536×896 px, that tiles seamlessly in both directions (its left edge joins its right, its top joins its bottom). It is laid behind the rooms, 12 cells wide and 7 tall, over and over, so: no single thing that stands out and would be seen to repeat, no windows, doors or openings (the game sets those in), low contrast and a little dark, the play happens in front of it.",
             "The wall of concept C's shrine building made into a repeating wall: large riveted steel plates in its warm colours (#4E3A40, #5E4448, darker seams #2C2430), set in a grid with thick plate frames and rows of rivets, a few plates worn to flat rust patches, a thin dark horizontal beam across it.",
         ], pilot=True, whole=True),
    card("BW7", "back", "ward_wall_quiet", "Back wall 7: the plate wall, quiet (no centrepiece)",
         "BW1 again with nothing that stands out: in the game BW1's diamond and round badges show again every 12 cells. This one takes its place.",
         BACK, "Behind about two rooms in five, tiled both ways, in BW1's place", [
             "TASK: one OPAQUE wall image, 1536×896 px, that tiles seamlessly in both directions (its left edge joins its right, its top joins its bottom). It is laid behind the rooms, 12 cells wide and 7 tall, over and over, so it must have NO focal point at all: nothing in it may be bigger, brighter or more detailed than anything else.",
             "The same wall as attached image B (the plate wall already in the game), in the same colours (#4E3A40, #5E4448, seams #2C2430), steel, rivets and line weight, but quiet: only an even grid of riveted plates of two or three sizes, thin seams, rows of small rivets, a thin dark horizontal beam, a few flat rust patches spread evenly. NO diamond, NO round badge or medallion, NO symbol, emblem, lamp, sign, pipe junction or machine, nothing centred, nothing gold or bright. Each quarter of the image should look as busy as every other.",
         ], attach=("C", "G", "B"), whole=True),
    card("BW2", "back", "ward_wall_panelled", "Back wall 2: the lacquered panels",
         "A finer wall for the shrine's own rooms: red lacquered panels with the maze pattern, brass trims.",
         BACK, "Behind about one room in seven, tiled both ways", [
             "TASK: one OPAQUE wall image, 1536×896 px, that tiles seamlessly in both directions (its left edge joins its right, its top joins its bottom). It is laid behind the rooms, 12 cells wide and 7 tall, over and over, so: no single thing that stands out and would be seen to repeat, no windows, doors or openings (the game sets those in), low contrast and a little dark, the play happens in front of it.",
             "A shrine wall as in concept C round its gate: tall lacquered panels in deep red #7A2A24 and dark #3A2228 between brass #A8823E posts, a band of square maze pattern in shallow relief along the top of each panel, a dark wainscot of steel plates below. Worn, the lacquer chipped to flat dark patches here and there.",
         ], whole=True),
    card("BW3", "back", "ward_wall_shaft", "Back wall 3: the shaft",
         "For the tall rooms: the inside of a lift shaft, girders and braces running up.",
         BACK, "Behind the tall rooms, tiled both ways", [
             "TASK: one OPAQUE wall image, 1536×896 px, that tiles seamlessly in both directions (its left edge joins its right, its top joins its bottom). It is laid behind the rooms, 12 cells wide and 7 tall, over and over, so: no single thing that stands out and would be seen to repeat, no windows, doors or openings (the game sets those in), low contrast and a little dark, the play happens in front of it.",
             "The inside of a tall steel shaft: heavy vertical I-beam girders in gunmetal #2C3040 with warm plate #4E3A40 between them, crossed by diagonal braces and riveted gusset plates, a thin rigid vertical pipe in red #C8382E gone dark running up one side. It must read as going up: strong verticals.",
         ], whole=True),
    card("BW4", "back", "ward_wall_machine", "Back wall 4: the machine hall",
         "The deepest wall, also seen inside recesses: banks of machinery, darker than the rest.",
         BACK, "Behind one room in ten, and inside every recess, tiled both ways", [
             "TASK: one OPAQUE wall image, 1536×896 px, that tiles seamlessly in both directions (its left edge joins its right, its top joins its bottom). It is laid behind the rooms, 12 cells wide and 7 tall, over and over, so: no single thing that stands out and would be seen to repeat, no windows, doors or openings (the game sets those in), low contrast and a little dark, the play happens in front of it.",
             "A wall of machinery seen deep in shadow: tall cabinets with rows of tiny flat red and amber indicator lamps (#C8382E, #E89A3A), rigid pipe runs with flanges, square vent grilles, muted teal-green #3E5048 panels, all darker than the other walls (most of it #1E2232 to #2C3040) because it sits further back.",
         ], whole=True),
    card("BW5", "back", "ward_wall_service", "Back wall 5: the service wall (where the windows are set)",
         "The wall the windows are cut into: a quieter plate wall with a band at window height.",
         BACK, "Behind one room in five; the windows (WN1, WN2) are set into it", [
             "TASK: one OPAQUE wall image, 1536×896 px, that tiles seamlessly in both directions (its left edge joins its right, its top joins its bottom). It is laid behind the rooms, 12 cells wide and 7 tall, over and over, so: no single thing that stands out and would be seen to repeat, no windows, doors or openings (the game sets those in), low contrast and a little dark, the play happens in front of it.",
             "Fit it to the attached guide S, the wall at this exact size: the long window is set into it inside the yellow box (x 103 to 1432, y 245 to 592) and the ports inside the white box (x 103 to 1432, y 225 to 626). Keep that band plain: flat warm plates (#4E3A40) with a thin seam above and below, so a window cut into it looks built in. Above and below the band: riveted plates as in BW1, a run of rigid pipe along the bottom. The guide's lines are a guide only: never draw them.",
         ], attach=("C", "S", "G", "A"), whole=True),
    card("BW6", "back", "ward_lattice", "The lattice: the see-through wall",
         "An open truss of red steel: where it stands, the red city shows between its members.",
         LATTICE, "Behind the open rooms, tiled both ways; the view shows through it", [
             "TASK: an open steel lattice, one image on a TRANSPARENT background, 2048×1280 px, that tiles seamlessly in both directions (left joins right, top joins bottom).",
             "A great open truss of steel members painted red #C8382E gone dark (#8A2A26, shadow #4E1E22), as in the bridges and gantries of concept C: square bays of heavy horizontal and vertical girders about 512 px apart, crossed by diagonal braces, riveted gusset plates at every joint, a few rigid pipes running along the girders. Everything between the members is fully transparent: the city is seen through it. Members about 40 px thick, braces 24 px.",
         ], whole=True),
    card("OP1", "back", "ward_opening_small", "Opening, small (6 × 4 cells)",
         "A framed hole in the back wall onto the red city: red steel frame, posts and a railing.",
         OPEN64, "A window onto the city, 6 cells wide and 4 tall", [
             "TASK: the frame of an opening in the back wall, one image on a TRANSPARENT background, 768×512 px.",
             "Fit it to the attached guide O1, which is the station's own piece at this exact size: the dark grey is where the frame goes, the white is the hole the city shows through (keep it fully transparent), and the pale grey outside is the wall around it (keep it fully transparent too). The guide's flat colours are a guide only: never draw them.",
             "The frame: heavy red-painted steel #C8382E gone dark (#8A2A26) with riveted corner plates mitered at 45°, as the openings in concept C; a short truss along its top inside edge, two thin posts standing in the hole, and a red railing across its bottom third, so the hero seems to look out over a balcony. No glass.",
         ], attach=("C", "O1", "G", "A"), whole=True),
    card("OP2", "back", "ward_opening_mid", "Opening, middle (8 × 5 cells)",
         "The same framed hole, larger.",
         OPEN85, "A window onto the city, 8 cells wide and 5 tall", [
             "TASK: the frame of an opening in the back wall, one image on a TRANSPARENT background, 1024×640 px.",
             "Fit it to the attached guide O2, which is the station's own piece at this exact size: the dark grey is where the frame goes, the white is the hole the city shows through (keep it fully transparent), and the pale grey outside is the wall around it (keep it fully transparent too). The guide's flat colours are a guide only: never draw them.",
             "The same frame as OP1 at this size: red steel, mitered riveted corners, a truss along the top inside edge, three thin posts in the hole and a red railing across its bottom third. No glass.",
         ], attach=("C", "O2", "G", "A"), whole=True),
    card("OP3", "back", "ward_opening_big", "Opening, large (11 × 6 cells)",
         "The great opening: the widest look out over the city, as in the concept's middle.",
         OPEN116, "A window onto the city, 11 cells wide and 6 tall", [
             "TASK: the frame of an opening in the back wall, one image on a TRANSPARENT background, 1408×768 px.",
             "Fit it to the attached guide O3, which is the station's own piece at this exact size: the dark grey is where the frame goes, the white is the hole the city shows through (keep it fully transparent), and the pale grey outside is the wall around it (keep it fully transparent too). The guide's flat colours are a guide only: never draw them.",
             "The same frame as OP1 at this size, grander: red steel, mitered riveted corners, a deeper truss along the top with a cat's-head emblem plate at its middle, four thin posts in the hole and a red railing across its bottom third. No glass.",
         ], attach=("C", "O3", "G", "A"), whole=True),
    card("WN1", "back", "ward_window_long", "The long window",
         "A long glazed window set into the service wall (BW5): a red steel frame in panes.",
         WINLONG, "Set into the service wall, about 10 cells wide", [
             "TASK: the frame of a long window, one image on a TRANSPARENT background, 1329×347 px.",
             "Fit it to the attached guide N1, which is the station's own piece at this exact size: the dark grey is where the frame goes, the white is the glass (keep it fully transparent), and the pale grey outside is the wall around it (keep it fully transparent too). The guide's flat colours are a guide only: never draw them.",
             "The frame: dark steel #2C3040 with a red #C8382E inner line, divided into tall panes by thin mullions, with a riveted sill along the bottom and a hood along the top. The glass itself is NOT painted: the panes are fully transparent (the game adds the glass).",
         ], attach=("C", "N1", "G", "A"), whole=True),
    card("WN2", "back", "ward_window_ports", "The three round ports",
         "Three round portholes in a row, also set into the service wall.",
         WINPORTS, "Set into the service wall, about 10 cells wide; one port is also used alone", [
             "TASK: the frame of three portholes in a row, one image on a TRANSPARENT background, 1329×401 px.",
             "Fit it to the attached guide N2, which is the station's own piece at this exact size: the dark grey is where the frame goes, the white is the glass (keep it fully transparent), and the pale grey outside is the wall around it (keep it fully transparent too). The guide's flat colours are a guide only: never draw them.",
             "Three heavy round brass #A8823E port rings, each with eight bolts and a red #C8382E inner ring, set in a riveted dark steel plate band that joins them. The middle port must be complete on its own between x = 440 and x = 887: the game also cuts that one port out and uses it alone. The glass is NOT painted: fully transparent.",
         ], attach=("C", "N2", "G", "A"), whole=True),
    card("RC1", "back", "ward_recess", "The recess frame",
         "The frame round a recess in the back wall, where something deeper shows (the machine hall, BY1 or BY2).",
         RECESS, "Cut by the game into corners and edges, and stretched round recesses of any size", [
             "TASK: a square frame, one image on a TRANSPARENT background, 384×384 px.",
             "Fit it to the attached guide R: the dark grey band (48 px wide all round, its inner corners cut at 45°) is the frame; the white middle and anything outside are fully transparent. The guide's flat colours are a guide only: never draw them.",
             "The frame: a heavy riveted steel surround in gunmetal #2C3040 with a thin brass #A8823E inner edge and the inner corners mitered, a bolt at each corner. The game cuts it into its four 48-px corners and the 80-px middle of each side and repeats the sides, so: the corners must be complete in their 48 × 48 px, and the middle 80 px of each side (x or y from 152 to 232) must look the same all along, with no bolt or mark in it.",
         ], attach=("C", "R", "G", "A"), whole=True),
    card("BY1", "back", "ward_bay_machine", "Bay: the machine in the recess",
         "What stands inside some recesses: the concept's great fan and a cabinet, deep in the wall.",
         BAY, "Inside a recess, 4 cells wide and about 5 tall", [
             "TASK: one image on a TRANSPARENT background, 502×616 px: a machine seen deep inside a recess in the wall.",
             "The great fan vent of concept C, 300 px across in its square riveted frame, high in the image, above a squat cabinet of tiny flat red indicator lamps, with rigid pipes running down beside them to the bottom edge. Painted darker than the walls (it is further back), filling the image edge to edge so no gap shows round it.",
         ], whole=True),
    card("BY2", "back", "ward_bay_shaft", "Bay: the shaft strip",
         "A narrow strip for tall thin recesses: pipes and a ladder going up into the dark.",
         SHAFT, "Inside narrow recesses, 1 to 2 cells wide and up to 7 tall", [
             "TASK: one image on a TRANSPARENT background, 176×880 px: a narrow vertical strip seen deep in a shaft.",
             "Two rigid vertical pipes with flanges and a steel ladder between them going up, a red lamp halfway, all in deep shadow (#1E2232 to #2C3040), filling the width edge to edge. Its top is cut off by the game wherever the recess ends, so nothing important at the bottom.",
         ], whole=True),
]

# ---- The rooms ---------------------------------------------------------------------------------
CARDS += [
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
