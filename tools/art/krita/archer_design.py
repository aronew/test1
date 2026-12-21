"""The Incense Sentry (the archer), side view facing right, aiming, as Krita layers of SVG shapes (read by build_figure.py).

A slim sentry under a conical straw hat, a porcelain face plate with one red lens, lacquered plates laced in gold
over jointed metal limbs, a bamboo quiver of smouldering incense bolts, and a repeating crossbow with a magazine,
a lever and a red sight lamp (the game's red aiming line starts there).

ARCHER_PLATE and ARCHER_LACE recolour the lacquered plates and their lacing (hex).
"""
import math, os
from celkit import *

NAME = 'Incense Sentry'
FILE = 'archer'
KRA = 'incense-sentry'
BOUNDS = (150, 958, 490)
CONTACT = (488, 205)

PLATE = os.environ.get('ARCHER_PLATE', '#4a3550')
LACE = os.environ.get('ARCHER_LACE', '#c99b3f')
CLOTH = '#3a4070'
CLOTH_TRIM = '#b8913f'
SUIT = '#2a2e35'
TROUSER = '#30343c'
STRAW = '#cdb065'
STRAW_LINE = '#8a7236'
PORCELAIN = '#ece6d6'
LENS = '#ff4b3a'
LENS_CORE = '#ffe0d6'
METAL = '#5d6a6b'
METAL_DK = '#3b4547'
BOOT = '#24272c'
WOOD = '#5b3d2b'
BRASS = '#c99b3f'
BAMBOO = '#a39050'
LEATHER = '#4a3328'
EMBER = '#ffb65a'
EMBER_CORE = '#fff2cf'
SMOKE = '#c4bfd2'


def lamellar(g, x0, x1, y0, y1, row=24, col=13):
    """Rows of small laced plates, clipped to whatever flat they sit on."""
    y = y0; r = 0
    while y < y1:
        g.detail.append(line(f'M{x0},{y} L{x1},{y - 4}', 3.2, LACE))
        off = (col / 2) if r % 2 else 0
        x = x0 + off
        while x < x1:
            g.detail.append(line(f'M{x:.1f},{y + 4} L{x + 1:.1f},{y + row - 3}', 2.0, tone(PLATE, 0.55)))
            x += col
        y += row; r += 1


def leg(thigh_g, shin_g, hip, knee, ankle, heel, toe):
    """Fitted trousers, a knee plate, a metal greave and an armoured boot."""
    kx, ky = knee; ax, ay = ankle
    th = limb(hip, knee, 54, 42)
    thigh_g.flats.append(fill(th, TROUSER))
    thigh_g.shade.append(fill(limb((hip[0] - 10, hip[1] + 6), (kx - 10, ky), 24, 18), SHADE))
    thigh_g.ink.append(outline(th))
    thigh_g.ink.append(line(f'M{(hip[0] + kx) / 2 - 6},{(hip[1] + ky) / 2 - 20} q8,14 4,30', 3))
    knee_plate = ellipse(kx + 4, ky + 2, 21, 17)
    thigh_g.ink.append(fill(knee_plate, METAL))
    thigh_g.ink.append(fill(f'M{kx - 16},{ky + 8} Q{kx + 4},{ky + 22} {kx + 24},{ky + 6} L{kx + 24},{ky + 12} Q{kx + 4},{ky + 26} {kx - 14},{ky + 14} Z', METAL_DK))
    thigh_g.ink.append(outline(knee_plate, 5.5))
    g = shin_g
    sh = limb((kx, ky + 8), ankle, 40, 30)
    g.flats.append(fill(sh, METAL))
    g.detail.append(fill(limb((kx + 6, ky + 14), (ax + 5, ay - 4), 8, 6), tone(METAL, 1.3)))
    g.shade.append(fill(limb((kx - 10, ky + 14), (ax - 9, ay), 14, 10), SHADE))
    g.ink.append(outline(sh))
    for t in (0.35, 0.65):
        x = kx + (ax - kx) * t; y = ky + 8 + (ay - ky - 8) * t
        g.ink.append(line(f'M{x - 15},{y - 2} L{x + 15},{y + 2}', 3))
    hx = heel
    boot = (f'M{hx + 4},{ay - 10} Q{hx - 6},{ay + 26} {hx},958 L{toe - 6},958 Q{toe + 10},956 {toe + 4},940 '
            f'Q{toe - 18},{ay + 16} {ax + 26},{ay + 2} L{ax + 14},{ay - 14} Z')
    g.flats.append(fill(boot, BOOT))
    g.detail.append(fill(f'M{toe - 34},{946} Q{toe - 28},{ay + 22} {toe - 8},{932} Q{toe + 10},{944} {toe + 4},958 L{toe - 34},958 Z', METAL))
    g.light.append(fill(f'M{hx + 10},{ay - 4} Q{(hx + toe) / 2},{ay - 6} {toe - 36},{ay + 22} L{toe - 40},{ay + 28} Q{(hx + toe) / 2},{ay + 4} {hx + 10},{ay + 6} Z', '#3c4148'))
    g.ink.append(outline(boot))
    g.ink.append(line(f'M{hx + 2},950 L{toe},950', 3))


def arm(g, shoulder, elbow, hand, grip_angle=0.0):
    """A short indigo sleeve, a jointed metal forearm and a gripping hand."""
    up = limb(shoulder, elbow, 36, 30)
    g.flats.append(fill(up, CLOTH))
    g.shade.append(fill(limb((shoulder[0] + 4, shoulder[1] + 8), (elbow[0] + 4, elbow[1] + 6), 14, 12), SHADE))
    g.ink.append(outline(up))
    fore = limb(elbow, hand, 28, 23)
    g.ink.append(fill(fore, METAL))
    g.ink.append(fill(limb((elbow[0] + 2, elbow[1] + 5), (hand[0] + 2, hand[1] + 5), 9, 7), METAL_DK))
    g.ink.append(outline(fore))
    g.ink.append(fill(ellipse(elbow[0], elbow[1], 13, 13), METAL_DK))
    g.ink.append(outline(ellipse(elbow[0], elbow[1], 13, 13), 5))
    hx, hy = hand
    fist = (f'M{hx - 12},{hy - 12} Q{hx + 4},{hy - 18} {hx + 16},{hy - 8} Q{hx + 22},{hy + 6} {hx + 12},{hy + 16} '
            f'Q{hx - 4},{hy + 20} {hx - 14},{hy + 8} Z')
    g.ink.append(fill(fist, METAL))
    g.ink.append(fill(f'M{hx - 14},{hy + 4} Q{hx},{hy + 10} {hx + 18},{hy + 4} Q{hx + 16},{hy + 14} {hx + 12},{hy + 16} Q{hx - 4},{hy + 20} {hx - 14},{hy + 8} Z', METAL_DK))
    g.ink.append(outline(fist, 5.5))
    for dx in (-4, 4, 11):
        g.ink.append(line(f'M{hx + dx},{hy - 12} L{hx + dx + 2},{hy + 14}', 2.4))


def build():
    groups = []

    # far leg, set back
    lo, th = Group('Far shin', far=True), Group('Far thigh', far=True)
    leg(th, lo, (456, 612), (412, 752), (358, 894), 330, 440)
    groups += [lo, th]

    # the quiver of incense bolts, tips alight, and their smoke
    g = Group('Quiver')
    q = limb((452, 604), (404, 396), 42, 40)
    g.flats.append(fill(q, BAMBOO))
    g.shade.append(fill(limb((462, 604), (416, 396), 16, 14), SHADE))
    g.light.append(fill(limb((440, 600), (394, 400), 7, 6), tone(BAMBOO, 1.35)))
    g.ink.append(outline(q))
    for t in (0.22, 0.5, 0.78):
        x = 452 + (404 - 452) * t; y = 604 + (396 - 604) * t
        g.ink.append(line(f'M{x - 22},{y + 5} L{x + 22},{y - 5}', 4))
    for (bx, by) in ((390, 334), (404, 328), (418, 336)):
        g.ink.append(tube(f'M{404 + (bx - 404) * 0.3},396 L{bx},{by}', 4.5, '#3a2e26', 4))
        g.ink.append(fill(ellipse(bx, by - 3, 5.5, 8), EMBER))
        g.ink.append(fill(ellipse(bx, by - 5, 2.4, 3.6), EMBER_CORE))
        g.ink.append(outline(ellipse(bx, by - 3, 5.5, 8), 3.5))
    groups.append(g)

    g = Group('Smoke')
    smoke = ('M404,318 C396,290 420,272 404,248 C390,228 360,236 352,214 C346,196 362,180 352,162 '
             'C368,176 368,196 364,210 C374,226 404,220 414,244 C428,270 410,292 414,318 Z')
    g.flats.append(fill(smoke, SMOKE, 0.82))
    g.shade.append(fill('M352,160 C340,200 380,230 414,246 L440,246 L440,160 Z', '#d9d4e6'))
    g.ink.append(line(smoke, 2.6, '#4b4658'))
    groups.append(g)

    # far arm, reaching forward to steady the crossbow under its stock
    g = Group('Far arm', far=True)
    arm(g, (486, 420), (556, 472), (660, 424))
    groups.append(g)

    # near leg, forward and bent
    lo, th = Group('Near shin'), Group('Near thigh')
    leg(th, lo, (490, 612), (562, 752), (556, 900), 530, 650)
    groups += [lo, th]

    # skirt of laced plates and the front tabard
    g = Group('Skirt')
    back_t = 'M434,602 L490,602 L488,706 L428,698 Z'
    front_t = 'M494,602 L544,602 L558,696 L504,706 Z'
    tab = 'M506,600 L538,600 L556,756 Q530,768 504,758 Z'
    for d in (back_t, front_t):
        g.flats.append(fill(d, PLATE))
    g.flats.append(fill(tab, CLOTH))
    lamellar(g, 426, 562, 618, 706, row=22, col=12)
    g.detail.append(fill(tab, CLOTH))
    g.detail.append(fill('M505,740 L554,738 L556,756 Q530,768 504,758 Z', CLOTH_TRIM))
    g.detail.append(fill(ellipse(522, 690, 9, 9), CLOTH_TRIM))
    g.detail.append(fill(ellipse(522, 690, 4, 4), CLOTH))
    g.shade.append(fill('M424,650 L566,660 L566,712 L424,712 Z', SHADE))
    g.shade.append(fill('M532,600 L566,600 L566,770 L540,770 Z', SHADE))
    for d in (back_t, front_t, tab):
        g.ink.append(outline(d))
    groups.append(g)

    # body: neck rings, the laced vest, the quiver strap, the belt
    g = Group('Body')
    vest = ('M462,398 C446,420 438,470 442,520 C444,560 448,590 450,612 L532,614 '
            'C530,592 536,560 548,520 C558,486 562,448 548,410 C530,398 490,394 462,398 Z')
    g.flats.append(fill(vest, PLATE))
    lamellar(g, 436, 566, 420, 590)
    g.detail.append(fill('M444,404 L466,398 L556,556 L540,572 Z', LEATHER))
    g.detail.append(fill('M440,586 L548,590 L546,610 L440,608 Z', LEATHER))
    g.shade.append(fill('M520,400 C560,440 560,520 532,620 L580,620 L580,400 Z', SHADE))
    g.shade.append(fill('M440,560 L560,566 L560,620 L440,620 Z', SHADE))
    g.light.append(fill('M466,402 C452,424 446,466 448,510 L458,510 C456,468 462,430 476,404 Z', tone(PLATE, 1.25)))
    g.ink.append(outline(vest))
    g.ink.append(line('M444,404 L540,572', 3))
    g.ink.append(line('M466,398 L556,556', 3))
    g.ink.append(line('M440,586 L548,590', 3.4))
    g.ink.append(line('M440,608 L546,610', 3.4))
    buckle = 'M512,584 L534,585 L533,612 L511,611 Z'
    g.ink.append(fill(buckle, BRASS))
    g.ink.append(outline(buckle, 4))
    g.ink.append(fill('M518,592 L528,592 L528,604 L518,604 Z', tone(BRASS, 0.6)))
    neck = 'M498,380 L540,384 L540,414 L496,410 Z'
    g.ink.append(fill(neck, METAL_DK))
    g.ink.append(outline(neck, 5))
    for y in (390, 400):
        g.ink.append(line(f'M498,{y} L540,{y + 3}', 3))
    groups.append(g)

    # head: a dark hood, the porcelain face plate and its red lens
    g = Group('Head')
    head = 'M498,392 C482,372 482,326 498,304 L562,300 C576,318 578,350 572,372 C566,388 550,396 532,398 Z'
    g.flats.append(fill(head, SUIT))
    mask = 'M518,304 L566,302 C580,322 582,352 574,374 C568,388 556,394 532,398 C522,370 520,330 518,304 Z'
    g.detail.append(fill(mask, PORCELAIN))
    g.shade.append(fill('M470,286 L600,286 L600,314 Q540,310 470,320 Z', SHADE))
    g.shade.append(fill('M470,370 C500,392 520,400 540,398 L540,410 L470,410 Z', SHADE))
    g.ink.append(outline(head))
    g.ink.append(line('M518,304 C522,330 524,370 532,398', 4))
    for y in (374, 382, 390):
        g.ink.append(line(f'M{542 + (y - 374) * 0.4},{y} L{556 + (y - 374) * 0.2},{y - 1}', 2.6))
    g.ink.append(line('M532,318 L540,334 L536,346', 2.4))
    lens = ellipse(556, 342, 13, 14)
    g.ink.append(fill(ellipse(556, 342, 17, 18), METAL_DK))
    g.ink.append(fill(lens, LENS))
    g.ink.append(fill(ellipse(558, 339, 5.5, 6), LENS_CORE))
    g.ink.append(outline(ellipse(556, 342, 17, 18), 4.5))
    g.ink.append(line('M496,312 Q510,350 524,394', 2.6, '#4b4f58'))  # chin cord
    groups.append(g)

    # the conical straw hat, a metal rim, a finial, bead cords at the back
    g = Group('Hat')
    hat = 'M520,170 Q588,236 664,290 Q530,318 390,300 Q452,236 520,170 Z'
    g.flats.append(fill(hat, STRAW))
    for tx in (420, 452, 486, 520, 556, 594, 632):
        g.detail.append(line(f'M520,176 L{tx},{306 if tx < 560 else 302}', 2.2, STRAW_LINE))
    for t in (0.42, 0.7):
        lx, ly = 520 + (392 - 520) * t, 170 + (300 - 170) * t
        rx, ry = 520 + (664 - 520) * t, 170 + (290 - 170) * t
        g.detail.append(line(f'M{lx:.0f},{ly:.0f} Q520,{ly + 24 * t:.0f} {rx:.0f},{ry:.0f}', 2.2, STRAW_LINE))
    g.detail.append(fill('M386,292 Q530,310 668,282 L668,292 Q530,320 386,302 Z', METAL))
    g.shade.append(fill('M520,170 L700,170 L700,330 L566,330 Q548,250 520,170 Z', SHADE))
    g.light.append(fill('M514,182 Q470,232 420,284 L430,286 Q478,236 518,188 Z', tone(STRAW, 1.3)))
    g.ink.append(outline(hat))
    g.ink.append(line('M390,300 Q530,318 664,290', 3.6))
    fin = 'M510,182 L520,158 L530,182 Z'
    g.ink.append(fill(fin, METAL))
    g.ink.append(outline(fin, 4.5))
    g.ink.append(fill(ellipse(520, 156, 6, 6), BRASS))
    g.ink.append(outline(ellipse(520, 156, 6, 6), 3.5))
    for x0, y1 in ((404, 350), (420, 364), (436, 346)):
        g.ink.append(line(f'M{x0},302 L{x0 - 4},{y1}', 2.6))
        g.ink.append(fill(ellipse(x0 - 4, y1 + 5, 5, 6), '#a8352a'))
        g.ink.append(outline(ellipse(x0 - 4, y1 + 5, 5, 6), 3))
    groups.append(g)

    # the repeating crossbow: stock, grip, magazine, lever, prod and string, a loaded bolt, a red sight lamp
    g = Group('Crossbow')
    stock = 'M468,404 L600,400 L812,396 Q826,398 824,408 L812,416 L600,420 L560,424 Q500,432 470,428 Q460,416 468,404 Z'
    grip = 'M584,416 L606,414 L612,462 Q604,470 594,466 Z'
    mag = 'M612,356 L752,352 Q760,354 760,362 L760,398 L612,402 Z'
    for d, c in ((stock, WOOD), (grip, WOOD), (mag, WOOD)):
        g.flats.append(fill(d, c))
    for x in (626, 742):
        g.detail.append(fill(f'M{x},350 L{x + 10},350 L{x + 10},404 L{x},404 Z', BRASS))
    g.detail.append(fill('M630,362 L740,360 L740,374 L630,376 Z', '#2a1d16'))
    for x in (652, 690):
        g.detail.append(fill(f'M{x},398 L{x + 8},398 L{x + 8},422 L{x},422 Z', BRASS))
    g.detail.append(fill('M466,402 L478,402 L480,430 L468,430 Z', BRASS))
    g.shade.append(fill('M460,414 L830,404 L830,440 L460,440 Z', SHADE))
    g.shade.append(fill('M612,384 L760,380 L760,404 L612,404 Z', SHADE))
    g.light.append(fill('M480,406 L810,398 L810,402 L480,410 Z', tone(WOOD, 1.35)))
    for d in (stock, grip, mag):
        g.ink.append(outline(d))
    for x in (640, 666, 692, 718):
        g.ink.append(line(f'M{x},364 L{x + 14},363', 2.6, '#c9b98a'))
    g.ink.append(line('M618,420 Q612,432 620,440', 3))  # trigger
    # lever, pivoting at the front of the magazine, its handle over the stock's back
    g.ink.append(tube('M772,404 C770,366 720,344 620,344', 7, WOOD))
    g.ink.append(fill(ellipse(616, 344, 9, 8), BRASS))
    g.ink.append(outline(ellipse(616, 344, 9, 8), 4))
    g.ink.append(fill(ellipse(772, 404, 6, 6), BRASS))
    # prod and string
    g.ink.append(line('M792,348 L712,402 L796,456', 4.5, INK))
    g.ink.append(line('M792,348 L712,402 L796,456', 2.0, '#e8e2cc'))
    g.ink.append(tube('M790,346 Q814,400 796,458', 11, METAL_DK))
    g.ink.append(line('M796,350 Q816,400 800,454', 2.4, tone(METAL, 1.25)))
    # the loaded bolt, its incense tip alight
    g.ink.append(tube('M716,394 L858,392', 4.5, '#3a2e26', 4))
    g.ink.append(fill('M716,388 L732,393 L716,400 Z', '#a8352a'))
    g.ink.append(fill(ellipse(864, 392, 9, 5.5), EMBER))
    g.ink.append(fill(ellipse(866, 391, 4, 2.4), EMBER_CORE))
    g.ink.append(outline(ellipse(864, 392, 9, 5.5), 3.5))
    # sight lamp under the tip: where the red aiming line comes from
    lamp = 'M806,410 L830,408 L832,424 L808,426 Z'
    g.ink.append(fill(lamp, METAL_DK))
    g.ink.append(outline(lamp, 4.5))
    g.ink.append(fill(ellipse(832, 416, 5, 6), LENS))
    g.ink.append(outline(ellipse(832, 416, 5, 6), 3))
    groups.append(g)

    # near arm, on the grip, elbow tucked; the laced pauldron over its shoulder
    g = Group('Near arm')
    arm(g, (510, 432), (532, 504), (598, 446))
    groups.append(g)

    g = Group('Pauldron')
    pauld = 'M472,410 C504,396 542,404 554,426 L546,478 C520,484 492,478 474,466 Z'
    g.flats.append(fill(pauld, PLATE))
    lamellar(g, 466, 560, 428, 480, row=18, col=12)
    g.shade.append(fill('M466,456 L560,462 L560,490 L466,490 Z', SHADE))
    g.light.append(fill('M478,412 C504,402 536,408 548,424 L542,428 C530,414 504,408 480,418 Z', tone(PLATE, 1.3)))
    g.ink.append(outline(pauld))
    g.ink.append(fill(ellipse(512, 414, 5, 4), BRASS))
    groups.append(g)

    glow = [(556, 342, 40, 38, LENS, 0.8), (832, 416, 24, 24, LENS, 0.8), (864, 392, 30, 22, EMBER, 0.8),
            (404, 326, 40, 30, EMBER, 0.6)]
    return groups, glow
