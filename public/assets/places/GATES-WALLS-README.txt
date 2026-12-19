SIDE-VIEW RETRACTING GATES AND BREAKABLE WALLS

Three terrain palettes on a 128 px grid. The gates and walls are
one cell wide with 3, 4 and 5-cell heights.

Gate origin is the top-left of the clear passage. The bottom of the
passage is at H. Place the two mount sprites in solid ceiling and
floor cells at the coordinates in wall-manifest.json. The separate
blades sit edge to edge at y=H/2 when closed. Open by moving the upper
blade upward H/2 px and the lower blade downward H/2 px. Clip blades
to the passage or draw the terrain over them while they retract. The
static closed, half-open and open passage images omit the mounts.
The open passage image has no visible obstruction. It is transparent.

A proximity trigger on either side can start the animation. The
manifest's 128 px approach range is a suggested tuning value. Set
the collision and trigger behaviour in the game. If using an automatic
close, check that the whole opening is clear before closing.

Breakable walls share a top-left anchor for all damage states.
On destruction switch to the broken art, remove the gameplay
collision and optionally spawn the loose debris sprites. The
broken state has small top and bottom remnants with a clear center.
