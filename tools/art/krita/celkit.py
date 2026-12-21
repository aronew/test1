"""Shared drawing kit for the enemy look tests: inked, cel-shaded figures as Krita layers of SVG shapes.

A design module (husk_design.py, archer_design.py, moth_design.py, warden_design.py) builds a list of Groups, back to front. Each Group is one depth
slice of the figure and becomes a Krita group of vector layers: flats, detail (clipped), shade (clipped, multiply),
light (clipped), far side (clipped, multiply, for the limbs on the far side) and ink. build_figure.py makes the file.
"""
import math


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
        tx, ty, ang, cx, cy = self.xf[:5]
        k = self.xf[5] if len(self.xf) > 5 else 1      # an optional scale about (cx, cy)
        sc = f' translate({cx} {cy}) scale({k}) translate({-cx} {-cy})' if k != 1 else ''
        return [f'<g transform="translate({tx},{ty}) rotate({ang} {cx} {cy}){sc}">'] + shapes + ['</g>']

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



def bezier(p0, p1, p2, p3, u):
    """Point and unit normal on a cubic Bezier at u."""
    bx = (1-u)**3*p0[0] + 3*(1-u)**2*u*p1[0] + 3*(1-u)*u**2*p2[0] + u**3*p3[0]
    by = (1-u)**3*p0[1] + 3*(1-u)**2*u*p1[1] + 3*(1-u)*u**2*p2[1] + u**3*p3[1]
    dx = 3*(1-u)**2*(p1[0]-p0[0]) + 6*(1-u)*u*(p2[0]-p1[0]) + 3*u**2*(p3[0]-p2[0])
    dy = 3*(1-u)**2*(p1[1]-p0[1]) + 6*(1-u)*u*(p2[1]-p1[1]) + 3*u**2*(p3[1]-p2[1])
    L = math.hypot(dx, dy) or 1
    return bx, by, -dy / L, dx / L


def P(x, y):
    return f'{x:.1f},{y:.1f}'


def quad(p0, c, p1, t):
    x = (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * c[0] + t * t * p1[0]
    y = (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * c[1] + t * t * p1[1]
    dx = 2 * (1 - t) * (c[0] - p0[0]) + 2 * t * (p1[0] - c[0]); dy = 2 * (1 - t) * (c[1] - p0[1]) + 2 * t * (p1[1] - c[1])
    L = math.hypot(dx, dy) or 1
    return x, y, -dy / L, dx / L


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
