#!/usr/bin/env python3
"""Cuts the Cat's effect sheets (cards X1 and X2 of docs/prompt-book/hero-motion-book.html) for the game.

    python3 tools/art/cut_hero_fx.py SHEETS.json

SHEETS.json is the timing file that came with the sheets; it names each sheet's file, which sits beside it.
e1 is the slash trails (12 cells: three for each ground strike, then the air strikes), drawn round his shoulder at
"slash_pivot_px"; e2 is a blade forming out of ember-light and fading back (8 cells), centred in the cell.

Both are drawn in white only: the game tints them and adds them as light. Every cell of a sheet is cropped to the
box that holds all of them (so the pivot keeps its place), scaled to twice the game's size (his scale, 0.41 of a
game pixel per sheet pixel) and packed into public/assets/hero/cat/fx_slash.webp and fx_ember.webp.
src/data/hero-fx.json records each sheet's frame size and the pivot in a frame.
"""

import json
import os
import sys

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
OUT = os.path.join(ROOT, "public", "assets", "hero", "cat")
META = os.path.join(ROOT, "src", "data", "hero-fx.json")

CELL = 512
GAME = 0.41
STORE = 2
MARGIN = 4
SHEETS = {"e1": "slash", "e2": "ember"}


def cut(path, name, pivot):
    sheet = Image.open(path).convert("RGBA")
    cols, rows = sheet.width // CELL, sheet.height // CELL
    cells = [sheet.crop((c * CELL, r * CELL, c * CELL + CELL, r * CELL + CELL)) for r in range(rows) for c in range(cols)]
    boxes = [c.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox() for c in cells]
    if any(b is None for b in boxes):
        raise SystemExit("%s: an empty cell" % path)
    x0 = max(0, min(b[0] for b in boxes) - MARGIN)
    y0 = max(0, min(b[1] for b in boxes) - MARGIN)
    x1 = min(CELL, max(b[2] for b in boxes) + MARGIN)
    y1 = min(CELL, max(b[3] for b in boxes) + MARGIN)
    k = GAME * STORE
    fw, fh = round((x1 - x0) * k), round((y1 - y0) * k)
    atlas = Image.new("RGBA", (fw * cols, fh * rows), (0, 0, 0, 0))
    for i, c in enumerate(cells):
        atlas.paste(c.crop((x0, y0, x1, y1)).resize((fw, fh), Image.LANCZOS), ((i % cols) * fw, (i // cols) * fh))
    atlas.save(os.path.join(OUT, "fx_%s.webp" % name), quality=92, method=6)
    return {"file": "fx_%s.webp" % name, "fw": fw, "fh": fh, "frames": len(cells),
            "px": round((pivot[0] - x0) * k, 2), "py": round((pivot[1] - y0) * k, 2)}


def main(args):
    if len(args) != 1:
        print(__doc__)
        return 1
    spec = json.load(open(args[0]))
    here = os.path.dirname(os.path.abspath(args[0]))
    meta = {"scale": 1 / STORE, "sheets": {}}
    for sid, name in SHEETS.items():
        pivot = spec.get("slash_pivot_px", [256, 300]) if sid == "e1" else [CELL // 2, CELL // 2]
        meta["sheets"][name] = cut(os.path.join(here, spec["sheets"][sid]["file"]), name, pivot)
        s = meta["sheets"][name]
        print("%-6s %2d frames of %dx%d, pivot at %.1f,%.1f" % (name, s["frames"], s["fw"], s["fh"], s["px"], s["py"]))
    with open(META, "w") as f:
        json.dump(meta, f, indent=1)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
