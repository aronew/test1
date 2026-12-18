RELAY ZERO — TRANSFER DECK EXPANSION

All gameplay props are individual transparent PNGs. The sprite manifest
records sizes, anchors and intended repeat directions. Ground anchors
are on the bottom edge (exclusive coordinate). The catwalk collision
surface sits at y=0. Its 48 px canvas contains a 30 px deck and room
for the baked soft underside shadow. Lighting sprites use flat sources;
the engine can tint and add the actual glow. The medical basin is dry,
and the relay slot light is a separate same-canvas white RGBA PNG.

Doorway middle tiles repeat on Y. The top and bottom cap are interchangeable
with the corresponding end cells of the assembled 3, 4 or 5-cell examples.
The hatch states use the source hatch's native 261 x 233 footprint.

For open scenery, composite far, mid, near, gameplay and foreground in
that order. Each parallax layer is 2048 x 1024. X wraps; clamp or crop Y.
The existing far transfer well is included byte-for-byte, and the amber
layer is a regrade of that same architecture. The foreground is opaque
only where the top/bottom silhouettes are drawn and leaves the center
70 percent clear. Optional individual scene props can be repositioned.
