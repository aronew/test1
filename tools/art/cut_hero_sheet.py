#!/usr/bin/env python3
"""Cuts the Cat's SOL sheets into the game's hero frames.

    python3 tools/art/cut_hero_sheet.py SHEET.png NAME [SHEET.png NAME ...]

Each sheet is a grid of 512-px cells (4 columns, 2 to 4 rows) on a transparent
background, made from a card of docs/prompt-book/hero-motion-book.html: his
feet at x = 256, y = 430 in every cell. Every frame of a sheet is cropped to
the box that holds all of them (so the feet keep the same place), scaled to
twice the game's size, and packed into public/assets/hero/cat/NAME.webp.
src/data/hero-cat.json records each sheet's frame size, the feet
point in a frame, and how many ticks (sixtieths of a second) each frame shows,
taken from the card in tools/book/hero_book_data.py.

NAME is the card's animation: idle (H3), idle_break (H4), walk (H5), run (H6),
run_turn (H7), jump (H8), air (H9), land_hard (H10), roll (H11), ladder (H12),
ladder_ends (H13), hurt (H14), death (H15), flask (H16), and the strikes:
sword1 (H17), sword2 (H18), sword3 (H19), air_sword12 (H20), air_sword3 (H21),
slam (H22), sword_runs (H23); the sigil's rift cast, rift (H27), the whole of
him; and the off-hand weapons, drawn from the waist up: bow (H24), bow_aim
(H25), gun (H26), shield (H28). Those are
cut the same way (their feet point lies below the frame) and marked "upper":
the game lays them over his legs' frame, cut off at the waist, which each
one's "waistUp" gives in world px above his feet (see UPPER_SCALE).

The whole of him armed (H29 to H37) replaces those: gun_stand, gun_run, gun_run_ud, gun_air, bow_stand,
bow_walk, bow_walk_ud_air, shield_stand, shield_walk_air. The gun cards stand him at x = 190 (ARMED_FEET), so the
long gun fits. Each frame carries a magenta dot in front of the muzzle, the arrow's tip or the shield's face: the tool
records it per frame as "aim" (world px from his feet, facing right) and paints it out.

In the strike sheets he holds the book's stand-in blade, a flat bar of pure
green. In each frame the tool finds it: where its grip end is, which way it
points, and whether his body hides part of it (then the game draws the sword
behind him). It records that per frame as "blade" and lifts the bar out, so
the game can draw the sword he has along the same line. A smear frame's green
smear is repainted as a pale streak, and the game draws no sword over it.
"""

import json
import os
import re
import sys

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
OUT = os.path.join(ROOT, "public", "assets", "hero", "cat")
META = os.path.join(ROOT, "src", "data", "hero-cat.json")
sys.path.insert(0, os.path.join(ROOT, "tools", "book"))

import hero_book_data as book  # noqa: E402

CELL = 512
FEET = (256, 430)          # where the book puts his feet in every cell
GAME = 0.41                # his size in the game, as the book says (200 px -> 82 px)
STORE = 2                  # frames are kept at twice that, for sharp edges on large screens
MARGIN = 4                 # px kept round the frames' box, in the sheet's pixels
CARD = {"idle": "H3", "idle_break": "H4", "walk": "H5", "run": "H6", "run_turn": "H7", "jump": "H8",
        "air": "H9", "land_hard": "H10", "roll": "H11", "ladder": "H12", "ladder_ends": "H13",
        "hurt": "H14", "death": "H15", "flask": "H16", "sword1": "H17", "sword2": "H18", "sword3": "H19",
        "air_sword12": "H20", "air_sword3": "H21", "slam": "H22", "sword_runs": "H23",
        "bow": "H24", "bow_aim": "H25", "gun": "H26", "rift": "H27", "shield": "H28",
        "gun_stand": "H29", "gun_run": "H30", "gun_run_ud": "H31", "gun_air": "H32", "bow_stand": "H33",
        "bow_walk": "H34", "bow_walk_ud_air": "H35", "shield_stand": "H36", "shield_walk_air": "H37"}
ARMED = {"H29", "H30", "H31", "H32", "H33", "H34", "H35", "H36", "H37"}
ARMED_FEET = {"H29": (190, 430), "H30": (190, 430), "H31": (190, 430), "H32": (190, 430)}
UPPER = {"H24", "H25", "H26", "H28"}   # drawn from the waist up, to lay over his legs' frame
# The upper-body sheets came out drawing him smaller than the rest of the book (his ring 11 px across against 14,
# eyes to ear tips 46 px against 60), with a dark outline inked along the cut at his waist. The tool paints that
# outline out and scales them back up to his size about the top of his head (UPPER_PIVOT, nudged UPPER_DX to the
# right, where the full-body sheets put his head); each one then records where its cut lies above his feet.
UPPER_SCALE = 1.28
UPPER_PIVOT = (256, 222)
UPPER_DX = 6
UPPER_CUT = 325            # where the inked outline along the cut starts, in the sheets as drawn
# The duelist H26 came drawn the same size but cut clean at y = 330, with no outline along it, so there is
# nothing to paint out (painting would eat the gun where it hangs below the waist).
UPPER_CUTS = {"H26": (330, False)}
FEATHER = 5                # rows above it that fade out over his legs
BLADE = 135                # the stand-in blade's length in the sheet, as the book draws it
SMEAR = (232, 236, 242, 205)  # the colour a smear frame's green becomes
BLADED = {"H17", "H18", "H19", "H20", "H21", "H22", "H23"}
FRAME = re.compile(r"^(\d+)\. \((\d+)\) ")


def ticks_of(card_id):
    card = next(c for c in book.CARDS if c["id"] == card_id)
    return [int(m.group(2)) for m in (FRAME.match(l) for l in card["text"]) if m]


def greenness(px):
    r, g, b, a = px
    return g - max(r, b) if a else 0


def blade_of(cell):
    """Finds the stand-in blade in a cell and lifts it out. Returns the cleaned cell and what was found."""
    import math
    w, h = cell.size
    data = cell.load()
    core, body = [], [0.0, 0.0, 0]
    for y in range(h):
        for x in range(w):
            p = data[x, y]
            if p[3] > 128 and p[1] > 150 and greenness(p) > 90:
                core.append((x, y))
            elif p[3] > 128:
                body[0] += x; body[1] += y; body[2] += 1
    if len(core) < 200:
        return cell, None
    smear = len(core) > 3000
    for y in range(h):
        for x in range(w):
            p = data[x, y]
            gn = greenness(p)
            if gn > 90 and p[1] > 150:
                data[x, y] = SMEAR if smear else (0, 0, 0, 0)
            elif gn > 30:
                # the soft edge where the green met his outline or the background
                v = max(p[0], p[2])
                data[x, y] = (SMEAR[0], SMEAR[1], SMEAR[2], min(p[3], SMEAR[3])) if smear else ((v, v, v, p[3]) if p[3] == 255 else (0, 0, 0, 0))
    if smear:
        return cell, {"k": "smear"}
    n = len(core)
    cx = sum(x for x, _ in core) / n
    cy = sum(y for _, y in core) / n
    sxx = sum((x - cx) ** 2 for x, _ in core) / n
    syy = sum((y - cy) ** 2 for _, y in core) / n
    sxy = sum((x - cx) * (y - cy) for x, y in core) / n
    ang = 0.5 * math.atan2(2 * sxy, sxx - syy)
    ux, uy = math.cos(ang), math.sin(ang)
    ts = [(x - cx) * ux + (y - cy) * uy for x, y in core]
    e1 = (cx + min(ts) * ux, cy + min(ts) * uy)
    e2 = (cx + max(ts) * ux, cy + max(ts) * uy)
    bx, by = (body[0] / body[2], body[1] / body[2]) if body[2] else (cx, cy)
    tip, other = (e1, e2) if math.dist(e1, (bx, by)) > math.dist(e2, (bx, by)) else (e2, e1)
    dx, dy = other[0] - tip[0], other[1] - tip[1]
    d = math.hypot(dx, dy) or 1
    grip = (tip[0] + dx / d * BLADE, tip[1] + dy / d * BLADE)
    return cell, {"k": "bar", "grip": grip, "tip": tip, "seen": len(core)}


def aim_dot(cell):
    """Finds the magenta aim dot in a cell and paints it out. Returns its centre, or None."""
    d = cell.load()
    core = [(x, y) for y in range(CELL) for x in range(CELL)
            if d[x, y][3] > 128 and d[x, y][0] > 200 and d[x, y][2] > 200 and d[x, y][1] < 90]
    if not core:
        return None
    cx = sum(x for x, _ in core) / len(core)
    cy = sum(y for _, y in core) / len(core)
    for y in range(max(0, int(cy) - 9), min(CELL, int(cy) + 10)):
        for x in range(max(0, int(cx) - 9), min(CELL, int(cx) + 10)):
            r, g, b, a = d[x, y]
            if a and r > g + 50 and b > g + 50:
                d[x, y] = (0, 0, 0, 0)
    return cx, cy


def fix_upper(cell, card_id):
    """Paints out the outline inked along an upper-body sheet's cut, and scales the drawing up to his size."""
    d = cell.load()
    cut_y, inked = UPPER_CUTS.get(card_id, (UPPER_CUT, True))
    xs = [x for x in range(CELL) if d[x, cut_y - 3][3] > 128]
    if xs:
        x0, x1 = max(0, min(xs) - 12), min(CELL, max(xs) + 13)
        for y in range(cut_y, cut_y + 12) if inked else ():
            for x in range(x0, x1):
                p = d[x, y]
                if p[3] and max(p[:3]) < 48:
                    d[x, y] = (0, 0, 0, 0)
        # and the robe's last few rows above it fade out, so it melts into the robe of his legs' frame (drawn under
        # it there). Only the red of the robe: a hand, an arrow or the dark top crossing the line keep their edge.
        for y in range(cut_y - FEATHER, cut_y):
            k = (cut_y - y) / (FEATHER + 1)
            for x in range(x0, x1):
                p = d[x, y]
                if p[3] and p[0] > p[1] + 25 and p[0] > p[2] + 15:
                    d[x, y] = p[:3] + (round(p[3] * k),)
    a, (px, py) = 1 / UPPER_SCALE, UPPER_PIVOT
    # each pixel of the result is read from the drawing at the pivot plus its offset shrunk back
    return cell.transform(cell.size, Image.AFFINE, (a, 0, px - (px + UPPER_DX) * a, 0, a, py - py * a), resample=Image.BICUBIC)


def cut(path, name):
    sheet = Image.open(path).convert("RGBA")
    cols, rows = sheet.width // CELL, sheet.height // CELL
    cells = [sheet.crop((c * CELL, r * CELL, c * CELL + CELL, r * CELL + CELL)) for r in range(rows) for c in range(cols)]
    ticks = ticks_of(CARD[name])
    if len(ticks) != len(cells):
        raise SystemExit("%s: %d cells, but card %s has %d frames" % (path, len(cells), CARD[name], len(ticks)))
    if CARD[name] in UPPER:
        cells = [fix_upper(c, CARD[name]) for c in cells]
    feet = ARMED_FEET.get(CARD[name], FEET)
    aims = [aim_dot(c) for c in cells] if CARD[name] in ARMED else None
    blades = None
    if CARD[name] in BLADED:
        found = [blade_of(c) for c in cells]
        cells = [c for c, _ in found]
        blades = [b for _, b in found]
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
    out = {"file": name + ".webp", "card": CARD[name], "fw": fw, "fh": fh, "frames": len(cells),
           "feetX": round((feet[0] - x0) * k, 2), "feetY": round((feet[1] - y0) * k, 2), "ticks": ticks}
    if aims is not None:
        out["whole"] = True
        out["aim"] = [None if a is None else [round((a[0] - feet[0]) * GAME, 1), round((a[1] - feet[1]) * GAME, 1)] for a in aims]
    if CARD[name] in UPPER:
        out["upper"] = True
        cut_y = UPPER_CUTS.get(CARD[name], (UPPER_CUT, True))[0]
        out["waistUp"] = round((FEET[1] - (UPPER_PIVOT[1] + UPPER_SCALE * (cut_y - UPPER_PIVOT[1]))) * GAME, 2)
    if blades is not None:
        out["blade"] = [blade_json(b, cells[i]) for i, b in enumerate(blades)]
    return out


def blade_json(b, cell):
    """A frame's blade for the game: its grip relative to his feet and its angle (world px, facing right), and
    whether it is drawn in front of him. It is behind him when his body hides more than a tenth of it past the paw."""
    import math
    if b is None or b["k"] == "smear":
        return b
    gx, gy = b["grip"]
    tx, ty = b["tip"]
    ang = math.atan2(ty - gy, tx - gx)
    data = cell.load()
    hidden = total = 0
    for i in range(30, BLADE - 4):          # past the paw, up to just short of the tip
        x, y = round(gx + math.cos(ang) * i), round(gy + math.sin(ang) * i)
        if 0 <= x < cell.width and 0 <= y < cell.height:
            total += 1
            if data[x, y][3] > 128:          # after the bar was lifted out, anything left on its line is him
                hidden += 1
    return {"k": "bar", "gx": round((gx - FEET[0]) * GAME, 2), "gy": round((gy - FEET[1]) * GAME, 2),
            "ang": round(ang, 4), "front": not total or hidden / total < 0.1}


def main(args):
    if len(args) < 2 or len(args) % 2:
        print(__doc__)
        return 1
    meta_path = META
    meta = {"scale": 1 / STORE, "sheets": {}}
    if os.path.exists(meta_path):
        meta = json.load(open(meta_path))
    meta.pop("waistUp", None)
    meta["sheets"].pop("cast", None)   # the coal throw's upper body (old H27), gone with the rift
    for path, name in zip(args[::2], args[1::2]):
        if name not in CARD:
            raise SystemExit("unknown animation %r (one of %s)" % (name, ", ".join(CARD)))
        meta["sheets"][name] = cut(path, name)
        s = meta["sheets"][name]
        print("%-11s %2d frames of %dx%d, feet at %.1f,%.1f, %d ticks" % (name, s["frames"], s["fw"], s["fh"], s["feetX"], s["feetY"], sum(s["ticks"])))
    with open(meta_path, "w") as f:
        json.dump(meta, f, indent=1)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
