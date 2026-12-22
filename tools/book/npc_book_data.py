"""The cards of the NPCs' Design Book: the prompts for SOL, card by card.

The rest stop's three keepers, the Temperer (a smith: he works on the hero's arms), the Old Hand (he teaches knacks)
and the Stoker (he takes the kindling the hero carries), are drawn in code today. They stay station people, as they
are now, redrawn in the Cat's clean, hand-inked, cel-shaded style. This first book asks SOL for four takes on each, side
by side, so the creative lead can pick one; the model sheets and the motion (idle loops, talking, working) follow in a
second book, written from the picks.

Sizes in the game, against the Cat's 82 px: the Temperer 104 px, the Old Hand 120 px (to the top of the hood), the
Stoker 88 px to the top of the hat. Friends glow cool (ice white, cyan, pale blue); every enemy has an amber eye.
"""

FOUR = "2048×1024 px, 4 columns × 1 row of 512 × 1024-px cells"
ROWS = {FOUR: 1}

LINE = "5 px at this canvas size"

_NEVER_PAINT = "- The glowing parts are painted as flat colour, as this text gives them; the game adds the glow and the light."
_FRIEND = ("- He is a friend: a keeper of the rest stop, met between fights. Calm, open, at rest, a little worn and kind; "
           "never menacing or lurching like the enemies, never armed for a fight.")
_COOL = ("- Light: his lights are cool (ice white, cyan, pale blue), as given below. Never amber or orange eyes or visor: "
         "the enemies all have an amber eye, and the player tells friend from foe by it.")
_NEVER = "- Never: wine red or crimson (the Cat's colours), teal-green (the walls), amber eyes, pure green, red or blue, a cast shadow, a background."

WHO = {
    "smith": {
        "place": "",
        "text": [
            "THE CHARACTER: THE TEMPERER, the rest stop's smith (attached image N, left, shows what he is and carries today, drawn crudely in code: use it for his parts, never for his look)",
            "- What he is: a broad, heavy-set station smith, a head taller than the hero and twice as wide. A rounded welding helm hides his whole face, with one wide visor slit across it. A thick leather apron from chest to shins over soot-dark work clothes, a heavy belt, big leather gauntlets, heavy boots. He carries a smith's hammer. The anvil he works at is drawn separately later: do not draw an anvil.",
            _FRIEND,
            "- Size: about 700 px tall from the soles to the top of the helm, at this cell size, the same in every cell; no wider than 440 px with the hammer.",
            "- Colours: the work clothes soot charcoal #3A3D46 (shadow #282A31); the apron tan leather #9A6A3E (shadow #6E4A2A) with stitched edges #5A3C22; the gauntlets and belt dark leather #6E4A2A; buckles and rivets brass #B08A3E; the helm dark iron #4A4E58 (shadow #34373F) with brass trim; the boots near-black #1E1D22; the hammer's head steel #9AA4B8 on a wooden haft #8A6A48.",
            "- The visor slit is flat ice white #DDF0FF.",
            _COOL,
            _NEVER_PAINT,
            _NEVER,
        ],
    },
    "tutor": {
        "place": "",
        "text": [
            "THE CHARACTER: THE OLD HAND, who teaches the hero knacks (attached image N, middle, shows what he is and carries today, drawn crudely in code: use it for his parts, never for his look)",
            "- What he is: a tall, thin, old station hand in a long coat that widens to the hem and a deep hood. His face is lost in the hood's shadow but for two small points of light for eyes. He leans on a tall pole held in his near hand, and from a crook at its top hangs a caged lamp. A long scarf or sash crosses his chest. Old, patient, a little stooped, every line of him long.",
            _FRIEND,
            "- Size: about 820 px tall from the soles to the top of the hood, at this cell size, the same in every cell; the pole and the lamp may rise to y = 60, never higher; no wider than 440 px.",
            "- Colours: the coat dusty indigo #4A5874 (shadow #36405A) with darker seams #2A3246; the hood the same indigo, its inside near-black #07080C; the scarf pale cream #E6DCC2 (shadow #BDB298) with two thin indigo stripes; the pole weathered wood #6C5A44 with iron bands #3A3D46; the lamp's cage dark iron #2A2C33; the hand pale grey-beige #C9B89A.",
            "- The eyes are two small flat cyan points #9FF5E0; the lamp's glass flat pale cyan #D8FFF4 shading to #58D8C0 at its foot.",
            _COOL,
            _NEVER_PAINT,
            _NEVER,
        ],
    },
    "stoker": {
        "place": "",
        "text": [
            "THE CHARACTER: THE STOKER, who takes the kindling the hero brings (attached image N, right, shows what he is and carries today, drawn crudely in code: use it for his parts, never for his look)",
            "- What he is: a short, wide, sturdy station stoker, about the hero's height, under a broad-brimmed hat pulled low so his face is in shadow but for two small points of light for eyes. A long, heavy robe with a cloth band at the waist. On his back, strapped on like a pack and rising above his hat, a squat iron stove: a riveted drum with a grille on its side where its fire shows through the slats, and a short chimney. In his hand a long iron poker. Bent a little forward under the stove's weight, steady and good-humoured.",
            _FRIEND,
            "- Size: about 540 px tall from the soles to the top of the hat, at this cell size, the same in every cell; the stove's chimney may rise to about 660 px; no wider than 460 px with the stove and the poker.",
            "- Colours: the robe warm grey-brown #6E5C4E (shadow #4E4036); the hat a lighter brown felt #8A7664 (shadow #66564A); the waist band steel blue #3A5484; the straps dark leather #4A3A2C; the stove dark iron #3A3D46 (shadow #282A31) with brass rivets #B08A3E; the poker steel #8A92A6 with a pale tip #D8ECFF.",
            "- The eyes are two small flat pale blue points #CFE6FF; the fire through the grille's slats flat white #F4FBFF shading to pale blue #A8D0FF and #5A86D8 at the bottom (a cold ghost-fire, never orange).",
            _COOL,
            _NEVER_PAINT,
            _NEVER,
        ],
    },
}

TEXT = {
    "store": "emberwake-npc-design-book",
    "rules": [
        "STYLE AND TECHNICAL RULES (they apply to everything in this request)",
        "Project: \"Emberwake\", an original 2D side-view roguelite action-platformer for the browser, set in a derelict deep-space station: rusted decks and dark teal-green service corridors, lit by embers and ghost-light. Its hero is a sturdy black cat in a wine-red robe (attached image A). Between the levels he rests at a workshop kept by three station people; these images are design options for one of them.",
        "",
        "Look",
        "- The same clean, hand-inked, cel-shaded 2D style as the hero in image A: bold, even dark outlines, flat colour fills with one hard-edged shadow tone per colour and at most a small highlight, simple shapes that read at a small size. Wear and rust are a few flat, hard-edged patches, never painted texture or grime (image H, a machine from the same station, shows the metal and the wear). No soft gradients or airbrushing. NOT pixel art: no pixel grid, no blocky pixels, no dithering.",
        "- A dark outline #0E0D12 round the whole figure and its main shapes, one even weight: {outline}.",
        "- View: an orthographic camera, like a 2D platformer: no perspective, no camera tilt, no floor plane. He faces right in a three-quarter side view, turned a little toward the viewer so both arms and both legs read, like the hero in image A.",
        "- Even, neutral light from the front. No cast shadows, no ground shadows, no rim light, no glow, no bloom: the game adds all light.",
        "- Readability: he is seen against dark teal-green walls beside a hero in wine red. His main shapes are lighter and warmer than a dark teal wall, so he reads at a glance. Image S shows how big he stands beside the hero in the game.",
        "",
        "Canvas",
        "- Exact canvas: {canvas}.",
        "- Background: fully transparent (alpha) PNG. Never paint a checkerboard, paper texture, white, a dark backdrop or a scene behind him. If transparency is impossible, use one flat pure blue #0000FF background with no gradient, noise, shadow or glow.",
        "- No grid lines, frames, borders, labels, numbers, captions, swatches, logos, signatures or watermarks. No text of any kind.",
        "- No other characters, creatures or scenery.",
    ],
    "motion": [],
    "styleLock": [
        "DESIGN RULES",
        "- Four different designs of the same character, one per cell, each a full, finished drawing. They share his role, his size and his palette; they differ in the ways each cell gives, so there is a real choice between them.",
        "- In every cell he stands at rest, the soles on the line y = 980, the body centred on x = 256 of its cell, the same scale in all four. Nothing crosses a cell's edge: keep 20 px clear.",
        "- Draw him by hand in the inked, cel-shaded style. Do not build him from vector shapes or copies of one part, never add soft painted shading or grime, and never turn him into pixel art.",
    ],
    "fxLock": [],
    "sheet": [],
}

N = ["N", "A", "S", "H"]


def card(id, who, file, title, about, text):
    return {"id": id, "group": "designs", "who": who, "file": file, "title": title, "about": about,
            "canvas": FOUR, "game": GAME[who], "attach": N, "outline": LINE, "text": text,
            "ticks": None, "model": True, "pilot": id == "TP0", "still": False}


def takes(task, rows):
    out = [task, ""]
    for i, words in enumerate(rows, 1):
        out.append("%d. %s" % (i, words))
    return out


GAME = {
    "smith": "104 px tall beside the Cat's 82, at the anvil in the workshop",
    "tutor": "120 px tall to the hood, the lamp higher, a few steps from the Temperer",
    "stoker": "88 px tall to the hat, the stove above it, just inside the rest stop's door",
}

CARDS = [
    card("TP0", "smith", "npc_temperer_designs", "Four designs: the Temperer",
         "Four takes on the smith, from today's domed helm and long apron to heavier and older versions. Pick one, or parts of several.",
         takes("TASK: four designs of the Temperer, one per cell, each standing at rest with the hammer, facing right.",
               [
                   "Closest to today's: a smooth domed welding helm with one long, narrow visor slit; a long apron from chest to shins; the hammer resting on his shoulder.",
                   "Heavier: a squared, riveted welding helm with a thick flip-up visor plate, its slit lower and wider; sleeves rolled to the elbow over huge forearms in long gauntlets; a shorter, split apron with tool loops; the hammer hanging in his hand, its head by his boot.",
                   "Older and rounder: a big round belly under the apron, a little stooped; a padded welding hood of leather and canvas falling to the shoulders, with a small round lens for a visor; a heavy coat with patched elbows under the apron; the hammer held in both hands across his front.",
                   "Industrial: a welding helm built onto a collar ring, with a hose to a small tank on his back; padded shoulder guards; the apron of riveted leather plates; tongs hanging from his belt; the hammer held up a little, as if about to work.",
               ])),
    card("OH0", "tutor", "npc_oldhand_designs", "Four designs: the Old Hand",
         "Four takes on the teacher with the lamp pole, from today's deep hood and long coat to lighter and stranger versions. Pick one, or parts of several.",
         takes("TASK: four designs of the Old Hand, one per cell, each standing at rest with the lamp pole, facing right.",
               [
                   "Closest to today's: a deep pointed hood, a long coat widening to the hem, the scarf crossed over his chest and tied at the side; the pole straight, the lamp hanging from a crook at the top.",
                   "Wrapped: a long scarf wound round the hood and the neck many times, its tails hanging to his knees; a shorter coat over long trousers and wrapped shins; the pole bent like a shepherd's crook, the lamp swinging from it.",
                   "Stooped and very old: bent far forward over the pole, leaning his weight on it with both hands; the hood falling over his brow; a long beard showing below it, pale grey #C9C4B8; the coat's hem frayed into long strips.",
                   "Tall and upright, almost priestly: a high, stiff hood with a ridge down its middle; a long coat with a high collar and a row of small brass buttons #B08A3E; the scarf hanging straight down his front like a stole; the lamp held up a little, the pole planted beside him.",
               ])),
    card("SK0", "stoker", "npc_stoker_designs", "Four designs: the Stoker",
         "Four takes on the stoker with the stove on his back, from today's broad hat and long robe to rounder and stranger versions. Pick one, or parts of several.",
         takes("TASK: four designs of the Stoker, one per cell, each standing at rest with the stove on his back and the poker, facing right.",
               [
                   "Closest to today's: a broad, round-brimmed hat with a low crown; a long robe to the ankles; a round iron drum stove with a grille of horizontal slats and a short straight chimney; the poker held out a little in front.",
                   "Rounder and friendlier: a short, round body; a conical hat with a wide brim; a quilted robe; a pot-bellied stove with a round door window instead of slats and a crooked chimney with a little cap; the poker leaned on his shoulder.",
                   "Working: the robe tucked up into the waist band over sturdy trousers and boots; a hat with its brim turned up at one side; a tall, narrow boiler stove with two chimneys and a pressure gauge on its side; a coal shovel hanging from the stove's frame; the poker held down by his side.",
                   "Wanderer: a hat with a very wide, drooping brim and a cloth hanging from its back over his neck; a long hooded cloak over the robe; a small square stove with a grille, strapped high on a wooden pack frame with bundles of kindling tied round it; the poker used as a walking stick.",
               ])),
]
