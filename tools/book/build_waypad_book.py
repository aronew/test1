#!/usr/bin/env python3
"""Builds the waystone book, the prompt book for SOL for the waystone pad.

    python3 tools/book/build_waypad_book.py

The cards are in waypad_book_data.py; the page's script (book.js) and styles (book.css) are shared with the other
books, beside this file. It writes docs/prompt-book/waypad-book.html. Its images are in ref/, hero-attach/ and
waypad-attach/, at the same relative paths the published page uses.
"""

import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)

import waypad_book_data as data  # noqa: E402

OUT = os.path.join(ROOT, "docs", "prompt-book", "waypad-book.html")
DATE = "22 December 2026"
TITLE = "The Waystone"

PACK = [
    ["P", "waypad-attach/P-pad-guide.png", "Guide: the pad",
     "Where the pad stands on the canvas: the floor, its foot, its top, the ring; the white stays empty. Every asleep card (WP1, WP3, WP5)."],
    ["G", "ref/interactables.png", "The station's fittings",
     "The locker, plinth and basin: the steel, brass and wear the station's pad matches. WP1."],
    ["C", "ref/area-red-shrine-concept.jpg", "The Ward's concept",
     "The red shrine quarter: its lacquer, brass and stone. WP3."],
    ["F", "ref/place-fen.jpg", "A wild place",
     "The Drowned Fen, for the wild places' colours, line and finish. WP5."],
    ["A", "hero-attach/A-cat-wine-robe.webp", "The Cat",
     "The hero, for scale and style only: he is 1.6 cells (205 px) tall at the pad's scale. Every asleep card."],
]

NAMES = {
    "P": "P: the guide to the pad (where it stands on the canvas; a guide only, never drawn)",
    "W": "W: the pad asleep, the image to edit (keep every pixel of it but the glass)",
    "G": "G: the station's own fittings (the steel, brass and wear to match)",
    "C": "C: the creative lead's concept for the Vermilion Ward (its lacquer, brass and stone)",
    "F": "F: one of the wild places (its colours, line and finish)",
    "A": "A: the hero, a black cat in a wine-red robe (for scale and style only; never draw him)",
}

GROUPS = [
    ("station", "Prompts · The station", "The station's pad",
     "The Transfer Decks' waystone, in the station's oxidised green steel and brass. Make it first: until the others come back it stands in everywhere."),
    ("ward", "Prompts · The Vermilion Ward", "The Ward's pad",
     "The red shrine quarter's waystone: grey stone carved with the maze pattern, red lacquer and brass."),
    ("wild", "Prompts · The wild places", "The wild places' pad",
     "An older waystone of weathered stone and green-gone brass, for the Heath, the Hollows and the Fen."),
]

NAV = [
    ("Start", [("bar", "The idea"), ("cards-table", "The cards"), ("game", "What the game adds"),
               ("workflow", "How to use this book"), ("pack", "Images to attach")]),
    ("Prompts", [(g[0], g[2]) for g in GROUPS]),
    ("Finish", [("checks", "Check every result"), ("fixes", "If SOL falls short"), ("after", "What happens next")]),
]

FIXES = [
    ["It came out as pixel art or soft painting",
     "This came out in the wrong style. Redraw it in the hand-inked, cel-shaded style of the attached references: bold, even dark outlines, flat colour fills with one hard-edged shadow tone, wear as a few flat patches, no soft gradients, airbrushing or painted grime, no pixel grid. Keep the layout and the canvas."],
    ["It is too tall, or not where the guide puts it",
     "Redraw the pad exactly on attached guide P: standing on the floor line at y = 232, centred on x = 256, its foot 320 px wide, its top a thin flat oval between y = 164 and y = 192. It is a low dais about half a cell high, never a pillar. Nothing above y = 150. Keep the style and the canvas."],
    ["The awake one moved or changed",
     "The pad has changed. Return attached image W exactly as it is, every line, shape and colour in the same place, and change only the glass of the ring and the front slots to lit flat ice blue. Nothing else."],
    ["Glow, a beam or sparks are painted in",
     "Remove every glow, halo, beam, ray and spark. Lit glass is flat bright colour, and nothing above the pad is drawn: the game adds all the light. Keep everything else."],
    ["The top is seen too much from above",
     "Flatten the view: the pad is seen from the side, with only a thin flat oval of its top face showing (about 28 px tall, as on guide P). Keep everything else."],
    ["There is text on it",
     "Remove every letter, number and glyph. Use only simple shapes: rings, lines, a maze square. Keep everything else."],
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
    <span class="title">The Waystone</span>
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
      <span class="eyebrow">Emberwake · art production · the waystone</span>
      <h1>The Waystone</h1>
      <p class="lede">The waystone is a low pad in the floor now, not a stone pillar. Asleep, a ring in its top barely glows; when the hero comes near, light rises out of it and lights its base. The game draws that light; this book asks SOL for the pad itself, painted twice, asleep and then with its lights on, in three versions: the station's, the Vermilion Ward's and the wild places'. __N__ copy-ready prompts for GPT-6 SOL.</p>
      <div class="meta"><span>__N__ images</span><span>128 px to a cell</span><span>__DATE__</span></div>
    </header>

    <section id="bar">
      <span class="eyebrow">Start</span>
      <h2>The idea</h2>
      <img src="waypad-attach/now-in-game.png" alt="The waystone in the game now: a low iron pad in the floor, and beside it the same pad awake, with a column of pale blue light rising from its ring, rings of light climbing it and its base lit" style="width:100%;border-radius:10px;margin:8px 0 14px">
      <p>That is the stand-in the game draws for itself: asleep on the left, awake on the right. Your painted pad takes its place; the light stays the game's.</p>
      <div class="table-wrap"><table>
        <thead><tr><th>Asleep</th><th>Awake</th><th>Where</th></tr></thead>
        <tbody>
          <tr><td>WP1</td><td>WP2</td><td>The Transfer Decks, and everywhere until the others come</td></tr>
          <tr><td>WP3</td><td>WP4</td><td>The Vermilion Ward</td></tr>
          <tr><td>WP5</td><td>WP6</td><td>The Windward Heath, the Glimmer Hollows, the Drowned Fen</td></tr>
        </tbody>
      </table></div>
      <p class="note">The awake pictures are edits of the asleep ones, so they line up to the pixel: the game fades from one to the other as the waystone wakes, and takes the light from the difference.</p>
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
          <li>The column of light rising out of the ring, the rings of light climbing it and the motes drifting up.</li>
          <li>The glow on the pad's top, and the light it throws on the floor, the walls and the hero.</li>
        </ul></div>
        <div class="kv"><h3>Movement</h3><ul class="checks">
          <li>The lights coming on as the hero comes near, breathing while it is awake.</li>
          <li>The flare at both ends when he travels.</li>
        </ul></div>
      </div>
    </section>

    <section id="workflow">
      <span class="eyebrow">Start</span>
      <h2>How to use this book</h2>
      <div class="pilot">
        <strong>Start with WP1, then WP2 as an edit of it.</strong>
        <p>The station's pad stands in for all three until the others come, so one pair already changes every waystone in the game.</p>
      </div>
      <ol class="steps">
        <li><div><strong>For an asleep card, attach the guide P, the card's reference (G, C or F) and the Cat A.</strong></div></li>
        <li><div><strong>Press Copy and paste the prompt into SOL.</strong> The copy includes the shared rules, unless you untick the box at the top.</div></li>
        <li><div><strong>For the awake card, stay in the same SOL conversation</strong>: attach the asleep picture it made (W) and the guide P, and paste the awake card. It is an edit, so the pad must not move.</div></li>
        <li><div><strong>Check both</strong> against <a href="#checks">the checklist</a>, then save them under the cards' file names and hand them to me as a pair.</div></li>
        <li><div><strong>Tick them done.</strong> Ticks are saved in this browser only.</div></li>
      </ol>
    </section>

    <section id="pack">
      <span class="eyebrow">Start</span>
      <h2>Images to attach</h2>
      <p>In <code>docs/prompt-book/waypad-attach/</code>, <code>ref/</code> and <code>hero-attach/</code>. W is the picture SOL makes for you from the asleep card.</p>
      <div class="refs pack" id="pack-list"></div>
    </section>

__GROUPS__
    <section id="checks">
      <span class="eyebrow">Finish</span>
      <h2>Check every result</h2>
      <div class="cols">
        <div class="kv"><h3>The shape</h3><ul class="checks">
          <li>A low wide pad on the floor line, about half a cell high: never a pillar.</li>
          <li>On guide P: its foot 320 px wide, centred, its top a thin flat oval, the ring set into it.</li>
          <li>Nothing at all above y = 150.</li>
        </ul></div>
        <div class="kv"><h3>The look</h3><ul class="checks">
          <li>Inked and cel-shaded like its reference, not pixel art or soft painting.</li>
          <li>Its colours from the card; no wine red; no text.</li>
          <li>A transparent background, no floor or shadow painted under it.</li>
        </ul></div>
        <div class="kv"><h3>The pair</h3><ul class="checks">
          <li>Laid over each other, the asleep and awake pictures match everywhere but the glass.</li>
          <li>The lit glass is flat ice blue: no glow on the metal, no beam or sparks.</li>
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
        <li><div><strong>I check each pair</strong> against its cards and these checks.</div></li>
        <li><div><strong>I cut it into the game</strong>: the asleep pad as the waystone, the light taken from the difference between the two, the column set on the ring where you painted it.</div></li>
        <li><div><strong>Every waystone takes it on</strong>, in its own district; the game's drawn pad can be switched back at any time.</div></li>
        <li><div><strong>You play it</strong> and we tune the light.</div></li>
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
<title>The Waystone</title>
<meta name="claude:search" content="A prompt book for one prop of a side-view action-platformer: a waystone, a low round teleport pad set in the floor with a ring of glass in its top, hand-inked and cel-shaded, in three versions (a green-steel space station, a red shrine quarter, weathered stone for wild places), each painted asleep and then lit. Each card holds a copy-ready image prompt with its canvas size, a layout guide, the images to attach, and a Done tick. Like a prop art brief.">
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
