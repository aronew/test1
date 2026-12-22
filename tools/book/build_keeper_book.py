#!/usr/bin/env python3
"""Builds the Keepers' Motion Book, the rest stop keepers' second prompt book for SOL.

    python3 tools/book/build_keeper_book.py

The cards are in keeper_book_data.py; the page's script (book.js) and styles
(book.css) are shared with the other books, beside this file. It checks the
cards (every frame fills a cell, the ticks add up) and writes
docs/prompt-book/keeper-motion-book.html. Its images are in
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

import keeper_book_data as data  # noqa: E402

OUT = os.path.join(ROOT, "docs", "prompt-book", "keeper-motion-book.html")
DATE = "22 December 2026"
TITLE = "The Keepers' Motion Book"

PACK = [
    ["T", "npc-attach/T-temperer-pick.webp", "The Temperer",
     "Your pick from TP0: canon for his shapes, colours and details. Every Temperer card, and the workshop props."],
    ["O", "npc-attach/O-oldhand-pick.webp", "The Old Hand",
     "Your own design: canon for his shapes, colours and details. Every Old Hand card."],
    ["K", "npc-attach/K-stoker-pick.webp", "The Stoker",
     "Your pick from SK0: canon for his shapes, colours and details. Every Stoker card."],
    ["A", "hero-attach/A-cat-wine-robe.webp", "The Cat",
     "The hero: the style to match, line for line. The model sheets."],
    ["G", "npc-attach/G-keepers-size-guide.webp", "The size guide",
     "The three beside the Cat at their sizes in the game. For size only. The model sheets and the props."],
    ["H", "npc-attach/H-mark-holder.webp", "The Mark's holder",
     "Your machine from the same station: the metal, the rivets and the wear. The props."],
]

NAMES = {
    "T": "T: the creative lead's approved design of the Temperer (canon for his shapes, colours and details)",
    "O": "O: the creative lead's approved design of the Old Hand (canon for his shapes, colours and details)",
    "K": "K: the creative lead's approved design of the Stoker (canon for his shapes, colours and details)",
    "A": "A: the hero, a black cat in a wine-red robe (the style to match exactly)",
    "G": "G: a size guide showing the hero and the three keepers at their sizes in the game (for size only, not for the drawing)",
    "H": "H: a machine from the same station (for the metal, the rivets and the wear)",
}

GROUPS = [
    ("keys", "Prompts · First", "The model sheets and the props",
     "One model sheet each that turns your design into the game's sheet, at the scale every move is drawn at; approve each before that keeper's other cards, which attach it. And the workshop's props, with the anvil the Temperer works at."),
    ("temperer", "Prompts · The Temperer", "The Temperer",
     "The smith at the anvil, who works on the hero's arms. His anvil is a prop of its own, so his frames leave it out and every blow lands where its face will be."),
    ("oldhand", "Prompts · The Old Hand", "The Old Hand",
     "The teacher with the beak mask and the cane, who passes on knacks. The light in his palm is the game's."),
    ("stoker", "Prompts · The Stoker", "The Stoker",
     "The wanderer with the stove on his back, who takes the kindling the hero brings. The fire's flare is the game's."),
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
    ["He changed from his design",
     "He must match his attached design exactly in every cell: the same shapes, proportions, colours and details, only the pose changes. Redraw the frames that drift from it. Keep the poses and the canvas."],
    ["It is the wrong size",
     "Redraw him at the size the character text gives (his height in px at this cell size), the same in every cell, his feet on the ground line the sheet rules give. Keep the poses and the canvas."],
    ["It is not fluid: frames jump",
     "These frames jump. Keep every key pose, and redraw the frames between them so each one sits halfway between its neighbours: no part of him moves more than about a quarter of his height from one frame to the next, except the hammer's one smear. Bunch the frames up where each motion starts and stops. Keep the canvas and the frame count."],
    ["The gesture does not read",
     "He is shown only about 110 px tall, so the key pose must be big: open the arm wider, turn the head further, and make the held frame read even if filled solid black. Keep the timing, the canvas and the frame count."],
    ["Some drawings are copies",
     "Some frames are copies of others. Every frame must be a new drawing: in a held pose, change something small in each one (a breath, the cloth, the hood, the scarf). Keep the poses and the canvas."],
    ["The cloth is stiff",
     "His loose parts move with his body like rigid shapes. Redraw the hood, capes, coat, apron, scarf and kindling so they lag one or two frames behind every move and swing past when it stops. Keep his body's poses and the canvas."],
    ["It drifts around the cells",
     "Keep the poses, but put him back on the point the sheet rules give in every frame: his soles on the ground line, his body on its x. The game does not move him; the drawing must not."],
    ["The Temperer's anvil is drawn in",
     "Remove the anvil from every frame: it is a prop of its own. Keep everything else, with the hammer's blows landing exactly where its face was, level at y = 327 at about x = 365."],
    ["The loop or the one-shot does not join",
     "A loop's last frame must lead straight back into its first, and a one-shot must start and end on the pose of his idle's first frame. Redraw the first and last frames so they join. Keep the rest."],
    ["Glow or effects are painted in",
     "Remove every glow, spark, trail, speed line and effect from the frames, and anything painted in the Old Hand's palm or the Stoker's hand. Paint the lenses, eyes and fire as flat colour. Keep the hammer's smear on its frame only. The game adds the light."],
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
    <span class="title">The Keepers' Motion Book</span>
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
      <h1>The Keepers' Motion</h1>
      <p class="lede">The three keepers you picked, the Temperer, the Old Hand and the Stoker, come alive: a model sheet each, then the five moves the game plays for every one of them (an idle, the work he does when no one is near, a greeting, talking while his menu is open, and the moment the hero takes what he offers), and the workshop's props with the Temperer's anvil. __N__ copy-ready prompts for GPT-6 SOL.</p>
      <div class="meta"><span>__N__ sheets</span><span>512-px cells</span><span>60 fps ticks</span><span>__DATE__</span></div>
    </header>

    <section id="bar">
      <span class="eyebrow">Start</span>
      <h2>The direction</h2>
      <p>Your picks, 22 December 2026, in the order the game plays their moves.</p>
      <div class="table-wrap"><table>
        <thead><tr><th>Keeper</th><th>Idle</th><th>Work, while no one is near</th><th>Greeting</th><th>Talking</th><th>When the hero takes his offer</th></tr></thead>
        <tbody>
          <tr><td>The Temperer, 104 px</td><td>Breathing, the hammer across him</td><td>Hammering the bar on his anvil</td><td>Looks up, rests the hammer, raises a hand</td><td>Leaning on the hammer, talking with his hand</td><td>One great two-handed blow, then looks the work over</td></tr>
          <tr><td>The Old Hand, 120 px</td><td>Leaning on the cane, the open hand out</td><td>Studying something in his palm</td><td>Turns his beak, bows, holds out his hand</td><td>The beak bobbing, the hand turning</td><td>Raises his palm high, sweeps it to the hero</td></tr>
          <tr><td>The Stoker, 110 px</td><td>Leaning on the poker under the stove</td><td>Feeding a stick of kindling into the stove</td><td>Tips his hat with a finger</td><td>Nodding, the poker tapping</td><td>Takes the kindling and feeds it to the stove</td></tr>
        </tbody>
      </table></div>
      <p class="note"><strong>Delivered, 22 December:</strong> the three model sheets (TP1, OH1, SK1) and the props (WS1). The props are in the game: the new anvil stands in front of the Temperer with the hot bar on its face, with the quench tub, tool rack and coal bin round him where the floor allows (the wheel and the crate are kept for later). The model sheets drew each keeper about 395 to 400 px tall and centred, not at the sizes first asked, so the cards now give those sizes, and the anvil's face at that scale. Two Stoker views missed their pose (cell 5, reaching back for kindling, and cell 6, the palm up to take), so the cards that used them now describe those poses in full.</p>
      <p class="note">The keepers do not fight, so every move is slow and calm; each one's key pose is big, because they show only about 110 px tall. The work loops play while the hero is away and the greeting when he comes close, so the rest stop looks busy and then turns to him. The Temperer's anvil is drawn once on its own, so his frames leave it out and every blow lands where its face will be.</p>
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
        <li><div><strong>Every frame a new drawing.</strong> No two are copies, even in a hold: a breath, a hood or a scarf still moves.</div></li>
        <li><div><strong>Gestures read.</strong> The key pose of each move is its biggest, clearest silhouette, held for its ticks.</div></li>
        <li><div><strong>In-betweens and easing.</strong> Each frame sits between its neighbours; frames bunch where a motion starts and stops. Only the hammer's blow gets a smear.</div></li>
        <li><div><strong>Overlap.</strong> The Temperer's hood and apron, the Old Hand's capes and coat tails, the Stoker's hat, scarf and kindling lag behind and overshoot.</div></li>
        <li><div><strong>Each his own weight.</strong> The Temperer heavy and sure, the Old Hand slow and precise, the Stoker steady under his stove.</div></li>
        <li><div><strong>Everything joins.</strong> Loops run round without a hitch; each one-shot starts and ends on his idle's first pose.</div></li>
      </ol>
    </section>

    <section id="game">
      <span class="eyebrow">Start</span>
      <h2>What the game adds</h2>
      <p>Keep these out of the drawings.</p>
      <div class="cols">
        <div class="kv"><h3>The work</h3><ul class="checks">
          <li>The anvil, the bar on it and the bar's heat, from the props sheet.</li>
          <li>The sparks and the ring of every hammer blow (TP3 frame 9, TP6 frame 7).</li>
          <li>The light in the Old Hand's palm, and the knack it sends to the hero (OH6 frame 6).</li>
          <li>The stove's flare when it is fed (SK3 frame 9, SK6 frame 7) and the kindling's light in the Stoker's hand.</li>
        </ul></div>
        <div class="kv"><h3>Light and play</h3><ul class="checks">
          <li>The glow of the lenses, the eyes and the fire, painted flat for the game to light.</li>
          <li>Facing: the game mirrors a keeper to face the room (the Temperer always toward his anvil).</li>
          <li>When each move plays: work while the hero is away, the greeting as he comes near, talking while the menu is open.</li>
        </ul></div>
      </div>
    </section>

    <section id="workflow">
      <span class="eyebrow">Start</span>
      <h2>How to use this book</h2>
      <div class="pilot">
        <strong>Start with the three model sheets and the props, TP1, OH1, SK1 and WS1.</strong>
        <p>Each model sheet fixes its keeper at the scale every move is drawn at, so approve them first: every other card attaches its keeper's. Then the pilots, the three idles (TP2, OH2, SK2), which play most, and the Temperer's work at the anvil (TP3), which shows whether his blows land on the anvil's face. The rest in any order.</p>
      </div>
      <ol class="steps">
        <li><div><strong>Attach the images each card lists</strong>: T, O, K, G and H are in <code>docs/prompt-book/npc-attach/</code>, A in <code>hero-attach/</code>, with each approved sheet the card names.</div></li>
        <li><div><strong>Press Copy and paste the prompt into SOL.</strong> The copy includes the shared rules and the motion standard, unless you untick the box at the top.</div></li>
        <li><div><strong>Check the result</strong> against <a href="#checks">the checklist</a>, above all by flipping through the frames quickly. If it jumps, freezes, drifts or changes from his design, use the fixes in <a href="#fixes">If SOL falls short</a>.</div></li>
        <li><div><strong>Save it under the card's file name and hand it to me.</strong> I cut, ground and time it in the game.</div></li>
        <li><div><strong>Tick it done.</strong> Ticks are saved in this browser only.</div></li>
      </ol>
      <p class="note"><strong>Sheet sizes.</strong> Eight-frame sheets are 2048 × 1024 px (4 × 2 cells), twelve-frame sheets 2048 × 1536 px (4 × 3). If SOL cannot make a size, each card says how to split it; save the parts with <code>_a</code> and <code>_b</code> on the end of the file name, and I join them. In each cell the Temperer stands about 395 px tall (shown at 0.26), the Old Hand 400 (0.30) and the Stoker 400 to the chimney (0.28), as their model sheets have them.</p>
    </section>

    <section id="pack">
      <span class="eyebrow">Start</span>
      <h2>Images to attach</h2>
      <p>Your three designs, the Cat, the size guide and your Mark holder, in <code>docs/prompt-book/npc-attach/</code> and <code>hero-attach/</code>.</p>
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
          <li>Loops run round without a hitch; one-shots start and end on the idle's first pose.</li>
          <li>The key pose reads at a glance and is held.</li>
        </ul></div>
        <div class="kv"><h3>Same keeper</h3><ul class="checks">
          <li>Inked and cel-shaded, not pixel art, soft painting or grime; identical in every cell to his approved model sheet.</li>
          <li>His design's colours; no wine red, crimson or teal-green.</li>
          <li>The right size, the same in every cell.</li>
        </ul></div>
        <div class="kv"><h3>In his place</h3><ul class="checks">
          <li>The soles on the card's ground line in every frame, the body on its x.</li>
          <li>The Temperer's blows land on y = 327 at about x = 365, and no anvil is drawn.</li>
          <li>Nothing crosses a cell's edge.</li>
        </ul></div>
        <div class="kv"><h3>No painted light</h3><ul class="checks">
          <li>No glow, sparks, trails or speed lines; lenses, eyes and fire are flat colour.</li>
          <li>Nothing in the Old Hand's palm or the Stoker's taking hand.</li>
          <li>The props stand on their ground line, at the Temperer's scale, with no hanging chains or wires.</li>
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
        <li><div><strong>I cut it into the game</strong>: the cells sliced, the background removed, the feet put on the ground line and each keeper scaled to his size; the props cut one by one.</div></li>
        <li><div><strong>I give the keepers their moves</strong>: work while the hero is away, the greeting as he comes near, talking while the menu is open, the one-shot when he takes the offer, each at its card's timing, with the sparks, the light and the flare on their frames. The anvil from the props sheet replaces the code-drawn one. The stills you have now stay behind a switch.</div></li>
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
<title>The Keepers' Motion Book</title>
<meta name="claude:search" content="A prompt book for animating the friendly keepers of a side-view action-platformer: a round old smith in a patched leather hood, a tall beak-masked teacher with a cane, and a wandering stoker with a stove on his back, hand-inked and cel-shaded. Each card holds a copy-ready image prompt for one animation sheet (model sheet, idle, work loop, greeting, talking, and the moment the hero takes what each offers) or the workshop props, with its frame timings, canvas size and the images to attach, and a Done tick. Like an animation production bible or a shot list for sprite sheets.">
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
