# The hero: animation brief

> **The hero is now the Cat** (20 December 2026): a sturdy black cat in an open wine-red robe with a gold ring on his
> chest, drawn hand-inked and cel-shaded, [`hero-attach/A-cat-wine-robe.webp`](hero-attach/A-cat-wine-robe.webp). The
> prompt book describes him. This brief was written for the Ghost Tech, the first design: tested in the game she was
> too slender to read at 82 px and her painted style did not fit the world. Read her character notes below as
> history; the moves, timings and rules still apply to him.

> **Use the prompt book now:** [`hero-motion-book.html`](hero-motion-book.html) has a copy-ready SOL prompt for every
> sheet below, with its frames, ticks, canvas, the images to attach and fixes for when SOL falls short. Rebuild it with
> `python3 tools/book/build_hero_book.py` after changing a card in `tools/book/hero_book_data.py`. This page stays as
> the brief the book was written from.

Reference: [`ref/ghost-tech-unarmed.webp`](ref/ghost-tech-unarmed.webp), the character as she moves (no weapon), and
[`ref/ghost-tech.webp`](ref/ghost-tech.webp), the first design with the cleaver. She is a hooded figure with a glowing
magenta visor, a worn cream cloak, a charcoal body suit with brown leather straps and pouches, and a metal skeletal right
hand. The art is **painted at full detail, not pixel art**: keep the cloth folds, wear, stitching, scuffs and metal of
the design.

These animations replace the hero the game draws in code today. Sizes, and the timings of the moves she already has,
come from the game's own numbers, so she plays as she does now, only with far better motion. A few moves are new, for
feel: `idle-break`, `run-stop`, `turn`, `land-hard` and `hurt-big`; the game will make room for them. The ledge pull-up
(`mantle`) gets longer, 0.25 s instead of 0.15 s, so it can show the haul.

## How it fits together

- **She moves with empty hands.** No weapon is drawn in any movement animation: idle, run, jump, roll, climb, hurt, death.
- **A weapon only appears for the action that uses it.** A sword is there for the length of a swing, a bow for a draw and
  shot, the gun for a shot, the sigil for a cast, the shield while guarding. The game brings it in and out with a short
  ghost-light flicker and dissolve, so the frames need no appear or vanish effect.
- **Weapons are separate images, one per weapon,** placed in her hand by the game frame by frame. That way one set of
  sword animations works for every sword (the cleaver, the dagger, the long blade), and new weapons only need one image.
  The hand that grips is delivered on its own layer so it can sit over the grip.

## Sheet rules (every frame)

- **Side view, facing right.** The game mirrors frames for facing left.
- **Frame size 384 x 384 px**, transparent background, one PNG per frame.
- **Scale: 128 px is one cell. Standing, she is 1.7 cells tall (218 px)** from the soles to the top of the hood. The
  game's collision box is 0.62 cells wide and 1.7 tall (0.86 tall in a roll); keep the body inside it, and let only the
  cloak, hands and legs reach out of it.
- **Fixed anchor: the point between her feet, on the ground, at x 192, y 320** in every frame. Grounded frames have the
  soles on y 320, and the body stays centred over x 192 (the game moves her; she must not drift across the frame). In the
  air, keep the same anchor as if the ground were still there.
- **Drawn at 30 frames a second.** The counts below are for 30 fps at the game's timing; more is welcome, and the game can
  hold any frame longer.
- **Motion in the body:** anticipation before every action, follow-through and overlap after it, the cloak and hood
  trailing and settling on their own, weight in every landing. Smear frames on the body or cloak are fine on fast moves.
- **No effects in the frames:** no ground shadow, dust, sparks, slash trails, motion lines or glow halos. The game adds all
  of those. The visor is the one thing that glows; the game finds it by its colour and adds the light.

## A. Movement (empty hands)

| # | Folder | Frames | Plays over | What happens |
|---|---|---|---|---|
| 1 | `idle` | 60, loops | 2 s | Breathing, weight shifting, cloak stirring, the visor glow pulsing. |
| 2 | `idle-break` | 60 | 2 s | Plays now and then from idle: a look over the shoulder, rolling the skeletal hand's fingers. Starts and ends on idle's first frame. |
| 3 | `run-start` | 6 | 0.2 s | Pushing off from standing into the run. |
| 4 | `run` | 16, loops | one stride (two steps), 0.33 s at full speed | A full run, arms pumping, cloak streaming. The game speeds it up and slows it down with her speed. |
| 4b | `walk` | 16, loops | one stride, 0.55 s | A purposeful walk. She moves at half speed while drawing the bow, holding a cast or guarding, and walks then. |
| 5 | `run-stop` | 9 | 0.3 s | Braking from a run: a skid, the cloak swinging forward past her, settling into idle. |
| 6 | `turn` | 6 | 0.2 s | Reversing while running: plant, pivot, push off the other way. Ends facing left (the game flips it). |
| 7 | `jump-start` | 3 | 0.1 s | The push off the ground. |
| 8 | `jump-rise` | 6, loops | while going up | Knees coming up, cloak dragging down behind. |
| 9 | `jump-apex` | 6 | 0.2 s | Turning over at the top: the cloak lifts, the body opens out. |
| 10 | `fall` | 8, loops | while falling | Legs reaching down, cloak flapping upward. |
| 11 | `air-jump` | 12 | 0.4 s | The second jump in mid-air: a tucked forward flip and kick. |
| 12 | `land` | 6 | 0.2 s | A light landing: knees bend, back up. |
| 13 | `land-hard` | 12 | 0.4 s | After a long fall: a deep crouch, one hand down to the floor, rising. |
| 14 | `roll` | 12 | 0.4 s | A dodge roll along the floor: dives, rolls over the shoulder, comes up running. No taller than **0.86 cells (110 px)** in the middle frames. |
| 15 | `dash` | 6 | 0.2 s | The dodge in the air: a fast forward lunge, body flat, cloak trailing. |
| 16 | `ladder-on` | 6 | 0.2 s | Stepping onto a ladder from the floor, turning to face it. |
| 17 | `ladder` | 16, loops | one climb cycle | Climbing hand over hand, seen from behind: hood and cloak toward us. The game plays it backward for climbing down. |
| 18 | `ladder-top` | 10 | 0.3 s | Climbing over the top of a ladder onto the deck, turning to face right. |
| 19 | `mantle` | 8 | 0.25 s | Catching a ledge's lip with both hands and hauling up onto it. |
| 20 | `hurt` | 8 | 0.25 s | Struck from the front: snapped back, then recovering. |
| 21 | `hurt-big` | 14 | 0.45 s | A heavy blow: knocked off balance, staggering back, catching herself. |
| 22 | `death` | 48 | 1.6 s | Staggers, drops to her knees, falls face down; the visor dims and goes dark in the last frames. Ends on a held frame. |
| 23 | `flask` | 19 | 0.62 s | Takes a small flask from the belt pouch, drinks, puts it back. |

**Split at the waist.** She can use the bow, gun, sigil or shield in any of these: `idle`, `idle-break`, `walk`,
`run-start`, `run`, `run-stop`, `turn`, the jump set (`jump-start` to `land-hard`). So each of their frames also comes as
two more images: `legs` (from the waist down) and `upper` (from the waist up, with the cloak and hood), plus a `guide`
with a **green dot (#00ff00) on the waist**, the middle of the hips. The whole frame is still sent as well; the game uses
it when she isn't shooting. The cut should fall where the belt hides it.

## B. Swords (one set for every sword)

Sword strikes stay full-body, as they are now: each strike carries her forward in a short lunge, on the ground and in
the air, and she can chain the three into a combo.

Each frame comes as **three images**: `body` (everything except the gripping right hand), `hand` (the right hand
alone, closed as if round a grip), and `guide`, a transparent image with two dots: a **red dot (#ff0000) on the grip** and a
**blue dot (#0000ff) one blade-length out along the blade** (about 1.15 cells, 147 px). The game reads the dots to place and
turn the sword. Use a plain straight bar of that length as the stand-in blade while drawing, and leave it out of the export.

The game's timing has three parts per strike: the wind-up, the cut, and the recovery.

| # | Folder | Frames | Plays over | What happens |
|---|---|---|---|---|
| 24 | `sword1` | 10 | 0.33 s (wind-up 0.05, cut 0.08, recovery 0.2) | A quick forward slash, high to low. |
| 25 | `sword2` | 11 | 0.36 s (0.06, 0.08, 0.22) | A backhand slash, low to high, coming out of where `sword1` ended. |
| 26 | `sword3` | 18 | 0.61 s (0.15, 0.1, 0.36) | A heavy overhead chop: raised over the head, driven down in front, biting the floor, pulled free. Reaches about **3 cells** in front of her. |
| 27 | `air-sword1` to `air-sword3` | 10, 11, 18 | as above | The same three strikes in the air: legs tucked, the cuts flatter, no floor bite in the third. |
| 28 | `slam` | 5 + 4 loop + 9 | 0.15 s, held while falling, 0.3 s | In the air: flips over into a plunge with the sword point down (5), held while dropping (4, loops), the impact and rising from the crouch (9). |

## C. The off-hand: bow, gun, sigil and shield

**She keeps moving while she uses all of these**, as she does now: she walks while drawing, casting or guarding, can jump
while doing it, and fires the gun at a run. So these are drawn **from the waist up only**, and the game lays them over the
legs of whatever she is doing (see "Split at the waist" above). Lean the upper body a little forward, as if walking.

Aim goes up to about **50 degrees** above or below straight ahead, toward the nearest foe. For these, each frame comes as
`upper` (waist up, without the left arm) and `arm` (the left arm from the shoulder down, holding nothing, pointing
straight right), plus a `guide` with a **green dot on the waist**, a **red dot on the shoulder joint** and a **blue dot in
the palm**. The game turns the arm about the shoulder to the aim and puts the bow, gun, sigil or shield in the palm.

| # | Folder | Frames | Plays over | What happens |
|---|---|---|---|---|
| 29 | `bow-draw` | 19 | 0.62 s | Raising the arm and drawing to the cheek (the right hand pulls the string; give the right hand's pull point a green dot). Ends at full draw. |
| 30 | `bow-hold` | 8, loops | while held | Holding a full draw, a little tremor. |
| 31 | `bow-loose` | 9 | 0.3 s | The release and the recoil of the arm. |
| 32 | `gun` | 12 | 0.4 s | Raise, fire (a hard kick back through the arm and shoulder), lower. |
| 33 | `cast` | 12 | 0.4 s | A throwing cast: the arm swings forward and the hand opens. |
| 34 | `guard-up`, `guard`, `guard-down` | 5, 8 loop, 5 | 0.15 s, held, 0.15 s | Bracing behind a shield held in front. |
| 35 | `parry` | 9 | 0.3 s | Turning a blow aside with the shield: a sharp shove forward. |

## D. The weapons (one image each)

Every weapon is a single image on a transparent background, at the same 128 px scale, pointing straight right, with its
`guide`: a red dot on the grip (or the palm point for the off-hand pieces) and, for swords, a blue dot at the tip.

| Kind | Weapons |
|---|---|
| Swords | Wakeblade (the cleaver of the design, 1.15 cells), Gutting Rasp (serrated), Mire Fang (a hooked, venomous blade), Slagbrand (glowing hot iron), Longarm (a third longer, 1.5 cells), Backbiter (a short, wicked dagger, 0.8 cells) |
| Bows | Thornbow, Bramblebow (barbed), Mirebow (green-stained), Twinstring (two strings) |
| Guns | Emberlock (two barrels), Slaglock (glowing hot) |
| Sigils | Cinder, Pyre and Blight Sigil: a rune disc that hangs above the open palm |
| Shields | Hatchplate (a rectangular hatch plate, about 1.4 cells tall), Thornplate (with teeth) |

## What to send back

Send it in parts as each is ready, in zips like the earlier kits:

```text
hero/
  idle/idle-001.png ... idle-060.png
  run/run-001.png ... run-016.png, legs-001.png ..., upper-001.png ..., guide-001.png ...
  sword1/body-001.png ... body-010.png, hand-001.png ..., guide-001.png ...
  bow-draw/upper-001.png ..., arm-001.png ..., guide-001.png ...
  ... (one folder per animation)
  weapons/wakeblade.png, wakeblade-guide.png, thornbow.png, thornbow-guide.png, ...
  hero-manifest.json      frame size, anchor, fps, frames per animation
  README.txt
```

The game plays whatever has arrived and keeps the drawn hero for the rest, so it can be tried piece by piece. The most
useful first part is `idle`, `run`, `run-start`, `run-stop`, the jump set (7 to 12) and `roll`; then the swords with the
Wakeblade.
