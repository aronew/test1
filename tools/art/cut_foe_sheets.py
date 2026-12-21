#!/usr/bin/env python3
"""Cuts the enemies' SOL sheets into the game's frames.

    python3 -I tools/art/cut_foe_sheets.py FOLDER

FOLDER holds the sheets made from the cards of docs/prompt-book/foe-motion-book.html, named as SOL saved them
(emberwake-husk-hk-idle.png, emberwake-warden-wd-slam.png and so on: see SHEETS). Each is a grid of 512-px cells on
a transparent background, with the enemy's feet (the Moth's middle) at the same point in every cell. The model sheets
(HK1, AR1, MO1, WD1) are reference and are not cut.

An animation sheet's frames are all cropped to the box that holds every one of them (so the feet keep their place),
scaled to twice the game's size and packed into public/assets/foes/NAME.webp. A pieces sheet (the parts a killing
blow cuts it into) has each piece cropped on its own and centred in a frame as big as the largest. src/data/foe-art.json
records each sheet's frame size, the feet point in a frame and each frame's ticks (sixtieths of a second), taken from
its card in tools/book/foe_book_data.py, and for the pieces where on the body each one flies from (PIECES).
"""

import json
import os
import re
import sys

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
OUT = os.path.join(ROOT, "public", "assets", "foes")
META = os.path.join(ROOT, "src", "data", "foe-art.json")
sys.path.insert(0, os.path.join(ROOT, "tools", "book"))

import foe_book_data as book  # noqa: E402

CELL = 512
STORE = 2       # frames are kept at twice the game's size, for sharp edges on large screens
MARGIN = 4      # px kept round a box, in the sheet's pixels

# Each enemy: the book's anchor in a cell, its size in the game (the book's GAME line) and its drawn height there
# (world px; for the Moth its wingspan), which the pieces' spots below are fractions of.
FOES = {
    "husk": {"anchor": (236, 440), "game": 0.41, "size": 77},
    "archer": {"anchor": (240, 440), "game": 0.41, "size": 94},
    "moth": {"anchor": (256, 256), "game": 0.41, "size": 62},
    "warden": {"anchor": (210, 470), "game": 0.51, "size": 134},
}

# sheet key (as SOL named the file) -> enemy, animation, card
SHEETS = {
    "hk-idle": ("husk", "idle", "HK2"), "hk-walk": ("husk", "walk", "HK3"), "hk-chase": ("husk", "chase", "HK4"),
    "hk-alert": ("husk", "alert", "HK5"), "hk-lunge": ("husk", "lunge", "HK6"), "hk-hit-stun": ("husk", "hurt", "HK7"),
    "hk-parts": ("husk", "pieces", "HK8"),
    "ar-idle": ("archer", "idle", "AR2"), "ar-walk": ("archer", "walk", "AR3"), "ar-alert": ("archer", "alert", "AR4"),
    "ar-shot-level": ("archer", "shot", "AR5"), "ar-shot-up": ("archer", "shot_up", "AR6"),
    "ar-shot-down": ("archer", "shot_down", "AR7"), "ar-hit-stun": ("archer", "hurt", "AR8"),
    "ar-parts": ("archer", "pieces", "AR9"),
    "mo-hover": ("moth", "hover", "MO2"), "mo-spit": ("moth", "spit", "MO3"), "mo-hit-stun": ("moth", "hurt", "MO4"),
    "mo-parts": ("moth", "pieces", "MO5"),
    "wd-idle": ("warden", "idle", "WD2"), "wd-walk": ("warden", "walk", "WD3"), "wd-alert": ("warden", "alert", "WD4"),
    "wd-block": ("warden", "block", "WD5"), "wd-slam": ("warden", "slam", "WD6"), "wd-hit-stun": ("warden", "hurt", "WD7"),
    "wd-break": ("warden", "break", "WD8"), "wd-parts": ("warden", "pieces", "WD9"),
}

# Where each piece of a pieces sheet sits on the body, in the card's order: x ahead of the feet and y above them, as
# fractions of the enemy's size (the Moth's from its middle), and whether it is thrown twice (an arm or a leg: once
# for the near side, once darkened for the far one).
PIECES = {
    "husk": [("head", 0.06, 0.86, False), ("torso", 0, 0.6, False), ("tank", -0.22, 0.66, False),
             ("upper arm", 0.18, 0.72, True), ("forearm", 0.38, 0.72, True), ("thigh", 0, 0.36, True),
             ("shin", 0, 0.14, True), ("cap", 0.06, 0.98, False)],
    "archer": [("head", 0.03, 0.88, False), ("torso", 0, 0.62, False), ("upper arm", 0.12, 0.68, True),
               ("forearm", 0.28, 0.66, True), ("thigh", 0, 0.36, True), ("shin", 0, 0.14, True),
               ("bow", 0.3, 0.6, False), ("quiver", -0.12, 0.45, False)],
    "moth": [("head", 0.3, 0.05, False), ("thorax", 0.1, 0, False), ("abdomen", -0.3, -0.1, False),
             ("forewing", 0, 0.25, False), ("hindwing", -0.1, 0.15, False), ("forewing half", 0.15, 0.3, False),
             ("hindwing half", -0.2, 0.1, False), ("antenna", 0.35, 0.2, False)],
    "warden": [("helm", 0.08, 0.88, False), ("torso", 0.02, 0.62, False), ("shoulder plate", -0.05, 0.75, False),
               ("upper arm", -0.12, 0.65, True), ("forearm", -0.18, 0.45, True), ("thigh", 0, 0.32, True),
               ("shin", 0, 0.12, True), ("tabard", 0.05, 0.4, False), ("shield", 0.28, 0.45, False),
               ("hammer", -0.3, 0.25, False), ("armour plate", 0, 0.55, False), ("gear boss", 0.05, 0.62, False)],
}

FRAME = re.compile(r"^(\d+)\. \((\d+)\) ")


def card(card_id):
    return next(c for c in book.CARDS if c["id"] == card_id)


def ticks_of(card_id):
    return [int(FRAME.match(l).group(2)) for l in card(card_id)["text"] if FRAME.match(l)]


def cells_of(path):
    sheet = Image.open(path).convert("RGBA")
    if sheet.width % CELL or sheet.height % CELL:
        raise SystemExit("%s: %dx%d is not a grid of %d-px cells" % (path, sheet.width, sheet.height, CELL))
    cols, rows = sheet.width // CELL, sheet.height // CELL
    return cols, [sheet.crop((c * CELL, r * CELL, c * CELL + CELL, r * CELL + CELL)) for r in range(rows) for c in range(cols)]


def box(cell):
    return cell.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()


def cut_anim(path, foe, name, card_id):
    cols, cells = cells_of(path)
    ticks = ticks_of(card_id)
    if len(ticks) != len(cells):
        raise SystemExit("%s: %d cells, but card %s has %d frames" % (path, len(cells), card_id, len(ticks)))
    boxes = [box(c) for c in cells]
    if any(b is None for b in boxes):
        raise SystemExit("%s: an empty cell" % path)
    x0 = max(0, min(b[0] for b in boxes) - MARGIN)
    y0 = max(0, min(b[1] for b in boxes) - MARGIN)
    x1 = min(CELL, max(b[2] for b in boxes) + MARGIN)
    y1 = min(CELL, max(b[3] for b in boxes) + MARGIN)
    k = FOES[foe]["game"] * STORE
    fw, fh = round((x1 - x0) * k), round((y1 - y0) * k)
    atlas = Image.new("RGBA", (fw * cols, fh * (len(cells) + cols - 1) // cols), (0, 0, 0, 0))
    for i, c in enumerate(cells):
        atlas.paste(c.crop((x0, y0, x1, y1)).resize((fw, fh), Image.LANCZOS), ((i % cols) * fw, (i // cols) * fh))
    file = "%s_%s.webp" % (foe, name)
    atlas.save(os.path.join(OUT, file), quality=92, method=6)
    ax, ay = FOES[foe]["anchor"]
    return {"file": file, "card": card_id, "fw": fw, "fh": fh, "frames": len(cells),
            "feetX": round((ax - x0) * k, 2), "feetY": round((ay - y0) * k, 2), "ticks": ticks}


def cut_pieces(path, foe, card_id):
    cols, cells = cells_of(path)
    spots = PIECES[foe]
    if len(spots) != len(cells):
        raise SystemExit("%s: %d cells, but %d pieces are placed for the %s" % (path, len(cells), len(spots), foe))
    k = FOES[foe]["game"] * STORE
    crops = []
    for c in cells:
        b = box(c)
        if b is None:
            raise SystemExit("%s: an empty cell" % path)
        b = (max(0, b[0] - MARGIN), max(0, b[1] - MARGIN), min(CELL, b[2] + MARGIN), min(CELL, b[3] + MARGIN))
        p = c.crop(b)
        crops.append(p.resize((max(1, round(p.width * k)), max(1, round(p.height * k))), Image.LANCZOS))
    fw, fh = max(p.width for p in crops), max(p.height for p in crops)
    atlas = Image.new("RGBA", (fw * cols, fh * (len(cells) + cols - 1) // cols), (0, 0, 0, 0))
    for i, p in enumerate(crops):
        atlas.paste(p, ((i % cols) * fw + (fw - p.width) // 2, (i // cols) * fh + (fh - p.height) // 2))
    file = "%s_pieces.webp" % foe
    atlas.save(os.path.join(OUT, file), quality=92, method=6)
    size = FOES[foe]["size"]
    return {"file": file, "card": card_id, "fw": fw, "fh": fh, "frames": len(cells),
            "list": [{"name": n, "x": round(x * size, 1), "y": round(-y * size, 1), "twice": t} for n, x, y, t in spots]}


def main(args):
    if len(args) != 1 or not os.path.isdir(args[0]):
        print(__doc__)
        return 1
    folder = args[0]
    files = {f: os.path.join(folder, f) for f in os.listdir(folder) if f.lower().endswith(".png")}
    meta = {"scale": 1 / STORE, "foes": {}}
    os.makedirs(OUT, exist_ok=True)
    for key, (foe, name, card_id) in SHEETS.items():
        found = [p for f, p in files.items() if f.lower().endswith("-%s.png" % key)]
        if not found:
            print("%-13s (no sheet: skipped)" % key)
            continue
        f = meta["foes"].setdefault(foe, {"game": FOES[foe]["game"], "anims": {}})
        if name == "pieces":
            f["pieces"] = s = cut_pieces(found[0], foe, card_id)
            print("%-13s %2d pieces in frames of %dx%d" % (key, s["frames"], s["fw"], s["fh"]))
        else:
            f["anims"][name] = s = cut_anim(found[0], foe, name, card_id)
            print("%-13s %2d frames of %dx%d, feet at %.1f,%.1f, %d ticks" % (key, s["frames"], s["fw"], s["fh"], s["feetX"], s["feetY"], sum(s["ticks"])))
    with open(META, "w") as f:
        json.dump(meta, f, indent=1)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
