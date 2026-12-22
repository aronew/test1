#!/usr/bin/env python3
"""Cuts the Mark's cradle (SOL art: a machine holding a floating ember crystal) into the game's two layers.

    python3 tools/art/cut_mark_cradle.py HOLDER.png CRYSTAL.png     the holder and the crystal drawn apart
    python3 tools/art/cut_mark_cradle.py CRADLE.png                  one picture, the crystal floating in the arms

Each picture is on a transparent ground. Given one picture, the tool lifts the crystal out (everything joined to the
picture's crystal point, CRYSTAL_AT). Given two, it seats the crystal in the holder: CRYSTAL_TALL of the holder's height,
its middle CRYSTAL_UP of that height above the feet, centred on the gap between the arms at that height. Either way the
game floats and lights the crystal on its own, and takes it away when the Mark is taken, leaving the holder standing. Both are scaled so the machine stands HEIGHT world
px tall, stored at twice that, and written to public/assets/props/mark/. src/data/mark-art.json records the size and
where the crystal's middle sits above the machine's feet (world px).
"""

import json
import os
import sys

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
OUT = os.path.join(ROOT, "public", "assets", "props", "mark")
META = os.path.join(ROOT, "src", "data", "mark-art.json")
HEIGHT = 112        # the machine's height in the game, world px (he stands 82)
STORE = 2           # stored at twice that, for sharp edges on large screens
CRYSTAL_AT = (0.493, 0.475)   # one picture: a point inside the crystal, as a share of the picture's width and height
CRYSTAL_TALL = 0.41           # two pictures: the crystal's height, as a share of the holder's
CRYSTAL_UP = 0.527            # two pictures: its middle's height above the holder's feet, as a share of the holder's height


def crystal_mask(solid, at):
    h, w = solid.shape
    seen = np.zeros_like(solid)
    y0, x0 = int(at[1] * h), int(at[0] * w)
    if not solid[y0, x0]:
        raise SystemExit("no crystal at %d,%d" % (x0, y0))
    stack = [(y0, x0)]
    seen[y0, x0] = True
    while stack:
        y, x = stack.pop()
        for yy, xx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
            if 0 <= yy < h and 0 <= xx < w and solid[yy, xx] and not seen[yy, xx]:
                seen[yy, xx] = True
                stack.append((yy, xx))
    return seen


def box(mask):
    ys, xs = np.nonzero(mask)
    return xs.min(), xs.max() + 1, ys.min(), ys.max() + 1


def gap_middle(solid, y, x_hint):
    """The middle of the empty run between the arms on row y, the run nearest x_hint."""
    row = solid[y]
    xs = np.nonzero(row)[0]
    left, right = xs[xs < x_hint], xs[xs > x_hint]
    if not len(left) or not len(right):
        return x_hint
    return (left.max() + 1 + right.min()) / 2


def save(img, crop, k, name):
    part = Image.fromarray(img).crop(crop)
    part = part.resize((max(1, round(part.width * k * STORE)), max(1, round(part.height * k * STORE))), Image.LANCZOS)
    part.save(os.path.join(OUT, name + ".webp"), quality=92, method=6)


def main(args):
    if len(args) not in (1, 2):
        print(__doc__)
        return 1
    os.makedirs(OUT, exist_ok=True)
    if len(args) == 1:
        a = np.array(Image.open(args[0]).convert("RGBA"))
        solid = a[..., 3] > 20
        cry = crystal_mask(solid, CRYSTAL_AT)
        if cry.sum() > solid.sum() * 0.4:
            raise SystemExit("the crystal is joined to the machine: no clean cut")
        machine, crystal = a.copy(), a.copy()
        machine[cry] = 0
        crystal[~cry] = 0
        mx0, mx1, my0, my1 = box(machine[..., 3] > 20)
        cx0, cx1, cy0, cy1 = box(cry)
        k = HEIGHT / (my1 - my0)
        save(machine, (mx0, my0, mx1, my1), k, "machine")
        save(crystal, (cx0, cy0, cx1, cy1), k, "crystal")
        mid = ((cx0 + cx1) / 2 - (mx0 + mx1) / 2, (cy0 + cy1) / 2 - my1)
        cw, ch = cx1 - cx0, cy1 - cy0
    else:
        machine = np.array(Image.open(args[0]).convert("RGBA"))
        crystal = np.array(Image.open(args[1]).convert("RGBA"))
        solid = machine[..., 3] > 20
        mx0, mx1, my0, my1 = box(solid)
        cx0, cx1, cy0, cy1 = box(crystal[..., 3] > 20)
        k = HEIGHT / (my1 - my0)
        kc = CRYSTAL_TALL * (my1 - my0) / (cy1 - cy0)   # the crystal's pixels in the holder's
        save(machine, (mx0, my0, mx1, my1), k, "machine")
        save(crystal, (cx0, cy0, cx1, cy1), k * kc, "crystal")
        y = int(my1 - CRYSTAL_UP * (my1 - my0))
        mid = (gap_middle(solid, y, (mx0 + mx1) / 2) - (mx0 + mx1) / 2, y - my1)
        cw, ch = (cx1 - cx0) * kc, (cy1 - cy0) * kc
    meta = {"scale": 1 / STORE, "height": HEIGHT,
            "machine": {"file": "machine.webp", "w": round((mx1 - mx0) * k, 1), "h": HEIGHT},
            "crystal": {"file": "crystal.webp", "w": round(cw * k, 1), "h": round(ch * k, 1),
                        "dx": round(mid[0] * k, 1), "dy": round(mid[1] * k, 1)}}
    with open(META, "w") as f:
        json.dump(meta, f, indent=1)
    print(json.dumps(meta))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
