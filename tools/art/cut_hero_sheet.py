#!/usr/bin/env python3
"""Cuts the Ghost Tech's SOL sheets into the game's hero frames.

    python3 tools/art/cut_hero_sheet.py SHEET.png NAME [SHEET.png NAME ...]

Each sheet is a grid of 512-px cells (4 columns, 2 to 4 rows) on a transparent
background, made from a card of docs/prompt-book/hero-motion-book.html: her
feet at x = 256, y = 430 in every cell. Every frame of a sheet is cropped to
the box that holds all of them (so the feet keep the same place), scaled to
twice the game's size, and packed into public/assets/hero/ghost/NAME.webp.
src/data/hero-ghost.json records each sheet's frame size, the feet
point in a frame, and how many ticks (sixtieths of a second) each frame shows,
taken from the card in tools/book/hero_book_data.py.

NAME is the card's animation: idle (H3), idle_break (H4), walk (H5), run (H6).
"""

import json
import os
import re
import sys

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
OUT = os.path.join(ROOT, "public", "assets", "hero", "ghost")
META = os.path.join(ROOT, "src", "data", "hero-ghost.json")
sys.path.insert(0, os.path.join(ROOT, "tools", "book"))

import hero_book_data as book  # noqa: E402

CELL = 512
FEET = (256, 430)          # where the book puts her feet in every cell
GAME = 0.41                # her size in the game, as the book says (200 px -> 82 px)
STORE = 2                  # frames are kept at twice that, for sharp edges on large screens
MARGIN = 4                 # px kept round the frames' box, in the sheet's pixels
CARD = {"idle": "H3", "idle_break": "H4", "walk": "H5", "run": "H6"}
FRAME = re.compile(r"^(\d+)\. \((\d+)\) ")


def ticks_of(card_id):
    card = next(c for c in book.CARDS if c["id"] == card_id)
    return [int(m.group(2)) for m in (FRAME.match(l) for l in card["text"]) if m]


def cut(path, name):
    sheet = Image.open(path).convert("RGBA")
    cols, rows = sheet.width // CELL, sheet.height // CELL
    cells = [sheet.crop((c * CELL, r * CELL, c * CELL + CELL, r * CELL + CELL)) for r in range(rows) for c in range(cols)]
    ticks = ticks_of(CARD[name])
    if len(ticks) != len(cells):
        raise SystemExit("%s: %d cells, but card %s has %d frames" % (path, len(cells), CARD[name], len(ticks)))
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
        frame = c.crop((x0, y0, x1, y1)).resize((fw, fh), Image.LANCZOS)
        atlas.paste(frame, ((i % cols) * fw, (i // cols) * fh))
    os.makedirs(OUT, exist_ok=True)
    atlas.save(os.path.join(OUT, name + ".webp"), quality=92, method=6)
    return {"file": name + ".webp", "card": CARD[name], "fw": fw, "fh": fh, "frames": len(cells),
            "feetX": round((FEET[0] - x0) * k, 2), "feetY": round((FEET[1] - y0) * k, 2), "ticks": ticks}


def main(args):
    if len(args) < 2 or len(args) % 2:
        print(__doc__)
        return 1
    meta_path = META
    meta = {"scale": 1 / STORE, "sheets": {}}
    if os.path.exists(meta_path):
        meta = json.load(open(meta_path))
    for path, name in zip(args[::2], args[1::2]):
        if name not in CARD:
            raise SystemExit("unknown animation %r (one of %s)" % (name, ", ".join(CARD)))
        meta["sheets"][name] = cut(path, name)
        s = meta["sheets"][name]
        print("%-10s %2d frames of %dx%d, feet at %.1f,%.1f, %d ticks" % (name, s["frames"], s["fw"], s["fh"], s["feetX"], s["feetY"], sum(s["ticks"])))
    with open(meta_path, "w") as f:
        json.dump(meta, f, indent=1)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
