THREE BIOMES — DOORS AND WINDOWS

All measurements use the existing 128 px grid.

Door: 2 x 3 cells (256 x 384). Closed and open states share a
bottom-centre anchor at (128, 384). Separate left and right leaves
use the same coordinate system. Slide them behind the open frame
with the leaves clipped to the doorway mask. Use the closed and open
PNGs directly if you are switching sprites instead of animating.

Observation window: 4 x 2 cells (512 x 256).
Inspection window: 2 x 2 cells (256 x 256).
Windows and masks have the same upper-left anchor.
Use white in the opening mask to cut away the room wall. Put a
biome background behind the wall, then apply the optional glass tint
and composite the frame over it. The glass is a transparent overlay.

Masks are compositing assets; use your game collision separately.
