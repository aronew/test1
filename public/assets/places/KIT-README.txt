THREE BIOMES — 47-TILE BLOB TILESETS

Each biome has 47 base terrain PNGs on the existing 128 x 128 cell
lattice. The three sets use identical mask order and the same order
as the previously delivered Lantern Below set. Mask 0 is an isolated
solid. The last atlas slot is blank. The lookup accepts all 256 raw
masks and removes unsupported diagonal connections.

The optional 16 x 12 phase atlas repeats all 47 shapes four times
with different sections of the same art sampled per phase. Use nonnegative
modulo for coordinates less than zero. Phase choices do not change alpha
or collision. Gameplay collision uses your existing filled-cell rules.

Layout previews demonstrate approximately the reference room silhouettes
on a whole-cell lattice. The preview background, bridges, ladders and
other props are illustrative compositions. The 47 tiles are terrain.

Unlit centers deliberately use near-black values. Surface materials are
sampled from the biome repaints and fade inward from the exposed trim.
Patched edge artwork is baked into the base and texture-phase atlases.
Three individual decorative patches per biome are included for additional
hand placement. These decorate the existing terrain and carry no collision.
