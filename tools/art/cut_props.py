#!/usr/bin/env python3
"""Cuts a props sheet (one prop to a cell, on a transparent ground) into the game's prop images, all at one scale.

    python3 tools/art/cut_props.py SHEET.png COLS ROWS SET HEIGHT NAME1 NAME2 ...

The sheet is split into COLS x ROWS equal cells, read left to right and top to bottom; each cell's prop is cropped to
what is drawn in it. The first prop is scaled to stand HEIGHT world px tall and every other prop by the same factor,
so their sizes stay true to each other. Each is stored at twice that, as public/assets/props/SET/NAME.webp, and
src/data/SET-art.json records each one's size in world px (and, for each, how far below its top its top face lies,
the first solid row at its middle third, which is where a thing set on it rests). A NAME of - skips its cell.
"""

import json
import os
import sys

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
STORE = 2


def main(args):
    if len(args) < 6:
        print(__doc__)
        return 1
    sheet, cols, rows, name, height = args[0], int(args[1]), int(args[2]), args[3], float(args[4])
    names = args[5:]
    a = np.array(Image.open(sheet).convert("RGBA"))
    h, w = a.shape[:2]
    cw, ch = w // cols, h // rows
    out_dir = os.path.join(ROOT, "public", "assets", "props", name)
    os.makedirs(out_dir, exist_ok=True)
    meta, k = {"scale": 1 / STORE}, None
    for i, n in enumerate(names):
        r, c = divmod(i, cols)
        cell = a[r * ch:(r + 1) * ch, c * cw:(c + 1) * cw]
        solid = cell[..., 3] > 20
        ys, xs = np.nonzero(solid)
        x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
        if k is None:
            k = height / (y1 - y0)
        if n == "-":
            continue
        part = Image.fromarray(cell).crop((x0, y0, x1, y1))
        part.resize((max(1, round(part.width * k * STORE)), max(1, round(part.height * k * STORE))), Image.LANCZOS).save(
            os.path.join(out_dir, n + ".webp"), quality=92, method=6)
        mid = solid[y0:y1, x0 + (x1 - x0) // 3: x0 + 2 * (x1 - x0) // 3]
        top = int(np.argmax(mid.any(axis=1)))
        meta[n] = {"file": n + ".webp", "w": round((x1 - x0) * k, 1), "h": round((y1 - y0) * k, 1), "top": round(top * k, 1)}
    with open(os.path.join(ROOT, "src", "data", name + "-art.json"), "w") as f:
        json.dump(meta, f, indent=1)
    print(json.dumps(meta))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
