#!/usr/bin/env python3
"""Builds the Vermilion Ward's kit book, the fifth district's prompt book for SOL.

    python3 tools/book/build_ward_book.py

The cards are in ward_book_data.py; the page's script (book.js) and styles (book.css) are shared with the other
books, beside this file. It checks the cards (every sheet's pieces fill its cells) and writes
docs/prompt-book/ward-kit-book.html. Its images are the concept (ref/area-red-shrine-concept.jpg) and the Cat
(hero-attach/), at the same relative paths the published page uses.
"""

import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)

import ward_book_data as data  # noqa: E402

OUT = os.path.join(ROOT, "docs", "prompt-book", "ward-kit-book.html")
DATE = "22 December 2026"
TITLE = "The Vermilion Ward"

PACK = [
    ["C", "ref/area-red-shrine-concept.jpg", "The concept",
     "Your concept for the district: canon for its shapes, palette, line and finish. Every card."],
    ["G", "ref/ward-tileset-preview.png", "The ground",
     "Your Vermilion deck tileset, already in the game: the steel every other piece must sit with. Every card."],
    ["S", "ward-attach/S-wall-service.png", "Guide: the service wall", "Where the windows are set into BW5. BW5 only."],
    ["O1", "ward-attach/O1-opening-6x4.png", "Guide: the small opening", "The station's opening at this size: frame, hole, wall. OP1 only."],
    ["O2", "ward-attach/O2-opening-8x5.png", "Guide: the middle opening", "OP2 only."],
    ["O3", "ward-attach/O3-opening-11x6.png", "Guide: the large opening", "OP3 only."],
    ["N1", "ward-attach/N1-window-long.png", "Guide: the long window", "Frame and glass. WN1 only."],
    ["N2", "ward-attach/N2-window-ports.png", "Guide: the three ports", "Frames and glass. WN2 only."],
    ["R", "ward-attach/R-recess-frame.png", "Guide: the recess frame", "The 48-px band. RC1 only."],
    ["B", "ward-attach/B-plate-wall.png", "The plate wall as it came back", "BW1 from your kit, for BW7 to match. BW7 only."],
    ["A", "hero-attach/A-cat-wine-robe.webp", "The Cat",
     "The hero, for scale and style only: he is 1.6 cells (205 px) tall at the kit's scale. Every card."],
]

NAMES = {
    "B": "B: the plate wall already in the game (match its steel, colours and line; leave out its diamond and badges)",
    "C": "C: the creative lead's concept for this district (canon for its shapes, palette, line and finish)",
    "G": "G: the district's ground tileset, already made (the steel to match)",
    "S": "S: the guide to the service wall (where its windows are set; a guide only, never drawn)",
    "O1": "O1: the guide to the small opening (frame, hole and wall; a guide only, never drawn)",
    "O2": "O2: the guide to the middle opening (a guide only, never drawn)",
    "O3": "O3: the guide to the large opening (a guide only, never drawn)",
    "N1": "N1: the guide to the long window (frame and glass; a guide only, never drawn)",
    "N2": "N2: the guide to the three ports (a guide only, never drawn)",
    "R": "R: the guide to the recess frame (a guide only, never drawn)",
    "A": "A: the hero, a black cat in a wine-red robe (for scale and style only; never draw him)",
}

GROUPS = [
    ("view", "Prompts · The view", "The red city",
     "What is seen through the windows and openings: four layers that slide past at different speeds, so the city has depth. Each repeats side to side."),
    ("back", "Prompts · The back walls", "The back walls",
     "The backdrop as tiles, the way the station's is built: five walls that repeat both ways, a see-through lattice, framed openings onto the city in three sizes, two windows, a recess frame and what stands in the recesses. Each is the station's own piece at its exact size, painted to a guide made from it, so it drops straight in; the game builds every room's back from them."),
    ("rooms", "Prompts · The rooms", "The rooms",
     "The back wall, the shrine gate that is the way out, the lanterns and neon, the big set dressing, the catwalks the hero stands on, and the things he breaks."),
]

NAV = [
    ("Start", [("bar", "The direction"), ("cards-table", "The cards"), ("game", "What the game adds"),
               ("workflow", "How to use this book"), ("pack", "Images to attach")]),
    ("Prompts", [(g[0], g[2]) for g in GROUPS]),
    ("Finish", [("checks", "Check every result"), ("fixes", "If SOL falls short"), ("after", "What happens next")]),
]

FIXES = [
    ["It came out as pixel art or soft painting",
     "This came out in the wrong style. Redraw it in the hand-inked, cel-shaded style of the attached concept: bold, even dark outlines, flat colour fills with one hard-edged shadow tone, wear as a few flat patches, no soft gradients, airbrushing or painted grime, no pixel grid. Keep the layout and the canvas."],
    ["It has perspective",
     "This has perspective. Redraw it as a flat, straight-on side view, like a 2D platformer: no vanishing points, no floor seen from above, the tops of things edge-on. Keep the pieces and the canvas."],
    ["The view does not repeat",
     "The image's left and right edges do not join. Redraw it so that its left edge continues exactly from its right edge, with no seam, when copies are laid side by side. Keep everything else."],
    ["The front layer covers the play",
     "Clear the middle of the image: nothing at all between y = 145 and y = 910. Keep only the dark shapes along the top and bottom edges."],
    ["It is the wrong size",
     "Redraw the pieces at the sizes the task gives, at the scale of 128 px to one cell of the game's grid (a doorway 384 px tall, the hero 205 px). Keep the pieces and the canvas."],
    ["Glow or light is painted in",
     "Remove every glow, halo, bloom and light spilling from the lanterns, neon and lamps; paint them as flat bright colour. The game adds the light. Keep everything else."],
    ["There is text on it",
     "Remove every letter, number and glyph. Signs and banners carry only simple emblems: a cat's head, a maze square, a ring. Keep everything else."],
    ["Something hangs on a wire",
     "Remove every cable, wire and chain that hangs or sags. A lantern hangs from a short rigid rod; pipes are rigid and fixed at both ends. Keep everything else."],
    ["It came back on white or a checkerboard",
     "Remove the background completely. If you cannot make it transparent, use one flat pure blue #0000FF background instead."],
]


# ---------------------------------------------------------------------------
# The cards' own rules
# ---------------------------------------------------------------------------
FRAME = re.compile(r"^(\d+)\. (?:\((\d+)\) )?")


def numbered(card):
    return [FRAME.match(line) for line in card["text"] if FRAME.match(line)]


def tick_sum(card):
    marks = [m for m in numbered(card) if m.group(2)]
    return sum(int(m.group(2)) for m in marks) if marks else None


def check_cards():
    """Every frame fills a cell, the frames run 1, 2, 3, and the ticks add up."""
    problems = []
    ids = set()
    for c in data.CARDS:
        if c["id"] in ids:
            problems.append("%s appears twice" % c["id"])
        ids.add(c["id"])
        rows = data.ROWS[c["canvas"]]
        marks = numbered(c)
        if [int(m.group(1)) for m in marks] != list(range(1, len(marks) + 1)):
            problems.append("%s: its frames are not numbered 1, 2, 3..." % c["id"])
        if not c["model"] and not c.get("whole") and len(marks) != rows * 4:
            problems.append("%s has %d frames for %d cells" % (c["id"], len(marks), rows * 4))
        if c["ticks"] is not None and tick_sum(c) != c["ticks"]:
            problems.append("%s: its frames add up to %s ticks, not %d" % (c["id"], tick_sum(c), c["ticks"]))
        for a in c["attach"]:
            ref = a.replace("Your approved ", "")
            if a.startswith("Your approved ") and not any(x["id"] == ref for x in data.CARDS):
                problems.append("%s attaches %s, which is no card" % (c["id"], ref))
    return problems


# ---------------------------------------------------------------------------
# The page
# ---------------------------------------------------------------------------
def js_value(value):
    # JSON is valid JavaScript; keep "</" out of the script element.
    return json.dumps(value, ensure_ascii=False, indent=1).replace("</", "<\\/")


def esc(text):
    return text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def cards_json():
    out = []
    for c in data.CARDS:
        card = dict(c)
        card["cell"] = 512
        card["rows"] = data.ROWS[c["canvas"]]
        out.append(card)
    return out


def who_json():
    return {k: {"text": v.get("text", []), "place": v.get("place", "")} for k, v in data.WHO.items()}


def nav_html():
    parts = []
    for group, links in NAV:
        parts.append('      <span class="group">%s</span>' % esc(group))
        for anchor, label in links:
            parts.append('      <a href="#%s">%s</a>' % (anchor, esc(label)))
    return "\n".join(parts)


def groups_html():
    parts = []
    for gid, eyebrow, title, about in GROUPS:
        parts.append("""    <section id="%s" class="group-section">
      <span class="eyebrow">%s</span>
      <h2>%s</h2>
      <p>%s</p>
      <div class="cards" id="cards-%s"></div>
    </section>
""" % (gid, esc(eyebrow), esc(title), esc(about), gid))
    return "\n".join(parts)


def size_of(c):
    n = len(numbered(c))
    if c["who"] == "weapon":
        return "%d images" % len([l for l in c["text"] if FRAME.match(l) and not l.endswith("Empty.")])
    if c["model"]:
        return "%d views, reference" % n
    if c.get("whole"):
        return "one image"
    if c.get("still"):
        return "%d pieces" % n
    if c["group"] == "fx":
        return "%d cells" % n
    t = tick_sum(c)
    return "%d drawings, %d ticks" % (n, t) if t else "%d drawings" % n


def table_rows():
    rows = []
    for c in data.CARDS:
        rows.append('          <tr><td><a href="#%s"><code>%s</code></a></td><td>%s</td><td>%s</td><td>%s</td></tr>' % (
            esc(c["id"]), esc(c["id"]), esc(c["title"]), esc(size_of(c)), "In the game" if c["id"] in data.IN_GAME else "To make"))
    return "\n".join(rows)


BODY = """<div class="controls" role="region" aria-label="Prompt options">
  <div class="inner">
    <span class="title">The Vermilion Ward</span>
    <label class="field" for="include-rules"><input type="checkbox" id="include-rules" checked> Copy shared rules with each prompt</label>
    <span class="progress" id="progress">0 of __N__ done</span>
  </div>
</div>

<div class="page">
  <aside class="rail" aria-label="Contents">
    <nav>
__NAV__
    </nav>
  </aside>

  <main>
    <header class="hero">
      <span class="eyebrow">Emberwake · art production · the fifth district</span>
      <h1>The Vermilion Ward</h1>
      <p class="lede">Your concept made into a district: catwalks and red railings under a red city sky, paper lanterns, steam on the floors and a sealed shrine gate. This book asks SOL for its own art kit, piece by piece, at the station kits' scale: the city seen through the openings in four layers, the back wall, the shrine gate as the way out, the lights, the big set dressing, the catwalks and ladders, and the things to break. __N__ copy-ready prompts for GPT-6 SOL.</p>
      <div class="meta"><span>__N__ sheets</span><span>128 px to a cell</span><span>__DATE__</span></div>
    </header>

    <section id="bar">
      <span class="eyebrow">Start</span>
      <h2>The direction</h2>
      <img src="ref/area-red-shrine-concept.jpg" alt="The concept: a red-lit shrine quarter of the station, catwalks with red railings over a brass and stone gate, paper lanterns, steam, and a red city beyond" style="width:100%;border-radius:10px;margin:8px 0 14px">
      <p>The fifth district, after the Drowned Fen. It is in the game already: <code>?depth=4</code> starts there. Until this kit comes back it is painted with the station's own art, recoloured warm and dark, with the red city seen through the windows, red neon and paper-lantern light, steam on the floors and embers in the air.</p>
      <div class="table-wrap"><table>
        <thead><tr><th>From the concept</th><th>In the game</th></tr></thead>
        <tbody>
          <tr><td>The red city and sky</td><td>The view (VW1 to VW4), seen through windows and open bays</td></tr>
          <tr><td>Gunmetal plates, vents, pipes</td><td>The back walls (BW1 to BW6), the recess bays (BY1, BY2), the fan and machines (DR1)</td></tr>
          <tr><td>The big red openings onto the city</td><td>The openings (OP1 to OP3) and windows (WN1, WN2), with the view (VW1 to VW4) behind them</td></tr>
          <tr><td>The brass and stone shrine gate</td><td>The way out of every level (SG1), and its sealed form for a locked way</td></tr>
          <tr><td>Paper lanterns, red neon</td><td>The wall, hanging and floor lights (LT1); the game adds their glow</td></tr>
          <tr><td>Catwalks with red railings</td><td>The platforms, ladder and spikes (PT1), railings and stairs as dressing (DR1)</td></tr>
          <tr><td>Steam on the floors</td><td>In the game now as drifting mist; the steam banks (DR1, VW3) give it shape</td></tr>
        </tbody>
      </table></div>
      <p class="note"><strong>Delivered, 22 December:</strong> the ground, your Vermilion deck tileset, is in the game: the ward's floors, walls and ceilings are drawn from it. Every card attaches it as G, so the rest sits with it. What is left is everything else you see: the view, the back walls, the gate, the lights, the dressing, the catwalks and the breakables.</p>
      <p class="note">The concept's hanging cables are left out, as with the rest of the game: lanterns hang from rigid rods. Its signs keep their red and their cat emblems, but never letters.</p>
    </section>

    <section id="cards-table">
      <span class="eyebrow">Start</span>
      <h2>The cards</h2>
      <div class="table-wrap"><table>
        <thead><tr><th>Card</th><th>What</th><th>Size</th><th>Note</th></tr></thead>
        <tbody>
__TABLE__
        </tbody>
      </table></div>
    </section>

    <section id="game">
      <span class="eyebrow">Start</span>
      <h2>What the game adds</h2>
      <p>Keep these out of the drawings.</p>
      <div class="cols">
        <div class="kv"><h3>Light</h3><ul class="checks">
          <li>The glow of every lantern, neon strip and lamp, and the light it throws on the walls and the hero.</li>
          <li>Light falling through the openings, and the red sky's light on the floors.</li>
        </ul></div>
        <div class="kv"><h3>Movement</h3><ul class="checks">
          <li>The view's layers sliding past at their own speeds as the hero runs.</li>
          <li>The steam drifting, embers rising, the gate's leaves sliding apart.</li>
          <li>Where everything goes: the rooms are built by the game, and the pieces laid along them.</li>
        </ul></div>
      </div>
    </section>

    <section id="workflow">
      <span class="eyebrow">Start</span>
      <h2>How to use this book</h2>
      <div class="pilot">
        <strong>Every card is in the game except one: BW7, the quiet plate wall.</strong>
        <p>BW1's diamond and round badges show again every 12 cells behind the rooms. BW7 is the same wall with nothing that stands out, and takes BW1's place. Attach the concept C, the ground G and BW1 as it came back (B, in <code>ward-attach/</code>).</p>
      </div>
      <ol class="steps">
        <li><div><strong>Attach the concept C, the ground G and the Cat A</strong> (and the card's guide, S, O1 to O3, N1, N2 or R, from <code>ward-attach/</code>), from <code>docs/prompt-book/ref/</code> and <code>hero-attach/</code>.</div></li>
        <li><div><strong>Press Copy and paste the prompt into SOL.</strong> The copy includes the shared rules, unless you untick the box at the top.</div></li>
        <li><div><strong>Check the result</strong> against <a href="#checks">the checklist</a>; for a view layer, lay two copies side by side to see that it repeats. If it falls short, use the fixes in <a href="#fixes">If SOL falls short</a>.</div></li>
        <li><div><strong>Save it under the card's file name and hand it to me.</strong> I cut it and put it in the game.</div></li>
        <li><div><strong>Tick it done.</strong> Ticks are saved in this browser only.</div></li>
      </ol>
    </section>

    <section id="pack">
      <span class="eyebrow">Start</span>
      <h2>Images to attach</h2>
      <p>Your concept, your ground tileset and the Cat, in <code>docs/prompt-book/ref/</code> and <code>hero-attach/</code>.</p>
      <div class="refs pack" id="pack-list"></div>
    </section>

__GROUPS__
    <section id="checks">
      <span class="eyebrow">Finish</span>
      <h2>Check every result</h2>
      <div class="cols">
        <div class="kv"><h3>The look</h3><ul class="checks">
          <li>Inked and cel-shaded like the concept, not pixel art, soft painting or grime.</li>
          <li>The concept's palette: dark gunmetal, warm plates, red, brass, cream lanterns; no wine red.</li>
          <li>A flat side view: no perspective, no floor seen from above.</li>
        </ul></div>
        <div class="kv"><h3>The scale</h3><ul class="checks">
          <li>The sizes the card gives, at 128 px to a cell: a doorway 384 px tall.</li>
          <li>Platforms 128 px wide and 36 px thick; the ladder's rails run off its top and bottom.</li>
          <li>Each piece in its own cell, on its line, clear of the edges.</li>
        </ul></div>
        <div class="kv"><h3>The view and the wall</h3><ul class="checks">
          <li>Every view layer repeats side to side without a seam; every back wall and the lattice both ways.</li>
          <li>The openings, windows and recess frame sit on their guides: the frame on the dark grey, nothing painted in the white.</li>
          <li>The far layer and the room back are opaque; the other layers have clear backgrounds.</li>
          <li>The front layer's middle (y 145 to 910) is empty.</li>
        </ul></div>
        <div class="kv"><h3>Nothing extra</h3><ul class="checks">
          <li>No glow, halos or light spilling; lights are flat bright colour.</li>
          <li>No text, numbers or glyphs; emblems only.</li>
          <li>No hanging cables, wires or chains; no people or creatures.</li>
        </ul></div>
      </div>
    </section>

    <section id="fixes">
      <span class="eyebrow">Finish</span>
      <h2>If SOL falls short</h2>
      <p>Copy a fix into the same SOL conversation, with the image it made.</p>
      <div class="cards" id="fix-list"></div>
    </section>

    <section id="after">
      <span class="eyebrow">Finish</span>
      <h2>What happens next</h2>
      <ol class="steps">
        <li><div><strong>I check each image</strong> against its card and these checks.</div></li>
        <li><div><strong>I cut it into the game</strong>: the pieces sliced and trimmed, the view layers and the room back made to repeat, each at the kit's scale.</div></li>
        <li><div><strong>The ward takes them on</strong> one by one: the red city behind its openings, the shrine gate as its way out, its lanterns giving their light, its own catwalks and breakables. What has not come back stays painted from the station's art, and every piece can be switched back.</div></li>
        <li><div><strong>You play it</strong> and we tune how it reads.</div></li>
      </ol>
    </section>
  </main>
</div>
"""


def page():
    n = len(data.CARDS)
    css = open(os.path.join(HERE, "book.css"), encoding="utf-8").read()
    js = open(os.path.join(HERE, "book.js"), encoding="utf-8").read()
    js = (js.replace("__PACK__", js_value(PACK))
            .replace("__NAMES__", js_value(NAMES))
            .replace("__WHO__", js_value(who_json()))
            .replace("__CARDS__", js_value(cards_json()))
            .replace("__FIXES__", js_value(FIXES))
            .replace("__TEXT__", js_value(data.TEXT)))
    head = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>The Vermilion Ward</title>
<meta name="claude:search" content="A prompt book for the art kit of one district of a side-view action-platformer: a red-lit shrine quarter of a derelict space station, with catwalks and red railings, paper lanterns, steam and a sealed brass-and-stone gate under a red city sky, hand-inked and cel-shaded. Each card holds a copy-ready image prompt for one piece of the kit (the parallax view in four layers, the back wall, the exit gate, lights, set dressing, platforms, ladder, spikes and breakables), with its canvas size, the images to attach, and a Done tick. Like an environment art bible or a tileset brief.">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Marcellus&family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap">
<style>
"""
    body = (BODY.replace("__NAV__", nav_html())
                .replace("__TABLE__", table_rows())
                .replace("__GROUPS__", groups_html())
                .replace("__N__", str(n))
                .replace("__DATE__", DATE))
    return head + css + "</style>\n</head>\n<body>\n" + body + "\n<script>\n" + js + "</script>\n</body>\n</html>\n"


def main():
    problems = check_cards()
    if problems:
        for p in problems:
            print("error:", p)
        return 1
    html = page()
    with open(OUT, "w", encoding="utf-8") as f:
        f.write(html)
    print("wrote %s (%d cards, %d KB)" % (os.path.relpath(OUT, ROOT), len(data.CARDS), len(html.encode("utf-8")) // 1024))
    return 0


if __name__ == "__main__":
    sys.exit(main())
