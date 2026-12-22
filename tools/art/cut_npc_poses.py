#!/usr/bin/env python3
"""Cuts a keeper's model sheet into the poses the game plays him in, all at one scale and grounded on his feet.

    python3 tools/art/cut_npc_poses.py SHEET.png NAME HEIGHT REF POSE=CELL[/REF] ...

The sheet is 4 x 2 cells, numbered 1 to 8 left to right, top to bottom. Every pose is scaled by HEIGHT / REF: REF is
how tall he stands upright on the sheet (in its px), so he comes out HEIGHT world px tall standing, and a pose with an
arm raised stands taller and a bow lower. A cell the sheet drew him bigger in takes its own REF after a slash. In each cell only the figure is kept: loose specks (motion ticks, stray dots) under 1.5% of its area are
dropped. Each pose is cropped with the middle of his feet at the middle of the image and his soles on its bottom
edge, so the game can stand any pose on the same point (origin 0.5, 1) and mirror it there. They are stored at twice
their size as public/assets/npc/poses/NAME_POSE.webp, and src/data/npc-poses.json records each one's size.
"""

import json
import os
import sys
from collections import deque

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
STORE = 2
SPECK = 0.015
STEP = 2


def figure(cell):
    """The cell's alpha with loose specks cleared: components of the coarse mask under SPECK of the largest."""
    solid = cell[..., 3] > 20
    small = solid[::STEP, ::STEP]
    h, w = small.shape
    label = np.zeros((h, w), np.int32)
    sizes = [0]
    for y0 in range(h):
        for x0 in range(w):
            if not small[y0, x0] or label[y0, x0]:
                continue
            n = len(sizes)
            label[y0, x0] = n
            q, size = deque([(y0, x0)]), 0
            while q:
                y, x = q.popleft()
                size += 1
                for dy in (-1, 0, 1):
                    for dx in (-1, 0, 1):
                        yy, xx = y + dy, x + dx
                        if 0 <= yy < h and 0 <= xx < w and small[yy, xx] and not label[yy, xx]:
                            label[yy, xx] = n
                            q.append((yy, xx))
            sizes.append(size)
    big = max(sizes)
    keep = np.array([s >= SPECK * big for s in sizes])
    keep[0] = False
    mask = np.repeat(np.repeat(keep[label], STEP, 0), STEP, 1)[:cell.shape[0], :cell.shape[1]]
    out = cell.copy()
    out[..., 3] = np.where(mask, out[..., 3], 0)
    return out


def main(args):
    if len(args) < 4:
        print(__doc__)
        return 1
    sheet, name, height, ref = args[0], args[1], float(args[2]), float(args[3])
    poses = [a.split("=") for a in args[4:]]
    a = np.array(Image.open(sheet).convert("RGBA"))
    ch, cw = a.shape[0] // 2, a.shape[1] // 4
    out_dir = os.path.join(ROOT, "public", "assets", "npc", "poses")
    os.makedirs(out_dir, exist_ok=True)
    path = os.path.join(ROOT, "src", "data", "npc-poses.json")
    meta = json.load(open(path)) if os.path.exists(path) else {}
    entry = {"scale": 1 / STORE, "poses": {}}
    for pose, c in poses:
        c, _, own = c.partition("/")
        k = height / float(own or ref)
        r, col = divmod(int(c) - 1, 4)
        cell = figure(a[r * ch:(r + 1) * ch, col * cw:(col + 1) * cw])
        solid = cell[..., 3] > 20
        ys, xs = np.nonzero(solid)
        y0, y1 = ys.min(), ys.max() + 1
        # the feet: the wide runs along his soles (a cane's or a poker's foot is thin, and left out)
        sole = solid[y1 - 22:y1].any(axis=0)
        runs, x = [], 0
        while x < cw:
            if sole[x]:
                x0 = x
                while x < cw and sole[x]:
                    x += 1
                if x - x0 >= 20:
                    runs.append((x0, x))
            x += 1
        mid = (runs[0][0] + runs[-1][1]) / 2 if runs else (xs.min() + xs.max()) / 2
        half = int(np.ceil(max(mid - xs.min(), xs.max() + 1 - mid))) + 2
        box = np.zeros((y1 - y0, 2 * half, 4), np.uint8)
        left = int(round(mid)) - half
        sx0, sx1 = max(0, left), min(cw, left + 2 * half)
        box[:, sx0 - left:sx1 - left] = cell[y0:y1, sx0:sx1]
        im = Image.fromarray(box)
        im = im.resize((max(1, round(im.width * k * STORE)), max(1, round(im.height * k * STORE))), Image.LANCZOS)
        im.save(os.path.join(out_dir, f"{name}_{pose}.webp"), quality=92, method=6)
        entry["poses"][pose] = {"file": f"{name}_{pose}.webp", "w": round(2 * half * k, 1), "h": round((y1 - y0) * k, 1)}
    meta[name] = entry
    with open(path, "w") as f:
        json.dump(meta, f, indent=1)
    print(name, json.dumps(entry["poses"]))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
