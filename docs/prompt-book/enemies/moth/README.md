# The Joss Moth (the moth): look test

The moth redrawn inked and cel-shaded, in the same style as [the husk](../husk/README.md) and
[the archer](../archer/README.md). It was drawn in Krita from code: `tools/art/krita/moth_design.py` holds the shapes,
and `tools/art/krita/build_figure.py` builds the layered file with `FIG_DESIGN=moth_design`.

**It keeps what the game's moth is** (`buildMoth` in `src/render/rig.ts`): "a pale thing that roosts in the vaults:
fat body, ragged wings, a furnace mouth". It hangs off to one side of the Cat, glows and spits fire. So it still has
the fat furred body, the ragged wings, two pale eyes and a furnace mouth that glows orange.

**It gets a bolder look,** with the strong colour blocking of a Dead Cells flier (a dark body under big saturated
wings), but as its own creature:
- wings like burning joss paper: crimson with a plum base, the torn edges charred black with a line of live ember
  behind the char, and a few burn holes;
- an old cash coin on each wing for an eye-spot, a brass round with a square hole and an ember glinting in it, and
  four plain marks round the hole (not letters);
- long trailing tails on the hindwings that smoulder toward the tips;
- a pale fur ruff over the wing roots, and feathered antennae;
- a violet abdomen ringed with brass bands, burning at its tip;
- a dark head with two pale eyes over a round furnace mouth behind a grille.

The wing and fur colours can be changed with `MOTH_WING` and `MOTH_FUR`.

| File | What it is |
|---|---|
| `look-test.png` | the moth on the presentation backdrop, wings raised mid-beat |
| `vs-game.png` | the moth in the game now (left) beside the redraw at the same zoom in Transfer Decks (right) |
| `in-game.jpg` | pasted into the four districts at play size, hanging up and ahead of the Cat where it hunts, facing the Cat, with the game's foe glow: Transfer Decks and Windward Heath on top, Glimmer Hollows and Drowned Fen below |
| `moth.png` | the moth alone on transparency, 1024 px |
| `joss-moth.kra` | the Krita file: a group per part (far hindwing, far forewing, far legs, far antenna, abdomen, thorax, near hindwing, near forewing, near legs, ruff, head, near antenna), each with vector layers for flats, clipped detail, clipped multiply shade, clipped light and ink |
| `../lineup.jpg` | the Cat, the husk, the archer and the moth at the same scale, the moth in the air |

**Size.** The body, tail ember to mouth, is 0.8 cells long, the size of the moth's hit box. With the wings up it
stands about 1.25 cells, against about 1 cell for the moth in the game now, so it reads as a bigger threat. It
is drawn at 440 px per cell, so it can be scaled down if that is too big.

At play size the crimson wings and the glowing mouth carry it, and it reads against all four districts. The
Windward Heath's warm browns are the closest to the crimson, but the dark body and the foe glow still hold it apart.

This is one still pose. The game flaps one wing image by squashing it; the near and far wing pairs are separate
groups here, so they can be cut out as parts for that, or the drawing can become the model sheet for SOL frame
animations (hover, flap, wind up with the mouth flaring, spit, recoil, hurt, death).
