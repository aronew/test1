"""Cut a returned back-wall piece (the ward book's BW, OP, WN, RC and BY cards) into the files the game loads.

    python3 -I tools/art/cut_back.py PLACE PIECE IMAGE

PIECE is a name from render/kit.ts BACK_PIECES (hull, green, brace, deep, service, truss, open_6x4, open_8x5,
open_11x6, obs, ports, recess, cooling, shaft). The image is scaled to the station piece's exact size and written to
public/assets/places/PLACE/back/. A flat pure blue #0000FF background, if SOL gave one, is keyed out first.
The walls are made opaque (but for the lattice). The openings and windows keep the station's own masks, because the
pieces are painted to guides made from them. The recess frame is cut into its eight parts (48 px corners, 80 px
edges from the middle of each side). Then add PIECE to the look's back.have in src/level/districts.ts.
"""
import os
import shutil
import sys

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
A = os.path.join(ROOT, "public", "assets")
# piece: (file, size, opaque, station mask)
PIECES = {
    "hull": ("wall-plain", (1536, 896), True, None),
    "green": ("wall-panelled", (1536, 896), True, None),
    "brace": ("wall-shaft", (1536, 896), True, None),
    "deep": ("wall-machine", (1536, 896), True, None),
    "service": ("wall-service", (1536, 896), True, None),
    "truss": ("lattice", (2048, 1280), False, None),
    "open_6x4": ("opening-6x4", (768, 512), False, "dist/opening-768x512-mask.png"),
    "open_8x5": ("opening-8x5", (1024, 640), False, "dist/opening-1024x640-mask.png"),
    "open_11x6": ("opening-11x6", (1408, 768), False, "dist/opening-1408x768-mask.png"),
    "obs": ("window-long", (1329, 347), False, "bg/observation-window-mask.png"),
    "ports": ("window-ports", (1329, 401), False, "bg/triple-inspection-ports-mask.png"),
    "recess": ("recess", (384, 384), False, None),
    "cooling": ("bay-machine", (502, 616), False, None),
    "shaft": ("bay-shaft", (176, 880), False, None),
}


def key_blue(im):
    """Pure blue (and the soft blue fringe round the pieces) becomes transparent."""
    im = im.convert("RGBA")
    px = im.load()
    w, h = im.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if b > 150 and r < 90 and g < 90:
                px[x, y] = (0, 0, 0, 0)
    return im


def main():
    if len(sys.argv) != 4 or sys.argv[2] not in PIECES:
        sys.exit(__doc__)
    place, piece, src = sys.argv[1:]
    file, size, opaque, mask = PIECES[piece]
    out = os.path.join(A, "places", place, "back")
    os.makedirs(out, exist_ok=True)
    im = Image.open(src)
    im = im.convert("RGB") if opaque else key_blue(im)
    im = im.resize(size, Image.LANCZOS)
    if piece == "recess":
        C, E, W = 48, 80, 384
        mid = (W - E) // 2
        parts = {
            "nw": (0, 0, C, C), "ne": (W - C, 0, W, C), "sw": (0, W - C, C, W), "se": (W - C, W - C, W, W),
            "north": (mid, 0, mid + E, C), "south": (mid, W - C, mid + E, W),
            "west": (0, mid, C, mid + E), "east": (W - C, mid, W, mid + E),
        }
        os.makedirs(os.path.join(out, "recess"), exist_ok=True)
        for name, box in parts.items():
            im.crop(box).save(os.path.join(out, "recess", name + ".png"))
        print("wrote", os.path.join(out, "recess"), "(8 parts)")
        return
    im.save(os.path.join(out, file + ".png"))
    if mask:
        shutil.copyfile(os.path.join(A, mask), os.path.join(out, file + "-mask.png"))
    print("wrote", os.path.join(out, file + ".png"), size, "and its mask" if mask else "")


if __name__ == "__main__":
    main()
