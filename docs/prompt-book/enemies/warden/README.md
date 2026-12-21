# The Cinnabar Warden (the warden): look test

The warden redrawn as a hulking brute, inked and cel-shaded in the same style as the other look tests. It was drawn
in Krita from code: `tools/art/krita/warden_design.py` holds the shapes, and `tools/art/krita/build_figure.py`
builds the layered file with `FIG_DESIGN=warden_design`.

**It keeps the warden's job.** In the game (`Warden` in `src/game/enemies.ts`) it is the heavy. It blocks hits
from the front until its guard breaks, then winds up and slams. So it still hides behind a slab of a shield and
swings something heavy. The look follows the reference brief: a hunched mountain of muscle behind a scavenged door,
dragging a big hammer behind it. The details are its own:
- two glass gourds of cinnabar elixir on its back (cinnabar was the Taoist alchemists' elixir), glowing orange and
  piped into its neck and hump through brass ports, the veins lit round them;
- rose skin stained darker by the elixir, a small scowling head, eyes lit orange, and an iron collar;
- tattered crimson work trousers held up with a harness and a rope, with a rip at the knee and ragged hems over
  heavy boots;
- for a shield, a transit door: a cracked porthole, a latch, hazard stripes along the foot, and teal paint chipped
  to rust, held by the edge;
- an iron maul flared at both ends, dragged on the floor behind it and scraping sparks.

The colours can be changed with `WARDEN_SKIN`, `WARDEN_CLOTH` and `WARDEN_DOOR`.

| File | What it is |
|---|---|
| `look-test.png` | the warden on the presentation backdrop |
| `vs-game.png` | the warden in the game now (left) beside the redraw at the same zoom in Transfer Decks (right) |
| `in-game.jpg` | pasted into the four districts at play size, facing the Cat, with the game's foe glow: Transfer Decks and Windward Heath on top, Glimmer Hollows and Drowned Fen below |
| `warden.png` | the warden alone on transparency, 1024 px |
| `cinnabar-warden.kra` | the Krita file: a group per part (hammer haft, hammer head, sparks, far shin, far thigh, the two gourds, torso, hips, near shin, near thigh, hoses, head, door edge, door, far fingers, near arm), each with vector layers for flats, clipped detail, clipped multiply shade, clipped light and ink |
| `../lineup.jpg` | the Cat and all four foes at the same scale |

**Size.** It is drawn at about 336 px per cell: the head stands 2 cells up, the hoses 2.5, about the height of the
warden in the game now but much broader. The hammer trails another 1.4 cells behind.

At play size the rose bulk, the glowing gourds and the door with its porthole and stripes carry it, and it reads in
all four districts. The teal door sits close to the teal of the Transfer Decks and the Drowned Fen: the ink line
and the foe glow keep it apart, but a warmer door (`WARDEN_DOOR`) would stand out more there.

This is one still pose, walking with the hammer dragged behind. The game's warden holds its mace low at its side
and raises it overhead to slam, so the rig's pose (or a SOL frame sheet: walk dragging, block, guard break, wind up,
slam, recover, hurt, death) would change to match.
