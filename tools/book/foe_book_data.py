"""The cards of the Foes' Motion Book, the enemies' prompt book for SOL, as data.

build_foe_book.py turns them into docs/prompt-book/foe-motion-book.html.
Rebuild after changing a card:

    python3 tools/book/build_foe_book.py

The creative lead's direction (21 December 2026): four enemies, each from a
SOL design they chose (docs/prompt-book/foe-attach/), drawn in one clean,
hand-inked, cel-shaded style like the Cat's, and recoloured so each reads
against the dark teal rooms and none uses the Cat's wine red:

    Husk    1.6 cells   rust coat, ochre cap and sash   a reaching, lurching dead worker
    Archer  1.95 cells  bone hood and cloak             tall and thin, one amber eye
    Moth    1.3 cells   lilac wings, purple body        a small lantern moth (wingspan)
    Warden  2.8 cells   pale steel, mustard tabard      a tower shield and a war hammer

Timing is in ticks, sixtieths of a second, taken from the game
(src/game/enemies.ts): the Husk winds up for 26 and strikes for 10, the
Archer draws for 50 (its aim locks at 35), the Moth winds its spit for 30,
the Warden winds its slam for 38 and recovers for 57. Each wind-up is the
player's warning, so the drawings hold it long enough to read.
"""

EIGHT = "2048×1024 px, 4 columns × 2 rows of 512-px cells"
TWELVE = ("2048×1536 px, 4 columns × 3 rows of 512-px cells. If SOL cannot make that size, "
          "make frames 1–8 on a 2048×1024 sheet and 9–12 on a second, saved with _a and _b")
SIXTEEN = ("2048×2048 px, 4 columns × 4 rows of 512-px cells. If SOL cannot make that size, "
           "make frames 1–8 and 9–16 on two 2048×1024 sheets, saved with _a and _b")
ROWS = {EIGHT: 2, TWELVE: 3, SIXTEEN: 4}

REF = "Reference only"
LINE = "4 px at this canvas size"
LINE_BIG = "3 px at this canvas size (it is drawn smaller than it shows, so its line comes out like the others')"

GAME = {
    "husk": "Scaled to 0.41 in the game: it stands 77 px tall (1.6 cells), a little shorter than the hero",
    "archer": "Scaled to 0.41 in the game: it stands 94 px tall (1.95 cells), a little taller than the hero",
    "moth": "Scaled to 0.41 in the game: 62 px from wingtip to wingtip (1.3 cells)",
    "warden": "Scaled to 0.51 in the game: it stands 134 px tall (2.8 cells), 1.65 times the hero",
}

_NEVER_PAINT = "- The glowing parts are painted as flat colour, as this text gives them; the game adds the glow and the light."

WHO = {
    "husk": {
        "place": "The point between its feet is at x = 236, y = 440 in every cell, and its soles rest on that line; its body stays centred on x = 236. Its reaching claws may come as far as x = 480, never further",
        "text": [
            "THE CHARACTER: THE HUSK (match attached image K for its design: its shapes, proportions and details, but with the colours given here; when its approved model sheet HK1 is attached, match that exactly)",
            "- What it is: a dead station worker kept walking by a machine. A riveted grey steel mask-helmet with one slit of light for an eye and a stitched seam, under a round ribbed cap with a small rotor disc on a stalk on top. A stiff, knee-length coat with long, wide sleeves, a sash at the waist and a small brass bell hanging from it. A breathing tank on its back, joined to the mask by a ribbed hose. A paper talisman hanging from the cap's brim down over its face. Clawed metal hands with long pale claws. Baggy trousers, wrapped shins and flat shoes.",
            "- How it moves: stiff and jerky, like a body that has forgotten how to bend: the arms held straight out in front at shoulder height nearly all the time, the knees bent, the back straight. It lurches; there is no grace in it, but real weight when it lands a blow. The talisman, the sleeves, the coat's hem and the bell swing and lag behind every jerk.",
            "- Size: about 188 px tall from the soles to the top of the rotor disc, at this cell size, the same in every cell: a little shorter than the hero. With its arms out it is about as wide as it is tall.",
            "- Colours (these replace the design's): the coat rust brown #8A5236 (shadow #643A22) with an ochre trim #C8952E at the cuffs and hem; the cap ochre #C8952E (shadow #94681C) with a near-black brim band #1E1C20 and the rotor disc in the same ochre; the sash ochre #C8952E; the mask steel grey #8C8F96 (shadow #61646B); the tank and the hose dark iron #3A3B42; the talisman pale yellow #EDD27A with made-up glyphs in dark rust #5A2614 (never real writing); the trousers and shoes near-black #1E1D22; the shin wraps bone #D9CFB8; the bell brass #C9A24A; the claws bone #E6DFCC.",
            "- The eye slit is flat amber #F5B847 and the tank's glass panel flat pale green #B8E6A0.",
            _NEVER_PAINT,
            "- Never: wine red, crimson or teal-green anywhere (the design's red cap and sash and green coat are replaced above), a weapon, a cast shadow.",
        ],
    },
    "archer": {
        "place": "The point between its feet is at x = 240, y = 440 in every cell, and its soles rest on that line; its body stays centred on x = 240. The bow may come as far as x = 480, never further",
        "text": [
            "THE CHARACTER: THE ARCHER (match attached image R for its design: its shapes, proportions and details, but with the colours given here; when its approved model sheet AR1 is attached, match that exactly)",
            "- What it is: a hooded scavenger-sniper. A tall, pointed hood with a tied tail hanging at the back, over a blank, flat black face with a single eye and a small brass plate on the brow. A short cape over a knee-length tunic belted at the waist, a strap across the chest with a round brass buckle, a quiver of arrows at the hip. Long, thin arms with wrapped forearms; baggy trousers, wrapped shins and flat shoes. A long, dark recurve bow with brass fittings.",
            "- How it moves: tall, thin and patient. Upright and still, light on its feet, every motion economical. Drawing the bow is slow and deliberate; the release is a snap. The hood's tail and the cape lag behind it.",
            "- Size: about 228 px tall from the soles to the hood's tip, at this cell size, the same in every cell: a little taller than the hero, and thin, never bulky.",
            "- Colours (these replace the design's): the hood, cape and tunic bone #BDB29A (shadow #8C836C) with ochre trim #C8952E; the under-tunic and the chest strap rust brown #7A4A32; the face a flat void #141318 with one eye of flat amber #F5B847; the brow plate and the buckle brass #C9A24A; the forearm and shin wraps bone-white #DDD4BF; the trousers and shoes near-black #1E1D22; the bow dark iron #2B2A30 with ochre plates #C8952E and a thin pale string #D9D4C8; the quiver leather #6E4A33 with rust fletching #A0522D.",
            _NEVER_PAINT,
            "- Never: olive, green, wine red, crimson or teal anywhere (the design's olive cloak becomes bone above), a second eye, a visible face, a cast shadow.",
        ],
    },
    "moth": {
        "place": "It flies: the middle of its body is at x = 256, y = 256 in every cell and stays there. There is no ground line",
        "text": [
            "THE CHARACTER: THE MOTH (match attached image M for its design: its shapes, proportions and details, but with the colours given here; when its approved model sheet MO1 is attached, match that exactly)",
            "- What it is: a lantern moth. A segmented, banded abdomen; a fluffy pale ruff round the neck; a round dark head with a small caged lamp for a mouth, from which it spits burning globs; two feathery antennae; six thin legs tucked under it. Four wings with scalloped edges, round brass coin eyespots with a square hole in the middle, and long trailing tails on the hindwings that end in small glowing tips.",
            "- How it moves: light, quick and nervous. It hovers in place on fast wingbeats, the body bobbing a little with each beat, the antennae and the wing tails trailing and swinging behind.",
            "- Size: about 152 px from wingtip to wingtip with the wings spread, at this cell size; the body is about 70 px long. It is small: across its wings it is about two thirds of the hero's height.",
            "- Colours (these replace the design's): the wings lilac #B79BD8 (shadow #8A70B0) with an orange edge band #E8792E and dark veins #4A3A68; the coin eyespots brass #D4A84A with a dark square hole; the abdomen deep purple #4E3F7E (shadow #392E5E) banded with gold #C9A24A; the ruff pale lilac #DCD0EA; the head near-black purple #231C33; the antennae tan #A88A5A; the legs near-black #1E1A26. The lamp mouth and the tail tips are flat orange #FFA04A.",
            _NEVER_PAINT,
            "- Never: crimson or wine red on the wings (the design's red wings become lilac above), teal-green, a cast shadow.",
        ],
    },
    "warden": {
        "place": "The point between its feet is at x = 210, y = 470 in every cell, and its soles rest on that line; its body stays centred on x = 210. The shield is in front of it, toward the right. The hammer may reach as far as x = 490 and as high as y = 20, never further",
        "text": [
            "THE CHARACTER: THE WARDEN (match attached image W for its design: its shapes, proportions and details, but with the colours given here; when its approved model sheet WD1 is attached, match that exactly)",
            "- What it is: a walking suit of heavy station armour. A tall, flat-topped bucket helm with one visor slit, set low into a thick neck ring with a brass collar; huge rounded shoulder plates; a brass gear boss on the chest; a tabard hanging to the knees; armoured thighs and big stomping boots. In its far hand a tall rectangular tower shield with a brass rim, a brass boss in the middle and vents at its foot. In its near hand a heavy, two-faced war hammer on a long wrapped haft with brass bands.",
            "- How it moves: enormous and slow, every step a stomp that shakes it. It keeps the shield in front of it, toward the hero; its back is open. The overhead slam is its one big blow: a long, heavy wind-up with the hammer raised high, then the hammer driven straight down into the floor. The tabard swings and settles after every move.",
            "- Size: about 264 px tall from the soles to the top of the helm, at this cell size, the same in every cell; about 200 px wide with the shield. It is by far the biggest enemy: drawn at this size, it shows at 1.65 times the hero's height in the game.",
            "- Colours (these replace the design's): the armour pale steel #A9AAB0 (shadow #76777F) with brass trim and rivets #B08A3E; rust only as a few small, flat patches #8A5A36, never painted grime; the tabard mustard #B8902A (shadow #8A6A1C) with a darker band #7A5C17; the hammer's haft wrapped dark brown #4A2E22 with brass bands #B08A3E and its head dark iron #4A4A52 with brass bands; the shield pale steel with a brass rim and boss; the boots near-black iron #2A2A30; the visor slit flat amber #F5B847.",
            _NEVER_PAINT,
            "- Never: wine red, crimson or teal-green anywhere (the design's red tabard becomes mustard above), painted grime or texture, a cast shadow.",
        ],
    },
}

TEXT = {
    "store": "emberwake-foe-motion-book",
    "rules": [
        "STYLE AND TECHNICAL RULES (they apply to everything in this request)",
        "Project: \"Emberwake\", an original 2D side-view roguelite action-platformer for the browser, set in a derelict deep-space station: rusted decks and dark teal-green service corridors, lit by embers and ghost-light. These images become the game's animation frames of one of its enemies, which fight its hero, a sturdy black cat in a wine-red robe, so the technical rules matter as much as the look.",
        "",
        "Look",
        "- A clean, hand-inked, cel-shaded 2D illustration matching the attached design in every shape and detail, with the colours this prompt gives: bold, even dark outlines, flat colour fills with one hard-edged shadow tone per colour and at most a small highlight, simple shapes that read at a small size. Wear and rust are a few flat, hard-edged patches, never painted texture or grime. No soft gradients or airbrushing. NOT pixel art: no pixel grid, no blocky pixels, no dithering.",
        "- A dark outline #0E0D12 round the whole figure and its main shapes, one even weight: {outline}.",
        "- View: an orthographic camera, like a 2D platformer: no perspective, no camera tilt, no floor plane. It faces right in a three-quarter side view, as in the attached design, turned a little toward the viewer so both arms and both legs read. Keep that same turn in every frame unless a frame says otherwise.",
        "- Even, neutral light from the front. No cast shadows, no ground shadows, no rim light, no glow, no bloom: the game adds all light.",
        "- Readability: it is seen against dark teal-green walls, fighting a hero in wine red. Never use wine red, crimson or teal-green on it; its main shapes are lighter and warmer than a dark teal wall, so it reads at a glance.",
        "- Colours: exactly the palette this prompt gives. Never use pure green #00FF00, pure red #FF0000 or pure blue #0000FF anywhere: the game reserves them as markers.",
        "",
        "Canvas",
        "- Exact canvas: {canvas}.",
        "- Background: fully transparent (alpha) PNG. Never paint a checkerboard, paper texture, white, a dark backdrop or a scene behind it. If transparency is impossible, use one flat pure blue #0000FF background with no gradient, noise, shadow or glow.",
        "- No grid lines, frames, borders, labels, numbers, captions, swatches, logos, signatures or watermarks. No text of any kind, except the talisman's made-up glyphs.",
        "- No other characters, creatures or scenery.",
    ],
    "motion": [
        "THE MOTION STANDARD: FLUID AND EASY TO READ (stiff sheets are rejected)",
        "- These frames play in order at 60 frames per second. The number before each frame is how many ticks (sixtieths of a second) it shows for.",
        "- Every frame is a new drawing: no two frames on the sheet are copies, even in a held pose. In a hold something still moves: a breath, the cloth, a strap, a charm, an antenna.",
        "- In-betweens: each frame sits between its neighbours. Apart from a smear frame, no part of it jumps more than about a quarter of its height from one frame to the next.",
        "- Ease in and out: frames bunch up where a motion starts and stops and spread out in its fast middle. In an attack the fastest frame is one deliberate painted smear of the striking part, part of the drawing, not a blur over everything.",
        "- Overlap and follow-through: the loose parts (cloth, the hood's tail, the talisman, straps, the bell, antennae, the wing tails, the tabard) lag one or two frames behind the body and overshoot when it stops.",
        "- Weight: each enemy has its own weight, as its character text says. Squash on landings and impacts, stretch on lunges, keeping the volume the same.",
        "- Arcs: heads, hands, feet and weapon tips travel on curves, never in straight lines.",
        "- Legs: both legs read as two separate shapes in every frame.",
        "- Silhouette: every key pose reads if filled solid black.",
        "- ATTACKS ARE TELEGRAPHED: the player must see every attack coming. Its wind-up is the biggest, clearest silhouette on the sheet and is held for as long as the frame timings say; then a fast release, the hit at full extension, and a slow, open recovery (the moment the player strikes back).",
        "- Loops: the last frame leads back into the first without a hitch, as if the sheet went round forever.",
    ],
    "styleLock": [
        "MATCH ITS DESIGN",
        "- The attached design is canon for its shapes, proportions and details; this prompt is canon for its colours and its size. When its approved model sheet is attached, match that exactly.",
        "- Draw it by hand in the inked, cel-shaded style. Do not build it from vector shapes or repeated copies of one part, never add soft painted shading or grime, and never turn it into pixel art.",
    ],
    "fxLock": [
        "EFFECTS RULES",
        "- Paint every effect as flat, graphic cel-style shapes in white and pale grey on a fully transparent canvas: the game tints and lights each one.",
        "- Only the effect: no character, no weapon, no outlines, no background.",
    ],
    "sheet": [
        "SHEET RULES",
        "- Cells are {cell}×{cell} px: 4 columns × {rows} rows. One frame per cell, left to right, top to bottom, in the order listed.",
        "- One fixed camera, the same scale in every cell. It faces RIGHT in every cell unless a frame says otherwise.",
        "- {place}. Moves across the room show as poses, not as travel across the cell: the game moves it.",
        "- Nothing crosses a cell edge; keep {clear} px clear.",
    ],
}


def card(id, group, who, file, title, about, canvas, attach, text, ticks=None, model=False, pilot=False, line=LINE, still=False):
    return {"id": id, "group": group, "who": who, "file": file, "title": title, "about": about,
            "canvas": canvas, "game": REF if model else GAME[who], "attach": attach, "outline": line, "text": text,
            "ticks": ticks, "model": model, "pilot": pilot, "still": still}


def frames(task, rows):
    """A task line, a blank, then numbered frames: rows are (ticks, words)."""
    out = [task, ""]
    for i, (t, words) in enumerate(rows, 1):
        out.append("%d. (%d) %s" % (i, t, words) if t is not None else "%d. %s" % (i, words))
    return out


def views(task, rows):
    out = [task, ""]
    for i, words in enumerate(rows, 1):
        out.append("%d. %s" % (i, words))
    return out


def pieces(who, model, figure, rows):
    """A sheet of the pieces a killing blow cuts it into, one per cell."""
    return frames(
        "TASK: the pieces it is cut into when it dies, one piece per 512-px cell, left to right and top to bottom in the order listed. In the game a killing blow "
        "cuts it apart: it vanishes, and these pieces fly out with the blood, tumble, bounce, lie on the floor and fade. Draw "
        "each piece once, on its own, at exactly the scale of the approved model sheet %s (so the pieces would fit back "
        "together into %s), in the same colours, outlines and cel shading, in the side view of the model sheet. Each piece "
        "is centred on x = 256, y = 256 of its cell and nothing crosses the cell's edge (keep 16 px clear). Where a piece was "
        "cut from the rest, show a clean cut face: a flat dark red #5A1A1E shape with a darker rim #34100F, with the cloth "
        "torn or the metal bent round it. No blood beyond the cut faces (no splashes, drips or pools: the game adds the "
        "blood), no motion, no smear, no effects. It is dead: its eyes and any lamp are dull dark grey #4A4850, unlit. "
        "The game uses the one arm and leg for both sides, the far one darkened." % (model, figure),
        [(None, r) for r in rows])


def loop(n, t, words):
    """n frames of t ticks each, from a list of n descriptions."""
    assert len(words) == n
    return [(t, w) for w in words]


CARDS = []

# ---- First: one model sheet each ------------------------------------------------------
CARDS += [
    card("HK1", "keys", "husk", "foe_husk_model", "Model sheet: the Husk",
         "Turns design K into the game's view and colours at the game's size. Approve it before the Husk's other cards, which attach it.",
         EIGHT, ["K", "C"], views(
             "TASK: a model sheet of the Husk, one view per cell, all at the same scale with the feet on the same ground line. Three-quarter side view facing right unless a cell says otherwise.",
             [
                 "Standing in its usual pose, the view of image K: the arms held straight out in front at shoulder height, claws open, the knees bent, the talisman hanging over the mask.",
                 "Standing, seen from directly behind: the tank and its hose, the back of the cap and the coat.",
                 "Standing, seen from directly in front: the mask, the eye slit and the stitched seam, the talisman hanging to one side so the eye shows, the bell at the sash.",
                 "Mid-lurch in its walk: one stiff leg swung forward, the body tipping after it, the arms still out.",
                 "The wind-up of its claw lunge: the arms pulled back and up, the claws spread, the body coiled low, the weight on the back foot.",
                 "The lunge at full extension: the body thrown forward and low, the arms and claws reaching as far as they go, the front foot driven forward.",
                 "Staggered back by a hit: the head snapped back, the arms flung up, the talisman flying.",
                 "Cut apart, as the game breaks it when it dies: the pose of cell 1 with thin gaps where it comes apart (the head with the cap at the neck, the arms at the shoulders and elbows, the legs at the hips and knees, the tank off its back), each cut a flat dark red face.",
             ]), model=True, pilot=True),
    card("AR1", "keys", "archer", "foe_archer_model", "Model sheet: the Archer",
         "Turns design R into the game's view and colours at the game's size. Approve it before the Archer's other cards.",
         EIGHT, ["R", "C"], views(
             "TASK: a model sheet of the Archer, one view per cell, all at the same scale with the feet on the same ground line. Three-quarter side view facing right unless a cell says otherwise.",
             [
                 "Standing at ease, the view of image R: upright, the bow held low in the far hand, the near hand loose.",
                 "Standing, seen from directly behind: the hood's point and its tied tail, the cape, the quiver.",
                 "Standing, seen from directly in front: the blank face and the single eye, the brow plate, the buckle.",
                 "Mid-stride in a walk, light and upright, the bow carried low.",
                 "At full draw, aimed level: the bow held out at arm's length, the string pulled back to the cheek, an arrow nocked, the body turned side-on.",
                 "At full draw aimed up at 40 degrees, the body leaning back a little.",
                 "At full draw aimed down at 40 degrees, the body leaning forward over it.",
                 "Cut apart, as the game breaks it when it dies: the pose of cell 1 with thin gaps where it comes apart (the head at the neck, the arms at the shoulders and elbows, the legs at the hips and knees, the bow and the quiver loose), each cut a flat dark red face.",
             ]), model=True, pilot=True),
    card("MO1", "keys", "moth", "foe_moth_model", "Model sheet: the Moth",
         "Turns design M into the game's view and colours at the game's size. Approve it before the Moth's other cards.",
         EIGHT, ["M", "C"], views(
             "TASK: a model sheet of the Moth, one view per cell, all at the same scale with the body's middle at x = 256, y = 256 unless a cell says otherwise. Three-quarter side view facing right unless a cell says otherwise.",
             [
                 "Hovering with the wings raised high above its back, the view of image M.",
                 "Hovering with the wings swept down below its body.",
                 "Seen from directly in front: the round head and the caged lamp mouth, both antennae, the ruff, the wings spread to both sides.",
                 "Seen from directly behind: the banded abdomen, the wings spread, the tails hanging.",
                 "Rearing back to spit: the head tipped back, the lamp mouth open wide, the abdomen curled under.",
                 "Struck and tumbling: the wings crumpled, the body twisted, the antennae flung back.",
                 "Seen from directly above, the wings spread flat: the shape of all four wings and their coins and tails.",
                 "Cut apart, as the game breaks it when it dies: the pose of cell 1 with thin gaps where it comes apart (the head at the neck, the abdomen at the waist, each wing at its root), each cut a flat dark red face.",
             ]), model=True, pilot=True),
    card("WD1", "keys", "warden", "foe_warden_model", "Model sheet: the Warden",
         "Turns design W into the game's view and colours at the game's size. Approve it before the Warden's other cards.",
         EIGHT, ["W", "C"], views(
             "TASK: a model sheet of the Warden, one view per cell, all at the same scale with the feet on the same ground line. Three-quarter side view facing right unless a cell says otherwise.",
             [
                 "Standing guard, the view of image W: the tower shield in front toward the right, the hammer hanging in the near hand with its head near the floor.",
                 "Standing, seen from directly behind: the back of the helm and the shoulders, the tabard's back, the open back the hero can strike, the shield's edge showing past it.",
                 "Standing, seen from directly in front: the helm and the visor slit, the gear boss on the chest, the shield held to one side so the body shows.",
                 "Mid-stomp in its walk: one huge boot lifted, the shield kept forward.",
                 "Braced behind the shield: the shield pushed forward, the body crouched low behind it, the helm just showing over its rim.",
                 "The slam's wind-up: the hammer raised high overhead and behind the helm in the near hand, the shield swung low and aside on the far arm, the body leaning back, the front foot planted.",
                 "The slam's impact: the hammer driven down into the floor in front of it, the body bent over it, the knees bent.",
                 "Cut apart, as the game breaks it when it dies: the pose of cell 1 with thin gaps where it comes apart (the helm at the neck, a shoulder plate, the arms at the shoulders and elbows, the legs at the hips and knees, the shield and the hammer loose), each cut a flat dark red face.",
             ]), model=True, pilot=True, line=LINE_BIG),
]

HK = ["K", "Your approved HK1"]
AR = ["R", "Your approved AR1"]
MO = ["M", "Your approved MO1"]
WD = ["W", "Your approved WD1"]

# ---- The Husk ---------------------------------------------------------------------------
CARDS += [
    card("HK2", "husk", "husk", "foe_husk_idle", "Husk: idle (loop)",
         "Standing where it is, waiting. It sways stiffly; its loose parts never quite stop.",
         EIGHT, HK, frames("TASK: the Husk's idle, a seamless loop. It stands in its usual pose, the arms out in front, and barely moves its body: all the life is in a stiff sway and the parts that hang from it.", [
             (8, "The arms out at shoulder height, the claws loose; the weight on both feet; the talisman hanging straight."),
             (8, "The body sways a little forward from the ankles; the talisman lags, still hanging back against the mask."),
             (8, "At the front of the sway; the talisman swings out in front of the mask; the bell swings forward."),
             (8, "It jerks once at the neck, the head twitching to one side; the claws twitch."),
             (8, "The head settles back; the body sways back toward centre; the talisman swings back."),
             (8, "At the back of the sway; the arms dip a little and the claws curl; the bell swings back."),
             (8, "The arms lift back up, stiffly, in one jerk; the sleeves lag."),
             (8, "Returning to frame 1's pose; the talisman and the bell settle, leading into frame 1."),
         ]), ticks=64),
    card("HK3", "husk", "husk", "foe_husk_walk", "Husk: shamble (loop)",
         "Its patrol, 2.1 cells a second: a stiff, lurching walk with the arms out. Two steps.",
         EIGHT, HK, frames("TASK: the Husk's walk, a seamless loop of two steps. Stiff and lurching, the knees barely bending, the arms out in front the whole time, the body tipping from side to side. The feet stay planted under it, never sliding: the game moves it.", [
             (6, "Contact: the near leg forward, its heel down, the far leg behind; the body upright, the arms out."),
             (6, "Down: the weight drops onto the near leg with a jolt, the knee buckling a little; the talisman and the bell jump."),
             (6, "Passing: the far leg swings through stiffly, hardly bending; the body tips toward the near side."),
             (6, "Up: it rises onto the near foot, the body lurching forward after the leg; the sleeves lag."),
             (6, "Contact: the far leg forward, its heel down, the near leg behind; the mirror of frame 1."),
             (6, "Down: the weight drops onto the far leg with a jolt; the talisman swings the other way."),
             (6, "Passing: the near leg swings through stiffly; the body tips toward the far side."),
             (6, "Up: rising onto the far foot, the body lurching forward, leading into frame 1."),
         ]), ticks=48),
    card("HK4", "husk", "husk", "foe_husk_chase", "Husk: chase (loop)",
         "When it has seen the hero it lurches after them at 5.7 cells a second, faster than the hero walks: a stiff, loping run, the arms reaching.",
         EIGHT, HK, frames("TASK: the Husk's chase, a seamless loop of two strides. A stiff, loping run, leaning forward, the arms reaching straight out in front, the claws open. Both feet leave the floor for a moment in each stride. The talisman and the coat's tail stream back.", [
             (4, "Contact: the near foot strikes the floor far in front, the body leaning forward, the arms reaching."),
             (4, "Down: the weight lands on the near leg, the knee bending, the body dipping; the talisman flicks up."),
             (4, "Push: the near leg drives back, the far knee comes through stiffly, the body rising."),
             (4, "Flight: both feet off the floor, the body at its highest, the arms still out, the coat streaming."),
             (4, "Contact: the far foot strikes far in front; the mirror of frame 1."),
             (4, "Down: the weight lands on the far leg, the body dipping."),
             (4, "Push: the far leg drives back, the near knee comes through."),
             (4, "Flight: both feet off the floor, leading into frame 1."),
         ]), ticks=32),
    card("HK5", "husk", "husk", "foe_husk_notice", "Husk: it sees the hero",
         "The moment it notices the hero, before it gives chase: a jerk of the head and the arms snapping up. It tells the player they have been seen.",
         EIGHT, HK, frames("TASK: the Husk noticing the hero, once (not a loop). From its idle pose it jerks to attention.", [
             (2, "The idle pose, the arms a little low."),
             (2, "The head jerks up toward the right; the talisman flips up off the mask."),
             (2, "The body straightens with a jolt; the arms start to rise."),
             (3, "The arms snap up straight out in front, the claws spread wide; the talisman flies up."),
             (3, "Overshoot: the arms past level, the body leaning back a little."),
             (3, "The arms settle back to shoulder height; the body leans forward toward the hero."),
             (2, "The talisman falls back over the mask; the bell swings."),
             (3, "Leaning forward, ready to chase: the first pose of its chase."),
         ]), ticks=20),
    card("HK6", "husk", "husk", "foe_husk_lunge", "Husk: claw lunge",
         "Its attack. A 26-tick wind-up the player reads and answers, a lunge that throws it forward, then a long, open recovery.",
         TWELVE, HK, frames("TASK: the Husk's claw lunge, once (not a loop). It stays in place in the cell; the game throws it forward during frames 6 to 8.", [
             (4, "Wind-up starts: it stops dead, the arms still out, the body leaning back."),
             (5, "The arms draw back and up, the claws curling; the weight goes onto the back foot."),
             (5, "The arms high and back past its head, the claws spread wide; the body coils lower."),
             (6, "The wind-up held, at its clearest: crouched low and coiled, the arms raised high behind it, the claws spread, the talisman lifted; the biggest silhouette on the sheet."),
             (6, "Still held, trembling: the claws flex once; everything about to spring."),
             (2, "Release: a smear of both arms and claws sweeping down and forward, the body uncoiling and stretching forward."),
             (3, "Contact: at full reach, the body thrown forward and low, the arms and claws as far forward as they go, the front foot driven forward, the back leg straight behind."),
             (5, "Overshoot: the claws past the target and down toward the floor, the body over-balanced, the talisman whipping forward."),
             (6, "Recovery: off balance, the arms hanging low and limp, the body hunched over its front leg; open to a counter."),
             (8, "It drags the back foot in, still hunched, the arms swinging."),
             (8, "It straightens stiffly, the arms rising back up in jerks."),
             (9, "Back in its usual pose, the arms out, the talisman settling: the first pose of its chase."),
         ]), ticks=67),
    card("HK7", "husk", "husk", "foe_husk_hurt", "Husk: hurt, and stunned",
         "Frames 1 to 4 when a blow staggers it (12 ticks); frames 5 to 8 loop while it is stunned, which can last a second and a half.",
         EIGHT, HK, frames("TASK: the Husk struck, then stunned. Frames 1 to 4 play once when it is hit from the right; frames 5 to 8 are a seamless loop of it dazed.", [
             (3, "The blow lands: the head snapped back, the body bent back from the waist, the arms flung up."),
             (3, "Knocked back a step: the back foot slides back, the talisman flying up off the mask."),
             (3, "Rebounding: the body comes forward again, the arms dropping."),
             (3, "Back near its usual pose, the arms not quite up."),
             (12, "Dazed: the arms hanging low and slack, the head lolling to one side, the knees sagging; the talisman hangs crooked."),
             (12, "The head lolls the other way; the body sways; the bell swings."),
             (12, "The arms twitch up halfway and fall again; the rotor disc on the cap wobbles."),
             (12, "Swaying back, leading into frame 5."),
         ]), ticks=60),
    card("HK8", "husk", "husk", "foe_husk_pieces", "Husk: pieces, for its death",
         "In the game a killing blow cuts it apart: it vanishes and these pieces fly out with the blood, tumble, bounce, lie on the floor and fade. One piece per cell.",
         EIGHT, HK, pieces("husk", "HK1", "its 188-px figure", [
             "Its head: the mask-helmet with its eye slit and stitched seam, the ribbed cap with the rotor disc on top, the talisman hanging from the brim, cut off at the neck.",
             "Its torso: the coat from the collar to the hem, the sash and the bell at the waist, cut at the neck, the shoulders and the hips.",
             "The breathing tank with a length of torn ribbed hose, ripped off its back.",
             "An upper arm in its long, wide sleeve, cut at the shoulder and the elbow.",
             "A forearm in the end of its sleeve with its clawed metal hand, the claws spread, cut at the elbow.",
             "A thigh in its baggy trouser leg, cut at the hip and the knee.",
             "A shin with its wrap and flat shoe, cut at the knee.",
             "The cap knocked off on its own, with the rotor disc bent, and the talisman torn loose beside it, as one piece.",
         ]), still=True),
card("HK9", "husk", "husk", "foe_husk_hop", "Husk: hop chase (loop, if it hops)",
         "Only if the Husk is to hop instead of run, which you have not decided yet: one stiff, two-footed hop toward the hero.",
         EIGHT, HK, frames("TASK: the Husk hopping, a seamless loop of one hop. Both feet together, the body rigid and upright, the arms straight out in front; it hops forward on both feet at once, like a stiff corpse. It stays in place in the cell: the game moves it.", [
             (4, "Landed: both feet together on the floor, the knees bent deep, the body rigid; the talisman and the coat drop."),
             (4, "Coiling: deeper still, the arms stiff and level."),
             (4, "Springing: the knees straightening, the body rising straight up."),
             (4, "Off the floor: both feet together, the toes pointing down, the coat's hem and the talisman lagging below."),
             (4, "The top of the hop, the body rigid, the bell swinging up."),
             (4, "Coming down, the feet reaching for the floor together."),
             (4, "Touching down: both feet at once, the knees starting to bend."),
             (4, "Landing with a jolt, leading into frame 1."),
         ]), ticks=32),
]

# ---- The Archer -------------------------------------------------------------------------
def shot(id, file, title, about, aim, lean):
    return card(id, "archer", "archer", file, title, about, TWELVE, AR, frames(
        "TASK: the Archer's shot, aimed %s, once (not a loop). A slow, deliberate draw the player can watch (the game shows a thin red aiming line while it draws, and locks it at frame 7), a snap release, then a recovery. It stays in place in the cell." % aim, [
            (4, "It stops and plants its feet, turning side-on; the bow comes up in the far hand."),
            (5, "The bow raised %s at arm's length; the near hand reaches back to the quiver." % aim),
            (6, "An arrow drawn from the quiver and nocked on the string."),
            (6, "Drawing: the string pulled back halfway, the bow arm straight, %s." % lean),
            (7, "Drawing further: the string at the chin, the bow bending, the cape settling."),
            (7, "Full draw: the string at the cheek, the bow fully bent, the single eye along the arrow."),
            (7, "Locked: utterly still at full draw, the clearest silhouette on the sheet; only the hood's tail and the cape stir."),
            (8, "Still locked, the fingers tightening on the string: about to loose."),
            (2, "Release: the string snaps forward, the arrow gone, the near hand flicking back past the ear; the bow kicks in the hand."),
            (4, "Follow-through: the bow arm still out, the near hand open behind the head, the cape flicking."),
            (10, "Recovering: the bow lowering, the body turning back toward the viewer, the near hand dropping."),
            (13, "Back at ease, the bow held low: the first pose of its idle."),
        ]), ticks=79)


CARDS += [
    card("AR2", "archer", "archer", "foe_archer_idle", "Archer: idle (loop)",
         "Standing watch, patient: a slow breath, the hood's tail and the cape stirring.",
         EIGHT, AR, frames("TASK: the Archer's idle, a seamless loop. It stands upright and still, the bow low in the far hand; its body barely moves, so the breath, the cape and the hood's tail carry the life.", [
             (8, "Standing at ease, the bow low, the near hand loose."),
             (8, "Breathing in: the chest rises a little; the cape lifts."),
             (8, "The head turns a little toward the viewer, scanning; the hood's tail swings."),
             (8, "The near hand brushes the quiver's fletching, checking it."),
             (8, "The hand returns; breathing out; the cape settles."),
             (8, "The head turns back to face right; the hood's tail lags."),
             (8, "The bow shifts in the far hand, its tip swinging a little."),
             (8, "Back to frame 1's pose, leading into it."),
         ]), ticks=64),
    card("AR3", "archer", "archer", "foe_archer_walk", "Archer: walk (loop)",
         "Its patrol and how it keeps its distance: an upright, light walk, the bow carried low. Two steps.",
         EIGHT, AR, frames("TASK: the Archer's walk, a seamless loop of two steps. Upright, light and long-legged, the bow carried low in the far hand, the near arm swinging a little. The feet stay planted under it, never sliding: the game moves it.", [
             (6, "Contact: the near leg forward, its heel down, the far leg behind."),
             (6, "Down: the weight onto the near leg, the body dipping a little; the cape swings."),
             (6, "Passing: the far leg swings through, the body at its highest."),
             (6, "Up: rising onto the near toes, the far leg reaching forward."),
             (6, "Contact: the far leg forward, its heel down: the mirror of frame 1."),
             (6, "Down: the weight onto the far leg; the hood's tail swings the other way."),
             (6, "Passing: the near leg swings through."),
             (6, "Up: rising onto the far toes, leading into frame 1."),
         ]), ticks=48),
    card("AR4", "archer", "archer", "foe_archer_notice", "Archer: it sees the hero",
         "The moment it notices the hero: its head snaps round and it shifts into a stance.",
         EIGHT, AR, frames("TASK: the Archer noticing the hero, once (not a loop). From its idle pose it turns its head sharply toward the right and drops into a ready stance.", [
             (2, "The idle pose, looking a little away."),
             (2, "The head snaps round to face right; the hood's tail whips."),
             (2, "The single eye widens; the body stiffens."),
             (2, "The near hand goes to the quiver."),
             (2, "The feet shift apart into a stance; the knees bend."),
             (3, "Overshoot: crouched a little low, the bow coming up."),
             (2, "Rising into the stance, the bow held ready across the body."),
             (3, "Ready: the first pose of its shot."),
         ]), ticks=18),
    shot("AR5", "foe_archer_shot", "Archer: shot, aimed level",
         "Its attack, aimed straight at the hero: a 50-tick draw (the game's aiming line locks at frame 7), the release, a 27-tick recovery.",
         "level, straight to the right", "the body upright"),
    shot("AR6", "foe_archer_shot_up", "Archer: shot, aimed up",
         "The same shot aimed up at 40 degrees, for a hero above it. The game picks this sheet, the level one or the low one by where the hero is.",
         "up at 40 degrees above level", "the body leaning back a little under the raised bow"),
    shot("AR7", "foe_archer_shot_down", "Archer: shot, aimed down",
         "The same shot aimed down at 40 degrees, for a hero below it.",
         "down at 40 degrees below level", "the body leaning forward over the lowered bow"),
    card("AR8", "archer", "archer", "foe_archer_hurt", "Archer: hurt, and stunned",
         "Frames 1 to 4 when a blow staggers it (12 ticks); frames 5 to 8 loop while it is stunned.",
         EIGHT, AR, frames("TASK: the Archer struck, then stunned. Frames 1 to 4 play once when it is hit from the right; frames 5 to 8 are a seamless loop of it dazed.", [
             (3, "The blow lands: the head snapped back, the body bent back, the bow flung out to the side."),
             (3, "Knocked back a step, the hood's tail flying, the cape flaring."),
             (3, "Rebounding forward, the arms dropping."),
             (3, "Back near its idle pose, unsteady."),
             (12, "Dazed: hunched, the bow hanging from limp fingers, the head drooping, the knees sagging."),
             (12, "Swaying to one side; the hood's point flops."),
             (12, "Trying to straighten and failing; the bow's tip scrapes the floor."),
             (12, "Swaying back, leading into frame 5."),
         ]), ticks=60),
    card("AR9", "archer", "archer", "foe_archer_pieces", "Archer: pieces, for its death",
         "In the game a killing blow cuts it apart: these pieces fly out with the blood, tumble, bounce, lie on the floor and fade. One piece per cell.",
         EIGHT, AR, pieces("archer", "AR1", "its 228-px figure", [
             "Its head in the pointed hood with its tied tail, the blank face and the single eye, the brow plate, cut off at the neck.",
             "Its torso: the cape over the tunic, the belt, the chest strap with its buckle, cut at the neck, the shoulders and the hips.",
             "An upper arm, cut at the shoulder and the elbow.",
             "A forearm with its wrap and its hand, cut at the elbow.",
             "A thigh in its trouser leg, with the tunic's hem, cut at the hip and the knee.",
             "A shin with its wrap and flat shoe, cut at the knee.",
             "The bow, whole, its string snapped and hanging loose.",
             "The quiver, torn from its strap, with a few arrows spilling out.",
         ]), still=True),
]

# ---- The Moth ---------------------------------------------------------------------------
CARDS += [
    card("MO2", "moth", "moth", "foe_moth_hover", "Moth: hover (loop)",
         "On the wing, all the time it lives: fast wingbeats, the body bobbing. The game moves it about the room.",
         EIGHT, MO, frames("TASK: the Moth hovering, a seamless loop of one wingbeat. Fast and light; the body bobs down as the wings beat down and up as they rise; the antennae and the wing tails trail and swing.", [
             (2, "The wings raised high above its back, nearly touching; the body at its lowest."),
             (2, "The wings sweeping down, half open; the body starting to rise."),
             (2, "The wings spread wide and level, the coins showing; the tails swing back."),
             (2, "The wings swept down below the body; the body at its highest."),
             (2, "The wings at the bottom of the beat, curling; the tails flick up."),
             (2, "The wings rising, folded at the edges; the body starting to drop."),
             (2, "The wings level again on the way up, the edges trailing."),
             (2, "The wings rising high, leading into frame 1; the antennae lag."),
         ]), ticks=16),
    card("MO3", "moth", "moth", "foe_moth_spit", "Moth: spit",
         "Its attack: a 30-tick wind-up as it rears back and its lamp mouth opens, then it spits a burning glob (the game draws the glob) and recoils.",
         EIGHT, MO, frames("TASK: the Moth spitting, once (not a loop). It keeps beating its wings throughout. It stays in place in the cell; the game draws the glob it spits.", [
             (5, "It checks in the air, the wings beating hard, the head turning toward the right."),
             (6, "Rearing back: the head tipped back, the abdomen curling under, the lamp mouth starting to open."),
             (6, "Reared further: the mouth open wide, the cage bars parted; the wings held high."),
             (6, "The wind-up held, at its clearest: reared right back, the mouth gaping, the abdomen curled tight; the biggest silhouette on the sheet."),
             (7, "Still held, trembling: the antennae flat back; about to spit."),
             (2, "Spit: the head lunges forward and down, the mouth wide open toward the right, the whole body thrust forward."),
             (6, "Recoil: knocked back a little by it, the wings flaring, the mouth closing."),
             (8, "Settling back into its hover, the wings raised: the first pose of the hover."),
         ]), ticks=46),
    card("MO4", "moth", "moth", "foe_moth_hurt", "Moth: hurt, and stunned",
         "Frames 1 to 4 when a blow knocks it about (17 ticks); frames 5 to 8 loop while it is stunned, dropping and fluttering.",
         EIGHT, MO, frames("TASK: the Moth struck, then stunned. Frames 1 to 4 play once when it is hit from the right; frames 5 to 8 are a seamless loop of it dazed in the air.", [
             (4, "The blow lands: the body knocked back and tumbling, the wings crumpled."),
             (4, "Spinning half over, the wings flapping wildly."),
             (4, "Righting itself, the wings beating unevenly."),
             (5, "Back near its hover, wobbling."),
             (12, "Dazed: the wings beating weakly and out of step, the body sagging, the antennae drooping."),
             (12, "Tipping to one side, one wing dragging."),
             (12, "A feeble double beat, the body lifting a little."),
             (12, "Sagging again, leading into frame 5."),
         ]), ticks=65),
    card("MO5", "moth", "moth", "foe_moth_pieces", "Moth: pieces, for its death",
         "In the game a killing blow cuts it apart: its body and wings fly out with the blood, tumble, flutter down, lie on the floor and fade. One piece per cell.",
         EIGHT, MO, pieces("moth", "MO1", "its 152-px wingspan", [
             "Its head: the round head with the caged lamp mouth and both antennae, cut off at the neck.",
             "Its thorax with the fluffy ruff and the six thin legs curled under it, cut at the neck and the waist, the wings torn away.",
             "Its banded abdomen, cut at the waist.",
             "A whole forewing, with its coin eyespot and its orange edge, torn off at the root.",
             "A whole hindwing with its long trailing tail, torn off at the root.",
             "The outer half of a forewing, torn across.",
             "The outer half of a hindwing with its tail, torn across.",
             "One antenna on its own, bent.",
         ]), still=True),
]

# ---- The Warden -------------------------------------------------------------------------
CARDS += [
    card("WD2", "warden", "warden", "foe_warden_idle", "Warden: idle (loop)",
         "Standing guard behind its shield: a slow, heavy breath that lifts its shoulders.",
         EIGHT, WD, frames("TASK: the Warden's idle, a seamless loop. It stands guard, the shield in front toward the right, the hammer hanging in the near hand; it is huge and nearly still, breathing slowly and heavily.", [
             (9, "Standing guard: the shield in front, the hammer's head near the floor."),
             (9, "Breathing in: the shoulders lift, the helm rises a little."),
             (9, "At the top of the breath; the tabard lifts."),
             (9, "The hammer's head sways forward a little in the hand."),
             (9, "Breathing out: the shoulders sink, the helm settles."),
             (9, "At the bottom of the breath; the tabard settles."),
             (9, "The shield shifts a little, re-gripped."),
             (9, "Back to frame 1's pose, leading into it."),
         ]), ticks=72),
    card("WD3", "warden", "warden", "foe_warden_walk", "Warden: stomp (loop)",
         "Its walk, 1.4 cells a second: slow, heavy stomps, the shield always in front. Two steps.",
         EIGHT, WD, frames("TASK: the Warden's walk, a seamless loop of two heavy steps. Each step is a stomp: the boot lifted, then planted hard, the body jolting. The shield stays in front, the hammer swings a little. The feet stay planted under it, never sliding: the game moves it.", [
             (9, "Contact: the near boot planted forward, the far one behind; the shield forward."),
             (9, "Down: the weight crashes onto the near leg, the whole body jolting down; the tabard jumps."),
             (9, "Passing: the far boot lifted high and swung through, the body rising."),
             (9, "Up: the far boot reaching forward, the body leaning over the shield."),
             (9, "Contact: the far boot planted forward: the mirror of frame 1."),
             (9, "Down: the weight crashes onto the far leg, the body jolting; the hammer swings."),
             (9, "Passing: the near boot lifted high and swung through."),
             (9, "Up: the near boot reaching forward, leading into frame 1."),
         ]), ticks=72),
    card("WD4", "warden", "warden", "foe_warden_notice", "Warden: it sees the hero",
         "The moment it notices the hero: it turns its helm, raises the shield and sets its feet.",
         EIGHT, WD, frames("TASK: the Warden noticing the hero, once (not a loop). From its idle pose it turns its helm sharply toward the right, raises the shield and sets its feet.", [
             (3, "The idle pose, the helm turned a little away."),
             (3, "The helm turns to face right; the visor slit toward the hero."),
             (3, "The shield starts to come up."),
             (3, "The shield up and forward, the body turning behind it."),
             (4, "The feet stamp apart into a wide stance; the body jolts down."),
             (4, "The hammer lifted a little, ready."),
             (3, "Settling into the stance; the tabard swings."),
             (4, "Ready: the first pose of its stomp."),
         ]), ticks=27),
    card("WD5", "warden", "warden", "foe_warden_block", "Warden: block",
         "A blow from the front strikes its shield: frames 1 to 4 are the impact (13 ticks), frames 5 to 8 bring it back to guard.",
         EIGHT, WD, frames("TASK: the Warden blocking a blow on its shield, once (not a loop). The blow comes from the right and hits the shield; the game adds the sparks. It stays in place in the cell.", [
             (2, "Braced behind the shield, the shield pushed forward."),
             (3, "Impact: the shield jolts back against it, the body rocking back, the boots grinding."),
             (4, "Pushed back on its heels, the shield tilted, the helm ducked behind it."),
             (4, "Pushing back: the body leaning into the shield, the shield straightening."),
             (4, "The shield pushed forward again, firm."),
             (4, "The body rising from the crouch."),
             (5, "Standing behind the shield, the hammer re-gripped."),
             (5, "Back in its guard: the first pose of its stomp."),
         ]), ticks=31),
    card("WD6", "warden", "warden", "foe_warden_slam", "Warden: hammer slam",
         "Its attack, the big one: a 38-tick wind-up with the hammer high overhead (the player's warning), the slam into the floor, then a 57-tick recovery, its longest opening.",
         SIXTEEN, WD, frames("TASK: the Warden's overhead hammer slam, once (not a loop). It stays in place in the cell; the game adds the dust and the shake.", [
             (4, "Wind-up starts: the shield swings low and aside on the far arm; the near hand grips the hammer's haft tight."),
             (5, "The hammer swinging up past the shield, the body turning to face right."),
             (5, "The hammer rising past its shoulder, the body leaning back."),
             (6, "The hammer overhead, the near arm straight up."),
             (6, "The wind-up at its clearest: the hammer high overhead and tipped back behind the helm, the body arched back, the front boot planted, the tabard swinging back: the biggest silhouette on the sheet."),
             (6, "Held: the hammer at the top, trembling; the helm tilts up to it."),
             (6, "Still held, the weight shifting forward onto the front boot: about to come down."),
             (2, "Release: a smear of the hammer coming down in a great arc in front of it, the body hinging forward."),
             (3, "Impact: the hammer's head driven into the floor in front of it, at about x = 420, the haft angled down, the body bent over it, the knees bent, the whole figure squashed down."),
             (6, "The hammer still in the floor, the body rebounding up a little from the jolt; the tabard flies forward."),
             (8, "Recovery: bent over the hammer, the head down, heaving; open to a counter."),
             (9, "Still bent over, it starts to drag the hammer back out of the floor."),
             (10, "The hammer lifted free, its head swinging low; the body straightening."),
             (10, "Straightening up, the hammer back in the near hand, its head near the floor."),
             (10, "The shield coming back up in front on the far arm."),
             (10, "Back in its guard: the first pose of its stomp."),
         ]), ticks=106, line=LINE_BIG),
    card("WD7", "warden", "warden", "foe_warden_hurt", "Warden: hurt, and stunned",
         "Frames 1 to 4 when a blow from behind staggers it (10 ticks); frames 5 to 8 loop while it is stunned, which lasts nearly two seconds.",
         EIGHT, WD, frames("TASK: the Warden struck, then stunned. Frames 1 to 4 play once when it is hit from behind, on its open back; frames 5 to 8 are a seamless loop of it dazed.", [
             (2, "The blow lands on its back: the body jolts forward, the helm snapping forward."),
             (2, "Lurching forward a step, the shield swinging out to the side."),
             (3, "Rocking back upright, the hammer swinging."),
             (3, "Back near its guard pose, the shield not quite in front."),
             (15, "Dazed: the shield sagging low to its side, the hammer's head on the floor, the helm drooping, the knees bent."),
             (15, "Swaying heavily to one side; the tabard swings."),
             (15, "The helm lolls; the shield's foot drags on the floor."),
             (15, "Swaying back, leading into frame 5."),
         ]), ticks=70, line=LINE_BIG),
    card("WD8", "warden", "warden", "foe_warden_break", "Warden: guard broken",
         "Enough blows on the shield break its guard: the shield is knocked wide and it staggers, open, into the stunned loop of WD7.",
         EIGHT, WD, frames("TASK: the Warden's guard breaking, once (not a loop). The last blow strikes the shield from the right and knocks it aside; the game shows the word BREAK and sparks. It ends in the first pose of its stunned loop (WD7 frame 5).", [
             (2, "The blow lands on the shield: the shield knocked hard to the side, the arm flung out."),
             (3, "The shield swung wide open, the body twisted, the chest and the gear boss exposed."),
             (3, "Staggering back a step, the hammer dragging."),
             (4, "Off balance, rocking back on its heels, the helm tipped back."),
             (4, "Another step back, the shield hanging low and wide."),
             (5, "Catching itself, the knees bending."),
             (5, "Sagging, the shield's foot on the floor."),
             (6, "Dazed: the first pose of its stunned loop (WD7 frame 5)."),
         ]), ticks=32, line=LINE_BIG),
    card("WD9", "warden", "warden", "foe_warden_pieces", "Warden: pieces, for its death",
         "In the game a killing blow cuts it apart: the armour, the shield and the hammer fly out with the blood, tumble, clang, lie on the floor and fade. One piece per cell.",
         TWELVE, WD, pieces("warden", "WD1", "its 264-px figure", [
             "Its helm: the flat-topped bucket helm with its visor slit and the thick neck ring with its brass collar, cut off at the neck.",
             "Its torso: the breastplate, where the gear boss was torn off (it is piece 12), the top of the tabard, cut at the neck, the shoulders and the hips.",
             "One huge rounded shoulder plate, torn off.",
             "An upper arm in its armour, cut at the shoulder and the elbow.",
             "A forearm in its gauntlet with the armoured hand, cut at the elbow.",
             "A thigh in its armour with a strip of the tabard, cut at the hip and the knee.",
             "A shin with its big stomping boot, cut at the knee.",
             "A torn length of the mustard tabard, on its own.",
             "The tower shield, whole, dented, its rim bent at one corner.",
             "The war hammer, whole, on its long wrapped haft.",
             "A broken plate of armour, buckled, a few rivets sprung.",
             "The brass gear boss, torn off the chest, with a bent tooth.",
         ]), still=True, line=LINE_BIG),
]
