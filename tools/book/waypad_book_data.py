"""The cards of the waystone book: the prompts for SOL for the waystone pad, card by card.

The waystone is a low dais set in the floor (game/waypad.ts). Asleep, a ring set into its top barely glows; when
the hero comes near, a column of light rises out of the ring and lights its base. The game draws the light (the
column, the rings climbing it, the motes, the glow on the walls); these cards ask SOL only for the pad, painted
twice: asleep, then the same picture with its lights on, so the two line up to the pixel and the game can turn
the lights on smoothly. There are three: the station's (the Decks), the Vermilion Ward's, and an older one of
stone and brass for the wild places (the Heath, the Hollows, the Fen). Until they come back the game draws a
stand-in pad of its own.
"""

PAD = "512×256 px, one image"
ROWS = {PAD: 1}

LINE = "4 px at this canvas size (128 px is one cell of the game's grid)"

# The pad's layout, as on guide P (docs/prompt-book/waypad-attach/P-pad-guide.png)
LAYOUT = ("Lay it out exactly as attached guide P (a guide only: never draw its colours or lines): the floor is the red line at "
          "y = 232, and the pad stands on it, centred on x = 256 (the yellow line). Its foot is 320 px wide (x 96 to 416); its "
          "body rises 36 to 68 px over the floor (the dark grey); its top is a thin, flat oval seen only a little from above "
          "(x 100 to 412, y 164 to 192, the lighter grey), and set into that top is a ring of glass about 220 px across "
          "(the blue line). Everything above y = 150 (the white) stays empty and transparent: the game's light rises there.")

WHO = {
    "pad": {
        "place": "",
        "text": [
            "THE THING: A WAYSTONE PAD",
            "- What it is: a waystone, a low round dais set into the floor that carries travellers from one to another. It is wide and squat, about a hand high next to the hero (attached image A, for scale only), so he could step up onto it: a heavy base, a slab on top, and a ring of glass set into the slab's top face, with a few small glass slots along its front edge. It is built to last and a little worn.",
            "- Never: a pillar, pylon, arch, statue or anything tall; a light column, beam, rays, sparks or glow (the game adds every light); characters, creatures; letters, numbers or glyphs of any script (simple shapes only: rings, lines, a maze square); cables, wires or chains; a cast shadow on the ground.",
        ],
    },
}

TEXT = {
    "store": "emberwake-waypad-book",
    "rules": [
        "STYLE AND TECHNICAL RULES (they apply to everything in this request)",
        "Project: \"Emberwake\", an original 2D side-view roguelite action-platformer for the browser, set in a derelict deep-space station and the wild places round it. Its hero is a sturdy black cat in a wine-red robe (attached image A, for scale and style only; never draw him). This image becomes a sprite in the game, so the technical rules matter as much as the look.",
        "",
        "Look",
        "- Hand-inked, cel-shaded 2D game art matching the attached references: bold, even dark outlines, flat colour fills with one hard-edged shadow tone per colour and a small highlight on top edges, simple shapes that read at a small size. Wear is a few flat, hard-edged patches of rust, chips and scuffs, never painted texture or grime. No soft gradients or airbrushing. NOT pixel art: no pixel grid, no blocky pixels, no dithering.",
        "- A dark outline #120E18 round the pad and its main shapes, one even weight: {outline}.",
        "- View: a side view, straight on, like a 2D platformer, with the pad's top face seen only a little from above as a thin flat oval (as guide P shows); no other perspective, no vanishing points.",
        "- Light: even, from the front and a little above. Glass that is lit is flat bright colour with no glow, halo, bloom or light spilling onto the metal: the game adds all light. No cast shadows.",
        "",
        "Canvas",
        "- Exact canvas: {canvas}.",
        "- Background: fully transparent (alpha) PNG. Never paint a checkerboard, paper texture, floor or white behind the pad. If transparency is impossible, use one flat pure blue #0000FF background with no gradient, noise or shadow.",
        "- No grid lines, frames, borders, labels, numbers, captions, swatches, logos, signatures or watermarks. No text of any kind.",
    ],
    "motion": [],
    "styleLock": [
        "MATCH THE REFERENCES",
        "- 128 px is one cell of the game's grid: the hero is 1.6 cells (205 px) tall at this scale, the pad 2.5 cells wide and about half a cell high. Keep it at that size, as guide P gives it.",
        "- Draw by hand in the inked, cel-shaded style; never soft painted shading or grime, never pixel art.",
    ],
    "fxLock": [],
    "sheet": [],
}

# Cards whose art has come back and is in the game
IN_GAME = set()


def card(id, group, file, title, about, game, text, attach, pilot=False):
    return {"id": id, "group": group, "who": "pad", "file": file, "title": title, "about": about,
            "canvas": PAD, "game": game, "attach": list(attach), "outline": LINE, "text": text,
            "ticks": None, "model": False, "pilot": pilot, "still": True, "whole": True}


def awake(id, group, file, title, asleep, glass):
    return card(id, group, file, title,
                "The same picture as %s with its lights on. Make it as an edit of %s, so nothing else moves." % (asleep, asleep),
                "Shown once the hero has woken the waystone; the game fades from %s to this" % asleep, [
                    "TASK: EDIT the attached image W (the pad asleep, %s). Return the SAME image at the same canvas, %s: every line, shape, colour and pixel of the pad stays exactly where it is." % (asleep, PAD),
                    "Change only the glass: the ring set into the pad's top and the small slots along its front edge are now lit, as flat bright colour: %s. Inside the ring, a faint flat disc of the same light where the glass lies over the top face. Nothing else changes: no glow, halo or light on the metal, no beam, rays or sparks above it (the game adds all of that), the background stays transparent." % glass,
                ], ("W", "P"))


CARDS = []

# ---- The station's pad: the Transfer Decks ------------------------------------------------------
CARDS += [
    card("WP1", "station", "waypad_station_asleep", "The station's pad, asleep",
         "The waystone of the station's own decks: oxidised green steel and brass like its lockers and plinths, its glass dark. Make it first: until the others come, it stands in everywhere.",
         "Every waystone on the Transfer Decks; the game's stand-in until the others come", [
             "TASK: one waystone pad on a transparent background, at the exact canvas %s." % PAD,
             LAYOUT,
             "The station's, matching attached image G (the station's own fittings: the locker, the plinth, the basin): the same oxidised green steel, line weight and wear. A heavy base of dark green-black steel (#25322F, shadow #182321) with a chamfered top edge and two brass feet at its ends (#9D7B36, shadow #6E5626), a slab of oxidised green steel (#465848, lit top edge #6A725E) with a thin brass rim round its top face, big round bolts on its front, a short band of yellow hazard stripes (#937A3C on #25322F) at each end, and five small glass slots in a row along the front (dark, #102020). The top face is green steel (#546859) with the ring of glass set into it (dark teal, #14292A) and a round steel plate in the ring's middle with a simple engraved ring on it. A few flat rust streaks (#8E5A36) and chips on the edges, as on G.",
         ], ("G", "P", "A"), pilot=True),
    awake("WP2", "station", "waypad_station_awake", "The station's pad, awake", "WP1",
          "pale ice blue #86DCFF with a near-white core #E4F8FF along the middle of each line"),
]

# ---- The Vermilion Ward's pad ------------------------------------------------------------------
CARDS += [
    card("WP3", "ward", "waypad_ward_asleep", "The Ward's pad, asleep",
         "The waystone of the Vermilion Ward: the shrine quarter's red lacquer, brass and grey stone.",
         "Every waystone in the Vermilion Ward", [
             "TASK: one waystone pad on a transparent background, at the exact canvas %s." % PAD,
             LAYOUT,
             "The Ward's, matching attached concept C and its shrine gate: a base of the gate's grey stone (#55444A, shadow #3A2E34) carved with a band of square maze pattern in shallow relief, brass feet and a brass rim round the top face (#A8823E, shadow #7A5A2A), the slab's front in deep red lacquer (#7A2A24, shadow #5A1E1C) between brass posts, five small glass slots along it (dark, #1A1420). The top face is warm dark steel (#4E3A40) with the ring of glass set into it (dark, #201A28) and a round brass plate in its middle with a maze square engraved on it. The lacquer chipped to flat dark patches here and there.",
         ], ("C", "P", "A")),
    awake("WP4", "ward", "waypad_ward_awake", "The Ward's pad, awake", "WP3",
          "pale ice blue #86DCFF with a near-white core #E4F8FF along the middle of each line (the same blue as the station's, so a waystone reads as one everywhere)"),
]

# ---- The wild places' pad: the Heath, the Hollows, the Fen ---------------------------------------
CARDS += [
    card("WP5", "wild", "waypad_wild_asleep", "The wild places' pad, asleep",
         "An older waystone, left out in the wild: weathered stone and green-gone brass, with a little moss. For the Heath, the Hollows and the Fen.",
         "Every waystone in the Windward Heath, the Glimmer Hollows and the Drowned Fen", [
             "TASK: one waystone pad on a transparent background, at the exact canvas %s." % PAD,
             LAYOUT,
             "The wild places', matching attached image F (one of the wild places, for its colours, line and finish): the same kind of pad, older and left out of doors. A base of big fitted blocks of weathered grey stone (#5A5A62, shadow #3E3E46) with worn rounded edges and a crack or two, a slab of the same stone with a rim of old brass gone green at the edges (#8A7A3E, verdigris #4E7A6A), five small glass slots along its front (dark, #142030). The top face is worn stone (#6A6A72) with the ring of glass set into it (dark blue-grey, #1A2A3A) and a round brass plate in its middle with a simple engraved ring. A few small flat tufts of moss (#4E6A3A) in the joints along the foot, and nothing growing over the top face or the glass.",
         ], ("F", "P", "A")),
    awake("WP6", "wild", "waypad_wild_awake", "The wild places' pad, awake", "WP5",
          "pale ice blue #86DCFF with a near-white core #E4F8FF along the middle of each line"),
]
