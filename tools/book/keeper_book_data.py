"""The cards of the Keepers' Motion Book: the prompts for SOL, card by card.

The second NPC book, written from the creative lead's picks in the NPCs' Design Book: the Temperer (TP0, cell 3), the
Stoker (SK0, cell 4) and the Old Hand (a design of the lead's own). Each gets a model sheet and five moves the game
will play: an idle loop, the work he does while no one is near, a greeting when the hero comes close, a talking loop
while his menu is open, and the one-shot when the hero takes what he offers. The Temperer's anvil and the workshop's
other props are one sheet of their own, so the Temperer can be drawn without it and work at the one the game places.

Every sheet is drawn at 60 frames a second (the number before each frame is how many sixtieths it shows for). The
keepers do not fight, so their moves are slow and easy to read; a gesture's key pose is its biggest, clearest shape.
"""

EIGHT = "2048×1024 px, 4 columns × 2 rows of 512-px cells"
TWELVE = ("2048×1536 px, 4 columns × 3 rows of 512-px cells. If SOL cannot make that size, "
          "make frames 1–8 on a 2048×1024 sheet and 9–12 on a second, saved with _a and _b")
ROWS = {EIGHT: 2, TWELVE: 3}

REF = "Reference only"
LINE = "4 px at this canvas size"

GAME = {
    "temperer": "Shown at 104 px tall in the game (0.26 of the drawing), the anvil beside him",
    "oldhand": "Shown at 120 px tall in the game (0.30 of the drawing)",
    "stoker": "Shown at 110 px tall to the chimney in the game (0.28 of the drawing)",
    "props": "Delivered and in the game: the anvil 42 px tall, the rest at the same scale",
}

_NEVER_PAINT = "- The glowing parts are painted as flat colour, as his design has them; the game adds the glow and the light."
_FRIEND = "- He is a friend, a keeper of the rest stop met between fights: calm, kind, a little worn. Never menacing; nothing he holds is raised as a weapon at the viewer."
_NEVER = "- Never: wine red or crimson (the hero's colours), teal-green (the walls), pure green, red or blue, a cast shadow, a background, any other figure."

WHO = {
    "temperer": {
        "place": "The point between his feet is at x = 190, y = 487 in every cell, and his soles rest on that line; his body stays centred on x = 190 (a little left of the model sheet's middle, to leave room for the anvil). His anvil stands to his right but is drawn separately and never appears in these frames: its face is level at y = 327 from x = 300 to x = 440, and every blow lands there, at about x = 365. The hammer may rise as high as y = 20 and reach as far as x = 495, never further",
        "text": [
            "THE CHARACTER: THE TEMPERER, the rest stop's smith (match attached image T, his approved design, exactly: its shapes, proportions, colours and details; when his approved model sheet TP1 is attached, match that exactly)",
            "- What he is: an older, round, heavy-set station smith. A padded hood of tan leather and canvas, stitched with crosses, falls to his shoulders; his face is hidden behind it and a dark mask, with one round brass-rimmed lens for an eye. A long dark coat patched with tan and brown squares, a stitched tan leather apron from chest to shins, brass buttons, big dark gloves, heavy boots. He works with a two-handed smith's hammer with a steel head and a wooden haft.",
            "- How he moves: heavy and unhurried, with a craftsman's sureness: he plants his feet, his belly and shoulders carry the weight, and the hammer does the work. His hood's lappets and the apron's hem swing and settle after every move.",
            "- Size: about 395 px tall from the soles to the top of the hood, at this cell size, the same in every cell, as in his approved model sheet TP1.",
            "- The lens is flat pale ice blue, as in his design.",
            _FRIEND, _NEVER_PAINT, _NEVER,
        ],
    },
    "oldhand": {
        "place": "The point between his feet is at x = 256, y = 487 in every cell, and his soles rest on that line; his body stays centred on x = 256. His cane stands to his right, its foot on the ground near x = 340. Nothing may rise above y = 20 or reach past x = 495",
        "text": [
            "THE CHARACTER: THE OLD HAND, who teaches the hero knacks (match attached image O, his approved design, exactly: its shapes, proportions, colours and details; when his approved model sheet OH1 is attached, match that exactly)",
            "- What he is: a tall, old station hand under a deep black hood, his face a long leather beak mask with two brass-rimmed pale cyan lenses. A layered black coat with capes at the shoulders, brass toggles and studs; a high collar and a wrapped cowl. His near hand is bone white, jointed like a mannequin's, with pale cyan fingertips, and he holds it out open, palm up. His far hand rests on the crook of a black cane. Black boots with brass studs.",
            "- How he moves: slow, patient and precise, every move long and smooth, the beak leading the head. He leans a little on the cane and never hurries. The capes and the coat's tails lag behind and settle after every move.",
            "- Size: about 400 px tall from the soles to the top of the hood, at this cell size, the same in every cell, as in his approved model sheet OH1.",
            "- The lenses and fingertips are flat pale cyan, as in his design.",
            _FRIEND, _NEVER_PAINT, _NEVER,
        ],
    },
    "stoker": {
        "place": "The point between his feet is at x = 280, y = 487 in every cell, and his soles rest on that line; his body stays centred on x = 280. The stove on his back is to the left, its chimney rising to about y = 90. The poker may reach as far as x = 495 and the stove as far as x = 20, never further",
        "text": [
            "THE CHARACTER: THE STOKER, who takes the kindling the hero brings (match attached image K, his approved design, exactly: its shapes, proportions, colours and details; when his approved model sheet SK1 is attached, match that exactly)",
            "- What he is: a short, sturdy station stoker under a broad, drooping brown felt hat with patches, his face in its shadow but for two small pale blue eyes. A slate-blue scarf knotted at his throat, a long hooded brown cloak over a robe, a brass ring at the chest. On his back, on a wooden pack frame lashed with rope, a square iron stove with brass corners, a grille on its side where a cold blue fire shows through, and a chimney; bundles of kindling tied to the frame below it. In his hand an iron poker with a hooked end.",
            "- How he moves: steady and good-humoured, bent a little under the stove's weight, his steps short. The hat's brim bobs, the scarf's ends and the cloak swing, and the kindling bundles jostle after every move.",
            "- Size: about 400 px tall from the soles to the top of the chimney (about 330 px to the top of the hat), at this cell size, the same in every cell, as in his approved model sheet SK1.",
            "- The eyes are flat pale blue and the fire through the grille flat white and pale blue, as in his design: a cold ghost-fire, never orange.",
            _FRIEND, _NEVER_PAINT, _NEVER,
        ],
    },
    "props": {
        "place": "",
        "text": [
            "THE PROPS: THE TEMPERER'S WORKSHOP (match the style, metal and wear of attached images T and H)",
            "- What they are: the smith's tools and the workshop's furniture on a derelict station, heavy, worn and well used, built from riveted iron plate, brass and old wood.",
            "- Colours: dark iron #4A4E58 (shadow #34373F), steel #9AA4B8, brass #B08A3E, old wood #6C5A44 (shadow #4E4032), leather #6E4A2A, rust as a few flat patches #8A5A36. The hot metal is flat orange #FF8A3A shading to pale yellow #FFF0B0 at its hottest.",
            "- Never: chains, cables or wires hanging loose; wine red, crimson or teal-green; a cast shadow; a background.",
        ],
    },
}

TEXT = {
    "store": "emberwake-keeper-motion-book",
    "rules": [
        "STYLE AND TECHNICAL RULES (they apply to everything in this request)",
        "Project: \"Emberwake\", an original 2D side-view roguelite action-platformer for the browser, set in a derelict deep-space station: rusted decks and dark teal-green service corridors, lit by embers and ghost-light. Its hero is a sturdy black cat in a wine-red robe (attached image A). Between the levels he rests at a workshop kept by three station people; these images become the game's animation frames of one of them, so the technical rules matter as much as the look.",
        "",
        "Look",
        "- A clean, hand-inked, cel-shaded 2D illustration matching the attached design in every shape, colour and detail: bold, even dark outlines, flat colour fills with one hard-edged shadow tone per colour and at most a small highlight, simple shapes that read at a small size. Wear is a few flat, hard-edged patches, never painted texture or grime. No soft gradients or airbrushing. NOT pixel art: no pixel grid, no blocky pixels, no dithering.",
        "- A dark outline #0E0D12 round the whole figure and its main shapes, one even weight: {outline}.",
        "- View: an orthographic camera, like a 2D platformer: no perspective, no camera tilt, no floor plane. He faces right in a three-quarter side view, as in his design, turned a little toward the viewer so both arms and both legs read. Keep that same turn in every frame unless a frame says otherwise.",
        "- Even, neutral light from the front. No cast shadows, no ground shadows, no rim light, no glow, no bloom: the game adds all light.",
        "",
        "Canvas",
        "- Exact canvas: {canvas}.",
        "- Background: fully transparent (alpha) PNG. Never paint a checkerboard, paper texture, white, a dark backdrop or a scene behind it. If transparency is impossible, use one flat pure blue #0000FF background with no gradient, noise, shadow or glow.",
        "- No grid lines, frames, borders, labels, numbers, captions, swatches, logos, signatures or watermarks. No text of any kind.",
        "- No comic marks: no motion lines, speech ticks, sparkles, sweat drops or emotion symbols round him.",
        "- No other characters, creatures or scenery.",
    ],
    "motion": [
        "THE MOTION STANDARD: FLUID, CALM AND EASY TO READ (stiff sheets are rejected)",
        "- These frames play in order at 60 frames per second. The number before each frame is how many ticks (sixtieths of a second) it shows for.",
        "- Every frame is a new drawing: no two frames on the sheet are copies, even in a held pose. In a hold something still moves: a breath, the cloth, a strap, the hood, the beak, the scarf.",
        "- In-betweens: each frame sits between its neighbours. No part of him jumps more than about a quarter of his height from one frame to the next, except the hammer's head at the fastest moment of a blow, drawn as one deliberate painted smear.",
        "- Ease in and out: frames bunch up where a motion starts and stops and spread out in its middle.",
        "- Overlap and follow-through: the loose parts (hoods, capes, coats, the apron, the scarf, the kindling) lag one or two frames behind the body and overshoot when it stops.",
        "- Weight: each keeper has his own weight, as his character text says. Squash a little when weight lands, keeping the volume the same.",
        "- Arcs: heads, hands and tool tips travel on curves, never in straight lines.",
        "- GESTURES READ: he is shown only about 110 px tall, so every gesture is big and clear. The key pose of each move is its biggest, clearest silhouette, held for the ticks the frames give.",
        "- Loops: the last frame of a loop leads back into the first without a hitch. A one-shot starts and ends on the pose of his idle's first frame, so the game can join it to the idle.",
    ],
    "styleLock": [
        "MATCH HIS DESIGN",
        "- The attached design is canon for his shapes, proportions, colours and details. When his approved model sheet is attached, match that exactly.",
        "- Draw him by hand in the inked, cel-shaded style. Do not build him from vector shapes or repeated copies of one part, never add soft painted shading or grime, and never turn him into pixel art.",
    ],
    "fxLock": [],
    "sheet": [
        "SHEET RULES",
        "- Cells are {cell}×{cell} px: 4 columns × {rows} rows. One frame per cell, left to right, top to bottom, in the order listed.",
        "- One fixed camera, the same scale in every cell. He faces RIGHT in every cell unless a frame says otherwise.",
        "- {place}. He does not travel across the cell: the game moves nothing, and his feet stay put.",
        "- Nothing crosses a cell edge; keep {clear} px clear.",
    ],
}


def card(id, group, who, file, title, about, canvas, attach, text, ticks=None, model=False, pilot=False, still=False):
    return {"id": id, "group": group, "who": who, "file": file, "title": title, "about": about,
            "canvas": canvas, "game": REF if model else GAME[who], "attach": attach, "outline": LINE, "text": text,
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


def loop(n, t, words):
    assert len(words) == n
    return [(t, w) for w in words]


def timed(ticks, words):
    assert len(ticks) == len(words)
    return list(zip(ticks, words))


TP = ["T", "Your approved TP1"]
OH = ["O", "Your approved OH1"]
SK = ["K", "Your approved SK1"]
GREET = [6, 6, 7, 8, 10, 8, 7, 8]

CARDS = []

# ---- First: one model sheet each, and the workshop's props --------------------------------
CARDS += [
    card("TP1", "keys", "temperer", "keeper_temperer_model", "Model sheet: the Temperer",
         "Turns your design T into the game's sheet: the same man from every side the moves need, at the sheets' scale. Approve it before his other cards, which attach it.",
         EIGHT, ["T", "A", "G"], views(
             "TASK: a model sheet of the Temperer, one view per cell, all at the same scale with the feet on the same ground line (y = 480), centred on x = 170. Three-quarter side view facing right unless a cell says otherwise. No anvil in any cell.",
             [
                 "At rest, the view of image T: the hammer held in both hands across his front, its head to the right.",
                 "Seen from directly behind: the back of the padded hood and its stitching, the coat's patches, the apron's ties.",
                 "Seen from directly in front: the hood, the mask and the brass lens, the apron, the gloves.",
                 "Turned toward the viewer to greet: the lens looking out of the picture, one gloved hand raised open, the hammer hanging in the other.",
                 "The hammer raised high over his shoulder and behind his head in both hands, ready to strike down to the right.",
                 "The hammer brought down to the right, its head level at y = 356 at x = 340, where the anvil's face will be; his body bent over it.",
                 "Talking: the hammer's head resting on the ground by his right boot, his far hand on its haft, his near hand open in a gesture.",
                 "His head and the hood alone, larger, at three times this scale, centred in the cell: the lens, the mask, the stitching (a detail view only, not used in the game).",
             ]), model=True, pilot=True),
    card("OH1", "keys", "oldhand", "keeper_oldhand_model", "Model sheet: the Old Hand",
         "Turns your design O into the game's sheet, at the sheets' scale. Approve it before his other cards.",
         EIGHT, ["O", "A", "G"], views(
             "TASK: a model sheet of the Old Hand, one view per cell, all at the same scale with the feet on the same ground line (y = 490), centred on x = 230. Three-quarter side view facing right unless a cell says otherwise.",
             [
                 "At rest, the view of image O: leaning a little on the cane in his far hand, the bone-white near hand held out open, palm up.",
                 "Seen from directly behind: the hood, the layered capes, the coat's tails, the cane past his side.",
                 "Seen from directly in front: the beak mask and both lenses, the toggles down the coat, the open hand.",
                 "Turned toward the viewer to greet: the beak and lenses looking out of the picture, the head bowed a little, the open hand held out toward the viewer.",
                 "Studying his palm: the open hand raised close to his lenses, the beak tilted down over it.",
                 "Teaching: the open hand raised high, palm up, the arm straight, the beak lifted after it.",
                 "Talking: the open hand turned in a small gesture at chest height, the beak turned toward the viewer.",
                 "His head and the hood alone, larger, at three times this scale, centred in the cell: the beak, the lenses, the stitching (a detail view only, not used in the game).",
             ]), model=True, pilot=True),
    card("SK1", "keys", "stoker", "keeper_stoker_model", "Model sheet: the Stoker",
         "Turns your design K into the game's sheet, at the sheets' scale. Approve it before his other cards.",
         EIGHT, ["K", "A", "G"], views(
             "TASK: a model sheet of the Stoker, one view per cell, all at the same scale with the feet on the same ground line (y = 490), centred on x = 290. Three-quarter side view facing right unless a cell says otherwise.",
             [
                 "At rest, the view of image K: the stove on its pack frame on his back to the left, leaning on the hooked poker in his near hand.",
                 "Seen from directly behind: the pack frame, the stove's back, the rope lashings and the kindling bundles, his hat's brim over them.",
                 "Seen from directly in front: the hat's brim and the pale eyes under it, the knotted scarf, the brass ring, the frame's straps over his shoulders.",
                 "Turned toward the viewer to greet: a finger tipping the hat's brim up, the eyes looking out of the picture.",
                 "Reaching back over his far shoulder with his free hand for a stick of kindling from the bundle on the frame.",
                 "Holding out his open free hand toward the viewer, palm up, to take something.",
                 "Talking: the poker's foot on the ground, his free hand open in a gesture.",
                 "The stove alone, larger, at twice this scale, centred in the cell: its grille and the blue fire behind it, the brass corners, the chimney, the frame and the kindling (a detail view only, not used in the game).",
             ]), model=True, pilot=True),
    card("WS1", "keys", "props", "keeper_workshop_props", "The workshop's props: the anvil and the rest",
         "The Temperer's anvil, drawn once on its own so he can work at the one the game places, with the bar he works on and a few pieces to furnish the workshop.",
         EIGHT, ["T", "H", "G"], frames(
             "TASK: the workshop's props, one per 512-px cell, left to right and top to bottom in the order listed, all at the scale of the Temperer in image T drawn 300 px tall (so the anvil comes to about his hip). Each stands on the line y = 480, centred on x = 256 of its cell, side view, the same three-quarter turn as image T. Nothing crosses a cell's edge (keep 16 px clear).",
             [(None, w) for w in [
                 "The anvil on its block: a heavy dark iron anvil with a horn to the right, its flat face about 150 px long and level at y = 356, on a thick block of old wood bound with iron bands. Nothing on its face.",
                 "The bar he works, cold: a short bar of dark iron, about 120 px long and 14 px thick, lying flat, centred on x = 256, y = 256 (it lies on the anvil in the game).",
                 "The same bar, hot: the same shape, its right two thirds glowing flat orange #FF8A3A shading to pale yellow #FFF0B0 at its tip, centred on x = 256, y = 256.",
                 "A quench tub: a squat iron-banded wooden tub of dark water, its rim at y = 380.",
                 "A tool rack: a short wooden stand with three hammers and a pair of tongs resting in it, about 220 px tall.",
                 "A grinding wheel: a round stone on an iron frame with a foot treadle, about 240 px tall.",
                 "A crate of scrap: an open wooden crate of bent plates, bolts and old blades, about 140 px tall.",
                 "A coal bin: a riveted iron bin of black coal with a small shovel standing in it, about 160 px tall.",
             ]]), still=True),
]

# ---- The Temperer ---------------------------------------------------------------------------
CARDS += [
    card("TP2", "temperer", "temperer", "keeper_temperer_idle", "Temperer: idle (loops)",
         "Standing at rest between jobs: he breathes, shifts his weight and looks over the hammer. It loops for as long as nothing else plays.",
         EIGHT, TP, frames(
             "TASK: the Temperer's idle, a loop of 8 frames, 2 seconds round. The pose of model sheet cell 1, the hammer held across his front; slow breathing that lifts his belly and shoulders, a weight shift from foot to foot, the hood's lappets settling.",
             loop(8, 15, [
                 "The pose of model sheet cell 1, breathed out.",
                 "Breathing in: the belly and shoulders lift a little, the hammer's head rises with them.",
                 "Full breath: his head turns a little to look down along the hammer's head.",
                 "Breathing out, the weight easing onto his back foot.",
                 "Breathed out, settled on the back foot, the apron's hem swinging back.",
                 "Breathing in again, his head turning back level.",
                 "The weight moving back to the middle, the hood's lappets swinging.",
                 "Settling into frame 1.",
             ])), ticks=120, pilot=True),
    card("TP3", "temperer", "temperer", "keeper_temperer_work", "Temperer: at the anvil (loops)",
         "While the hero is away he works the bar on his anvil: lift, strike, turn, again. The blow lands on frame 9, where the game rings the anvil and throws the sparks.",
         TWELVE, TP, frames(
             "TASK: the Temperer hammering at his anvil, a loop of 12 frames. The anvil is not drawn: it stands to his right, and every blow lands on its face, level at y = 327 at about x = 365. Turned toward it, side-on to the right, his feet planted wide.",
             timed([10, 9, 8, 8, 8, 10, 5, 3, 6, 7, 5, 5], [
                 "The hammer's head resting on the anvil's face (y = 327, x = 365), both hands on the haft, his body bent over it.",
                 "Lifting: the hammer coming up off the face, his back straightening.",
                 "The hammer at chest height, swinging up and back.",
                 "The hammer at his shoulder, his weight moving back.",
                 "The hammer high over his shoulder, behind his head, his body leaning back, the lens looking at the anvil.",
                 "The top of the swing, held: the hammer at its highest (no higher than y = 20), his whole body coiled.",
                 "The swing coming down hard, the body leaning over.",
                 "The fastest moment: a smear of the hammer's head down to the anvil's face.",
                 "THE BLOW: the head lands flat on the anvil's face at y = 327, x = 365; his body bent over it, his knees bent, the hood's lappets thrown forward.",
                 "A small rebound: the hammer bounces up a hand's width, the apron swinging forward.",
                 "He turns the work with a small twist of his wrists, the hammer's head near the face.",
                 "Settling the head back onto the face, leading into frame 1.",
             ])), ticks=84, pilot=True),
    card("TP4", "temperer", "temperer", "keeper_temperer_greet", "Temperer: greeting (once)",
         "When the hero comes close: he looks up from his work, rests the hammer and raises a hand. Plays once, then the idle.",
         EIGHT, TP, frames(
             "TASK: the Temperer greeting the hero, 8 frames, played once. It starts on the pose of his idle's first frame and ends back on it.",
             timed(GREET, [
                 "The pose of his idle's first frame.",
                 "His head lifts, the lens turning toward the viewer.",
                 "He lowers the hammer, its head swinging down to the ground by his right boot.",
                 "His near hand comes off the haft and rises, open.",
                 "THE GREETING, held: turned toward the viewer, the lens looking out of the picture, the gloved hand raised open beside his hood, the hammer standing on its head beside him.",
                 "A small nod, the hood dipping.",
                 "The hand coming down to the haft.",
                 "Lifting the hammer back across his front, into the idle's first pose.",
             ])), ticks=60),
    card("TP5", "temperer", "temperer", "keeper_temperer_talk", "Temperer: talking (loops)",
         "While his menu is open: he leans on the hammer and talks with his free hand. It loops until the menu closes.",
         EIGHT, TP, frames(
             "TASK: the Temperer talking, a loop of 8 frames. The pose of model sheet cell 7: the hammer's head on the ground by his right boot, his far hand on its haft, turned a little toward the viewer.",
             loop(8, 9, [
                 "The pose of model sheet cell 7, his near hand open at his belly.",
                 "The hand rising, palm up, as he makes a point.",
                 "The hand at chest height, his head tilting.",
                 "The hand turning over, palm down, a short chop.",
                 "The hand coming back toward his chest, his head nodding.",
                 "A shrug: his shoulders up, the hand open to the side.",
                 "The shoulders down, the hood settling.",
                 "The hand lowering into frame 1.",
             ])), ticks=72),
    card("TP6", "temperer", "temperer", "keeper_temperer_temper", "Temperer: the tempering blow (once)",
         "When he works on the hero's arms: one great two-handed blow on the anvil, then he lifts the work to the light to look it over. The blow lands on frame 7.",
         TWELVE, TP, frames(
             "TASK: the Temperer's tempering blow, 12 frames, played once. The anvil is not drawn: its face is level at y = 327 at about x = 365, to his right. It starts and ends on the pose of his idle's first frame.",
             timed([8, 8, 10, 12, 14, 4, 3, 8, 10, 10, 9, 8], [
                 "The pose of his idle's first frame.",
                 "He turns to the anvil, the hammer coming up in both hands.",
                 "The hammer rising higher than in his work, over his head.",
                 "The hammer high over his head and behind it, his back arched, up on his toes.",
                 "THE TOP, held: the biggest pose on the sheet, the hammer as high as it goes (no higher than y = 20), his whole round body stretched up; the pose of model sheet cell 5.",
                 "The fastest moment: a smear of the hammer's head down to the anvil.",
                 "THE BLOW: the head lands on the anvil's face at y = 327, x = 365; his body bent over it, his knees deep, his weight driven down.",
                 "Holding the blow, the hood's lappets and the apron thrown forward.",
                 "He lets the hammer rest, his near hand lifting the work off the anvil.",
                 "He holds the work up before his lens to look it over, his head tilted.",
                 "A slow, satisfied nod.",
                 "Back to the pose of his idle's first frame.",
             ])), ticks=104),
]

# ---- The Old Hand ---------------------------------------------------------------------------
CARDS += [
    card("OH2", "oldhand", "oldhand", "keeper_oldhand_idle", "Old Hand: idle (loops)",
         "Leaning on his cane, the open hand held out: he breathes, the beak turns slowly, the capes stir.",
         EIGHT, OH, frames(
             "TASK: the Old Hand's idle, a loop of 8 frames, 2 seconds round. The pose of model sheet cell 1; slow breathing, the open hand rising and falling a little with it, the beak turning slowly, the capes and the coat's tails stirring.",
             loop(8, 15, [
                 "The pose of model sheet cell 1, breathed out.",
                 "Breathing in: the shoulders and capes lift a little, the open hand rises.",
                 "Full breath: the beak turns a little toward the open hand.",
                 "Breathing out, leaning more on the cane.",
                 "Breathed out, the open hand lowest, the capes settling.",
                 "Breathing in again, the beak turning back level.",
                 "The beak lifting a little, looking ahead.",
                 "Settling into frame 1.",
             ])), ticks=120, pilot=True),
    card("OH3", "oldhand", "oldhand", "keeper_oldhand_work", "Old Hand: studying his palm (loops)",
         "While the hero is away he studies something in his open palm, turning it to the light. The game floats a small cyan light in his palm.",
         TWELVE, OH, frames(
             "TASK: the Old Hand studying his palm, a loop of 12 frames, 2 seconds round. Draw nothing in the palm: the game adds a small light there.",
             loop(12, 10, [
                 "The pose of model sheet cell 1.",
                 "The open hand starting to rise toward his face.",
                 "The hand at chest height, the beak dipping to meet it.",
                 "The pose of model sheet cell 5: the palm close before his lenses, the beak tilted over it.",
                 "He tilts his head the other way, studying it.",
                 "He turns the palm a little toward himself.",
                 "Leaning closer, the lenses almost touching the fingertips.",
                 "Drawing back a little, the head tilting, considering.",
                 "A slow nod, as if he has understood something.",
                 "The hand starting to lower, still open.",
                 "The hand at chest height, the beak lifting.",
                 "Settling into frame 1.",
             ])), ticks=120),
    card("OH4", "oldhand", "oldhand", "keeper_oldhand_greet", "Old Hand: greeting (once)",
         "When the hero comes close: he turns his beak toward him, bows his head and holds out his open hand. Plays once, then the idle.",
         EIGHT, OH, frames(
             "TASK: the Old Hand greeting the hero, 8 frames, played once. It starts on the pose of his idle's first frame and ends back on it.",
             timed(GREET, [
                 "The pose of his idle's first frame.",
                 "The beak turning toward the viewer, the lenses catching up after it.",
                 "His back straightening a little on the cane.",
                 "The open hand reaching forward.",
                 "THE GREETING, held: the pose of model sheet cell 4, the beak and lenses looking out of the picture, the head bowed, the open hand held out toward the viewer.",
                 "Rising from the bow, the capes settling forward.",
                 "The hand drawing back.",
                 "Into the pose of his idle's first frame.",
             ])), ticks=60),
    card("OH5", "oldhand", "oldhand", "keeper_oldhand_talk", "Old Hand: talking (loops)",
         "While his menu is open: he talks slowly, the beak bobbing, the open hand turning in small gestures.",
         EIGHT, OH, frames(
             "TASK: the Old Hand talking, a loop of 8 frames. The pose of model sheet cell 7: turned a little toward the viewer, the cane hand still.",
             loop(8, 9, [
                 "The pose of model sheet cell 7.",
                 "The open hand turning palm up, the beak dipping.",
                 "The hand lifting, the beak rising with it.",
                 "The hand turning in a small circle, palm out.",
                 "The beak tilting, the fingers curling a little.",
                 "The hand opening again, palm up, a small offering.",
                 "A slow nod, the beak dipping.",
                 "Settling into frame 1.",
             ])), ticks=72),
    card("OH6", "oldhand", "oldhand", "keeper_oldhand_teach", "Old Hand: passing on a knack (once)",
         "When the hero learns a knack: he raises his open hand high, then sweeps it forward to the hero. The game sends the cyan light from his palm on frame 6.",
         EIGHT, OH, frames(
             "TASK: the Old Hand passing on a knack, 8 frames, played once. Draw nothing in the palm: the game adds the light. It starts and ends on the pose of his idle's first frame.",
             timed([8, 8, 10, 12, 6, 6, 8, 10], [
                 "The pose of his idle's first frame.",
                 "The open hand starting to rise, the beak lifting after it.",
                 "The hand rising past his shoulder.",
                 "THE OFFER, held: the pose of model sheet cell 6, the open hand raised high, palm up, the arm straight, the beak lifted toward it, the capes thrown back.",
                 "The hand sweeping forward and down toward the viewer, the body leaning after it.",
                 "THE GIFT: the open hand held out toward the viewer at chest height, fingers spread, the beak pointing the same way.",
                 "He straightens, the capes swinging forward and settling.",
                 "Into the pose of his idle's first frame.",
             ])), ticks=68),
]

# ---- The Stoker -----------------------------------------------------------------------------
CARDS += [
    card("SK2", "stoker", "stoker", "keeper_stoker_idle", "Stoker: idle (loops)",
         "Leaning on his poker under the stove's weight: he breathes, sways a little, the hat's brim bobs.",
         EIGHT, SK, frames(
             "TASK: the Stoker's idle, a loop of 8 frames, 2 seconds round. The pose of model sheet cell 1; slow breathing, a gentle sway under the stove's weight, the hat's brim bobbing, the scarf's ends and the kindling stirring.",
             loop(8, 15, [
                 "The pose of model sheet cell 1, breathed out.",
                 "Breathing in: the shoulders lift, the stove rising with them.",
                 "Full breath: swaying a little forward onto the poker.",
                 "Breathing out, the hat's brim dipping.",
                 "Breathed out, swaying a little back, the kindling bundles jostling.",
                 "Breathing in again, the brim lifting.",
                 "Swaying back to the middle, the scarf's ends swinging.",
                 "Settling into frame 1.",
             ])), ticks=120, pilot=True),
    card("SK3", "stoker", "stoker", "keeper_stoker_work", "Stoker: feeding the stove (loops)",
         "While the hero is away he feeds the stove on his back: a stick of kindling from the bundle, in at the grate. The game flares the fire on frame 9.",
         TWELVE, SK, frames(
             "TASK: the Stoker feeding the stove on his back, a loop of 12 frames. Draw the fire as in his design in every frame: the game makes it flare.",
             timed([10, 8, 8, 8, 8, 10, 8, 8, 8, 10, 10, 12], [
                 "The pose of model sheet cell 1.",
                 "His free hand letting go and reaching back toward the bundle on the frame.",
                 "Reaching back over his far shoulder, his arm bent up behind his head, his fingers at the kindling bundle tied on the frame (a pose the model sheet does not show: draw it new).",
                 "Pulling a stick of kindling from the bundle.",
                 "Bringing the stick round over his shoulder, his head turning to look back at the stove.",
                 "Hooking the poker on the stove's little grate door and pulling it open.",
                 "Pushing the stick in at the open door.",
                 "The stick going in, his hand at the door.",
                 "Swinging the door shut with the poker, his head still turned to the stove.",
                 "Turning back to the front, patting his hands together.",
                 "His hand returning to the poker, the stove settling on his back.",
                 "Settling into frame 1.",
             ])), ticks=108),
    card("SK4", "stoker", "stoker", "keeper_stoker_greet", "Stoker: greeting (once)",
         "When the hero comes close: he looks up from under his brim and tips his hat. Plays once, then the idle.",
         EIGHT, SK, frames(
             "TASK: the Stoker greeting the hero, 8 frames, played once. It starts on the pose of his idle's first frame and ends back on it.",
             timed(GREET, [
                 "The pose of his idle's first frame.",
                 "His head lifting, the brim rising, the eyes showing under it.",
                 "Turning toward the viewer, his free hand rising.",
                 "His finger reaching the hat's brim.",
                 "THE GREETING, held: the pose of model sheet cell 4, the brim tipped up with one finger, the eyes looking out of the picture.",
                 "A small nod, the brim coming down.",
                 "The hand lowering to the poker.",
                 "Into the pose of his idle's first frame.",
             ])), ticks=60),
    card("SK5", "stoker", "stoker", "keeper_stoker_talk", "Stoker: talking (loops)",
         "While his menu is open: he talks with his free hand, nodding, the poker tapping the floor.",
         EIGHT, SK, frames(
             "TASK: the Stoker talking, a loop of 8 frames. The pose of model sheet cell 7, turned a little toward the viewer.",
             loop(8, 9, [
                 "The pose of model sheet cell 7.",
                 "The free hand rising, palm up.",
                 "A nod, the brim dipping.",
                 "The poker lifting a little off the floor.",
                 "The poker tapping down, the kindling jostling.",
                 "The free hand waving toward the stove behind him.",
                 "The hand coming back, the brim lifting.",
                 "Settling into frame 1.",
             ])), ticks=72),
    card("SK6", "stoker", "stoker", "keeper_stoker_take", "Stoker: taking the kindling (once)",
         "When the hero hands over his kindling: the Stoker holds out his hand, takes it, and feeds it straight into the stove. The game flares the fire on frame 7.",
         EIGHT, SK, frames(
             "TASK: the Stoker taking the hero's kindling, 8 frames, played once. Draw nothing in his hand: the game adds the kindling's light. It starts and ends on the pose of his idle's first frame.",
             timed([8, 8, 10, 8, 8, 8, 10, 10], [
                 "The pose of his idle's first frame.",
                 "His free hand coming forward.",
                 "THE TAKE, held: the open hand held out toward the viewer at chest height, palm UP and cupped to receive, not raised like a wave (a pose the model sheet does not show: draw it new).",
                 "The hand closing, his head nodding.",
                 "Swinging the closed hand back over his far shoulder toward the stove.",
                 "His hand at the stove's grate, his head turned to it.",
                 "The hand opening at the grate, letting it go in.",
                 "Turning back to the front with a pleased nod, into the pose of his idle's first frame.",
             ])), ticks=70),
]
