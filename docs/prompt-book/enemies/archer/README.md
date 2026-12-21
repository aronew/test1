# The Briar Archer: look test

The game's archer redrawn inked and cel-shaded, in the same style as [the Talisman Husk](../husk/README.md). It was
drawn in Krita from code: `tools/art/krita/archer_design.py` holds the shapes, and `tools/art/krita/build_figure.py`
builds the layered file with `FIG_DESIGN=archer_design`.

**It is the same character as the archer in the game now** (`buildArcher` in `src/render/rig.ts`), only drawn by
hand instead of a code rig. It keeps the archer's look:
- a moss-green briar cowl, a big round hood with three thorns, and a torn hem at the back;
- a dark hollow for a face with one amber eye;
- a quiver slung across the back, with red-fletched arrows standing out behind the head;
- wrapped forearms and shins, dark thighs and boots;
- a long green bow with two small spurs, held low across the body with the light string toward it;
- a gaunt, crouched walking stance, with the far leg stepping back.

The colours come from the rig: the cowl is a touch brighter than the rig's `rgb(70,84,56)` so the shading has room,
and it can be changed with `ARCHER_COWL`.

| File | What it is |
|---|---|
| `look-test.png` | the archer on the presentation backdrop |
| `vs-game.png` | the archer in the game now (left) beside the redraw at play size in Transfer Decks (right) |
| `in-game.jpg` | pasted into the four districts at play size, facing the Cat, with the game's foe glow: Transfer Decks and Windward Heath on top, Glimmer Hollows and Drowned Fen below |
| `archer.png` | the archer alone on transparency, 1024 px |
| `briar-archer.kra` | the Krita file: a group per part (far shin, far thigh, far arm, near shin, near thigh, body, quiver, hood, bow, near arm), each with vector layers for flats, clipped detail, clipped multiply shade, clipped light and ink |
| `../lineup.jpg` | the Cat, the husk (khaki coat), the archer and the moth side by side at the same scale |

At play size the hood with its amber eye, the red fletching and the long bow carry it, as they do for the rig. It
reads in all four districts.

This is one still pose, the walk or rest stance with the bow low. For the game it would become the model sheet for SOL
frame animations (idle, walk, back off, draw and aim, loose, recover, hurt, death), or be cut into parts for the
code rig. The aiming pose (bow raised, red line from the chest) is not drawn yet.
