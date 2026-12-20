#!/usr/bin/env python3
"""Builds the Ghost Tech's Motion Book, the hero's prompt book for SOL.

    python3 tools/book/build_hero_book.py

The cards are in hero_book_data.py, the page's script in book.js and its
styles in book.css, all beside this file. It checks the cards (every frame
fills a cell, the ticks add up to the game's timing) and writes
docs/prompt-book/hero-motion-book.html. Its images are in
docs/prompt-book/hero-attach/, at the same relative paths the published page
uses.
"""

import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)

import hero_book_data as data  # noqa: E402

OUT = os.path.join(ROOT, "docs", "prompt-book", "hero-motion-book.html")
DATE = "20 December 2026"

PACK = [
    ["A", "hero-attach/A-ghost-tech.webp", "The Ghost Tech, unarmed",
     "Your design, and canon for all of her: hood, visor, cloak, suit, straps, the skeletal hand and the boots, and its pose sets the angle every sheet uses and how she stands. Every card."],
    ["B", "hero-attach/B-ghost-tech-cleaver.webp", "The Ghost Tech with her cleaver",
     "The same design holding the Wakeblade. For H1 and the weapons cards only: the animation cards leave the weapon out."],
]

NAMES = {
    "A": "A: the creative lead's design of the Ghost Tech, unarmed (canon for all of her, and for the view and stance she is drawn in)",
    "B": "B: the same design holding her cleaver, the Wakeblade (for the weapon's look only)",
}

GROUPS = [
    ("keys", "Prompts · First", "The model sheet and the key poses",
     "Two sheets that turn your design into the view the game uses (facing right, turned a little toward the viewer so both legs show) and lock how she moves. Approve H1 first, then H2: every other card attaches them."),
    ("move", "Prompts · Empty-handed", "Movement",
     "Everything she does without a weapon: the idle, the walk, the run, starting, stopping and turning, the jump, the air jump and dash, landings, the roll, the ladder and the ledge, getting hurt, death and the flask."),
    ("swords", "Prompts · The stand-in blade", "Strikes",
     "One set of strikes for every sword. She holds a flat green stand-in bar; the game measures it in each frame and puts whichever sword she has in its place, in front of or behind her as drawn. Each strike starts from the last one's settle, so the string flows."),
    ("offhand", "Prompts · From the belt up", "Bow, gun, sigil and shield",
     "She keeps moving while she aims, as the game plays now: these are drawn from the belt up and laid over her walk, run or jump. The game turns each one to the aim."),
    ("weapons", "Prompts · The arms", "The weapons",
     "Every weapon as a flat image, once. They appear in her hand only while she uses them, and each also serves as its pickup and icon."),
    ("fx", "Prompts · Effects", "Trails and ghost-light",
     "Painted in white for the game to tint and light."),
]

NAV = [
    ("Start", [("bar", "The direction"), ("cards-table", "The cards"), ("motion", "The motion standard"),
               ("game", "What the game adds"), ("workflow", "How to use this book"), ("pack", "Images to attach")]),
    ("Prompts", [(g[0], g[2]) for g in GROUPS]),
    ("Finish", [("checks", "Check every result"), ("fixes", "If SOL falls short"), ("after", "What happens next")]),
]

FIXES = [
    ["It came out as pixel art",
     "This came out as pixel art. Repaint every frame as a detailed, hand-painted HD illustration like the attached design's shapes and colours: smooth painted forms with soft shading and crisp edges, no pixel grid, no blocky pixels, no dithering. Keep the poses, the canvas and the frame count."],
    ["It is not fluid: frames jump",
     "These frames jump. Keep every key pose, and redraw the frames between them so each one sits halfway between its neighbours: apart from the one smear frame, no part of her moves more than about a quarter of her height from one frame to the next. Bunch the frames up where each motion starts and stops, and spread them out in its fast middle. Keep the canvas and the frame count."],
    ["Some drawings are copies",
     "Some frames are copies of others. Every frame must be a new drawing: in a held pose, change something small in each one (the breath, the cloak's hem, the fingers). Keep the poses and the canvas."],
    ["The cloak is stiff",
     "The cloak moves with her body like a rigid shape. Redraw it as heavy, loose cloth: it lags one or two frames behind every move, swings past her when she stops, streams out behind when she runs, lifts when she falls and settles slowly when she lands, its ragged hem always moving. Keep her body's poses and the canvas."],
    ["A weapon appeared where it should not",
     "Remove every weapon completely from these frames: no sword, bow, gun, shield, sheath or holster, nothing on her back or belt. Her hands are empty. Keep everything else."],
    ["The stand-in blade bent, changed or vanished",
     "The stand-in blade must be the same in every frame but the smear frame: a perfectly straight flat bar of pure green #00FF00, 135 px long and 14 px wide, square ends, no outline or shading, its grip end in her near (skeletal) hand with her fingers over it. Redraw the frames where it bends, grows, shrinks, changes colour, becomes a real sword or hides behind her for no reason."],
    ["The swing goes the wrong way",
     "Redraw the strike so the stand-in blade's tip follows the card's clock directions exactly (12 = straight up, 3 = straight ahead to the right, 6 = straight down, 9 = straight behind), on one continuous arc around her shoulder. Keep the poses' timing and the canvas."],
    ["One strike does not flow into the next",
     "Frame 1 of this strike must continue exactly from the attached strike's settle frame: the same feet, the same blade direction, the same cloak. Redraw the first frames so the two sheets join with no pop."],
    ["The off-hand sheet has legs",
     "Draw her from the belt up only: remove the hips, legs and boots, and cut the cloak's long back panel off level with the belt. Keep the belt a clear level band with its middle at x = 256, y = 330 in every cell. Keep the upper body's poses."],
    ["Her legs hide behind each other",
     "She is drawn in pure profile, so one leg hides behind the other. Turn her body toward the viewer as in attached image A, about halfway between profile and facing the viewer, in every frame (the hood and visor still looking ahead to the right), and when she stands put her in image A's stance: the far foot forward, the near foot back, both legs and both boots clearly visible side by side. Keep the poses and the canvas."],
    ["The character changes between frames",
     "She must be identical in every cell: the same size, proportions, colours and details as the approved model sheet H1. Only the pose changes. Redraw the frames that drift, keeping the poses."],
    ["She drifts around the cells",
     "Keep the poses, but put her boot soles back on the same ground line (y = 430) in every grounded frame and keep her body centred on x = 256. The game moves her; the drawing must not."],
    ["She has a face or hair",
     "Inside the hood there is no face, mouth, hair or skin: only a smooth glossy magenta visor (#DC4BB3) on a dark, faceless head. Redraw the hood's inside in every frame. Keep everything else."],
    ["Glow or effects are painted in",
     "Remove every glow, spark, trail, speed line and effect from the frames. Keep the smear on the smear frame only. The game adds the trails and the light."],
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
    <span class="title">The Ghost Tech's Motion Book</span>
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
      <span class="eyebrow">Emberwake · art production · the hero</span>
      <h1>The Ghost Tech's Motion</h1>
      <p class="lede">Your Ghost Tech becomes the hero: painted at full detail, not pixel art, and animated with enough drawings that everything she does (running, jumping, rolling, falling, landing, climbing, striking, getting hurt, dying) feels top tier. She moves empty-handed; a weapon appears only for the move that uses it. __N__ copy-ready prompts for GPT-6 SOL.</p>
      <div class="meta"><span>__N__ sheets</span><span>512-px cells, 0.41 in game</span><span>60 fps ticks</span><span>__DATE__</span></div>
    </header>

    <section id="bar">
      <span class="eyebrow">Start</span>
      <h2>The direction</h2>
      <p>Your notes, December 2026:</p>
      <div class="table-wrap"><table>
        <thead><tr><th>What</th><th>Now</th><th>With this book</th></tr></thead>
        <tbody>
          <tr><td>The hero</td><td>A small figure drawn by the game's code</td><td>Your Ghost Tech design, painted, at the same size on screen (82 px tall)</td></tr>
          <tr><td>The look</td><td>Flat shapes</td><td>A detailed hand-painted illustration, not pixel art: the cloak's folds, the leather, the skeletal hand, the visor's shine</td></tr>
          <tr><td>The motion</td><td>A few poses bent by code</td><td>12 to 16 drawings for every move, timed to the sixtieth of a second, with the cloak lagging and overshooting</td></tr>
          <tr><td>Weapons</td><td>The sword always in her hand</td><td>Empty-handed until she strikes, shoots, casts or guards; the weapon forms out of ghost-light and fades after</td></tr>
          <tr><td>Aiming</td><td>She keeps moving while she uses the bow, gun, sigil and shield</td><td>The same: her upper body is drawn on its own and laid over her legs</td></tr>
        </tbody>
      </table></div>
      <p class="note">The strikes keep the game's timing, so the combat's feel does not change: strike 1 is 20 ticks and lands on tick 3, strike 2 is 22 and lands on tick 4, strike 3 is 37 and lands on tick 9; the roll is 24 ticks, a hurt 15, the flask 37. More drawings in the same ticks make a move more fluid without making it slower.</p>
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
        <li><div><strong>Twelve to sixteen drawings for every move.</strong> Every frame is a new drawing; no two are copies, even in a hold.</div></li>
        <li><div><strong>In-betweens.</strong> Each frame sits between its neighbours. Apart from the one smear frame, nothing jumps more than about a quarter of her height from one frame to the next.</div></li>
        <li><div><strong>Ease in and out.</strong> Frames bunch up where a motion starts and stops and spread out in its fast middle. A strike's fastest frame is one painted smear.</div></li>
        <li><div><strong>The cloak.</strong> Her long cloak and the hood's peak lag one or two frames behind her and overshoot when she stops. At game size they are what makes her read as fluid.</div></li>
        <li><div><strong>Weight.</strong> Squash on landings and impacts, stretch on take-offs and lunges, keeping the volume the same.</div></li>
        <li><div><strong>One arc per strike.</strong> The blade's tip travels on one continuous curve around her shoulder, named in clock directions on every frame, and each strike's settle is the next one's start.</div></li>
      </ol>
    </section>

    <section id="game">
      <span class="eyebrow">Start</span>
      <h2>What the game adds</h2>
      <p>Keep these out of the drawings.</p>
      <div class="cols">
        <div class="kv"><h3>The weapons</h3><ul class="checks">
          <li>The game finds the green stand-in blade in each strike frame, measures its grip and tip, and draws the sword she has along it, in front of her or behind as drawn.</li>
          <li>The off-hand sheets are laid over her legs at the belt and turned to the aim; the other bows, guns and shields are tinted from the first.</li>
          <li>A weapon forms out of magenta ghost-light as it appears and fades back into it after (X2).</li>
        </ul></div>
        <div class="kv"><h3>Light and feel</h3><ul class="checks">
          <li>The trails (X1) play over the smear and contact frames, tinted per sword.</li>
          <li>The visor's glow, the station's lights, hit sparks, the camera's kick and hit-stop are the game's.</li>
          <li>The game plays the walk and run at her real speed, and the rise and fall of the jump by her speed in the air.</li>
        </ul></div>
      </div>
    </section>

    <section id="workflow">
      <span class="eyebrow">Start</span>
      <h2>How to use this book</h2>
      <div class="pilot">
        <strong>Start with H1, then H2, then H3, H6 and H17.</strong>
        <p>H1 turns your design into her game view at the game's size: approve it first, since every other card attaches it. H2 locks how she moves. Then the idle and the run (H3, H6), which are on screen most, and strike 1 (H17) as the pilot for the stand-in blade: if it reads, the other strikes follow from it. Make the weapon sheets W1 to W3 before the off-hand cards, which attach them. The rest in any order.</p>
      </div>
      <ol class="steps">
        <li><div><strong>Attach the images each card lists</strong>: A and B are in <code>docs/prompt-book/hero-attach/</code>, with each approved sheet the card names.</div></li>
        <li><div><strong>Press Copy and paste the prompt into SOL.</strong> The copy includes the shared rules and the motion standard, unless you untick the box at the top.</div></li>
        <li><div><strong>Check the result</strong> against <a href="#checks">the checklist</a>, above all by flipping through the frames quickly. If it jumps, freezes or drifts, use the fixes in <a href="#fixes">If SOL falls short</a>.</div></li>
        <li><div><strong>Save it under the card's file name and hand it to me.</strong> I cut, ground and time it in the game.</div></li>
        <li><div><strong>Tick it done.</strong> Ticks are saved in this browser only.</div></li>
      </ol>
      <p class="note"><strong>Sheet sizes.</strong> Eight-frame sheets are 2048 × 1024 px (4 × 2 cells), twelve-frame sheets 2048 × 1536 px (4 × 3), sixteen-frame sheets 2048 × 2048 px (4 × 4). If SOL cannot make a size, each card says how to split it; save the parts with <code>_a</code> and <code>_b</code> on the end of the file name, and I join them. In every cell she stands about 200 px tall with her boot soles on y = 430, so she is shown at 0.41 in the game.</p>
    </section>

    <section id="pack">
      <span class="eyebrow">Start</span>
      <h2>Images to attach</h2>
      <p>Both are your designs, in <code>docs/prompt-book/hero-attach/</code>. Image A also sets her view and stance; image B shows the cleaver; every animation card tells SOL to leave weapons out.</p>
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
          <li>The cloak lags behind her and settles after she stops.</li>
        </ul></div>
        <div class="kv"><h3>Same character</h3><ul class="checks">
          <li>Painted, not pixel art; the same size, colours and details in every cell as H1.</li>
          <li>No face or hair in the hood: only the magenta visor.</li>
          <li>Both legs and both boots visible when she stands, never one hidden behind the other.</li>
          <li>The boot soles on the same line (y = 430) in every grounded frame, the body in the middle of the cell.</li>
        </ul></div>
        <div class="kv"><h3>The weapons</h3><ul class="checks">
          <li>No weapon anywhere in H1 and H3 to H16.</li>
          <li>In the strikes: the green stand-in bar in every frame, straight, the same length, in her skeletal hand, following the card's clock directions.</li>
          <li>The off-hand sheets stop at the belt, with the belt level at y = 330.</li>
        </ul></div>
        <div class="kv"><h3>No painted light</h3><ul class="checks">
          <li>No glow, sparks, trails or speed lines in her frames.</li>
          <li>The trails and ghost-light (X1, X2) are white on transparency, with nothing else in the cells.</li>
          <li>The weapons' glowing parts are pure white.</li>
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
        <li><div><strong>I cut it into the game</strong>: a tool slices the cells, removes the background, puts her feet on the ground line and scales her to 82 px, and finds the stand-in blade's grip and tip in every strike frame.</div></li>
        <li><div><strong>I swap the hero over</strong>: her drawn frames replace the code-drawn figure, each move at its card's timing, the sword drawn along the stand-in's line, the off-hand sheets laid over her legs, the ghost-light where a weapon appears. The old figure stays behind a switch, so it can come back if you prefer it.</div></li>
        <li><div><strong>You play it</strong> and we tune the feel.</div></li>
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
            .replace("__FIXES__", js_value(FIXES)))
    head = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>The Ghost Tech's Motion Book</title>
<meta name="claude:search" content="A prompt book for painting the hero of a side-view action-platformer: a hooded, cloaked figure with a magenta visor. Each card holds a copy-ready image prompt for one animation sheet (idle, run, jump, roll, strikes, aiming, death), with its frame timings, canvas size and the images to attach, and a Done tick. Like an animation production bible or a shot list for sprite sheets.">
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
