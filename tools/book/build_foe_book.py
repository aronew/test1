#!/usr/bin/env python3
"""Builds the Foes' Motion Book, the enemies' prompt book for SOL.

    python3 tools/book/build_foe_book.py

The cards are in foe_book_data.py; the page's script (book.js) and styles
(book.css) are shared with the hero's book, beside this file. It checks the
cards (every frame fills a cell, the ticks add up to the game's timing) and
writes docs/prompt-book/foe-motion-book.html. Its images are in
docs/prompt-book/foe-attach/, at the same relative paths the published page
uses.
"""

import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)

import foe_book_data as data  # noqa: E402

OUT = os.path.join(ROOT, "docs", "prompt-book", "foe-motion-book.html")
DATE = "21 December 2026"
TITLE = "The Foes' Motion Book"

PACK = [
    ["K", "foe-attach/K-husk.webp", "The Husk",
     "Your design, and canon for its shapes and details: the mask, the cap and rotor, the talisman, the coat, the tank and hose, the claws. Its colours change to the book's. Every Husk card."],
    ["R", "foe-attach/R-archer.webp", "The Archer",
     "Your design, canon for its shapes: the pointed hood and its tail, the blank face and single eye, the cape, the quiver and the recurve bow. The olive cloak becomes bone. Every Archer card."],
    ["M", "foe-attach/M-moth.webp", "The Moth",
     "Your design, canon for its shapes: the scalloped wings with coin eyespots, the tails, the ruff, the caged lamp mouth. The red wings become lilac. Every Moth card."],
    ["W", "foe-attach/W-warden.webp", "The Warden",
     "Your design with the hammer, canon for its shapes: the bucket helm, the shoulder plates, the gear boss, the tower shield and the war hammer. The red tabard becomes mustard and the rust is kept to a few patches. Every Warden card."],
    ["C", "foe-attach/C-colour-and-size-guide.webp", "The colour and size guide",
     "A rough mock of all four in the new colours beside the Cat, at their sizes in the game. A guide to the colours and the sizes only, not to the drawing. The four model sheets."],
]

NAMES = {
    "K": "K: the creative lead's design of the Husk (canon for its shapes and details; its colours are this prompt's)",
    "R": "R: the creative lead's design of the Archer (canon for its shapes and details; its colours are this prompt's)",
    "M": "M: the creative lead's design of the Moth (canon for its shapes and details; its colours are this prompt's)",
    "W": "W: the creative lead's design of the Warden with the war hammer (canon for its shapes and details; its colours are this prompt's)",
    "C": "C: a rough colour and size guide showing the four enemies in their new colours beside the hero, at their sizes in the game (a guide to colour and size only, not to the drawing)",
}

GROUPS = [
    ("keys", "Prompts · First", "The four model sheets",
     "One sheet each that turns your design into the view the game uses (facing right, turned a little toward the viewer), in its new colours and at its size. Approve each before that enemy's other cards: they attach it."),
    ("husk", "Prompts · The Husk", "The Husk",
     "The common foe, met in every room: it patrols, lurches after the hero and lunges with its claws. Its wind-up is the clearest tell in the game, so it is drawn big and held."),
    ("archer", "Prompts · The Archer", "The Archer",
     "It keeps its distance and shoots. Its draw is slow and the game draws a red aiming line along it; one sheet each for a shot aimed level, up and down."),
    ("moth", "Prompts · The Moth", "The Moth",
     "A small flier that hangs in the air out of reach and spits burning globs from its lamp mouth. It is always on the wing, so it has no walk."),
    ("warden", "Prompts · The Warden", "The Warden",
     "The big one: it blocks blows from the front with its shield until its guard breaks, and its overhead hammer slam is the hardest hit outside the boss. Its back is open."),
]

NAV = [
    ("Start", [("bar", "The direction"), ("cards-table", "The cards"), ("motion", "The motion standard"),
               ("game", "What the game adds"), ("workflow", "How to use this book"), ("pack", "Images to attach")]),
    ("Prompts", [(g[0], g[2]) for g in GROUPS]),
    ("Finish", [("checks", "Check every result"), ("fixes", "If SOL falls short"), ("after", "What happens next")]),
]

FIXES = [
    ["It came out as pixel art or soft painting",
     "This came out in the wrong style. Redraw every frame in a hand-inked, cel-shaded style: bold, even dark outlines, flat colour fills with one hard-edged shadow tone, wear as a few flat patches, no soft gradients, airbrushing or painted grime, no pixel grid, no blocky pixels, no dithering. Keep the poses, the canvas and the frame count."],
    ["It kept the design's old colours",
     "Recolour it with exactly the palette in this prompt's character text, in every frame: the design sets only its shapes and details. No wine red, crimson or teal-green anywhere. Keep the poses, the canvas and the frame count."],
    ["It is the wrong size",
     "Redraw it at the size the character text gives (its height in px at this cell size), the same in every cell, its feet on the ground line the sheet rules give. Keep the poses and the canvas."],
    ["It is not fluid: frames jump",
     "These frames jump. Keep every key pose, and redraw the frames between them so each one sits halfway between its neighbours: apart from the one smear frame, no part of it moves more than about a quarter of its height from one frame to the next. Bunch the frames up where each motion starts and stops, and spread them out in its fast middle. Keep the canvas and the frame count."],
    ["The wind-up does not read",
     "The attack's wind-up must be the biggest, clearest silhouette on the sheet, held across the frames the card gives: pull the striking part further back, coil the body more, and make the held frames read even if filled solid black. Keep the timing, the canvas and the frame count."],
    ["Some drawings are copies",
     "Some frames are copies of others. Every frame must be a new drawing: in a held pose, change something small in each one (a breath, the cloth, a strap, a charm, an antenna). Keep the poses and the canvas."],
    ["The loose parts are stiff",
     "Its loose parts move with its body like rigid shapes. Redraw the cloth, straps, charms and tails so they lag one or two frames behind every move and swing past when it stops. Keep its body's poses and the canvas."],
    ["Its legs hide behind each other",
     "It is drawn in pure profile, so one leg hides behind the other. Turn it toward the viewer as in its attached design, in every frame, so both legs and both feet show. Keep the poses and the canvas."],
    ["It changes between frames",
     "It must be identical in every cell: the same size, proportions, colours and details as its approved model sheet. Only the pose changes. Redraw the frames that drift, keeping the poses."],
    ["It drifts around the cells",
     "Keep the poses, but put it back on the point the sheet rules give in every frame (its soles on the ground line, or for the Moth its body's middle on the given point). The game moves it; the drawing must not."],
    ["The Husk's talisman has real writing",
     "The talisman's glyphs must be made up: simple abstract brush marks, never letters or characters of any real script. Redraw them. Keep everything else."],
    ["Glow or effects are painted in",
     "Remove every glow, spark, trail, speed line and effect from the frames. Paint the eye slits, the lamp, the tank's glass and the tail tips as flat colour. Keep the smear on the smear frame only. The game adds the light."],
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
        return "%d views, reference" % n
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
    <span class="title">The Foes' Motion Book</span>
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
      <span class="eyebrow">Emberwake · art production · the enemies</span>
      <h1>The Foes' Motion</h1>
      <p class="lede">The four enemies you chose from SOL (the Husk, the Archer, the Moth and the Warden with the hammer) become the game's garrison, drawn in the same clean, hand-inked, cel-shaded style as the Cat and recoloured so each stands out from the dark rooms, from the Cat and from each other. Every move is timed to the game's own fight, so the player can read each attack coming, and each is drawn in the pieces a killing blow cuts it into. __N__ copy-ready prompts for GPT-6 SOL.</p>
      <div class="meta"><span>__N__ sheets</span><span>512-px cells</span><span>60 fps ticks</span><span>__DATE__</span></div>
    </header>

    <section id="bar">
      <span class="eyebrow">Start</span>
      <h2>The direction</h2>
      <p>Your choices, December 2026: these designs, a clear colour and size for each, and the Warden bigger and the Moth smaller.</p>
      <div class="table-wrap"><table>
        <thead><tr><th>Enemy</th><th>Size in the game</th><th>Colours</th><th>How it reads</th></tr></thead>
        <tbody>
          <tr><td>The Husk</td><td>1.6 cells, 77 px: a little shorter than the Cat</td><td>Rust-brown coat, ochre cap and sash, a pale yellow talisman, an amber eye slit</td><td>Arms out, stiff and lurching; the claws pulled high behind it before it lunges</td></tr>
          <tr><td>The Archer</td><td>1.95 cells, 94 px: a little taller and much thinner</td><td>Bone hood and cloak with ochre trim, a black face with one amber eye</td><td>Tall and still; the slow draw under the game's red aiming line</td></tr>
          <tr><td>The Moth</td><td>1.3 cells wingtip to wingtip: two thirds of the Cat's height</td><td>Lilac wings with orange edges and brass coins, a purple body, an orange lamp mouth</td><td>Small and quick in the air; it rears back before it spits</td></tr>
          <tr><td>The Warden</td><td>2.8 cells, 134 px: 1.65 times the Cat</td><td>Pale steel with brass, a mustard tabard, an amber visor slit</td><td>Huge and slow behind its shield; the hammer raised high overhead before the slam</td></tr>
        </tbody>
      </table></div>
      <p class="note">Wine red belongs to the Cat alone, and none of them is teal-green like the walls. All four share the amber eye, so the player learns to look for it. The timings come from the game: the Husk winds up for 26 ticks, the Archer draws for 50 (its aim locks at 35), the Moth winds its spit for 30 and the Warden its slam for 38. The new drawings change how they look, not how they fight.</p>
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

    <section id="motion">
      <span class="eyebrow">Start</span>
      <h2>The motion standard</h2>
      <p>Every animation card copies these rules into its prompt.</p>
      <ol class="steps">
        <li><div><strong>Every frame a new drawing.</strong> No two are copies, even in a hold: a breath, the cloth or a charm still moves.</div></li>
        <li><div><strong>Attacks are telegraphed.</strong> The wind-up is the biggest, clearest silhouette on the sheet and is held as long as the game holds it; then a fast release, the hit at full reach, and a slow, open recovery: the player's moment to strike back.</div></li>
        <li><div><strong>In-betweens and easing.</strong> Each frame sits between its neighbours; frames bunch where a motion starts and stops. An attack's fastest frame is one painted smear.</div></li>
        <li><div><strong>Overlap.</strong> The Husk's talisman and bell, the Archer's hood tail and cape, the Moth's antennae and wing tails, the Warden's tabard: they lag behind and overshoot.</div></li>
        <li><div><strong>Each its own weight.</strong> The Husk stiff and jerky, the Archer light and patient, the Moth quick and nervous, the Warden enormous and slow.</div></li>
      </ol>
    </section>

    <section id="game">
      <span class="eyebrow">Start</span>
      <h2>What the game adds</h2>
      <p>Keep these out of the drawings.</p>
      <div class="cols">
        <div class="kv"><h3>The fight</h3><ul class="checks">
          <li>The Archer's arrows, its red aiming line, the Moth's burning globs, the Warden's dust and the BREAK on a broken guard.</li>
          <li>The kill: a killing blow cuts it apart. It vanishes, and the game throws its pieces (HK8, AR9, MO5, WD9) out with the blood, lets them tumble, bounce and lie on the floor, then fades them.</li>
          <li>Hit sparks, the camera's shake and hit-stop.</li>
          <li>Moving them across the room: every sheet stays on its spot in the cell.</li>
        </ul></div>
        <div class="kv"><h3>Light</h3><ul class="checks">
          <li>The glow of the amber eyes, the Moth's lamp and tail tips and the Husk's tank, painted flat for the game to light.</li>
          <li>The faint rim of light the game draws round every fighter, and the room's own light.</li>
          <li>The warm tint of an elite, which the game lays over the same frames.</li>
        </ul></div>
      </div>
    </section>

    <section id="workflow">
      <span class="eyebrow">Start</span>
      <h2>How to use this book</h2>
      <div class="pilot">
        <strong>Start with the four model sheets, HK1, AR1, MO1 and WD1.</strong>
        <p>Each turns your design into the game's view, in its new colours, at its size. Approve them first, since every other card attaches its enemy's. Then the pilots: the Husk's chase and lunge (HK4, HK6), on screen most, and the Warden's slam (WD6), the biggest drawing in the book. The rest in any order; the pieces sheets (HK8, AR9, MO5, WD9) are what the game throws when it kills one, so they matter as much as the moves. HK9, the hop, is only for if the Husk hops instead of runs.</p>
      </div>
      <ol class="steps">
        <li><div><strong>Attach the images each card lists</strong>: K, R, M, W and C are in <code>docs/prompt-book/foe-attach/</code>, with each approved sheet the card names.</div></li>
        <li><div><strong>Press Copy and paste the prompt into SOL.</strong> The copy includes the shared rules and the motion standard, unless you untick the box at the top.</div></li>
        <li><div><strong>Check the result</strong> against <a href="#checks">the checklist</a>, above all by flipping through the frames quickly. If it jumps, freezes, drifts or keeps the old colours, use the fixes in <a href="#fixes">If SOL falls short</a>.</div></li>
        <li><div><strong>Save it under the card's file name and hand it to me.</strong> I cut, ground and time it in the game.</div></li>
        <li><div><strong>Tick it done.</strong> Ticks are saved in this browser only.</div></li>
      </ol>
      <p class="note"><strong>Sheet sizes.</strong> Eight-frame sheets are 2048 × 1024 px (4 × 2 cells), twelve-frame sheets 2048 × 1536 px (4 × 3), sixteen-frame sheets 2048 × 2048 px (4 × 4). If SOL cannot make a size, each card says how to split it; save the parts with <code>_a</code> and <code>_b</code> on the end of the file name, and I join them. In each cell the Husk stands about 188 px tall and the Archer 228, both shown at 0.41 in the game like the Cat; the Moth spans 152 px, also at 0.41; the Warden stands 264 px and is shown at 0.51, to fit its hammer in the cell.</p>
    </section>

    <section id="pack">
      <span class="eyebrow">Start</span>
      <h2>Images to attach</h2>
      <p>Your four designs and the rough colour guide, in <code>docs/prompt-book/foe-attach/</code>. The designs set the shapes; the prompts set the colours and sizes.</p>
      <div class="refs pack" id="pack-list"></div>
    </section>

__GROUPS__
    <section id="checks">
      <span class="eyebrow">Finish</span>
      <h2>Check every result</h2>
      <div class="cols">
        <div class="kv"><h3>Flip through it</h3><ul class="checks">
          <li>Play the frames in order, fast. Nothing jumps, pops or freezes.</li>
          <li>Count the drawings: as many as the card lists, and no two the same.</li>
          <li>Loops run from the last frame back to the first without a hitch.</li>
          <li>The wind-up reads at a glance and is held; the recovery is slow and open.</li>
        </ul></div>
        <div class="kv"><h3>Same character</h3><ul class="checks">
          <li>Inked and cel-shaded, not pixel art, soft painting or grime; identical in every cell to its approved model sheet.</li>
          <li>The new colours, never the design's old red, olive or green, and no wine red anywhere.</li>
          <li>The right size, the same in every cell.</li>
        </ul></div>
        <div class="kv"><h3>In its place</h3><ul class="checks">
          <li>The soles on the card's ground line in every grounded frame, the body on its x; the Moth's middle on its point.</li>
          <li>Both legs and feet visible when it stands.</li>
          <li>Nothing crosses a cell's edge; the Warden's hammer stays inside its cell.</li>
        </ul></div>
        <div class="kv"><h3>No painted light</h3><ul class="checks">
          <li>No glow, sparks, trails or speed lines; the eyes, lamp, tank and tail tips are flat colour.</li>
          <li>No arrows in flight, no globs, no dust, no blood beyond the pieces' cut faces: the game adds them.</li>
          <li>The pieces are at the model sheet's scale and would fit back together into it.</li>
          <li>The talisman's glyphs are made up, not real writing.</li>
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
        <li><div><strong>I check each sheet</strong> against its card and these checks, and join any split sheets.</div></li>
        <li><div><strong>I cut it into the game</strong>: the hero's cutter slices the cells, removes the background, puts the feet on the ground line and scales each enemy to its size. Each pieces sheet is cut into its parts, each given the spot on the body it flies from.</div></li>
        <li><div><strong>I swap each enemy over</strong>: its drawn frames replace the code-drawn figure, each move at its card's timing. The Warden's body grows to its new size and the Moth's shrinks, and I check every room still has headroom for the Warden. The old figures stay behind a switch, so they can come back if you prefer them.</div></li>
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
<title>The Foes' Motion Book</title>
<meta name="claude:search" content="A prompt book for painting the enemies of a side-view action-platformer: a lurching dead worker, a hooded archer, a lantern moth and an armoured shield-and-hammer brute, hand-inked and cel-shaded. Each card holds a copy-ready image prompt for one animation sheet (idle, walk, attack wind-up and strike, hurt, and the pieces it is cut into when it dies), with its frame timings, canvas size and the images to attach, and a Done tick. Like an animation production bible or a shot list for sprite sheets.">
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
