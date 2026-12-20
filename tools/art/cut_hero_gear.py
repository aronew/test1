#!/usr/bin/env python3
"""Cuts the Cat's weapon sheets (cards W1 to W3 of docs/prompt-book/hero-motion-book.html) into one image per
piece of gear.

    python3 tools/art/cut_hero_gear.py SHEETS.json SHEET_ID [SHEET_ID ...]

SHEETS.json is the timing file that came with the sheets (it names each sheet's file, which sits beside it, and
gives each piece's grip point and, for the swords, its tip). SHEET_ID is w1 (the swords), w2 (bows, guns and
shields) or w3 (the sigils and the flask).

Each piece is cut to its own box, the book's red grip dot and blue tip dot are painted out with the colours round
them, and it is scaled to twice the game's size (the sheets are drawn at the Cat's scale, 0.41 of a game pixel per
sheet pixel) into public/assets/hero/cat/gear/ID.webp. src/data/hero-gear.json records each image's size, its
grip point in the image (the pivot the game turns it on) and, for a sword, how far the tip is from the grip and at
what angle, so the game can lay it along the line of the stand-in blade in the strike frames.
"""

import json
import math
import os
import sys
from collections import Counter

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
OUT = os.path.join(ROOT, "public", "assets", "hero", "cat", "gear")
META = os.path.join(ROOT, "src", "data", "hero-gear.json")

CELL = 512
GAME = 0.41                # the Cat's scale in the game, the same as his frames
STORE = 2                  # kept at twice that, like his frames
MARGIN = 3                 # px kept round each piece, in the sheet's pixels
DOT_R = 10                 # how far from a marked point its dot can reach, in the sheet's pixels
# the gear ids of src/game/gear.ts, in the order the cards draw them
IDS = {
    "w1": ["sword", "rasp", "fang", "slag", "pike", "shiv"],
    "w2": ["bow", "barb", "mirebow", "twin", "gun", "slaglock", "shield", "thorn"],
    "w3": ["cast", "pyre", "blight", "flask"],
}


def is_dot(p):
    r, g, b, a = p
    return a > 0 and ((r > 200 and g < 70 and b < 70) or (b > 200 and r < 70 and g < 70))


def paint_out_dots(cell, points):
    """Paints the marker dots near `points` over with the most common colour round each pixel (or clears them)."""
    data = cell.load()
    todo = set()
    for (px, py) in points:
        for y in range(int(py) - DOT_R, int(py) + DOT_R + 1):
            for x in range(int(px) - DOT_R, int(px) + DOT_R + 1):
                if 0 <= x < cell.width and 0 <= y < cell.height and is_dot(data[x, y]):
                    todo.add((x, y))
    found = len(todo)
    while todo:
        done = {}
        for (x, y) in todo:
            seen = Counter()
            for dy in range(-2, 3):
                for dx in range(-2, 3):
                    q = (x + dx, y + dy)
                    if q not in todo and 0 <= q[0] < cell.width and 0 <= q[1] < cell.height:
                        p = data[q]
                        seen[p if p[3] > 40 else (0, 0, 0, 0)] += 1
            if seen:
                done[(x, y)] = seen.most_common(1)[0][0]
        if not done:
            break
        for q, p in done.items():
            data[q] = p
        todo -= set(done)
    return found


def cut(sheets_json, sid):
    spec = json.load(open(sheets_json))
    sheet_spec = spec["sheets"][sid]
    path = os.path.join(os.path.dirname(os.path.abspath(sheets_json)), sheet_spec["file"])
    sheet = Image.open(path).convert("RGBA")
    cols = sheet.width // CELL
    out = {}
    k = GAME * STORE
    os.makedirs(OUT, exist_ok=True)
    for i, item in enumerate(sheet_spec["items"]):
        gid = IDS[sid][i]
        c, r = i % cols, i // cols
        cell = sheet.crop((c * CELL, r * CELL, c * CELL + CELL, r * CELL + CELL))
        grip = item.get("grip_px")
        tip = item.get("tip_px")
        dots = paint_out_dots(cell, [p for p in (grip, tip) if p])
        box = cell.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()
        if box is None:
            raise SystemExit("%s: cell %d is empty" % (path, i + 1))
        x0, y0 = max(0, box[0] - MARGIN), max(0, box[1] - MARGIN)
        x1, y1 = min(CELL, box[2] + MARGIN), min(CELL, box[3] + MARGIN)
        w, h = round((x1 - x0) * k), round((y1 - y0) * k)
        cell.crop((x0, y0, x1, y1)).resize((w, h), Image.LANCZOS).save(os.path.join(OUT, gid + ".webp"), quality=92, method=6)
        piece = {"file": "gear/%s.webp" % gid, "name": item["name"], "w": w, "h": h}
        # the pivot: the grip, or the middle of the piece when the card marks none
        gx, gy = grip if grip else ((box[0] + box[2]) / 2, (box[1] + box[3]) / 2)
        piece["ox"], piece["oy"] = round((gx - x0) * k, 2), round((gy - y0) * k, 2)
        if tip:
            piece["len"] = round(math.dist(grip, tip) * GAME, 2)
            piece["ang"] = round(math.atan2(tip[1] - grip[1], tip[0] - grip[0]), 4)
        out[gid] = piece
        print("%-9s %-13s %3dx%-3d  grip %6.1f,%-6.1f  dots painted out: %d px" % (gid, item["name"], w, h, piece["ox"], piece["oy"], dots))
    return out


def main(args):
    if len(args) < 2 or any(a not in IDS for a in args[1:]):
        print(__doc__)
        return 1
    meta = {"scale": 1 / STORE, "gear": {}}
    if os.path.exists(META):
        meta = json.load(open(META))
    for sid in args[1:]:
        meta["gear"].update(cut(args[0], sid))
    with open(META, "w") as f:
        json.dump(meta, f, indent=1)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
