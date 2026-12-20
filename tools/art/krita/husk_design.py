"""The Talisman Husk, side view facing right, as Krita layers of SVG shapes (read by build_husk.py).

Coat and trim colours can be set with HUSK_COAT and HUSK_TRIM (hex), e.g. the khaki coat: HUSK_COAT=#7a6a44 HUSK_TRIM=#3f6b5c.

Each group is one depth slice of the body (back leg, back arm, pack, body, ...), back to front.
Each group holds: flats, detail (clipped), shade (clipped, multiply), light (clipped), far (clipped, multiply), ink.
"""
import math, os


def tone(hexcol, k):
    """Darken (k < 1) or lighten (k > 1) a colour."""
    h = hexcol.lstrip('#'); c = [int(h[i:i + 2], 16) for i in (0, 2, 4)]
    if k <= 1:
        c = [round(v * k) for v in c]
    else:
        c = [round(v + (255 - v) * (k - 1)) for v in c]
    return '#%02x%02x%02x' % tuple(c)

W = H = 1024
INK = '#0e1113'
LW = 7.5        # outer ink line
LWI = 3.6       # inner detail line
SHADE = '#8d88ad'   # one multiply tone for all cel shadows
DEEP = '#6f6a92'    # second, deeper multiply tone for creases
FAR = '#a7abc4'     # far-side darkening

# palette
TUNIC = os.environ.get('HUSK_COAT', '#3f6b5c')
TUNIC_LINING = tone(TUNIC, 0.5)
TRIM = os.environ.get('HUSK_TRIM', '#b8913f')
TROUSER = '#2b3034'
WRAP = '#d8d1b6'
SHOE = '#1b1e21'
SOLE = '#e4dfcc'
SKIN = '#9eab98'
METAL = '#5d6a6b'
METAL_DK = '#3b4547'
BONE = '#e2ddcb'
PAPER = '#f2d36a'
SEAL = '#c3322a'
EYE = '#c8ff86'
EYE_CORE = '#f6ffe6'
CAP = '#22272b'
TASSEL = '#93372a'
SASH = '#6a3326'
BRASS = '#c99b3f'
GLASS = '#9bffbf'


def svg(body):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">{body}</svg>'


def fill(d, col, op=1.0):
    return f'<path d="{d}" fill="{col}" fill-opacity="{op}" stroke="none"/>'


def line(d, w=LWI, col=INK, cap='round'):
    return f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{w}" stroke-linecap="{cap}" stroke-linejoin="round"/>'


def outline(d, w=LW):
    return line(d, w)


def tube(d, w, col, ink=LW):
    """A hose or rod: ink stroke under a coloured stroke."""
    return line(d, w + ink, INK) + line(d, w, col)


def ellipse(cx, cy, rx, ry):
    k = 0.5523
    return (f'M{cx+rx},{cy} C{cx+rx},{cy+ry*k} {cx+rx*k},{cy+ry} {cx},{cy+ry} '
            f'C{cx-rx*k},{cy+ry} {cx-rx},{cy+ry*k} {cx-rx},{cy} '
            f'C{cx-rx},{cy-ry*k} {cx-rx*k},{cy-ry} {cx},{cy-ry} '
            f'C{cx+rx*k},{cy-ry} {cx+rx},{cy-ry*k} {cx+rx},{cy} Z')


def limb(a, b, w0, w1):
    """Tapered capsule from a to b."""
    ax, ay = a; bx, by = b
    L = math.hypot(bx - ax, by - ay); ux, uy = (bx - ax) / L, (by - ay) / L
    nx, ny = -uy, ux
    r0, r1 = w0 / 2, w1 / 2
    k = 0.5523
    p = lambda x, y: f'{x:.1f},{y:.1f}'
    d = f'M{p(ax + nx*r0, ay + ny*r0)} L{p(bx + nx*r1, by + ny*r1)} '
    d += f'C{p(bx + nx*r1 + ux*r1*k, by + ny*r1 + uy*r1*k)} {p(bx + ux*r1 + nx*r1*k, by + uy*r1 + ny*r1*k)} {p(bx + ux*r1, by + uy*r1)} '
    d += f'C{p(bx + ux*r1 - nx*r1*k, by + uy*r1 - ny*r1*k)} {p(bx - nx*r1 + ux*r1*k, by - ny*r1 + uy*r1*k)} {p(bx - nx*r1, by - ny*r1)} '
    d += f'L{p(ax - nx*r0, ay - ny*r0)} '
    d += f'C{p(ax - nx*r0 - ux*r0*k, ay - ny*r0 - uy*r0*k)} {p(ax - ux*r0 - nx*r0*k, ay - uy*r0 - ny*r0*k)} {p(ax - ux*r0, ay - uy*r0)} '
    d += f'C{p(ax - ux*r0 + nx*r0*k, ay - uy*r0 + ny*r0*k)} {p(ax + nx*r0 - ux*r0*k, ay + ny*r0 - uy*r0*k)} {p(ax + nx*r0, ay + ny*r0)} Z'
    return d


def shift(d, dx, dy):
    """Move every coordinate pair in a path by (dx, dy)."""
    res = []
    for t in d.split(' '):
        if not t:
            continue
        cmd = t[0] if t[0].isalpha() else ''
        t = t[len(cmd):]
        if ',' in t:
            x, y = t.split(',')
            res.append(f'{cmd}{float(x) + dx:.1f},{float(y) + dy:.1f}')
        else:
            res.append(cmd + t)
    return ' '.join(res)


def xf_point(pt, tx=0, ty=0, ang=0, cx=0, cy=0):
    x, y = pt; a = math.radians(ang)
    dx, dy = x - cx, y - cy
    return (cx + dx * math.cos(a) - dy * math.sin(a) + tx, cy + dx * math.sin(a) + dy * math.cos(a) + ty)


class Group:
    def __init__(self, name, far=False, xf=None):
        self.name, self.far, self.xf = name, far, xf
        self.flats, self.detail, self.shade, self.light, self.ink = [], [], [], [], []

    def wrap(self, shapes):
        if not self.xf or not shapes:
            return shapes
        tx, ty, ang, cx, cy = self.xf
        return [f'<g transform="translate({tx},{ty}) rotate({ang} {cx} {cy})">'] + shapes + ['</g>']

    def layers(self):
        out = [(n, b, c, self.wrap(s) if n != 'Far side' else s) for n, b, c, s in self._layers()]
        return out

    def _layers(self):
        out = [('Flats', 'normal', False, self.flats)]
        if self.detail: out.append(('Detail', 'normal', True, self.detail))
        if self.shade: out.append(('Shade', 'multiply', True, self.shade))
        if self.light: out.append(('Light', 'normal', True, self.light))
        if self.far: out.append(('Far side', 'multiply', True, [fill(f'M0,0 L{W},0 L{W},{H} L0,{H} Z', FAR)]))
        out.append(('Ink', 'normal', False, self.ink))
        return out


# ---------------------------------------------------------------- legs
def leg(g, lo, hip_back, hip_front, knee, ankle, toe_x):
    """Baggy trousers gathered at the knee, bound shins, cloth shoes on a white sole."""
    kx, ky = knee; ax, ay = ankle
    (hbx, hby), (hfx, hfy) = hip_back, hip_front
    trousers = (f'M{hbx},{hby} C{hbx-14},{hby+80} {kx-60},{ky+10} {kx-26},{ky+24} '
                f'L{kx+26},{ky+14} C{kx+40},{ky-30} {hfx+30},{hfy+60} {hfx},{hfy} Z')
    g.flats.append(fill(trousers, TROUSER))
    # folds pulled toward the knee
    g.ink.append(line(f'M{hbx+30},{hby+40} Q{kx-30},{ky-50} {kx-14},{ky+6}'))
    g.ink.append(line(f'M{hfx-8},{hfy+50} Q{kx+10},{ky-60} {kx+8},{ky+4}'))
    g.shade.append(fill(f'M{hbx-20},{hby+30} C{hbx},{hby+110} {kx-50},{ky+30} {kx-20},{ky+30} L{kx-10},{ky} C{kx-50},{ky-30} {hbx+20},{hby+60} {hbx+10},{hby} Z', SHADE))
    g.ink.append(outline(trousers))
    # shin wraps
    g = lo
    shin = limb((kx, ky + 16), (ax, ay), 50, 40)
    g.flats.append(fill(shin, WRAP))
    for i in range(1, 6):
        t = i / 6.0
        x = kx + (ax - kx) * t; y = ky + 16 + (ay - ky - 16) * t
        g.ink.append(line(f'M{x-24},{y-7} L{x+20},{y+9}', 3.0))
    g.shade.append(fill(limb((kx - 14, ky + 20), (ax - 12, ay), 22, 18), SHADE))
    g.ink.append(outline(shin))
    # shoe
    sx = ax - 30
    shoe = (f'M{sx},{ay-6} Q{sx-6},{958-30} {sx+2},{944} L{toe_x+4},{944} '
            f'Q{toe_x+16},{940} {toe_x+6},{926} Q{toe_x-30},{ay-6} {ax+18},{ay-10} Z')
    sole = f'M{sx-2},{942} L{toe_x+10},{942} Q{toe_x+18},{946} {toe_x+12},{958} L{sx+2},{958} Q{sx-8},{956} {sx-2},{942} Z'
    g.flats.append(fill(shoe, SHOE))
    g.flats.append(fill(sole, SOLE))
    g.light.append(fill(f'M{sx+10},{ay} Q{(sx+toe_x)/2},{ay-8} {toe_x-10},{930} L{toe_x-16},{934} Q{(sx+toe_x)/2},{ay+2} {sx+10},{ay+8} Z', '#3a4045'))
    g.ink.append(outline(shoe))
    g.ink.append(outline(sole))


# ---------------------------------------------------------------- arms
def arm(g, h, dx=0, dy=0):
    """Wide hanging sleeve on a stiff, straight-out arm; mechanical forearm; three hooked claws."""
    S = lambda d: shift(d, dx, dy)
    sleeve = S('M505,410 C560,402 640,414 702,426 L716,430 C722,470 724,514 718,558 '
               'C680,550 610,534 562,520 C536,500 512,472 505,440 Z')
    lining = S('M703,434 C716,470 718,514 712,550 C696,512 692,470 703,434 Z')
    g.flats.append(fill(sleeve, TUNIC))
    # forearm and hand sit inside the cuff, so they are drawn after the lining
    g.detail.append(fill(S('M708,430 C722,470 724,516 718,558 L702,554 C708,516 706,470 694,430 Z'), TRIM))
    g.shade.append(fill(S('M500,478 C580,500 660,500 740,488 L740,580 L500,580 Z'), SHADE))
    g.shade.append(fill(S('M600,526 C640,538 690,550 720,558 L720,580 L600,580 Z'), DEEP))
    g.light.append(fill(S('M520,412 C580,404 640,414 690,424 L688,430 C640,422 580,414 522,420 Z'), tone(TUNIC, 1.18)))
    g.ink.append(outline(sleeve))
    g.ink.append(line(S('M694,430 C706,470 708,516 702,554')))
    g.ink.append(line(S('M590,436 C598,470 600,500 596,526')))
    g.ink.append(line(S('M648,442 C654,480 658,516 654,540')))
    g.ink.append(line(S('M540,428 C548,450 552,470 552,490'), 3))
    # inside of the cuff, then the forearm coming out of it
    g.ink.append(fill(lining, TUNIC_LINING))
    g = h
    fore = S(limb((706, 452), (792, 456), 36, 28))
    g.flats.append(fill(fore, METAL))
    g.detail.append(fill(S('M706,462 L792,462 L792,470 L706,474 Z'), METAL_DK))
    g.ink.append(outline(fore))
    for x in (730, 754, 776):
        g.ink.append(line(S(f'M{x},{438} L{x+2},{470}'), 3))
    # palm
    palm = S('M786,436 L822,438 Q834,452 826,472 L790,476 Q780,456 786,436 Z')
    g.flats.append(fill(palm, METAL))
    g.detail.append(fill(S('M786,458 L830,456 Q830,468 826,472 L790,476 Z'), METAL_DK))
    g.ink.append(outline(palm))
    # claws: long hooked blades, drooping like a hopping corpse's hands
    for (by0, by1, tx, ty, cx, cy) in ((440, 452, 912, 470, 880, 438), (452, 464, 904, 492, 872, 456), (464, 476, 886, 512, 858, 474)):
        claw = S(f'M822,{by0} Q{cx},{cy} {tx},{ty} Q{cx-10},{cy+22} 822,{by1} Z')
        g.flats.append(fill(claw, BONE))
        g.shade.append(fill(S(f'M822,{(by0+by1)/2+2} Q{cx-6},{cy+14} {tx},{ty} Q{cx-10},{cy+22} 822,{by1} Z'), SHADE))
        g.ink.append(outline(claw, 5))
        g.ink.append(line(S(f'M832,{by0+1} L834,{by1+1}'), 3))
    thumb = S('M796,470 Q812,494 838,500 Q818,504 794,482 Z')
    g.flats.append(fill(thumb, BONE))
    g.ink.append(outline(thumb, 5))


# ---------------------------------------------------------------- build
def build():
    groups = []

    # back leg (far side)
    lo, g = Group('Back shin', far=True), Group('Back thigh', far=True)
    leg(g, lo, (398, 650), (470, 654), (432, 812), (398, 910), 486)
    groups += [lo, g]

    # back arm: same sleeve and claws, set back and up
    g, h = Group('Back sleeve', far=True, xf=(-10, -22, -4, 520, 430)), Group('Back hand', far=True, xf=(-10, -22, -4, 520, 430))
    arm(g, h, 0, 0)
    groups += [g, h]

    # the pack on its back: a lamp canister, its spirit-light behind glass, a hose to the skull
    g = Group('Pack')
    can = 'M332,412 Q334,392 356,390 L404,386 Q426,386 428,408 L436,590 Q436,610 414,611 L362,613 Q342,613 341,594 Z'
    g.flats.append(fill(can, METAL))
    g.detail.append(fill('M330,428 L432,422 L433,444 L331,450 Z', METAL_DK))
    g.detail.append(fill('M336,560 L436,556 L437,578 L337,582 Z', METAL_DK))
    win = 'M356,468 Q356,458 366,458 L404,456 Q414,456 414,466 L416,532 Q416,542 406,542 L368,544 Q358,544 358,534 Z'
    g.detail.append(fill(win, GLASS))
    g.detail.append(fill('M386,532 C366,520 372,500 384,490 C380,506 392,506 390,490 C404,502 404,522 386,532 Z', '#eafff0'))
    g.shade.append(fill('M402,380 L440,380 L440,620 L410,620 Q420,500 402,380 Z', SHADE))
    g.light.append(fill('M344,410 L352,410 L360,600 L352,600 Z', '#8c9a9a'))
    g.ink.append(outline(can))
    g.ink.append(outline(win, 5))
    g.ink.append(line('M331,450 L433,444'))
    g.ink.append(line('M331,428 L432,422'))
    g.ink.append(line('M337,560 L436,556'))
    g.ink.append(line('M337,582 L437,578'))
    for x, y in ((344, 438), (420, 433), (348, 570), (424, 567)):
        g.ink.append(fill(ellipse(x, y, 3.2, 3.2), '#c9d2cf'))
    # corrugated hose from the cap of the canister to the back of the skull
    hose = 'M392,388 C396,320 500,300 590,352'
    g.ink.append(tube(hose, 16, '#4b5657'))
    for t in range(1, 9):
        u = t / 9.0
        # points along the cubic
        p0, p1, p2, p3 = (392, 388), (396, 320), (500, 300), (590, 352)
        bx = (1-u)**3*p0[0] + 3*(1-u)**2*u*p1[0] + 3*(1-u)*u**2*p2[0] + u**3*p3[0]
        by = (1-u)**3*p0[1] + 3*(1-u)**2*u*p1[1] + 3*(1-u)*u**2*p2[1] + u**3*p3[1]
        dxu = 3*(1-u)**2*(p1[0]-p0[0]) + 6*(1-u)*u*(p2[0]-p1[0]) + 3*u**2*(p3[0]-p2[0])
        dyu = 3*(1-u)**2*(p1[1]-p0[1]) + 6*(1-u)*u*(p2[1]-p1[1]) + 3*u**2*(p3[1]-p2[1])
        L = math.hypot(dxu, dyu); nx, ny = -dyu / L * 9, dxu / L * 9
        g.ink.append(line(f'M{bx+nx:.1f},{by+ny:.1f} L{bx-nx:.1f},{by-ny:.1f}', 2.6))
    # the bell-cap where the hose meets the canister
    g.ink.append(fill('M376,394 L408,392 L404,378 L380,380 Z', METAL_DK))
    g.ink.append(outline('M376,394 L408,392 L404,378 L380,380 Z', 5))
    groups.append(g)

    # front leg
    lo, g = Group('Front shin'), Group('Front thigh')
    leg(g, lo, (466, 654), (548, 650), (592, 802), (566, 910), 662)
    groups += [lo, g]

    # body: the padded work coat of a station hand, high collar, split hem, sash and a brass bell
    g = Group('Body')
    coat = ('M540,388 C478,392 420,422 404,482 C392,532 396,600 386,700 '
            'L440,708 L452,676 L464,710 L574,702 C566,662 552,630 552,600 '
            'C566,552 612,500 624,456 Q628,422 606,404 Z')
    g.flats.append(fill(coat, TUNIC))
    g.detail.append(fill('M386,682 L442,690 L440,708 L386,700 Z', TRIM))
    g.detail.append(fill('M458,690 L572,684 L574,702 L464,710 Z', TRIM))
    patch = 'M414,470 L466,464 L470,532 L418,538 Z'
    g.detail.append(fill(patch, tone(TUNIC, 0.85)))
    sash = 'M398,566 L556,582 L554,610 L396,594 Z'
    g.detail.append(fill(sash, SASH))
    g.shade.append(fill('M550,556 C526,600 530,660 576,706 L620,706 L620,520 Z', SHADE))
    g.shade.append(fill('M394,594 L556,610 L558,632 L392,618 Z', SHADE))
    g.shade.append(fill('M384,630 C404,672 424,690 452,676 L440,712 L378,712 Z', SHADE))
    g.light.append(fill('M538,394 C478,400 422,430 412,488 L424,490 C434,438 486,410 540,402 Z', tone(TUNIC, 1.2)))
    g.ink.append(outline(coat))
    g.ink.append(outline(sash, 5))
    g.ink.append(line('M386,682 L442,690'))
    g.ink.append(line('M458,690 L572,684'))
    g.ink.append(line(patch, 3.2))
    g.ink.append(line('M418,478 L464,473', 2.2))
    g.ink.append(line('M421,530 L467,525', 2.2))
    g.ink.append(line('M470,612 Q480,660 470,706', 3))
    g.ink.append(line('M500,606 Q512,652 510,704', 3))
    tail = 'M536,604 L558,608 L566,672 L554,682 L544,670 Z'
    g.ink.append(fill(tail, SASH))
    g.ink.append(outline(tail, 5))
    g.ink.append(line('M520,600 L518,626', 3))
    bell = 'M504,648 Q504,626 518,624 Q532,626 532,648 L536,656 L500,656 Z'
    g.ink.append(fill(bell, BRASS))
    g.ink.append(fill('M518,624 Q532,626 532,648 L536,656 L520,656 Z', '#9a7428'))
    g.ink.append(outline(bell, 5))
    g.ink.append(fill(ellipse(518, 660, 4, 4), INK))
    # high collar with a trim edge, round the sunken neck
    collar = 'M560,394 L624,408 Q638,426 636,452 L580,440 Q564,422 560,394 Z'
    g.ink.append(fill(collar, TUNIC))
    g.ink.append(fill('M560,394 L624,408 Q630,414 632,420 L566,408 Z', TRIM))
    g.ink.append(fill('M580,440 L636,452 L636,434 L578,426 Z', tone(TUNIC, 0.68)))
    g.ink.append(outline(collar, 6))
    groups.append(g)

    # head: grey skin, a riveted jaw, one green eye in the shadow of the brim
    g = Group('Head', xf=(30, 30, 8, 600, 400))
    head = ('M566,394 C540,384 532,334 548,300 C562,272 610,262 650,268 '
            'C684,274 700,292 702,316 L712,342 L700,352 L704,372 C700,386 690,400 676,410 '
            'L604,408 Z')
    g.flats.append(fill(head, SKIN))
    jaw = 'M598,372 L664,378 Q682,384 684,408 L604,410 Q596,392 598,372 Z'
    g.detail.append(fill(jaw, METAL))
    g.detail.append(fill('M600,396 L684,398 L684,410 L604,410 Z', METAL_DK))
    g.shade.append(fill('M530,250 L720,250 L720,326 C680,318 600,316 530,330 Z', SHADE))
    g.shade.append(fill('M530,350 C560,380 600,392 620,392 L620,420 L530,420 Z', SHADE))
    g.ink.append(outline(head))
    g.ink.append(outline(jaw, 5))
    for x in range(630, 676, 10):
        g.ink.append(line(f'M{x},382 L{x},398', 3))
    g.ink.append(fill(ellipse(608, 386, 3, 3), '#c9d2cf'))
    # a stitched seam where the jaw was fitted
    g.ink.append(line('M584,350 Q596,366 600,374', 3))
    for i in range(4):
        y = 352 + i * 6; x = 585 + i * 4
        g.ink.append(line(f'M{x-5},{y+3} L{x+5},{y-3}', 2.4))
    # the eye: an angry slit, lit
    eye = 'M626,326 L668,316 Q666,328 654,334 L632,336 Z'
    g.ink.append(fill(eye, EYE))
    g.ink.append(fill('M634,330 L662,322 L656,328 L638,332 Z', EYE_CORE))
    g.ink.append(outline(eye, 4.5))
    g.ink.append(line('M620,312 L670,302', 6))  # brow
    groups.append(g)

    # cap: a round official's cap whose crown is a valve wheel, its red tassel a fan of sheathed wires
    g = Group('Cap', xf=(30, 30, 8, 600, 400))
    dome = 'M548,262 C544,198 594,178 626,180 C676,182 706,212 702,258 Z'
    brim = ('M516,264 Q620,236 732,248 Q736,270 714,278 Q620,282 534,292 Q512,288 516,264 Z')
    g.flats.append(fill(dome, CAP))
    g.flats.append(fill(brim, CAP))
    g.detail.append(fill('M606,186 L640,186 L716,262 L534,262 Z', TASSEL))
    g.detail.append(fill('M512,262 Q620,236 736,246 L736,256 Q620,248 512,272 Z', '#3a3f43'))
    g.shade.append(fill('M500,272 Q620,262 740,262 L740,300 L500,300 Z', SHADE))
    g.shade.append(fill('M660,186 C700,200 712,230 704,262 L670,262 Z', SHADE))
    g.ink.append(outline(dome))
    g.ink.append(outline(brim))
    for tx in (560, 588, 616, 644, 672, 698):
        g.ink.append(line(f'M624,190 Q{(624+tx)/2+ (tx-624)*0.15},{224} {tx},{260}', 3))
    # the crown is a dead signal lamp in a little cage
    g.ink.append(tube('M624,192 L624,176', 10, METAL))
    g.ink.append(fill('M606,180 L642,180 L638,170 L610,170 Z', METAL_DK))
    g.ink.append(outline('M606,180 L642,180 L638,170 L610,170 Z', 4.5))
    bulb = ellipse(624, 154, 15, 17)
    g.ink.append(fill(bulb, '#7f2b25'))
    g.ink.append(fill('M616,146 Q620,140 626,142 Q620,148 619,156 Z', '#e3907c'))
    g.ink.append(outline(bulb, 5))
    for x0, x1 in ((612, 609), (624, 624), (636, 639)):
        g.ink.append(line(f'M{x0},171 Q{x1 - (624 - x1) * 0.8},150 624,136', 3))
    g.ink.append(fill(ellipse(624, 135, 5, 4), METAL_DK))
    groups.append(g)

    # the talisman, pinned to the brim, hanging over the face
    g = Group('Talisman', xf=(30, 30, 8, 600, 400))
    paper = ('M672,272 C666,330 676,400 690,452 L704,448 L714,458 L726,446 L740,450 '
             'C728,398 718,330 720,268 Z')
    g.flats.append(fill(paper, PAPER))
    # a seal pattern: border, a sun disc, brush strokes (deliberately no real writing)
    g.detail.append(line('M680,284 C676,336 684,396 696,438', 3.2, SEAL))
    g.detail.append(line('M711,282 C710,336 718,396 730,438', 3.2, SEAL))
    g.detail.append(fill(ellipse(696, 300, 11, 11), SEAL))
    g.detail.append(fill(ellipse(696, 300, 5, 5), PAPER))
    g.detail.append(line('M700,326 Q688,340 698,352 Q710,364 698,378 Q686,392 700,404 Q712,416 704,432', 4.6, SEAL))
    g.detail.append(line('M684,356 Q676,348 684,342 Q692,338 694,348', 3.4, SEAL))
    g.detail.append(line('M716,386 Q724,394 716,400 Q708,404 706,394', 3.4, SEAL))
    for x, y in ((688, 410), (714, 350), (722, 420)):
        g.detail.append(fill(ellipse(x, y, 3.4, 3.4), SEAL))
    g.shade.append(fill('M672,272 L720,268 L720,288 C700,292 684,292 672,290 Z', SHADE))
    g.shade.append(fill('M716,300 C716,360 726,410 740,450 L730,450 C716,410 708,360 708,300 Z', '#c7bcd7'))
    g.ink.append(outline(paper, 5.5))
    g.ink.append(fill(ellipse(696, 276, 6, 5), BRASS))
    g.ink.append(outline(ellipse(696, 276, 6, 5), 3))
    groups.append(g)

    # front arm, nearest the viewer
    g, h = Group('Front sleeve', xf=(22, 26, 0, 0, 0)), Group('Front hand', xf=(22, 26, 0, 0, 0))
    arm(g, h)
    groups += [g, h]

    # glow preview: the game adds real light; these are only to judge the look
    ex, ey = xf_point((648, 326), 30, 30, 8, 600, 400)
    glow = [(ex, ey, 46, 30, EYE, 0.85), (386, 500, 70, 90, GLASS, 0.55)]
    return groups, glow
