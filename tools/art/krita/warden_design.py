"""The warden, redrawn inked and cel-shaded, side view facing right, walking with its hammer (read by build_figure.py).

The game's warden (`Warden` in src/game/enemies.ts) is the heavy: it blocks hits from the front until its guard
breaks, then winds up and slams. Here it is a hulking brute pumped full of cinnabar elixir: two glass gourds of it
on its back, piped into its neck and hump, staining its skin rose and lighting its eyes. It hides behind a scavenged
transit door (a porthole window, a latch, hazard stripes, teal paint chipped to rust) and drags a great iron sledge
behind it, the head scraping sparks off the floor. An iron collar, tattered crimson work trousers held up by a
harness, and heavy boots.
"""
import math, os
from celkit import *

NAME = 'Cinnabar Warden'
FILE = 'warden'
KRA = 'cinnabar-warden'
BOUNDS = (117, 958, 530)      # the top of the hoses, the soles, between the feet
CONTACT = (530, 200)

SKIN = os.environ.get('WARDEN_SKIN', '#c8679f')
CLOTH = os.environ.get('WARDEN_CLOTH', '#b5303b')
DOOR = os.environ.get('WARDEN_DOOR', '#3f8f86')
BLOTCH = tone(SKIN, 0.74)
SKIN_LT = tone(SKIN, 1.28)
LEATHER = '#5a2622'
BOOT = '#4a4c56'
SOLE = '#202127'
IRON = '#3e4049'
IRON_LT = tone(IRON, 1.6)
WOOD = '#6b4426'
RUST = '#93553a'
BARE = '#9aa4aa'
HAZ = '#f0c43a'
GLASS = '#18252e'
GOURD = '#3a1016'
ELIXIR = '#ff5a2a'
HOT = '#ffb052'
BRASS = '#c99a3e'
HOSE = '#2b2d33'
HAIR = '#2a1c24'
EYE = '#ff6a32'
EYE_CORE = '#ffe0b0'


def blotch(g, x, y, rx, ry, rot=0):
    """The elixir's stain: darker mottling on the skin."""
    g.detail.append(fill(furry(x, y, rx, ry, rot, 7, 0.28), BLOTCH))


def chip(g, cx, cy, r, col, k=1):
    """Paint knocked off the door down to rust or bare metal."""
    pts = []
    for i in range(10):
        a = 2 * math.pi * i / 10
        rr = r * (0.62 + 0.38 * abs(math.sin(a * 2.3 + k)) + 0.18 * math.sin(a * 5 + k * 2))
        pts.append((cx + math.cos(a) * rr * 1.2, cy + math.sin(a) * rr * 0.8))
    g.detail.append(fill(poly(pts, True), col))


def bolt(g, x, y, r=5.5):
    g.ink.append(fill(ellipse(x, y, r, r), IRON_LT))
    g.ink.append(outline(ellipse(x, y, r, r), 2.6))


def leg(thigh_g, shin_g, hip, knee, ankle, heel, toe, rip=False):
    kx, ky = knee; ax, ay = ankle
    th = limb(hip, knee, 108, 86)
    thigh_g.flats.append(fill(th, CLOTH))
    thigh_g.shade.append(fill(limb((hip[0] + 30, hip[1] + 10), (kx + 26, ky), 54, 44), SHADE))
    thigh_g.detail.append(line(f'M{hip[0] - 30},{hip[1] + 50} Q{(hip[0] + kx) / 2 - 6},{(hip[1] + ky) / 2 + 26} {kx + 30},{ky - 34}', 3.4, tone(CLOTH, 0.6)))
    thigh_g.detail.append(line(f'M{hip[0] + 20},{hip[1] + 20} Q{(hip[0] + kx) / 2 + 30},{(hip[1] + ky) / 2} {kx + 34},{ky + 10}', 3.4, tone(CLOTH, 0.6)))
    thigh_g.detail.append(line(f'M{kx - 40},{ky - 20} Q{kx - 10},{ky - 4} {kx + 20},{ky - 24}', 3.4, tone(CLOTH, 0.6)))
    thigh_g.ink.append(outline(th))
    g = shin_g
    sh = limb((kx, ky), (ax, ay - 6), 94, 80)
    g.flats.append(fill(sh, CLOTH))
    g.shade.append(fill(limb((kx + 28, ky + 6), (ax + 24, ay), 40, 34), SHADE))
    g.detail.append(line(f'M{kx - 30},{ky + 40} Q{kx},{ky + 30} {kx + 30},{ky + 50}', 3.4, tone(CLOTH, 0.6)))
    if rip:                                                    # torn through to the skin
        cx, cy = kx - 4, ky + 74
        hole = (f'M{cx - 30},{cy - 14} L{cx - 14},{cy - 22} L{cx - 4},{cy - 12} L{cx + 10},{cy - 24} L{cx + 28},{cy - 10} '
                f'L{cx + 22},{cy + 4} L{cx + 32},{cy + 16} L{cx + 8},{cy + 22} L{cx - 6},{cy + 12} L{cx - 24},{cy + 20} Z')
        g.ink.append(fill(hole, SKIN))
        g.ink.append(fill(f'M{cx - 10},{cy + 4} Q{cx + 6},{cy - 6} {cx + 20},{cy + 6} Q{cx + 6},{cy + 14} {cx - 10},{cy + 4} Z', BLOTCH))
        g.ink.append(line(hole, 4))
    g.ink.append(outline(sh))
    boot = (f'M{ax - 48},{ay - 16} L{heel},{ay + 8} Q{heel - 10},946 {heel + 6},958 L{toe - 10},958 '
            f'Q{toe + 18},958 {toe + 18},934 Q{toe + 16},{ay + 26} {toe - 42},{ay + 10} L{ax + 46},{ay - 18} Z')
    g.flats.append(fill(boot, BOOT))
    g.detail.append(fill(f'M{heel - 20},940 L{toe + 30},940 L{toe + 30},970 L{heel - 20},970 Z', SOLE))
    g.detail.append(fill(ellipse(toe - 14, ay + 40, 34, 26), tone(BOOT, 1.35)))
    for i in range(3):
        x = ax - 20 + i * 18
        g.detail.append(line(f'M{x},{ay - 4 + i * 4} L{x + 16},{ay + 12 + i * 4}', 3, SOLE))
    g.shade.append(fill(f'M{toe - 60},{ay + 50} L{toe + 30},{ay + 50} L{toe + 30},946 L{toe - 60},946 Z', SHADE))
    g.ink.append(outline(boot))
    hem = poly([(ax - 50, ay - 40), (ax + 50, ay - 46), (ax + 52, ay - 8), (ax + 36, ay + 6), (ax + 24, ay - 8), (ax + 10, ay + 12),
                (ax - 6, ay - 4), (ax - 20, ay + 10), (ax - 34, ay - 6), (ax - 52, ay + 6)], True)   # the ragged hem over the boot
    g.ink.append(fill(hem, CLOTH)); g.ink.append(fill(poly([(ax + 8, ay - 44), (ax + 50, ay - 46), (ax + 52, ay - 8), (ax + 36, ay + 6), (ax + 24, ay - 8), (ax + 10, ay + 12)], True), tone(CLOTH, 0.72)))
    g.ink.append(outline(hem, 5.5))


def gourd(name, cx, cy, r1, r2, tilt):
    """A calabash of glass on the back rack, the elixir glowing in it. Returns the group and its nozzle."""
    g = Group(name, xf=(0, 0, tilt, cx, cy))
    yu = cy - (r1 + r2 * 0.9)
    lower, upper = ellipse(cx, cy, r1, r1 * 1.04), ellipse(cx, yu, r2, r2)
    g.flats += [fill(lower, GOURD), fill(upper, GOURD)]
    g.detail.append(fill(f'M{cx - r1 - 4},{cy - r1 * 0.12:.1f} Q{cx},{cy - r1 * 0.26:.1f} {cx + r1 + 4},{cy - r1 * 0.12:.1f} '
                         f'L{cx + r1 + 4},{cy + r1 + 6} L{cx - r1 - 4},{cy + r1 + 6} Z', ELIXIR))
    g.detail.append(fill(ellipse(cx - r1 * 0.1, cy + r1 * 0.32, r1 * 0.5, r1 * 0.36), HOT))
    g.detail.append(fill(ellipse(cx, yu + r2 * 0.35, r2 * 0.8, r2 * 0.55), tone(ELIXIR, 0.7)))
    g.shade.append(fill(ellipse(cx + r1 * 0.55, cy + r1 * 0.15, r1 * 0.75, r1 * 1.05), SHADE))
    g.light.append(fill(ellipse(cx - r1 * 0.48, cy - r1 * 0.42, r1 * 0.15, r1 * 0.3), '#ffe2d6', 0.9))
    g.light.append(fill(ellipse(cx - r2 * 0.45, yu - r2 * 0.35, r2 * 0.14, r2 * 0.28), '#ffe2d6', 0.9))
    g.ink.append(outline(lower)); g.ink.append(outline(upper))
    band = limb((cx - r2 * 0.8, cy - r1), (cx + r2 * 0.8, cy - r1), r2 * 0.6, r2 * 0.6)
    g.ink.append(fill(band, BRASS)); g.ink.append(outline(band, 5))
    cap = limb((cx, yu - r2 + 4), (cx, yu - r2 - 24), 26, 18)
    g.ink.append(fill(cap, BRASS)); g.ink.append(outline(cap, 5))
    return g, xf_point((cx, yu - r2 - 24), 0, 0, tilt, cx, cy), xf_point((cx, cy), 0, 0, tilt, cx, cy)


def build():
    groups = []

    # the sledge, dragged behind: haft first so the head covers its end
    g = Group('Hammer haft')
    g.ink.append(tube('M392,668 L166,846', 26, WOOD))
    g.ink.append(line('M386,660 L162,838', 5, tone(WOOD, 1.4)))
    for t in (0.5, 0.86):
        x, y = 392 - 226 * t, 668 + 178 * t
        band = limb((x - 0.62 * 19, y - 0.79 * 19), (x + 0.62 * 19, y + 0.79 * 19), 13, 13)
        g.ink.append(fill(band, IRON)); g.ink.append(outline(band, 4.5))
    groups.append(g)

    # a maul head, flared at both striking ends, tipped back as it drags
    g = Group('Hammer head', xf=(0, 0, -5, 168, 895))
    mid = 'M70,858 L266,858 L266,934 L70,934 Z'
    caps = ['M36,852 Q36,844 44,844 L74,844 L74,950 L44,950 Q36,950 36,942 Z',
            'M262,844 L292,844 Q300,844 300,852 L300,942 Q300,950 292,950 L262,950 Z']
    g.flats.append(fill(mid, IRON))
    for c in caps:
        g.flats.append(fill(c, tone(IRON, 1.15)))
    g.detail.append(fill('M70,858 L266,858 L266,868 L70,868 Z', IRON_LT))
    g.detail.append(fill('M150,858 L186,858 L186,934 L150,934 Z', tone(IRON, 0.7)))
    g.detail.append(fill('M36,852 L46,846 L46,948 L36,942 Z', tone(IRON, 1.9)))
    g.shade.append(fill('M30,906 L306,906 L306,960 L30,960 Z', SHADE))
    g.ink.append(outline(mid))
    for c in caps:
        g.ink.append(outline(c))
    for (x, y) in ((56, 862), (56, 932), (282, 862), (282, 932), (168, 900)):
        bolt(g, x, y)
    for d in ('M36,880 L44,884', 'M300,900 L292,904', 'M110,934 L116,926', 'M230,858 L236,866'):
        g.ink.append(line(d, 3))
    collar = 'M148,836 L188,836 L190,860 L146,860 Z'
    g.ink.append(fill(collar, IRON)); g.ink.append(outline(collar, 5))
    groups.append(g)

    g = Group('Sparks')
    for (x0, y0, x1, y1) in ((48, 952, 8, 932), (46, 946, 16, 908), (52, 955, 0, 950), (44, 942, 30, 896), (56, 950, 24, 922)):
        g.ink.append(line(f'M{x0},{y0} L{x1},{y1}', 8, '#ec6a2c'))
        g.ink.append(line(f'M{x0},{y0} L{(x0 + x1) / 2},{(y0 + y1) / 2}', 3.6, HOT))
    groups.append(g)

    lo, th = Group('Far shin', far=True), Group('Far thigh', far=True)
    leg(th, lo, (498, 656), (462, 772), (452, 892), 404, 520)
    groups += [lo, th]

    # the elixir rack: two gourds of glass, leaning back over the hump
    ga, nozA, baseA = gourd('Gourd (back)', 408, 300, 54, 34, -20)
    gb, nozB, baseB = gourd('Gourd (front)', 480, 262, 46, 30, -8)
    groups += [ga, gb]

    # the body: a great hunched hump of muscle, stained by the elixir
    g = Group('Torso')
    torso = ('M470,644 C420,584 378,474 388,382 C398,300 466,258 540,276 C592,290 622,330 632,382 '
             'C664,440 668,540 642,602 C622,646 562,664 520,666 Z')
    g.flats.append(fill(torso, SKIN))
    for b in ((446, 336, 40, 24, -20), (414, 470, 30, 22, 60), (474, 560, 36, 24, 10), (566, 340, 22, 15, 0), (604, 520, 30, 20, 30), (436, 604, 20, 14, 0)):
        blotch(g, *b)
    for d in ('M566,318 C580,330 590,344 594,360', 'M566,318 C556,336 548,348 534,354', 'M500,280 C490,262 478,256 466,258', 'M500,280 C514,264 524,262 532,264'):
        g.detail.append(line(d, 3.2, ELIXIR))                  # the elixir lighting the veins round the ports
    g.detail.append(fill(limb((430, 300), (618, 634), 38, 38), LEATHER))
    g.detail.append(fill('M394,336 C430,306 500,290 556,298 L558,326 C504,318 440,332 404,362 Z', LEATHER))
    g.shade.append(fill('M620,360 C672,440 662,584 620,644 L700,660 L700,340 Z', SHADE))
    g.shade.append(fill('M440,604 C500,652 582,662 652,600 L652,700 L440,700 Z', SHADE))
    g.light.append(fill('M398,388 C404,318 462,278 530,284 L528,296 C470,296 418,328 410,390 Z', SKIN_LT))
    for d in ('M470,288 C500,302 540,322 566,352', 'M420,384 C440,424 470,442 500,442', 'M408,474 C430,524 458,564 470,612'):
        g.ink.append(line(d, 3.4))
    g.ink.append(outline(torso))
    buckle = 'M500,442 L536,428 L552,462 L516,476 Z'
    g.ink.append(fill(buckle, IRON_LT)); g.ink.append(line(buckle, 4.5))
    g.ink.append(line('M512,448 L536,440 L544,458 L520,466 Z', 3, IRON))
    for (x, y) in ((566, 318), (500, 278)):                    # brass ports in the skin
        g.ink.append(fill(ellipse(x, y, 13, 9), BRASS)); g.ink.append(outline(ellipse(x, y, 13, 9), 4))
    groups.append(g)

    # the seat of the trousers over the hips, a rope for a belt
    g = Group('Hips')
    hips = 'M458,626 C500,606 600,600 652,594 L656,648 C624,704 520,716 466,690 Z'
    g.flats.append(fill(hips, CLOTH))
    g.shade.append(fill('M560,680 C600,690 640,670 660,640 L660,720 L560,720 Z', SHADE))
    g.ink.append(outline(hips))
    g.ink.append(tube('M460,632 C520,616 600,608 654,604', 9, '#a88a5a', 5))
    g.ink.append(line('M600,610 L592,646 M606,610 L612,648', 6, INK)); g.ink.append(line('M600,610 L592,646 M606,610 L612,648', 3, '#a88a5a'))
    groups.append(g)

    lo, th = Group('Near shin'), Group('Near thigh')
    leg(th, lo, (566, 664), (624, 790), (604, 892), 560, 690, rip=True)
    groups += [lo, th]

    g = Group('Hoses')
    for (noz, port, c1, c2) in ((nozA, (500, 278), (350, 130), (470, 150)), (nozB, (566, 318), (486, 104), (574, 176))):
        d = f'M{P(*noz)} C{P(*c1)} {P(*c2)} {P(*port)}'
        g.ink.append(tube(d, 15, HOSE))
        g.ink.append(line(d, 3.5, tone(HOSE, 2.2)))
    groups.append(g)

    # the head: small, low and forward, a scowl, eyes lit by the elixir, an iron collar
    g = Group('Head')
    head = ('M572,332 C572,300 598,284 628,288 C654,292 668,316 664,344 L672,362 C674,372 668,378 660,380 '
            'C662,396 656,410 640,416 C622,422 600,418 586,406 C570,394 568,362 572,332 Z')
    g.flats.append(fill(head, SKIN))
    g.detail.append(fill('M574,328 C574,300 600,286 628,290 C648,293 660,306 663,322 C640,316 608,316 586,330 Z', HAIR))
    blotch(g, 600, 380, 14, 10, 20)
    g.shade.append(fill('M570,368 C590,410 630,424 664,402 L664,440 L560,440 Z', SHADE))
    g.shade.append(fill('M626,336 L668,342 L668,356 L630,352 Z', SHADE))
    g.light.append(fill('M596,298 C614,290 640,292 654,304 L650,309 C636,300 616,298 600,304 Z', tone(HAIR, 2.2)))
    g.ink.append(outline(head))
    g.ink.append(line('M620,334 L662,342', 8))
    g.ink.append(line('M630,324 L648,328', 3))
    g.ink.append(fill(ellipse(646, 349, 8.5, 3.8), EYE)); g.ink.append(fill(ellipse(648, 348.5, 3.6, 1.8), EYE_CORE))
    g.ink.append(line('M663,344 L672,364 L660,368', 4))
    g.ink.append(line('M632,398 Q648,388 662,396', 4.5))
    g.ink.append(line('M604,412 Q626,420 644,414', 3))
    g.ink.append(fill('M592,350 C580,350 580,370 592,374 Z', tone(SKIN, 0.85))); g.ink.append(line('M592,350 C580,350 580,370 592,374', 4))
    collar = 'M572,398 C598,416 640,424 664,410 L668,432 C640,448 596,442 568,422 Z'
    g.ink.append(fill(collar, IRON)); g.ink.append(fill('M576,404 C600,418 636,424 660,414 L661,420 C636,430 600,424 575,410 Z', IRON_LT))
    g.ink.append(outline(collar, 6))
    for x in (588, 616, 644):
        bolt(g, x, 418 + (x - 588) * 0.12, 4.5)
    g.ink.append(line(ellipse(668, 442, 12, 13), 11, INK)); g.ink.append(line(ellipse(668, 442, 12, 13), 5, IRON_LT))
    groups.append(g)

    # the shield: a transit door, its edge showing its thickness
    g = Group('Door edge')
    edge = 'M680,334 L662,346 L664,944 L678,938 Z'
    g.flats.append(fill(edge, tone(DOOR, 0.55)))
    g.ink.append(outline(edge))
    groups.append(g)

    g = Group('Door')
    door = 'M680,334 Q680,322 692,322 L834,312 Q846,312 846,324 L852,920 Q852,932 840,932 L690,940 Q678,940 678,928 Z'
    g.flats.append(fill(door, DOOR))
    for (x, y, r, col, k) in ((696, 344, 22, RUST, 1), (836, 380, 18, RUST, 2), (842, 640, 30, RUST, 3), (700, 900, 26, RUST, 4),
                              (760, 720, 20, RUST, 5), (812, 900, 18, BARE, 6), (730, 560, 12, BARE, 7), (790, 560, 16, RUST, 8)):
        chip(g, x, y, r, col, k)
    for x in range(690, 870, 40):                              # hazard stripes along the foot of the door
        t0 = 826 - (x - 680) * 8 / 170; b0 = 876 - (x - 680) * 8 / 170
        g.detail.append(fill(f'M{x},{t0:.0f} L{x + 20},{t0 - 1:.0f} L{x - 4},{b0:.0f} L{x - 24},{b0 + 1:.0f} Z', '#1b1d20'))
    g.detail.insert(len(g.detail) - len(range(690, 870, 40)), fill('M678,828 L852,820 L852,870 L678,878 Z', HAZ))
    g.detail.append(fill('M698,596 Q698,588 706,588 L722,588 Q730,588 730,596 L730,700 Q730,708 722,708 L706,708 Q698,708 698,700 Z', tone(DOOR, 0.62)))
    g.shade.append(fill('M800,300 L880,300 L880,960 L812,960 C832,700 830,500 800,300 Z', SHADE))
    g.shade.append(fill('M660,890 L880,880 L880,960 L660,960 Z', SHADE))
    g.light.append(fill('M684,336 L694,330 L694,930 L684,934 Z', tone(DOOR, 1.32)))
    g.ink.append(outline(door))
    g.ink.append(line('M678,828 L852,820 M678,878 L852,870', 3))
    for d in ('M790,780 C800,790 812,792 822,786', 'M712,470 C716,480 724,484 732,482', 'M806,620 L830,600'):
        g.ink.append(line(d, 3))
    # the porthole, cracked
    g.ink.append(fill(ellipse(770, 448, 64, 64), IRON))
    g.ink.append(fill(ellipse(770, 448, 48, 48), GLASS))
    g.ink.append(fill('M740,420 C750,404 770,398 788,402 L782,412 C768,410 754,416 748,428 Z', '#8fb7c4'))
    g.ink.append(fill('M790,470 C796,462 800,452 800,444 L806,446 C806,458 800,470 792,476 Z', '#5c8592'))
    g.ink.append(line('M752,474 L766,456 L762,440 L782,424', 2.6, '#a9c9d2'))
    g.ink.append(outline(ellipse(770, 448, 64, 64), 6)); g.ink.append(outline(ellipse(770, 448, 48, 48), 4))
    for i in range(8):
        a = i * math.pi / 4 + 0.2
        bolt(g, 770 + math.cos(a) * 56, 448 + math.sin(a) * 56, 4.5)
    # the latch
    g.ink.append(tube('M714,606 L714,690', 14, IRON_LT))
    for y in (606, 690):
        m = f'M706,{y - 7} L722,{y - 7} L722,{y + 7} L706,{y + 7} Z'
        g.ink.append(fill(m, IRON)); g.ink.append(line(m, 3.5))
    for x in range(704, 840, 44):
        bolt(g, x, 334 - (x - 692) * 0.07)
    for y in range(400, 820, 84):
        bolt(g, 694, y); bolt(g, 834, y - 6)
    groups.append(g)

    # the far hand, its fingers curled round the edge of the door
    g = Group('Far fingers', far=True)
    for i in range(3):
        f = limb((666, 488 + i * 25), (690, 491 + i * 25), 23, 20)
        g.flats.append(fill(f, SKIN))
        g.ink.append(outline(f, 5.5))
    groups.append(g)

    # the near arm, one great mass from shoulder to fist, reaching back to drag the hammer
    g = Group('Near arm')
    arm = ('M430,380 C446,344 508,332 550,366 C574,388 568,432 550,458 C530,490 502,522 482,552 '
           'C470,574 456,602 442,628 C432,646 426,660 422,670 C434,696 422,728 394,736 C366,744 334,736 320,716 '
           'C306,696 310,664 322,648 C318,618 322,584 340,556 C352,536 368,520 380,504 C390,470 400,430 430,380 Z')
    g.flats.append(fill(arm, SKIN))
    for b in ((486, 396, 30, 18, 30), (452, 506, 26, 18, 70), (378, 590, 22, 16, 40), (360, 700, 16, 12, 0)):
        blotch(g, *b)
    g.detail.append(line('M300,604 L452,642', 34, tone(CLOTH, 0.75)))       # a rag wrapped round the wrist
    g.detail.append(line('M300,590 L452,628', 3, tone(CLOTH, 0.45)))
    g.detail.append(line('M300,618 L452,656', 3, tone(CLOTH, 0.45)))
    g.shade.append(fill('M560,380 C560,450 520,520 488,566 C462,610 446,660 430,700 L500,760 L600,760 L600,360 Z', SHADE))
    g.shade.append(fill('M300,712 C340,736 400,738 430,700 L440,760 L300,760 Z', SHADE))
    g.light.append(fill('M436,384 C452,354 500,344 534,358 L530,368 C500,358 462,366 446,390 Z', SKIN_LT))
    g.light.append(fill('M388,506 C396,470 406,436 428,402 L436,406 C416,440 406,474 398,510 Z', SKIN_LT))
    g.light.append(fill('M330,560 C322,586 320,616 326,646 L334,644 C328,616 330,588 338,562 Z', SKIN_LT))
    g.ink.append(outline(arm))
    for d in ('M550,458 C520,452 488,440 462,418', 'M482,552 C456,548 420,536 392,516', 'M330,690 L356,698', 'M334,712 L360,716',
              'M392,668 C400,680 404,694 402,708'):
        g.ink.append(line(d, 3.6))
    groups.append(g)

    glow = [(646, 349, 32, 22, EYE, 0.85), (baseA[0], baseA[1], 70, 64, ELIXIR, 0.5), (baseB[0], baseB[1], 60, 56, ELIXIR, 0.5),
            (34, 938, 56, 34, HOT, 0.8)]
    return groups, glow
