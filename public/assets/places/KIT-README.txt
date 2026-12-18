SOURCE-PAINTED BIOME TERRAIN

Three 47-tile sets on the 128 px grid. Each has individual RGBA PNGs,
the standard 8 x 6 atlas and existing mask order, the 256-entry lookup,
and a 16 x 12 texture-phase atlas. Coverage and grid match the preceding
cel-shaded terrain release. Each phase uses the same tile silhouette.

Floor, wall and ceiling colour bands are taken from the approved concept
art. Stepped armour, full-width wall panels and trim indicators have
optional paint stamps for room dressing. The interiors remain near-black.
The greenery and panel stamps are visual dressing with no separate
collision. Clip the multi-cell overlays to the terrain silhouette when
placing them over stairs, junctions and exposed corners.

For the phase atlas, add 8 * (world X modulo 2) to the base column and
6 * (world Y modulo 2) to the base row. Use nonnegative modulo.
The previews use example levels and decor.
