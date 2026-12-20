THE TRANSFER DECKS — SIDE-VIEW GATES AND BREAKABLE WALLS

Matches the 128 px grid and file layout of the other biome kits.
Each gate or wall is one cell wide and comes in 3-, 4-, and 5-cell heights.

Gates. Use the top-left of the opening as the origin and use the offsets
in wall-manifest.json. Slide the upper blade up and the lower blade down
by half the opening height. Add the fixed housings outside the opening,
over the solid ceiling and floor. Clip the blades to the opening or draw
the terrain over them during retraction. Closed, half-open and open pose
PNGs are included. The open PNG is fully transparent inside the opening.
Player proximity is an in-game trigger, not handled by these sprites.

Breakable walls. Swap between intact, cracked and broken using the same
top-left origin. The broken frame preserves small edge remnants, and it
leaves a clear passage. Remove the in-game collider on break and spawn
the rubble PNGs separately if desired.
