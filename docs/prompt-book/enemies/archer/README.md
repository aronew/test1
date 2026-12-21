# The Incense Sentry (the archer): look test

The archer redrawn for the taopunk direction, in the same inked, cel-shaded style as
[the Talisman Husk](../husk/README.md). It was drawn in Krita from code: `tools/art/krita/archer_design.py` holds the
shapes, and `tools/art/krita/build_figure.py` builds the layered file with `FIG_DESIGN=archer_design`.

**The design comes from how the archer fights.** It keeps its distance, tracks the Cat with a red aiming line, locks on
and fires one fast bolt. So it is a slim, upright sentry, unlike the hunched husk:
- a conical straw hat with a metal rim and a finial, with red bead cords hanging at the back;
- a porcelain face plate with one round red lens;
- dark lacquered plates laced in gold over jointed metal limbs, a plate skirt and an indigo tabard;
- a bamboo quiver of incense bolts on its back, the tips smouldering, with a curl of smoke;
- a repeating crossbow with a bolt magazine, a cocking lever and a loaded bolt with a burning tip. A red sight lamp
  under the tip is where the game's red aiming line starts.

| File | What it is |
|---|---|
| `look-test.png` | the sentry aiming, on the presentation backdrop |
| `in-game.jpg` | pasted into the four districts at play size, facing the Cat, with the game's foe glow and its locked red aiming line drawn from the sight lamp: Transfer Decks and Windward Heath on top, Glimmer Hollows and Drowned Fen below |
| `archer.png` | the sentry alone on transparency, 1024 px |
| `incense-sentry.kra` | the Krita file: a group per part (far shin, far thigh, quiver, smoke, far arm, near shin, near thigh, skirt, body, head, hat, crossbow, near arm, pauldron), each with vector layers for flats, clipped detail, clipped multiply shade, clipped light and ink |
| `../lineup.jpg` | the Cat, the husk (khaki coat) and the sentry side by side at the same scale |

At play size the straw hat carries him: it is a shape nothing else in the game has. Next come the crossbow and the red
line. He reads in all four districts. The plates can be recoloured with `ARCHER_PLATE` and `ARCHER_LACE`.

As with the husk, this is one still pose. For the game it would become the model sheet for SOL frame animations
(idle, walk, back off, draw and aim, loose, recover, hurt, death), or be cut into parts for the code rig.
