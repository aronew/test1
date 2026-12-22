"""Packs a district's small pieces into one sheet, so the game loads one image in place of dozens.

    python3 -I tools/art/pack_look.py public/assets/places/ward

Takes kit/, dress/, doors/ and back/recess/ under the folder, writes pack.png and pack.json ({"kit/lamp0": [x, y, w, h],
...}) beside them and removes the loose files. The game cuts the sheet back into the same pieces when it loads
(render/kit.ts, unpackLooks), so nothing else changes. Run it again after tools/art/cut_ward_kit.py.
"""
import glob
import json
import os
import sys

from PIL import Image

PARTS = ['kit', 'dress', 'doors', 'back/recess']
W, PAD = 2048, 2


def main(root: str) -> None:
    files = [f for part in PARTS for f in sorted(glob.glob(os.path.join(root, part, '*.png')))]
    if not files:
        sys.exit(f'nothing to pack in {root}')
    ims = [(os.path.relpath(f, root)[:-4].replace(os.sep, '/'), Image.open(f).convert('RGBA'), f) for f in files]
    # shelves, tallest first
    ims.sort(key=lambda t: -t[1].height)
    x = y = shelf = 0
    where = {}
    for name, im, _ in ims:
        if x + im.width > W:
            x, y, shelf = 0, y + shelf + PAD, 0
        where[name] = [x, y, im.width, im.height]
        x += im.width + PAD
        shelf = max(shelf, im.height)
    sheet = Image.new('RGBA', (W, y + shelf), (0, 0, 0, 0))
    for name, im, _ in ims:
        sheet.paste(im, tuple(where[name][:2]))
    sheet.save(os.path.join(root, 'pack.png'), optimize=True)
    with open(os.path.join(root, 'pack.json'), 'w') as fh:
        json.dump(dict(sorted(where.items())), fh, indent=0)
    for _, _, f in ims:
        os.remove(f)
    for part in PARTS:
        d = os.path.join(root, part)
        if os.path.isdir(d) and not os.listdir(d):
            os.rmdir(d)
    print(f'packed {len(ims)} pieces into {sheet.size}')


if __name__ == '__main__':
    main(sys.argv[1])
