PRESSURE TRANSFER — STRUCTURAL KIT

Build solid room geometry on a 128 x 128 pixel grid. Straight wall, floor,
and ceiling tiles repeat. Join them using the inside and outside corners.
Use the standalone transparent PNGs or import the 8 x 6 atlas with no spacing.
The last atlas slot is blank. Zero-based atlas indices match neighbor-masks.json.

Mark filled cells first. For each filled cell, read its eight neighbors and
look up the tile in raw_mask_to_index. Empty cells receive no structural tile.
Complete inner turns, outer turns, ends, thin bridges, junctions and solid fill
are all included. Movement and collision are configured in the game engine.

The optional 16 x 12 phase atlas repeats the same 47 shapes in four groups.
Use the indicated grid-coordinate formula to vary the sampled metal finish.
Use nonnegative modulo for negative room coordinates.

The surface-runs folder contains broader cuts of the original art. Place these
over the matching floor, ceiling or wall edges using surface-runs.json.
The runs use the structural grid's contact lines. Their interior ends feather
into the near-black solid terrain. Clip overrun at turns against the tile alpha.
The corner PNGs are 116 x 116 with the junction at (58,58).
Place over the runs and terrain grid at room vertices. All eight combinations
are shown in the full-size corner preview. The inserts are visual and
do not change the collision grid. Room JSON files include corner positions.
The three rooms demonstrate these runs and corners on top of the phase atlas.
Their JSON files list structural cells and dressing placements. The faint
ambient backing in the previews is part of the preview composition.
Use the native-scale door, trim, and backdrop PNGs as optional dressing.
