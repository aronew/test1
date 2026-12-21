# The Talisman Husk: look test

A first try at the husk redrawn for the taopunk direction, inked and cel-shaded to sit beside the Cat. It was drawn
in Krita from code: `tools/art/krita/husk_design.py` holds the shapes, and `tools/art/krita/build_figure.py` builds
the layered file (how to run it is at the top of that script; the husk is `FIG_DESIGN=husk_design`).

**The design.** A dead station hand kept walking by a lamp canister on his back (its light is behind the glass, a
hose runs to his skull) and held by a paper talisman pinned to the brim of his cap. He moves like a hopping corpse:
stiff arms straight out, wide sleeves hanging, three hooked steel claws on each hand. The round official's cap has
a fan of red-sheathed wires for its tassel and a dead signal lamp for its crown. He also has a riveted jaw, a
stitched seam, one green eye in the shadow of the brim, a sash with a brass bell, and bound shins over cloth shoes.
The marks on the talisman are abstract on purpose: no real writing.

| File | What it is |
|---|---|
| `look-test.png` | the two coats side by side: teal (left) and khaki (right) |
| `in-game.jpg` | both pasted into the four districts at play size, facing the Cat, with the game's foe glow. Teal is on the left, khaki on the right; top to bottom: Transfer Decks, Windward Heath, Glimmer Hollows, Drowned Fen |
| `husk-teal.png`, `husk-khaki.png` | the husk alone on transparency, 1024 px |
| `talisman-husk-teal.kra`, `talisman-husk-khaki.kra` | the Krita files: a group per body part (back shin, back thigh, back sleeve, back hand, pack, front shin, front thigh, body, head, cap, talisman, front sleeve, front hand), each with vector layers for flats, clipped detail, a clipped multiply shade, clipped light and ink; far-side parts have a clipped multiply darkening. Plus a backdrop and a glow preview layer, both for presentation only |

At play size he reads by the talisman, the red cap, the green glow and the claws. The teal coat sinks into the
Transfer Decks and the Drowned Fen; the khaki coat stands out in all four districts. The paste-in is lit flat; in
the game the room's light would tint him as it tints the Cat.

This is one still pose. To use him in the game, either cut him into parts for the code rig, or (the better result)
take this sheet to SOL as the model sheet and make frame animations as for the Cat.
