"""The moth, redrawn inked and cel-shaded, side view facing right, wings raised mid-beat (read by build_figure.py).

The game's moth (`buildMoth` in src/render/rig.ts, `Moth` in src/game/enemies.ts) is "a pale thing that roosts in
the vaults: fat body, ragged wings, a furnace mouth". It hangs off to one side of the Cat, glows and spits fire. This
keeps that: a fat furred body, ragged wings, two pale eyes and a furnace mouth. It gives it a bolder look: wings like
burning joss paper, crimson charred to black at the edge with a line of live ember behind the char, old cash coins for
eye-spots, long trailing tails that smoulder at the tips, a pale fur ruff, feathered antennae, and a violet abdomen
ringed with brass that burns at its tip.
"""
import math, os
from celkit import *

NAME = 'Joss Moth'
FILE = 'moth'
KRA = 'joss-moth'
BOUNDS = (166, 712, 552)      # the wing tips, the lowest feet, under the body
BODY = (552, 606)             # the middle of the body: where the game draws the moth's body
CELL_PX = 440                 # drawing px per game cell: the body, tail ember to mouth, is 0.8 cells like its hit box
CONTACT = (552, 70)

FUR = os.environ.get('MOTH_FUR', '#4d3a68')
WING = os.environ.get('MOTH_WING', '#9e2639')
WING_BASE = '#5a1b3c'
RUFF = '#c4b2d6'
HEAD = '#2c2140'
EMBER = '#ec6a2c'
HOT = '#ffb052'
CHAR = '#22100f'
VEIN = '#5f1424'
GOLD = '#d4a043'
HOLE = '#1a0d10'
EYE = '#ffecc0'
MAW = '#ff8a40'
MAW_CORE = '#ffe3a8'
IRON = '#3a3446'
BONE = '#d8ccb4'
LEG = '#231a2c'
FEATHER = '#b8873e'

FAR_XF = (-28, 8, -12, 548, 520)   # the far pair of wings, swung back behind the near pair


def P(x, y):
    return f'{x:.1f},{y:.1f}'


def quad(p0, c, p1, t):
    x = (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * c[0] + t * t * p1[0]
    y = (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * c[1] + t * t * p1[1]
    dx = 2 * (1 - t) * (c[0] - p0[0]) + 2 * t * (p1[0] - c[0]); dy = 2 * (1 - t) * (c[1] - p0[1]) + 2 * t * (p1[1] - c[1])
    L = math.hypot(dx, dy) or 1
    return x, y, -dy / L, dx / L


def torn(p0, c, p1, ts, jit, bites):
    """A torn, burnt edge along a curve: a run of uneven bites. Returns the path from p0 on, and the edge alone."""
    pts = []
    for t, j in zip(ts, jit):
        x, y, nx, ny = quad(p0, c, p1, t)
        pts.append((x + nx * j, y + ny * j))
    seg = ''
    for i, b in enumerate(bites):
        (ax, ay), (bx, by) = pts[i], pts[i + 1]
        _, _, nx, ny = quad(p0, c, p1, (ts[i] + ts[i + 1]) / 2)
        seg += f' Q{P((ax + bx) / 2 - nx * b, (ay + by) / 2 - ny * b)} {P(bx, by)}'
    return seg, 'M' + P(*pts[0]) + seg


def poly(pts, close=False):
    return 'M' + ' L'.join(P(x, y) for x, y in pts) + (' Z' if close else '')


def furry(cx, cy, rx, ry, rot=0, n=20, amp=0.12, taper=0.0, amps=None, tip=0.55):
    """A furred oval: tufts all round, optionally tapering toward its local -x end."""
    a_r = math.radians(rot); ca, sa = math.cos(a_r), math.sin(a_r)

    def at(a, s=1.0):
        lx = rx * math.cos(a) * s
        ly = ry * math.sin(a) * (1 - taper * (1 - math.cos(a)) / 2) * s
        return cx + lx * ca - ly * sa, cy + lx * sa + ly * ca
    step = 2 * math.pi / n
    d = 'M' + P(*at(0))
    for k in range(n):
        a0 = k * step; m = amps[k % len(amps)] if amps else amp
        d += f' Q{P(*at(a0 + step * tip * 0.4, 1 + m * 0.9))} {P(*at(a0 + step * tip, 1 + m))}'
        d += f' Q{P(*at(a0 + step * (tip + (1 - tip) * 0.6), 1 + m * 0.15))} {P(*at(a0 + step))}'
    return d + ' Z'


def local(cx, cy, rot):
    a_r = math.radians(rot); ca, sa = math.cos(a_r), math.sin(a_r)
    return lambda lx, ly: (cx + lx * ca - ly * sa, cy + lx * sa + ly * ca)


def coin(g, cx, cy, r):
    """An old cash coin for an eye-spot: a round of brass with a square hole, an ember glinting in it."""
    s = r * 0.36
    sq = poly([(cx - s, cy - s), (cx + s, cy - s), (cx + s, cy + s), (cx - s, cy + s)], True)
    g.detail.append(fill(ellipse(cx, cy, r + 5, r + 5), CHAR))
    g.detail.append(fill(ellipse(cx, cy, r, r), GOLD))
    g.detail.append(fill(ellipse(cx - r * 0.12, cy - r * 0.16, r * 0.8, r * 0.7), tone(GOLD, 1.25)))
    g.detail.append(line(ellipse(cx, cy, r * 0.8, r * 0.8), 2.6, tone(GOLD, 0.62)))
    for (ox, oy) in ((0, -1), (1, 0), (0, 1), (-1, 0)):     # four marks round the hole, not letters
        g.detail.append(fill(ellipse(cx + ox * r * 0.58, cy + oy * r * 0.58, r * 0.09, r * 0.09), tone(GOLD, 0.55)))
    g.detail.append(fill(sq, HOLE))
    g.detail.append(fill(ellipse(cx + s * 0.15, cy - s * 0.1, s * 0.42, s * 0.42), MAW))
    g.ink.append(outline(ellipse(cx, cy, r, r), 4.5))
    g.ink.append(line(sq, 3))


def burn(g, cx, cy, r):
    """A burn spot: char ringed with live ember."""
    g.detail.append(fill(ellipse(cx, cy, r + 8, r + 6.5), EMBER))
    g.detail.append(fill(ellipse(cx, cy, r + 3.5, r + 2.8), HOT))
    g.detail.append(fill(ellipse(cx, cy, r, r * 0.85), CHAR))
    g.ink.append(line(ellipse(cx, cy, r, r * 0.85), 2.4))


def burnt_edge(g, d):
    """Along a torn edge: ember, a hot line, then black char at the very rim (clipped to the wing)."""
    g.detail.append(line(d, 48, EMBER))
    g.detail.append(line(d, 26, HOT))
    g.detail.append(line(d, 17, CHAR))


def forewing(g):
    root_f, apex, tornus, root_b = (588, 506), (604, 168), (392, 362), (532, 522)
    ts = [0, .09, .2, .28, .41, .52, .6, .72, .83, .92, 1]
    seg, edge = torn(apex, (470, 210), tornus, ts, [0, 4, -2, 6, 0, 5, -3, 4, 0, 3, 0], [14, 6, 22, 10, 26, 8, 18, 12, 20, 6])
    d = f'M{P(*root_f)} C630,430 646,300 {P(*apex)}' + seg + f' C428,420 478,500 {P(*root_b)} Z'
    g.flats.append(fill(d, WING))
    g.detail.append(fill('M634,404 C584,420 512,432 462,472 L520,570 L670,570 Z', WING_BASE))
    for t in (0.2, 0.41, 0.6, 0.83):                          # veins fanning out from the root
        ex, ey, _, _ = quad(apex, (470, 210), tornus, t)
        g.detail.append(line(f'M566,500 Q{(566 + ex) / 2 + 30:.1f},{(500 + ey) / 2 + 10:.1f} {P(ex, ey)}', 3.6, VEIN))
    g.detail.append(line('M578,500 C610,420 618,300 600,180', 3.6, VEIN))
    burnt_edge(g, edge)
    coin(g, 540, 318, 38)
    burn(g, 502, 252, 9)
    burn(g, 466, 342, 6)
    g.shade.append(fill('M380,350 C440,420 480,500 530,532 L630,548 L620,488 C548,474 474,424 424,340 Z', SHADE))
    g.light.append(fill('M594,498 C628,428 640,300 606,178 L597,190 C626,300 616,428 584,498 Z', tone(WING, 1.32)))
    g.ink.append(outline(d))


def hindwing(g):
    top, tail0 = (372, 388), (316, 478)
    seg, edge = torn(top, (318, 404), tail0, [0, .22, .5, .75, 1], [0, 3, -2, 3, 0], [12, 18, 8, 14])
    d = (f'M548,528 C504,452 436,392 {P(*top)}' + seg +
         ' C300,540 272,596 248,642 Q238,664 260,656 C292,604 326,552 360,512 C404,524 468,560 520,566 Z')
    g.flats.append(fill(d, WING))
    g.detail.append(fill('M490,428 C466,470 446,504 430,540 L560,610 L590,500 Z', WING_BASE))
    g.detail.append(line('M540,540 Q440,470 380,400', 3.2, VEIN))
    g.detail.append(line('M536,548 Q420,500 330,452', 3.2, VEIN))
    g.detail.append(line('M520,556 Q400,540 300,580', 3.2, VEIN))
    burnt_edge(g, edge)
    g.detail.append(fill(limb((296, 590), (250, 652), 40, 18), EMBER))
    g.detail.append(fill(limb((272, 622), (250, 652), 16, 8), HOT))
    coin(g, 430, 462, 22)
    g.shade.append(fill('M354,508 C404,524 468,560 520,566 L540,610 L330,560 Z', SHADE))
    g.light.append(fill('M540,522 C500,452 436,400 380,396 L378,406 C434,410 494,460 530,528 Z', tone(WING, 1.32)))
    g.ink.append(outline(d))
    # the tail smoulders at its tip
    g.ink.append(fill(ellipse(248, 662, 18, 17), EMBER))
    g.ink.append(fill(ellipse(250, 659, 8.5, 7.5), HOT))
    g.ink.append(outline(ellipse(248, 662, 18, 17), 5))


def leg(g, pts, w=8):
    g.ink.append(tube(poly(pts), w, LEG, 5))
    (x0, y0), (x1, y1) = pts[-2], pts[-1]
    L = math.hypot(x1 - x0, y1 - y0); ux, uy = (x1 - x0) / L, (y1 - y0) / L
    g.ink.append(line(f'M{P(x1, y1)} Q{P(x1 + ux * 14, y1 + uy * 14)} {P(x1 + ux * 10 - uy * 12, y1 + uy * 10 + ux * 12)}', 5, INK))
    for (x, y) in pts[1:-1]:                                  # a spur at each joint
        g.ink.append(line(f'M{P(x, y)} L{P(x - 8, y + 10)}', 4, INK))


def antenna(g, root, ctrl, tip, w=30):
    """A feathered antenna: a lance of barbs along a shaft."""
    n = 16; left, right, shaft = [], [], []
    for i in range(n + 1):
        t = i / n
        x, y, nx, ny = quad(root, ctrl, tip, t)
        hw = w / 2 * (math.sin(math.pi * min(1, t * 1.15)) ** 0.8 if t > 0 else 0)
        left.append((x + nx * hw, y + ny * hw)); right.append((x - nx * hw, y - ny * hw)); shaft.append((x, y))
    d = poly(left + right[::-1], True)
    g.flats.append(fill(d, FEATHER))
    g.shade.append(fill(poly(shaft + right[::-1], True), SHADE))
    for i in range(2, n - 1):
        for side in (left, right):
            g.ink.append(line(f'M{P(*shaft[i - 1])} L{P(*side[i + 1])}', 2.2, tone(FEATHER, 0.5)))
    g.ink.append(line(poly(shaft), 3.6))
    g.ink.append(outline(d, 4.5))


def build():
    groups = []

    # the far pair of wings, swung back behind the near pair
    g = Group('Far hindwing', far=True, xf=FAR_XF); hindwing(g); groups.append(g)
    g = Group('Far forewing', far=True, xf=FAR_XF); forewing(g); groups.append(g)

    g = Group('Far legs', far=True)
    for pts in (((628, 600), (668, 640), (702, 626)), ((578, 608), (590, 662), (572, 698)), ((530, 600), (526, 652), (500, 690))):
        leg(g, pts, 7)
    groups.append(g)
    g = Group('Far antenna', far=True); antenna(g, (652, 524), (680, 420), (748, 366), 26); groups.append(g)

    # the abdomen: violet fur ringed with brass, burning at the tip
    g = Group('Abdomen')
    cx, cy, rx, ry, rot, taper = 452, 642, 104, 54, -40, 0.45
    at = local(cx, cy, rot)
    ab = furry(cx, cy, rx, ry, rot, 22, 0.1, taper)
    g.flats.append(fill(ab, FUR))
    for u in (0.46, 0.1, -0.26, -0.6):
        h = ry * math.sqrt(1 - u * u) * (1 - taper * (1 - u) / 2) * 1.15
        band = f'M{P(*at(rx * u, -h))} Q{P(*at(rx * u - 22, 0))} {P(*at(rx * u, h))}'
        g.detail.append(line(band, 16, tone(FUR, 0.62)))
        g.detail.append(line(band, 6.5, GOLD))
    g.shade.append(fill(poly([at(-2 * rx, ry * 0.2), at(2 * rx, ry * 0.2), at(2 * rx, 3 * ry), at(-2 * rx, 3 * ry)], True), SHADE))
    g.light.append(fill(furry(*at(rx * 0.1, -ry * 0.66), rx * 0.55, ry * 0.2, rot, 10, 0.2), tone(FUR, 1.3)))
    g.ink.append(outline(ab))
    tx, ty = at(-rx * 0.98, 0)
    g.ink.append(fill(ellipse(tx, ty, 16, 15), EMBER))
    g.ink.append(fill(ellipse(tx + 1, ty - 2, 7, 6), HOT))
    g.ink.append(outline(ellipse(tx, ty, 16, 15), 5))
    groups.append(g)

    # the thorax
    g = Group('Thorax')
    th = furry(558, 562, 70, 60, 0, 20, 0.12)
    g.flats.append(fill(th, FUR))
    g.shade.append(fill('M480,580 C520,620 590,630 640,590 L650,660 L470,660 Z', SHADE))
    g.light.append(fill(furry(540, 522, 40, 14, -8, 8, 0.25), tone(FUR, 1.3)))
    g.ink.append(outline(th))
    groups.append(g)

    g = Group('Near hindwing'); hindwing(g); groups.append(g)
    g = Group('Near forewing'); forewing(g); groups.append(g)

    g = Group('Near legs')
    for pts in (((642, 606), (690, 634), (726, 612)), ((596, 614), (620, 666), (602, 708)), ((546, 608), (550, 666), (522, 706))):
        leg(g, pts, 8)
    groups.append(g)

    # the ruff: a collar of pale fur over the wing roots
    g = Group('Ruff')
    ru = furry(626, 552, 46, 70, 0, 9, amps=[0.3, 0.46, 0.34, 0.5, 0.28, 0.44, 0.38, 0.52, 0.32], tip=0.82)
    g.flats.append(fill(ru, RUFF))
    for (x0, y0, x1, y1) in ((604, 500, 596, 520), (628, 512, 622, 534), (600, 556, 592, 578), (630, 574, 622, 598), (610, 604, 602, 620)):
        g.detail.append(line(f'M{x0},{y0} L{x1},{y1}', 3, tone(RUFF, 0.72)))
    g.shade.append(fill('M560,560 C590,600 630,616 676,600 L676,660 L560,660 Z', SHADE))
    g.shade.append(fill('M560,470 C574,520 576,560 560,600 L540,600 L540,470 Z', SHADE))
    g.ink.append(outline(ru))
    groups.append(g)

    # the head: two pale eyes over a furnace mouth, pincers either side of it
    g = Group('Head')
    hd = ellipse(678, 566, 44, 42)
    g.flats.append(fill(hd, HEAD))
    g.shade.append(fill('M630,580 C650,610 690,620 724,596 L724,640 L630,640 Z', SHADE))
    g.light.append(fill('M650,536 C664,522 690,520 708,530 L704,537 C688,530 668,532 656,542 Z', tone(HEAD, 1.45)))
    g.ink.append(outline(hd))
    g.ink.append(fill(ellipse(710, 584, 26, 25), IRON))
    g.ink.append(fill(ellipse(711, 584, 19, 18), '#120a0e'))
    g.ink.append(fill(ellipse(712, 584, 15, 14), MAW))
    g.ink.append(fill(ellipse(714, 582, 7.5, 7), MAW_CORE))
    g.ink.append(line('M706,571 L706,597 M718,571 L718,597', 3.4, '#120a0e'))
    g.ink.append(outline(ellipse(710, 584, 26, 25), 5.5))
    g.ink.append(fill(ellipse(691, 541, 10, 9), EYE))
    g.ink.append(line(ellipse(691, 541, 10, 9), 3))
    g.ink.append(fill(ellipse(711, 548, 6.5, 6), tone(EYE, 0.8)))
    groups.append(g)

    g = Group('Near antenna'); antenna(g, (668, 528), (712, 430), (802, 392), 30); groups.append(g)

    glow = [(712, 584, 64, 52, MAW, 0.9), (696, 542, 24, 20, EYE, 0.45), (248, 662, 42, 40, EMBER, 0.75),
            (370, 707, 34, 32, EMBER, 0.6)]
    return groups, glow
