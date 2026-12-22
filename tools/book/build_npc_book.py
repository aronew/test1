#!/usr/bin/env python3
"""Builds the NPCs' Design Book, the rest stop keepers' prompt book for SOL.

    python3 tools/book/build_npc_book.py

The cards are in npc_book_data.py; the page's script (book.js) and styles
(book.css) are shared with the hero's and the foes' books, beside this file.
It writes docs/prompt-book/npc-design-book.html. Its images are in
docs/prompt-book/npc-attach/ (and the Cat's design in hero-attach/), at the
same relative paths the published page uses.
"""

import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)

import npc_book_data as data  # noqa: E402

OUT = os.path.join(ROOT, "docs", "prompt-book", "npc-design-book.html")
DATE = "22 December 2026"
TITLE = "The NPCs' Design Book"

PACK = [
    ["N", "npc-attach/N-npcs-today.webp", "Today's three",
     "The Temperer, the Old Hand and the Stoker as the game draws them now, in code. For what each is and carries only, never for the look. Every card."],
    ["A", "hero-attach/A-cat-wine-robe.webp", "The Cat",
     "The hero's design: the style to match, line for line. Every card."],
    ["S", "npc-attach/S-size-guide.webp", "The size guide",
     "The three beside the Cat at their sizes in the game. For size only, not for the drawing. Every card."],
    ["H", "npc-attach/H-mark-holder.webp", "The Mark's holder",
     "Your machine from the same station: the metal, the rivets and the flat patches of wear. Every card."],
]

NAMES = {
    "N": "N: the three keepers as the game draws them today, crudely in code, left to right the Temperer, the Old Hand and the Stoker (for what each is and carries only, never for the look)",
    "A": "A: the hero, a black cat in a wine-red robe (the style to match exactly)",
    "S": "S: a size guide showing the hero and the three keepers at their sizes in the game (for size only, not for the drawing)",
    "H": "H: a machine from the same station (for the metal, the rivets and the wear)",
}

GROUPS = [
    ("designs", "Prompts · First", "Four designs each",
     "One sheet per keeper with four takes side by side. Pick one for each, or say which parts of which you like; the model sheets and the motion are written from your picks."),
]

NAV = [
    ("Start", [("bar", "The direction"), ("cards-table", "The cards"), ("workflow", "How to use this book"), ("pack", "Images to attach")]),
    ("Prompts", [(g[0], g[2]) for g in GROUPS]),
    ("Finish", [("checks", "Check every result"), ("fixes", "If SOL falls short"), ("after", "What happens next")]),
]

FIXES = [
    ["It came out as pixel art or soft painting",
     "This came out in the wrong style. Redraw all four in the hand-inked, cel-shaded style of image A: bold, even dark outlines, flat colour fills with one hard-edged shadow tone, wear as a few flat patches, no soft gradients, airbrushing or painted grime, no pixel grid, no blocky pixels, no dithering. Keep the four designs and the canvas."],
    ["The four look the same",
     "The four designs are too alike. Redraw them so each follows its own cell's description: a different helm or hood, a different build and a different way of holding what he carries, so the silhouettes differ even filled solid black. Keep the palette, the size and the canvas."],
    ["It copied the code drawing",
     "This copies the blocky drawing in image N. Image N only says what he is and carries: draw him fresh, as a finished character in the style of image A, with real anatomy, cloth folds and detail. Keep the four designs and the canvas."],
    ["It used the wrong colours",
     "Recolour all four with exactly the palette in this prompt's character text. No wine red, crimson or teal-green anywhere, and no amber or orange eyes or visor: his lights are cool. Keep the designs and the canvas."],
    ["It is the wrong size or drifts",
     "Redraw them at the size the character text gives, the same in all four cells, each with the soles on the line y = 980 and the body centred on x = 256 of its cell. Keep the designs."],
    ["He looks like an enemy",
     "He looks menacing. He is a friendly keeper met between fights: give him a calm, open stance at rest, the hands relaxed, the head level, nothing held as a weapon. Keep the designs, the palette and the canvas."],
    ["It drew the anvil or a scene",
     "Remove everything but the character and what he carries: no anvil, no floor, no wall, no other figure. The anvil is drawn separately later. Keep the designs and the canvas."],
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
        if not c["model"] and len(marks) != rows * 4:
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
        return "%d designs" % n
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
            esc(c["id"]), esc(c["id"]), esc(c["title"]), esc(size_of(c)), "First" if c["pilot"] else ""))
    return "\n".join(rows)


BODY = """<div class="controls" role="region" aria-label="Prompt options">
  <div class="inner">
    <span class="title">The NPCs' Design Book</span>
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
      <span class="eyebrow">Emberwake · art production · the rest stop</span>
      <h1>The NPCs' Designs</h1>
      <p class="lede">The three who keep the rest stop, the Temperer, the Old Hand and the Stoker, stay station people, as they are now, redrawn in the Cat's clean, hand-inked, cel-shaded style. This first book asks SOL for four takes on each, side by side, so you can pick. __N__ copy-ready prompts for GPT-6 SOL.</p>
      <div class="meta"><span>__N__ sheets</span><span>4 designs each</span><span>__DATE__</span></div>
    </header>

    <section id="bar">
      <span class="eyebrow">Start</span>
      <h2>The direction</h2>
      <p>Your choice, December 2026: station people, as now, in the Cat's style; designs first, then the motion.</p>
      <p class="note"><strong>Picked, 22 December:</strong> the Temperer from TP0's third cell (the older, rounder smith in the patched leather hood with the brass lens) and the Stoker from SK0's fourth (the wanderer in the long cloak, the stove on a pack frame with kindling). And the Old Hand, from a design of your own: a beaked mask with brass-rimmed cyan lenses under a deep hood, a layered black coat, a bone-white hand held out, leaning on a crook-handled cane. All three are in the game as stills; the cut picks are in <code>npc-attach/</code> (T, K and O). Next: the second book, with their motion.</p>
      <div class="table-wrap"><table>
        <thead><tr><th>Keeper</th><th>What he does</th><th>Size in the game</th><th>Colours</th><th>His light</th></tr></thead>
        <tbody>
          <tr><td>The Temperer</td><td>Works on the hero's arms, at his anvil</td><td>104 px: a head taller than the Cat, twice as wide</td><td>Soot-dark work clothes, a tan leather apron, a dark iron helm with brass</td><td>An ice-white visor slit</td></tr>
          <tr><td>The Old Hand</td><td>Teaches knacks</td><td>120 px to the hood: the tallest</td><td>A dusty indigo coat and hood, a cream scarf, a wooden pole</td><td>Cyan eyes in the hood, a cyan lamp</td></tr>
          <tr><td>The Stoker</td><td>Takes the kindling the hero brings</td><td>88 px to the hat: about the Cat's height, the stove above</td><td>A grey-brown robe, a brown felt hat, a steel-blue band, a dark iron stove</td><td>Pale blue eyes, a cold blue ghost-fire</td></tr>
        </tbody>
      </table></div>
      <p class="note"><strong>Friends glow cool, foes glow amber.</strong> Every enemy has an amber eye, so the keepers' lights are ice white, cyan and pale blue, and the player tells them apart at a glance. Wine red belongs to the Cat alone, and none of them is teal-green like the walls. The Temperer's anvil becomes a prop of its own, drawn later, so he can work at it.</p>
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

    <section id="workflow">
      <span class="eyebrow">Start</span>
      <h2>How to use this book</h2>
      <div class="pilot">
        <strong>Start with the Temperer, TP0.</strong>
        <p>He has the most to settle (the helm, the build, the apron), and his sheet shows whether SOL holds the Cat's style for a person. Then the Old Hand (OH0) and the Stoker (SK0).</p>
      </div>
      <ol class="steps">
        <li><div><strong>Attach the four images</strong> every card lists: N, S and H are in <code>docs/prompt-book/npc-attach/</code>, A in <code>hero-attach/</code>.</div></li>
        <li><div><strong>Press Copy and paste the prompt into SOL.</strong> The copy includes the shared rules, unless you untick the box at the top.</div></li>
        <li><div><strong>Check the result</strong> against <a href="#checks">the checklist</a>. If the four look alike, copy the code drawing or come out in the wrong style, use the fixes in <a href="#fixes">If SOL falls short</a>.</div></li>
        <li><div><strong>Send me the sheet and your pick</strong>: one of the four, or which parts of which.</div></li>
        <li><div><strong>Tick it done.</strong> Ticks are saved in this browser only.</div></li>
      </ol>
      <p class="note"><strong>Sheet size.</strong> Each sheet is 2048 × 1024 px, four tall cells of 512 × 1024. In its cell the Temperer stands about 700 px tall, the Old Hand 820 and the Stoker 540 to the hat: each card is drawn at its own scale to fill the cell, and image S shows how they stand beside each other in the game.</p>
    </section>

    <section id="pack">
      <span class="eyebrow">Start</span>
      <h2>Images to attach</h2>
      <p>Today's three, the Cat, the size guide and your Mark holder. Image N says what each keeper is and carries; the prompts set the look, the colours and the size.</p>
      <div class="refs pack" id="pack-list"></div>
    </section>

__GROUPS__
    <section id="checks">
      <span class="eyebrow">Finish</span>
      <h2>Check every result</h2>
      <div class="cols">
        <div class="kv"><h3>A real choice</h3><ul class="checks">
          <li>Four different designs, each following its cell's description.</li>
          <li>The silhouettes differ even filled solid black.</li>
          <li>Each is a finished character, not a copy of the code drawing.</li>
        </ul></div>
        <div class="kv"><h3>The Cat's style</h3><ul class="checks">
          <li>Inked and cel-shaded like image A: not pixel art, soft painting or grime.</li>
          <li>The palette from the card; no wine red, crimson or teal-green.</li>
          <li>Cool lights only: no amber or orange eyes or visor.</li>
        </ul></div>
        <div class="kv"><h3>A friend</h3><ul class="checks">
          <li>Calm and open, at rest; nothing held as a weapon.</li>
          <li>Reads apart from the enemies at a glance.</li>
        </ul></div>
        <div class="kv"><h3>In its place</h3><ul class="checks">
          <li>The soles on y = 980, each centred in its cell, the same scale in all four.</li>
          <li>Transparent, with no anvil, floor, scene or other figure.</li>
          <li>No glow painted in; the lights are flat colour.</li>
        </ul></div>
      </div>
    </section>

    <section id="fixes">
      <span class="eyebrow">Finish</span>
      <h2>If SOL falls short</h2>
      <p>Copy a fix into the same SOL conversation, with the sheet it made.</p>
      <div class="cards" id="fix-list"></div>
    </section>

    <section id="after">
      <span class="eyebrow">Finish</span>
      <h2>What happens next</h2>
      <ol class="steps">
        <li><div><strong>You pick</strong> one design for each keeper, or parts of several.</div></li>
        <li><div><strong>I write the second book from your picks</strong>: a model sheet for each, the Temperer's anvil as a prop of its own, and the motion: a breathing idle loop for each, a turn to greet the hero as he comes close, a talking loop while his menu is open, and the work each does (the Temperer hammering at the anvil, the Old Hand trimming his lamp, the Stoker feeding his stove).</div></li>
        <li><div><strong>I cut them into the game</strong> in place of the code drawings, which stay behind a switch so they can come back.</div></li>
        <li><div><strong>You play it</strong> and we tune how they read.</div></li>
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
<title>The NPCs' Design Book</title>
<meta name="claude:search" content="A prompt book for designing the friendly keepers of a side-view action-platformer: a heavy smith in a welding helm, a tall hooded old teacher with a lamp pole, and a short stoker with a stove on his back, hand-inked and cel-shaded. Each card holds a copy-ready image prompt for a sheet of four design options side by side, with its canvas size and the images to attach, and a Done tick. Like a character design brief or a concept art request sheet.">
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
