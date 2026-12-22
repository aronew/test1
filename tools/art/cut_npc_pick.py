#!/usr/bin/env python3
"""Lifts one design out of an NPC design sheet (four designs, as the NPCs' Design Book asks) and sizes it for the game.

    python3 tools/art/cut_npc_pick.py SHEET.png CELL NAME HEIGHT [REF.webp]

CELL is 1 to 4, left to right then top to bottom (on a sheet of 2 x 2 or 4 x 1), or 0 for a picture of one figure
alone (all of it is taken). The sheet is on a transparent
ground. The tool finds the four figures (each its pieces joined to it, so a poker or a chimney stays with its owner),
takes the one asked for, scales it so it stands HEIGHT world px from its soles to its very top, stores it at twice
that in public/assets/npc/NAME.webp, and records its size in src/data/npc-art.json. With REF it also writes the pick
at full size, for the prompt book.
"""

import json
import os
import sys
from collections import deque

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
OUT = os.path.join(ROOT, "public", "assets", "npc")
META = os.path.join(ROOT, "src", "data", "npc-art.json")
STORE = 2
STEP = 4          # the figures are found on a grid this coarse, so near pieces join
JOIN = 2          # coarse cells of reach: pieces closer than JOIN * STEP px belong together


def figures(solid):
    h, w = solid.shape
    gh, gw = h // STEP + 1, w // STEP + 1
    coarse = np.zeros((gh, gw), bool)
    ys, xs = np.nonzero(solid)
    coarse[ys // STEP, xs // STEP] = True
    label = np.zeros((gh, gw), int)
    n = 0
    for y0, x0 in zip(*np.nonzero(coarse)):
        if label[y0, x0]:
            continue
        n += 1
        label[y0, x0] = n
        q = deque([(y0, x0)])
        while q:
            y, x = q.popleft()
            for yy in range(max(0, y - JOIN), min(gh, y + JOIN + 1)):
                for xx in range(max(0, x - JOIN), min(gw, x + JOIN + 1)):
                    if coarse[yy, xx] and not label[yy, xx]:
                        label[yy, xx] = n
                        q.append((yy, xx))
    sizes = [(label == i).sum() for i in range(1, n + 1)]
    keep = sorted(range(1, n + 1), key=lambda i: -sizes[i - 1])[:4]
    out = []
    for i in keep:
        m = np.kron(label == i, np.ones((STEP, STEP), bool))[:h, :w] & solid
        ys, xs = np.nonzero(m)
        out.append((m, (xs.min(), xs.max() + 1, ys.min(), ys.max() + 1)))
    # reading order: by row (the figure's middle height), then left to right
    mids = [((b[2] + b[3]) / 2, (b[0] + b[1]) / 2) for _, b in out]
    rows = sorted(set(round(y / (h / 3)) for y, _ in mids))
    return sorted(out, key=lambda f: (rows.index(round(((f[1][2] + f[1][3]) / 2) / (h / 3))), (f[1][0] + f[1][1]) / 2))


def main(args):
    if len(args) not in (4, 5):
        print(__doc__)
        return 1
    sheet, cell, name, height = args[0], int(args[1]), args[2], float(args[3])
    a = np.array(Image.open(sheet).convert("RGBA"))
    solid = a[..., 3] > 20
    if cell == 0:
        ys, xs = np.nonzero(solid)
        mask, (x0, x1, y0, y1) = solid, (xs.min(), xs.max() + 1, ys.min(), ys.max() + 1)
    else:
        figs = figures(solid)
        if len(figs) < 4:
            raise SystemExit("found %d figures, not 4" % len(figs))
        mask, (x0, x1, y0, y1) = figs[cell - 1]
    part = a.copy()
    part[~mask] = 0
    part = Image.fromarray(part).crop((x0, y0, x1, y1))
    k = height / (y1 - y0)
    if len(args) == 5:
        part.save(args[4], quality=92, method=6)
    os.makedirs(OUT, exist_ok=True)
    part.resize((round(part.width * k * STORE), round(part.height * k * STORE)), Image.LANCZOS).save(
        os.path.join(OUT, name + ".webp"), quality=92, method=6)
    meta = json.load(open(META)) if os.path.exists(META) else {}
    meta[name] = {"file": name + ".webp", "scale": 1 / STORE, "w": round(part.width * k, 1), "h": height}
    with open(META, "w") as f:
        json.dump(meta, f, indent=1)
    print(name, meta[name])
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
