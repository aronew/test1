"""The archer, redrawn inked and cel-shaded, side view facing right, in its resting stance (read by build_figure.py).

The same character as the game's archer (`buildArcher` in src/render/rig.ts): a gaunt sentry in a moss-green briar
cowl with thorns, a dark hollow for a face and one amber eye, a quiver along its back with red-fletched arrows,
wrapped forearms and shins, dark thighs, and a long bow with two small spurs, held low across the body.
"""
import math, os
from celkit import *

NAME = 'Briar Archer'
FILE = 'archer'
KRA = 'briar-archer'
BOUNDS = (214, 958, 525)      # top of the thorns, the soles, under the body
CONTACT = (525, 165)

COWL = os.environ.get('ARCHER_COWL', '#56683f')     # the game's cowl is rgb(70,84,56), a touch brighter here for the shading
WRAP = '#8c8166'
DARK = '#2a2e27'
BOOT = '#1f221d'
EYE = '#ffc45a'
EYE_CORE = '#fff1cc'
HOLLOW = '#0b0c0c'
THORN = '#2c3324'
BOW = '#4a5a38'
STRING = '#dde2ea'
QUIVER = '#5e4330'
FLETCH = '#c2402f'
SHAFT = '#6b5a44'
DOWN = (0, 28, 0, 0, 0)       # everything above the hips sits lower, in the crouch


def wrapped(g, a, b, w0, w1, col, n=5):
    """A limb bound in cloth strips."""
    d = limb(a, b, w0, w1)
    g.flats.append(fill(d, col))
    ax, ay = a; bx, by = b
    L = math.hypot(bx - ax, by - ay); ux, uy = (bx - ax) / L, (by - ay) / L; nx, ny = -uy, ux
    for i in range(1, n + 1):
        t = i / (n + 1)
        x, y = ax + (bx - ax) * t, ay + (by - ay) * t
        r = (w0 + (w1 - w0) * t) / 2
        g.ink.append(line(f'M{x + nx * r:.1f},{y + ny * r:.1f} L{x - nx * r + ux * 12:.1f},{y - ny * r + uy * 12:.1f}', 2.8))
    return d


def leg(thigh_g, shin_g, hip, knee, ankle, toe):
    kx, ky = knee; ax, ay = ankle
    th = limb(hip, knee, 60, 46)
    thigh_g.flats.append(fill(th, DARK))
    thigh_g.shade.append(fill(limb((hip[0], hip[1] + 16), (kx, ky + 14), 30, 22), SHADE))
    thigh_g.light.append(fill(limb((hip[0] + 4, hip[1] - 16), (kx + 4, ky - 14), 7, 5), '#3c4238'))
    thigh_g.ink.append(outline(th))
    g = shin_g
    sh = wrapped(g, (kx, ky + 6), (ax, ay), 46, 36, WRAP)
    g.shade.append(fill(limb((kx - 12, ky + 10), (ax - 11, ay), 18, 14), SHADE))
    g.ink.append(outline(sh))
    foot = (f'M{ax - 26},{ay - 4} Q{ax - 34},{ay + 36} {ax - 24},958 L{toe - 4},958 Q{toe + 12},955 {toe + 4},938 '
            f'Q{toe - 20},{ay + 18} {ax + 20},{ay - 2} Z')
    g.flats.append(fill(foot, BOOT))
    g.light.append(fill(f'M{ax - 18},{ay + 4} Q{ax + 10},{ay + 2} {toe - 22},{ay + 26} L{toe - 26},{ay + 32} Q{ax + 6},{ay + 10} {ax - 18},{ay + 12} Z', '#353a32'))
    g.ink.append(outline(foot))


def arm(g, shoulder, elbow, hand):
    up = limb(shoulder, elbow, 48, 38)
    g.flats.append(fill(up, COWL))
    g.shade.append(fill(limb((shoulder[0] + 10, shoulder[1] + 4), (elbow[0] + 9, elbow[1]), 20, 16), SHADE))
    g.ink.append(outline(up))
    fore = limb(elbow, hand, 36, 30)
    g.ink.append(fill(fore, WRAP))
    ex, ey = elbow; hx, hy = hand
    L = math.hypot(hx - ex, hy - ey); ux, uy = (hx - ex) / L, (hy - ey) / L; nx, ny = -uy, ux
    for i in range(1, 5):
        t = i / 5; x, y = ex + (hx - ex) * t, ey + (hy - ey) * t
        g.ink.append(line(f'M{x + nx * 16:.1f},{y + ny * 16:.1f} L{x - nx * 16 + ux * 10:.1f},{y - ny * 16 + uy * 10:.1f}', 2.8))
    g.ink.append(outline(fore))


def build():
    groups = []

    # the far leg, stepping back
    lo, th = Group('Far shin', far=True), Group('Far thigh', far=True)
    leg(th, lo, (494, 668), (474, 800), (436, 904), 520)
    groups += [lo, th]

    # the far arm hangs by the bow string
    g = Group('Far arm', far=True, xf=DOWN)
    arm(g, (508, 452), (538, 566), (592, 640))
    g.ink.append(fill(ellipse(596, 646, 17, 15), WRAP))
    g.ink.append(outline(ellipse(596, 646, 17, 15), 5.5))
    groups.append(g)

    # the near leg, forward
    lo, th = Group('Near shin'), Group('Near thigh')
    leg(th, lo, (516, 668), (620, 772), (592, 904), 680)
    groups += [lo, th]

    # the cowl over the body: a short cape, its hem torn at the back
    g = Group('Body', xf=DOWN)
    cloak = ('M512,384 C482,400 462,440 456,500 C452,560 452,620 450,662 L464,702 L476,668 L490,714 L504,674 '
             'L522,704 L534,668 L548,690 L556,654 C566,620 578,590 586,556 C600,512 608,466 604,424 Q598,398 572,388 Z')
    g.flats.append(fill(cloak, COWL))
    g.shade.append(fill('M572,430 C604,480 592,560 562,700 L640,700 L640,420 Z', SHADE))
    g.shade.append(fill('M446,610 C480,644 530,652 566,618 L566,720 L446,720 Z', SHADE))
    g.light.append(fill('M508,392 C480,410 466,450 462,500 L474,500 C478,452 492,416 516,398 Z', tone(COWL, 1.22)))
    g.ink.append(outline(cloak))
    g.ink.append(line('M500,470 C504,520 500,580 494,640', 3))
    g.ink.append(line('M536,456 C544,520 542,590 532,650', 3))
    groups.append(g)

    # the quiver along the back, arrows with red fletching standing out at the top
    g = Group('Quiver', xf=DOWN)
    bot, top = (506, 632), (466, 424)                 # slung across the back, its mouth behind the shoulder
    L = math.hypot(top[0] - bot[0], top[1] - bot[1]); ux, uy = (top[0] - bot[0]) / L, (top[1] - bot[1]) / L; nx, ny = -uy, ux
    at = lambda t, o=0: (bot[0] + ux * L * t + nx * o, bot[1] + uy * L * t + ny * o)
    q = limb(bot, top, 40, 38)
    g.flats.append(fill(q, QUIVER))
    g.detail.append(fill(limb(at(0.08), at(0.22), 46, 46), tone(QUIVER, 0.7)))
    g.detail.append(fill(limb(at(0.80), at(0.94), 46, 46), tone(QUIVER, 0.7)))
    g.shade.append(fill(limb(at(0, -13), at(1, -13), 16, 14), SHADE))
    g.light.append(fill(limb(at(0.04, 12), at(0.98, 12), 6, 5), tone(QUIVER, 1.3)))
    g.ink.append(outline(q))
    g.ink.append(tube(f'M{top[0]:.0f},{top[1] + 14:.0f} C510,428 548,440 578,462', 9, tone(QUIVER, 0.8), 5))
    for (x0, y0, x1, y1) in ((454, 428, 414, 338), (466, 424, 436, 326), (478, 426, 460, 336)):
        g.ink.append(tube(f'M{x0},{y0} L{x1},{y1}', 5, SHAFT, 4))
        ang = math.atan2(y1 - y0, x1 - x0); ux, uy = math.cos(ang), math.sin(ang); nx, ny = -uy, ux
        fl = (f'M{x1 - ux * 2:.1f},{y1 - uy * 2:.1f} L{x1 - ux * 52 + nx * 15:.1f},{y1 - uy * 52 + ny * 15:.1f} '
              f'L{x1 - ux * 42:.1f},{y1 - uy * 42:.1f} L{x1 - ux * 52 - nx * 15:.1f},{y1 - uy * 52 - ny * 15:.1f} Z')
        g.ink.append(fill(fl, FLETCH))
        g.ink.append(outline(fl, 3.5))
    groups.append(g)

    # the hood: the cowl's peak, its thorns, the dark hollow and the amber eye
    g = Group('Hood', xf=(0, 28, 0, 556, 400, 1.18))   # the hood a size up, as big and round as the game's
    hood = ('M520,394 C494,380 486,340 494,306 C502,276 532,256 566,258 C598,262 618,290 620,324 '
            'C624,354 616,384 596,402 Q566,410 520,394 Z')
    g.flats.append(fill(hood, COWL))
    g.shade.append(fill('M590,270 C626,300 630,370 600,404 L640,404 L640,260 Z', SHADE))
    g.shade.append(fill('M480,360 C510,392 560,404 600,400 L600,420 L480,420 Z', SHADE))
    g.light.append(fill('M500,304 C510,280 532,266 556,264 L554,274 C532,276 516,288 508,308 Z', tone(COWL, 1.25)))
    hollow = 'M622,316 C626,352 618,384 598,398 C582,402 566,394 564,378 C560,350 574,322 604,310 Z'
    g.ink.append(fill(hollow, HOLLOW))
    g.ink.append(outline(hood))
    g.ink.append(line(hollow, 4.5))
    g.ink.append(line('M548,268 C536,300 534,350 546,388', 3))
    g.ink.append(fill(ellipse(602, 347, 10, 6.5), EYE))
    g.ink.append(fill(ellipse(604, 346, 4, 2.6), EYE_CORE))
    for (bx, by, tx, ty, w) in ((566, 258, 572, 222, 11), (524, 268, 496, 236, 12), (496, 312, 458, 300, 11)):
        L = math.hypot(tx - bx, ty - by); ux, uy = (tx - bx) / L, (ty - by) / L; nx, ny = -uy, ux
        thorn = (f'M{bx + nx * w:.1f},{by + ny * w:.1f} Q{(bx + tx) / 2 + nx * w * 0.2:.1f},{(by + ty) / 2 + ny * w * 0.2:.1f} {tx:.1f},{ty:.1f} '
                 f'Q{(bx + tx) / 2 - nx * w * 0.6:.1f},{(by + ty) / 2 - ny * w * 0.6:.1f} {bx - nx * w:.1f},{by - ny * w:.1f} Z')
        g.ink.append(fill(thorn, THORN))
        g.ink.append(outline(thorn, 4))
    groups.append(g)

    # the long bow, held low across the body: two small spurs on its limbs, the string on the body side
    g = Group('Bow', xf=DOWN)
    top, bot, ctrl = (842, 404), (322, 772), (716, 792)
    g.ink.append(tube(f'M{top[0]},{top[1]} L{bot[0]},{bot[1]}', 5, STRING, 3))
    g.ink.append(tube(f'M{top[0]},{top[1]} Q{ctrl[0]},{ctrl[1]} {bot[0]},{bot[1]}', 24, BOW))
    g.ink.append(line(f'M{top[0] - 6},{top[1] + 8} Q{ctrl[0] - 12},{ctrl[1] - 20} {bot[0] + 8},{bot[1] - 8}', 4.5, tone(BOW, 1.35)))
    for u in (0.24, 0.76):
        bx = (1 - u) ** 2 * top[0] + 2 * (1 - u) * u * ctrl[0] + u ** 2 * bot[0]
        by = (1 - u) ** 2 * top[1] + 2 * (1 - u) * u * ctrl[1] + u ** 2 * bot[1]
        dx = 2 * (1 - u) * (ctrl[0] - top[0]) + 2 * u * (bot[0] - ctrl[0]); dy = 2 * (1 - u) * (ctrl[1] - top[1]) + 2 * u * (bot[1] - ctrl[1])
        L = math.hypot(dx, dy); nx, ny = dy / L, -dx / L   # away from the string
        bx, by = bx + nx * 10, by + ny * 10
        spur = f'M{bx - dx / L * 11:.1f},{by - dy / L * 11:.1f} L{bx + nx * 30:.1f},{by + ny * 30:.1f} L{bx + dx / L * 11:.1f},{by + dy / L * 11:.1f} Z'
        g.ink.append(fill(spur, THORN))
        g.ink.append(outline(spur, 4))
    groups.append(g)

    # the near arm holds the bow at its middle
    g = Group('Near arm', xf=DOWN)
    arm(g, (530, 446), (552, 568), (640, 676))
    fist = ellipse(646, 684, 21, 18)
    g.ink.append(fill(fist, WRAP))
    g.ink.append(fill('M626,690 Q646,708 666,690 Q660,704 646,704 Q632,704 626,690 Z', tone(WRAP, 0.7)))
    g.ink.append(outline(fist, 6))
    g.ink.append(line('M636,672 L640,698 M648,670 L652,700', 2.6))
    groups.append(g)

    ex, ey = xf_point((602, 347), 0, 28) ; ex, ey = 556 + (ex - 556) * 1.18, 428 + (ey - 428) * 1.18
    glow = [(round(ex), round(ey), 40, 28, EYE, 0.85)]
    return groups, glow
