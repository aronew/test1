#!/usr/bin/env python3
"""A size preview: shrinks the gun drawn in a whole-body gun sheet (H29 to H32) about his paw.

    python3 tools/art/shrink_drawn_gun.py SHEET.png TIMING.json SHEET_KEY SCALE OUT.png

For trying a smaller gun in the game before the sheets are drawn again with it. In each 512-px cell the gun lies
along the aim (the angle SOL's timing file gives for the frame), with its muzzle at the magenta aim dot. The paw is
taken to be GRIP_BACK px back from the dot along the gun and GRIP_DOWN px below its line. Everything in the band
round the gun past the paw is scaled by SCALE about the paw (the dot with it, so the game's aim data stays right),
and the gun's old pixels round it are cleared, all but the paw. Cut the result with cut_hero_sheet.py as usual; cut the
untouched sheet to undo it.
"""

import json
import math
import sys

import numpy as np
from PIL import Image

CELL = 512
GRIP_BACK = 160      # px from the muzzle back to the paw, along the gun, as the sheets draw it
GRIP_DOWN = 50       # px from the gun's line down to the paw
PAW = 24             # the old pixels within this many px of the paw stay as drawn (the paw round the grip)
FROM = -10           # the gun's old pixels are cleared from this far behind the paw on
BAND = (-115, 45)    # the gun's extent across its line, measured from the paw (negative: above the line)
BACK = -30           # how far behind the paw the scaled part starts


def dot_of(cell):
    m = (cell[..., 3] > 128) & (cell[..., 0] > 200) & (cell[..., 2] > 200) & (cell[..., 1] < 90)
    ys, xs = np.nonzero(m)
    return (xs.mean(), ys.mean()) if len(xs) else None


def drop_scraps(img, keep=300):
    """Clears the little islands the cut leaves (bits of the old gun's outline no longer joined to anything),
    all but the magenta aim dot."""
    a = np.asarray(img).copy()
    solid = a[..., 3] > 24
    seen = np.zeros(solid.shape, bool)
    h, w = solid.shape
    for y0, x0 in zip(*np.nonzero(solid)):
        if seen[y0, x0]:
            continue
        stack, comp = [(y0, x0)], []
        seen[y0, x0] = True
        while stack:
            y, x = stack.pop()
            comp.append((y, x))
            for yy, xx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                if 0 <= yy < h and 0 <= xx < w and solid[yy, xx] and not seen[yy, xx]:
                    seen[yy, xx] = True
                    stack.append((yy, xx))
        if len(comp) < keep:
            ys, xs = zip(*comp)
            px = a[list(ys), list(xs)]
            magenta = (px[:, 0] > 200) & (px[:, 2] > 200) & (px[:, 1] < 90)
            if not magenta.any():
                a[list(ys), list(xs)] = 0
    return Image.fromarray(a)


def shrink(cell, angle, k):
    dot = dot_of(np.asarray(cell))
    if dot is None:
        return cell
    a = math.radians(angle)
    ux, uy = math.cos(a), -math.sin(a)          # along the gun, toward the muzzle (screen y points down)
    nx, ny = -uy, ux                            # across it, toward the grip's side (below the line when level)
    px, py = dot[0] - ux * GRIP_BACK + nx * GRIP_DOWN, dot[1] - uy * GRIP_BACK + ny * GRIP_DOWN
    yy, xx = np.mgrid[0:CELL, 0:CELL]
    t = (xx - px) * ux + (yy - py) * uy
    s = (xx - px) * nx + (yy - py) * ny
    band = (s > BAND[0]) & (s < BAND[1])
    src = np.asarray(cell).copy()
    part = src.copy()
    part[~(band & (t > BACK))] = 0
    base = src.copy()
    base[band & (t > FROM) & ((xx - px) ** 2 + (yy - py) ** 2 > PAW * PAW)] = 0
    inv = 1 / k
    scaled = Image.fromarray(part).transform((CELL, CELL), Image.AFFINE,
                                             (inv, 0, px - px * inv, 0, inv, py - py * inv), resample=Image.BICUBIC)
    out = Image.fromarray(base)
    out.alpha_composite(scaled)
    return drop_scraps(out)


def main(args):
    if len(args) != 5:
        print(__doc__)
        return 1
    sheet_path, timing_path, key, k, out_path = args[0], args[1], args[2], float(args[3]), args[4]
    frames = json.load(open(timing_path))["sheets"][key]["frames"]
    angles = [float(f["angle_degrees"]) for f in frames]
    sheet = Image.open(sheet_path).convert("RGBA")
    cols, rows = sheet.width // CELL, sheet.height // CELL
    if len(angles) != cols * rows:
        raise SystemExit("%d cells but %d angles" % (cols * rows, len(angles)))
    out = Image.new("RGBA", sheet.size, (0, 0, 0, 0))
    for i in range(cols * rows):
        r, c = divmod(i, cols)
        box = (c * CELL, r * CELL, c * CELL + CELL, r * CELL + CELL)
        out.paste(shrink(sheet.crop(box), angles[i], k), box[:2])
    out.save(out_path)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
