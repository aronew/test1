"""Builds an enemy look test in Krita from a design module (husk_design, archer_design, moth_design, warden_design): one group per depth
slice, each with flats, clipped detail and cel shading, and ink on top. Saves a .kra and exports PNGs.

Run headless from the repository root (Krita and Xvfb installed):

    mkdir -p out && FIG_DESIGN=husk_design FIG_OUT=out PYTHONPATH=tools/art/krita \
        xvfb-run -a kritarunner -s build_figure

FIG_TAG adds a suffix to the file names. A design may read its own colour switches (see its docstring).
Krita draws vector layers in the background, so the script lets Qt run for a moment before each export.
"""
import os, sys, time, math
from krita import Krita, InfoObject
from PyQt5.QtWidgets import QApplication

import importlib
OUT = os.path.abspath(os.environ['FIG_OUT'])
TAG = os.environ.get('FIG_TAG', '')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
D = importlib.import_module(os.environ.get('FIG_DESIGN', 'husk_design'))

LOG = open(os.path.join(OUT, 'build.log'), 'w')
def log(*a):
    LOG.write(' '.join(map(str, a)) + '\n'); LOG.flush()

def pump(sec):
    t = time.time()
    while time.time() - t < sec:
        QApplication.processEvents(); time.sleep(0.02)

def hexrgb(h):
    h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))

def paint_backdrop(node, w, h, contact):
    """Dark teal wall falling to near-black, a floor line and a soft contact shadow."""
    top, bot = (24, 46, 44), (8, 14, 16)
    rows = []
    for y in range(h):
        t = y / (h - 1)
        if y >= 958:
            c = (12, 20, 21)
        else:
            c = tuple(int(top[i] + (bot[i] - top[i]) * t) for i in range(3))
        rows.append(bytes((c[2], c[1], c[0], 255)) * w)
    buf = bytearray(b''.join(rows))
    # floor edge highlight
    for y in (958, 959, 960):
        for x in range(w):
            i = (y * w + x) * 4; buf[i:i + 3] = bytes((70, 92, 84))
    # contact shadow under the feet
    (cx, rx), cy, ry = contact, 960, 16
    for y in range(cy - ry, cy + ry):
        for x in range(cx - rx, cx + rx):
            d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2
            if d < 1:
                i = (y * w + x) * 4; k = 1 - 0.75 * (1 - d)
                for j in range(3): buf[i + j] = int(buf[i + j] * k)
    node.setPixelData(bytes(buf), 0, 0, w, h)

def glow_blobs(node, w, h, blobs):
    buf = bytearray(w * h * 4)
    for (cx, cy, rx, ry, col, op) in blobs:
        r, g, b = hexrgb(col)
        for y in range(max(0, int(cy - ry)), min(h, int(cy + ry))):
            for x in range(max(0, int(cx - rx)), min(w, int(cx + rx))):
                d = math.hypot((x - cx) / rx, (y - cy) / ry)
                if d < 1:
                    a = int(255 * op * (1 - d) ** 2)
                    i = (y * w + x) * 4
                    if a > buf[i + 3]:
                        buf[i:i + 4] = bytes((b, g, r, a))
    node.setPixelData(bytes(buf), 0, 0, w, h)

def __main__(args):
    app = Krita.instance()
    W, H = D.W, D.H
    doc = app.createDocument(W, H, D.NAME, 'RGBA', 'U8', '', 72.0)
    root = doc.rootNode()
    for n in root.childNodes(): n.remove()

    back = doc.createNode('Backdrop (presentation only)', 'paintlayer')
    root.addChildNode(back, None)
    paint_backdrop(back, W, H, D.CONTACT)
    log('backdrop')

    char = doc.createGroupLayer(D.NAME)
    root.addChildNode(char, back)
    groups, glows = D.build()
    prev_group = None
    for g in groups:
        grp = doc.createGroupLayer(g.name)
        char.addChildNode(grp, prev_group)
        prev_group = grp
        prev = None
        for lname, blend, clip, shapes in g.layers():
            lay = doc.createVectorLayer(lname)
            grp.addChildNode(lay, prev)
            prev = lay
            if shapes:
                lay.addShapesFromSvg(D.svg(''.join(shapes)))
            if clip: lay.setInheritAlpha(True)
            if blend != 'normal': lay.setBlendingMode(blend)
        log('group', g.name)

    glow = doc.createNode('Glow (preview only, the game adds its own)', 'paintlayer')
    root.addChildNode(glow, char)
    glow_blobs(glow, W, H, glows)
    glow.setBlendingMode('screen')
    log('glow')

    pump(3); doc.refreshProjection(); pump(2)
    doc.setBatchmode(True)
    doc.exportImage(os.path.join(OUT, f'{D.FILE}-concept{TAG}.png'), InfoObject()); log('export concept')
    back.setVisible(False); glow.setVisible(False)
    doc.refreshProjection(); pump(2)
    doc.exportImage(os.path.join(OUT, f'{D.FILE}-clean{TAG}.png'), InfoObject()); log('export clean')
    back.setVisible(True); glow.setVisible(True)
    doc.refreshProjection(); pump(1)
    ok = doc.saveAs(os.path.join(OUT, f'{D.KRA}{TAG}.kra')); log('saved', ok)
    pump(1); log('done')
