# The hero: Ghost Tech animation brief

Reference: [`ref/ghost-tech.webp`](ref/ghost-tech.webp), the character design. A hooded figure with a glowing magenta
visor, a worn cream cloak, a charcoal body suit with brown leather straps and pouches, a metal skeletal right hand,
and a huge cleaver blade with a magenta glowing edge and a ring pommel.

These animations replace the hero the game draws in code today. Every timing and size below comes from the game's
own numbers, so the hero keeps playing exactly as it does now.

## Sheet rules (all animations)

- **Side view, facing right.** The game mirrors the frames for facing left.
- **One frame size for everything: 384 x 384 px**, transparent background, one PNG per frame.
- **Scale: 128 px is one cell.** Standing, the hero is **1.7 cells tall (218 px)** from soles to the top of the hood.
- **Fixed anchor: the point between the feet, on the ground, at x 192, y 320** in every frame of every animation. Grounded
  frames have the soles on y 320, and the body's middle stays over x 192 (no drifting across the frame; the game moves the
  hero). Airborne frames keep the same anchor, as if the ground were still there.
- **The cleaver is held in the right (skeletal) hand, drawn in.** Keep its length about **1.15 cells (147 px)** from the grip
  to the tip; the game's hit reach is set to that. Its glowing edge should be **pure white to light grey** in the frames
  (not magenta): the game tints it per weapon (the starting blade magenta, the bleeding one red, the poison one green).
  If that is hard, a second PNG per frame with **only the glowing edge** on a transparent background works too.
- **The visor glow and the cleaver's edge are the only things that glow.** No baked light, shadow on the ground, motion
  blur, dust, sparks or slash trails: the game adds all of those itself.
- **No left arm in the aim frames.** The off-hand weapons are drawn as separate pieces that the game turns toward the
  aim (see the end of the list).
- Hand-made pixel art like the reference is fine. The game shows the hero at about 0.38 of the sheet's size, so pixels
  wider than about 3 px at 384 px will soften. Keep the outline dark and unbroken so the hero reads on every background.

## The animations

Frame counts are the least that will read; more frames are welcome. "Loops" means the last frame leads back into the first.

| # | Name (folder) | Frames | Plays over | What happens |
|---|---|---|---|---|
| 1 | `idle` | 6, loops | 1.2 s | Standing, cleaver resting on the right shoulder or held low by its grip; breathing, cloak stirring. |
| 2 | `run` | 8, loops | one stride, 0.33 s at full speed | A full run, cleaver held back and low in the right hand, cloak streaming behind. |
| 3 | `jump` | 3 | rising, top, falling | Knees up on the rise, opening at the top, legs reaching down on the fall. The game picks by speed. |
| 4 | `land` | 2 | 0.2 s | Absorbing a landing, then straightening. |
| 5 | `roll` | 7 | 0.4 s | A forward roll along the floor: tucks, rolls over, comes up running. Body no taller than **0.9 cells** in the middle frames. Cleaver held close. |
| 6 | `dash` | 3 | 0.2 s | The same dodge in the air: a quick forward lunge, body flat, cloak trailing. |
| 7 | `attack1` | 5 | 0.33 s | Quick forward slash, high to low. Frames: ready (1), the cut (2–3), follow-through (4–5). |
| 8 | `attack2` | 5 | 0.36 s | Backhand slash, low to high, coming back from where attack1 ended. |
| 9 | `attack3` | 7 | 0.61 s | Heavy overhead chop: a short raise over the head (1–2), slammed down in front (3–4), the blade bites the floor and is pulled free (5–7). Reaches about **3 cells** in front. |
| 10 | `air-attack` | 4 | 0.33 s | A slash in the air, a little more horizontal, legs tucked. |
| 11 | `slam` | 3 | held while falling, then 0.2 s | Plunging straight down with the cleaver pointed at the floor (1, held), the hit (2), rising from the crouch (3). |
| 12 | `ladder` | 6, loops | one climb cycle | Climbing seen from behind: hood and cloak to the viewer, hands on the rungs, cleaver slung across the back. Keep the body over x 192. |
| 13 | `mantle` | 3 | 0.15 s | Catching a ledge's lip with both hands and pulling up onto it. |
| 14 | `hurt` | 2 | 0.24 s | Knocked back, head snapped back, then recovering. |
| 15 | `death` | 8 | 1.2 s | Staggers, drops to the knees, falls face down; the visor glow fades out in the last frames. |
| 16 | `flask` | 6 | 0.62 s | Drinks from a small flask from the belt pouch (left hand), puts it away. Cleaver stays in the right hand. |
| 17 | `aim-stand` | 4, loops | 1 s | The idle stance with the left arm left out, for aiming the off-hand weapon. |
| 18 | `aim-run` | 8, loops | as `run` | The run with the left arm left out. |
| 19 | `aim-jump` | 3 | as `jump` | The jump frames with the left arm left out. |

### Off-hand pieces (single images, the left arm holding each weapon)

Each is the **left arm from shoulder to hand, holding the weapon**, pointing straight right, on a transparent background,
with the **shoulder joint marked** (give its pixel position in the JSON). The game turns it to the aim. Same 128 px scale.

| Name | What |
|---|---|
| `arm-bow` (and `arm-bow-drawn`) | A short recurve bow held out; the second with the string drawn back to the cheek. |
| `arm-gun` | A two-barrel hand cannon. |
| `arm-sigil` | An open hand with a small rune disc or sigil glowing above the palm (glow in white, tinted by the game). |
| `arm-shield` | A rectangular hatch-plate shield held upright in front, about 1.4 cells tall. |

## What to send back

A zip like the earlier kits:

```text
hero/
  idle/idle-01.png ... idle-06.png
  run/run-01.png ... run-08.png
  ... (one folder per animation)
  offhand/arm-bow.png, arm-bow-drawn.png, arm-gun.png, arm-sigil.png, arm-shield.png
  hero-manifest.json      frame size, anchor, frames per animation, and each arm's shoulder point
  README.txt
```

If only some are ready, send those: the game can play the finished ones and keep the drawn hero for the rest while
the others are being made. The first useful set is `idle`, `run`, `jump`, `attack1` to `attack3` and `roll`.
