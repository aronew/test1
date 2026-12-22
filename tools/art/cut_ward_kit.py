"""Cut the Vermilion Ward's returned kit (the ward book's cards, as SOL gave them back) into the files the game loads.

    python3 -I tools/art/cut_ward_kit.py KITDIR

KITDIR holds the eleven images by the names SOL's export gave them: parallax-far, -middle, -near, -front (VW1-VW4),
back-wall (BW1), gate-hall (GH1), shrine-gates (SG1), lights (LT1), set-dressing (DR1), traversal (PT1) and breakables
(BK1). The sheets are 4 x 2 cells of 512 px drawn at the kit's 128 px a cell, so the pieces keep their size: each is
cut to what is drawn in its cell, about the point the game hangs it by (its anchor, in cell pixels), and written to
public/assets/places/ward/. src/data/ward-kit.json records every piece's size and anchor for the game.
"""
import json
import os
import shutil
import subprocess
import sys

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, "public", "assets", "places", "ward")
DATA = os.path.join(ROOT, "src", "data", "ward-kit.json")
CELL = 512


def cell(sheet, i):
    r, c = divmod(i - 1, 4)
    return sheet.crop((c * CELL, r * CELL, c * CELL + CELL, r * CELL + CELL))


def anchored(im, ax, ay, ox, oy, pad=2):
    """The drawn part of a cell, cut so that the anchor (ax, ay) falls at the fractions (ox, oy) of the piece."""
    x0, y0, x1, y1 = im.split()[3].point(lambda a: 255 if a > 12 else 0).getbbox()
    x0, y0, x1, y1 = x0 - pad, y0 - pad, x1 + pad, y1 + pad
    # widen the box until the anchor sits where it should
    def span(a, lo, hi, f):
        if f <= 0:
            return a, max(hi, a + 1)
        if f >= 1:
            return min(lo, a - 1), a
        w = max((a - lo) / f, (hi - a) / (1 - f))
        return a - f * w, a + (1 - f) * w
    l, r = span(ax, x0, x1, ox)
    t, b = span(ay, y0, y1, oy)
    box = tuple(int(round(v)) for v in (l, t, r, b))
    out = Image.new("RGBA", (box[2] - box[0], box[3] - box[1]), (0, 0, 0, 0))
    out.paste(im.crop(box), (0, 0))
    return out


def save(im, rel):
    path = os.path.join(OUT, rel + ".png")
    os.makedirs(os.path.dirname(path), exist_ok=True)
    im.save(path, optimize=True)
    return rel


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    src = sys.argv[1]
    load = lambda n: Image.open(os.path.join(src, n + ".png"))
    os.makedirs(OUT, exist_ok=True)
    pieces = {}

    def piece(name, im, ox, oy, **more):
        rel = save(im, "kit/" + name)
        pieces[name] = {"file": rel, "w": im.width, "h": im.height, "ox": ox, "oy": oy, **more}

    # ---- the view (VW1-VW4) and the gate hall (GH1), as they are
    for mine, theirs in [("far", "parallax-far"), ("mid", "parallax-middle"), ("near", "parallax-near"), ("front", "parallax-front")]:
        im = load(theirs)
        im = im.convert("RGB") if mine == "far" else im.convert("RGBA")
        im.save(os.path.join(OUT, "view", mine + ".webp") if os.path.isdir(os.path.join(OUT, "view")) else _mk(os.path.join(OUT, "view", mine + ".webp")), quality=90)
    load("gate-hall").convert("RGB").save(os.path.join(OUT, "gate-hall.webp"), quality=90)
    # ---- the plate wall (BW1), through the back-wall cutter
    subprocess.run([sys.executable, "-I", os.path.join(ROOT, "tools", "art", "cut_back.py"), "ward", "hull", os.path.join(src, "back-wall.png")], check=True)

    # ---- lights (LT1): anchors are where the light is, or where the piece hangs from
    lt = load("lights").convert("RGBA")
    piece("lamp0", anchored(cell(lt, 4), 256, 256, 0.5, 0.5), 0.5, 0.5)                       # red neon strip
    piece("lamp1", anchored(cell(lt, 1), 307, 298, 0.5, 0.5), 0.5, 0.5)                       # wall lantern
    piece("lamp1b", anchored(cell(lt, 2), 307, 300, 0.5, 0.5), 0.5, 0.5)                      # the rounder wall lantern
    piece("lantern", anchored(cell(lt, 3), 256, 16, 0.5, 0.0), 0.5, 0.0, light=(266 - 16) / 128)  # on its rod, hung from the top
    piece("candles", anchored(cell(lt, 5), 256, 480, 0.5, 1.0), 0.5, 1.0)                     # floor lantern
    piece("lamp2", anchored(cell(lt, 8), 268, 440, 0.5, 0.5), 0.5, 0.5)                       # the brass cage lamp
    piece("banner2", anchored(cell(lt, 7), 256, 360, 0.5, 0.0), 0.5, 0.0)                     # the sign, hung by its top
    # ---- the gate's banners (SG1 7, 8)
    sg = load("shrine-gates").convert("RGBA")
    piece("banner0", anchored(cell(sg, 7), 256, 180, 0.5, 0.0), 0.5, 0.0)
    piece("banner1", anchored(cell(sg, 8), 256, 280, 0.5, 0.0), 0.5, 0.0)
    # ---- breakables (BK1): standing on their bottom edge
    bk = load("breakables").convert("RGBA")
    for i, name in enumerate(["crate", "crate_burst", "barrel", "barrel_burst", "urn", "urn_burst", "bones", "rubble"], 1):
        piece(name, anchored(cell(bk, i), 256, 480, 0.5, 1.0), 0.5, 1.0)
    # ---- traversal (PT1): the catwalks 128 x 80 walked on along their top edge, the spikes a whole cell
    tv = load("traversal").convert("RGBA")
    for i, name in [(1, "catwalkLeft"), (2, "catwalkMiddle"), (3, "catwalkMiddleB"), (4, "catwalkRight")]:
        c = cell(tv, i).crop((192, 444, 320, 512))
        deck = Image.new("RGBA", (128, 80), (0, 0, 0, 0))
        deck.paste(c, (0, 0))
        piece(name, deck, 0, 0)
    piece("spikes", cell(tv, 6).crop((192, 352, 320, 480)), 0.5, 1.0)
    # the ladder, made to repeat: its rails drawn on straight through the cell, and its two rungs set 64 px apart
    lad = cell(tv, 5).crop((192, 192, 320, 320))
    tile = Image.new("RGBA", (128, 128), (0, 0, 0, 0))
    rail = lad.crop((0, 64, 128, 65))
    for y in range(128):
        tile.paste(rail, (0, y))
    rung = lad.crop((0, 31, 128, 48))
    for y in (24, 88):
        tile.alpha_composite(rung, (0, y))
    piece("ladder", tile, 0, 0, rails=[[2, 24], [104, 126]], plain=[44, 84], stub=40)
    # ---- the shrine gate (SG1): the open frame, the two leaves and the doorway's mask, laid in the frame's own box
    frame = cell(sg, 2).crop((128, 96, 384, 480))
    left = Image.new("RGBA", frame.size, (0, 0, 0, 0)); left.paste(cell(sg, 3).crop((192, 128, 320, 480)), (0, 32))
    right = Image.new("RGBA", frame.size, (0, 0, 0, 0)); right.paste(cell(sg, 4).crop((192, 128, 320, 480)), (128, 32))
    m = cell(sg, 5).split()[3].crop((128, 96, 384, 480)).point(lambda a: 255 if a > 128 else 0)
    for name, im in [("doors/door-open", frame), ("doors/leaf-left", left), ("doors/leaf-right", right)]:
        save(im, name)
    m.save(os.path.join(OUT, "doors", "opening-mask.png"))
    save(cell(sg, 6).crop((128, 96, 384, 480)), "doors/door-sealed")
    # ---- set dressing (DR1, and LT1's cabinet): standing on the floor, but the fan, which is set into the wall
    dr = load("set-dressing").convert("RGBA")
    dress = {}
    for i, name in enumerate(["fan", "pipes", "machine", "vent", "steam", "railing", "stairs", "crates"], 1):
        im = anchored(cell(dr, i), 256, 256 if name == "fan" else 480, 0.5, 0.5 if name == "fan" else 1.0)
        rel = save(im, "dress/" + name)
        dress[name] = {"file": rel, "w": im.width, "h": im.height, "wall": name == "fan"}
    im = anchored(cell(lt, 6), 256, 480, 0.5, 1.0)
    dress["cabinet"] = {"file": save(im, "dress/cabinet"), "w": im.width, "h": im.height, "wall": False}

    with open(DATA, "w") as f:
        json.dump({"pieces": pieces, "dress": dress}, f, indent=1)
    print("wrote", OUT, "and", DATA, len(pieces), "pieces,", len(dress), "dressing")


def _mk(path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    return path


if __name__ == "__main__":
    main()
