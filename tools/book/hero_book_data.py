"""The cards of the hero's Motion Book (the Cat), as data.

build_hero_book.py turns them into docs/prompt-book/hero-motion-book.html.
Rebuild after changing a card:

    python3 tools/book/build_hero_book.py

The creative lead's direction (20 December 2026): the hero is their cat
design, a stocky black cat in an open wine-red robe
(docs/prompt-book/hero-attach/A-cat-wine-robe.webp), drawn in a hand-inked,
cel-shaded style, not pixel art, and animated to a top-tier standard in
everything he does. He moves empty-handed; a weapon appears only for the
action that uses it. He keeps moving while he uses the bow, gun, sigil and
shield, as the game plays now. He replaced the Ghost Tech design the same
day: tested in the game, she was too slender to read at 82 px and her
painted style did not fit the world.

Timing is in ticks, sixtieths of a second, taken from the game
(src/game/player.ts): strike 1 is 20 ticks and lands on tick 3, strike 2 is
22 and lands on tick 4, strike 3 is 37 and lands on tick 9; the roll is 24,
the air dash 12, a hurt 15, the flask 37. More drawings in the same ticks
make a move more fluid without making it slower.
"""

EIGHT = "2048×1024 px, 4 columns × 2 rows of 512-px cells"
TWELVE = ("2048×1536 px, 4 columns × 3 rows of 512-px cells. If SOL cannot make that size, "
          "make frames 1–8 on a 2048×1024 sheet and 9–12 on a second, saved with _a and _b")
SIXTEEN = ("2048×2048 px, 4 columns × 4 rows of 512-px cells. If SOL cannot make that size, "
           "make frames 1–8 and 9–16 on two 2048×1024 sheets, saved with _a and _b")
ROWS = {EIGHT: 2, TWELVE: 3, SIXTEEN: 4}

GAME = "Scaled to 0.41 in the game: he stands 82 px tall"
REF = "Reference only"
LINE = "4 px at this canvas size"

_BODY = [
    "- A sturdy, compact black cat who walks upright, a calm, stern fighter: broad and solid and low to the ground, steady when still, quick and springy when he moves, with real weight when he lands or strikes.",
    "- Size and build: about 200 px tall from the soles to the ear tips when standing upright, at this cell size, the same in every cell. His big, rounded head is about 57 px from the ear tips to the chin, a little over a quarter of his height. His shoulders and robe are as wide as his head, his arms and legs thick. Never slender, never long-legged.",
    "- Head and face: charcoal-black fur (#2F3137, shadow #1F2025) with tufted cheeks and a tuft on the crown, two tall pointed ears, no whiskers. Large, half-lidded eyes of pale gold (#EED3A4) with black pupils and a calm, stern look; a small black nose and a short, frowning mouth.",
    "- Robe: an open, knee-length robe of deep wine red (#852A37, shadow #5E1D28) with wide sleeves ending at the forearm, a dark wine band (#2B161B) along its open front edges, the sleeve cuffs and the hem, and a dark geometric emblem on the near sleeve's shoulder. With the tail it is the part of him that moves most: the hem and the wide sleeves trail, swing, lift and settle after every move.",
    "- Under it: a plain near-black fitted top (#252728) with a bold gold ring (#FAD75C, an open circle) on the chest, and baggy near-black trousers (#15161A) gathered at the shins.",
    "- Hands: black furry paws with short, thick fingers, the same fur as his head.",
    "- Feet: white socks (#E7E1CF) up to the shins and flat black sandals with a black thong.",
    "- Tail: a long black tail, thick at the base and curling up at the tip, behind him. It always shows past his legs, and it lags and swings with every move.",
    "- His stance when standing (the idle, and every pose that settles into it), exactly as in attached image A: sturdy and grounded, the feet set wide apart (about as wide as his head), the knees a little bent and turned out, the far foot forward (to the right) and the near foot back, both sandals flat on the ground, the weight low and centred. Both arms hang loose at his sides with the paws open, half hidden by the wide sleeves. The head is turned to the right like the body, the eyes looking ahead. Both legs and both feet are always clearly visible side by side, never one hidden behind the other.",
]

_NEVER = "- Never: whiskers, a slimmer build, a different robe colour, a weapon on his back or at his waist, a sheath, soft painted shading or gradients, pixel art, a pixel grid or dithering."

WHO = {
    "hero": {
        "place": "The point between his feet when standing is at x = 256, y = 430 in every cell, and his soles rest on that line; his body stays centred on x = 256",
        "text": [
            "THE CHARACTER: THE CAT (match attached image A for his whole design: shapes, proportions, colours and details; its pose is also the view he is drawn in and how he stands. When the approved model sheet H1 is attached, match it exactly)",
        ] + _BODY + [
            "- NO WEAPON: in this sheet he carries nothing. Both paws are empty. No sword, no bow, no gun, nothing on his back or at his waist.",
            _NEVER,
        ],
    },
    "striker": {
        "place": "The point between his feet when standing is at x = 256, y = 430 in every cell, and his soles rest on that line; his body stays centred on x = 256. Lunges show as the feet spreading and the body leaning, never as the body travelling across the cell",
        "text": [
            "THE CHARACTER: THE CAT (match attached image A for his whole design, his view and his stance; when the approved model sheet H1 is attached, match it exactly)",
        ] + _BODY + [
            "- THE STAND-IN BLADE: in every frame of this sheet he holds a stand-in, not a real sword: a perfectly straight flat bar of pure green #00FF00, 135 px long and 14 px wide, with square ends, no outline, no shading and no texture, like a placeholder in a storyboard. Its grip end is in his near paw, with his fingers drawn wrapped over it; the other end is the tip. It never bends, never changes length and never vanishes, except in the one smear frame, where it becomes one flat smear shape of the same pure green. Where his body or sleeve passes in front of it, draw them over it; where it passes in front of him, draw it over him. The game replaces it with whichever sword he has, so draw no real sword and never use that green anywhere else.",
            "- Clock directions for the stand-in blade (from the hand to the tip): 12 = straight up, 3 = straight ahead to the right, 6 = straight down, 9 = straight behind.",
            _NEVER,
        ],
    },
    "shooter": {
        "place": "Draw him from the waist up only, with nothing below the waist: the game puts this over the legs of whatever he is doing (standing, walking, running or jumping). His waist is a clear, level line whose middle is at x = 256, y = 330 in every cell, and it stays there",
        "text": [
            "THE CHARACTER: THE CAT, FROM THE WAIST UP (match attached image A for his whole design and his view; when the approved model sheet H1 is attached, match it exactly)",
        ] + _BODY + [
            "- Only his upper body: head, robe from the shoulders (its lower part cut off level with the waist, the sleeves whole), torso, arms and waist. No hips, legs, tail or feet: they come from the sheet underneath.",
            "- HIS SIZE: exactly as big as he is in image A and the model sheet H1, as if the rest of him stood in the cell below the cut: his head about 57 px tall, the gold ring on his chest 14 px across, the tips of his ears near y = 230. Do not shrink him to fit the cell: half of him is missing, not all of him smaller.",
            "- The cut at his waist is a plain, straight edge of the drawing with NO outline along it: the legs underneath carry on from it.",
            "- The off-hand weapon the card names is held in his FAR paw, the arm extended forward past his body so it reads against the background. His near paw helps where the card says (it draws the bow's string). Draw that weapon as the card describes, and nothing else in his paws.",
            _NEVER,
        ],
    },
    "armed": {
        "place": "The point between his feet when standing is at x = 256, y = 430 in every cell, and his soles rest on that line; his body stays centred on x = 256. Running and walking show as the legs and body moving in place, never as the body travelling across the cell. In the air keep the same place as if the ground were still there",
        "text": [
            "THE CHARACTER: THE CAT, THE WHOLE OF HIM, ARMED (match attached image A for his whole design, his view and his stance; when the approved model sheet H1 is attached, match it exactly)",
        ] + _BODY + [
            "- THE WHOLE OF HIM in every frame: head, robe, arms, legs, feet and tail, one drawing, never cut at the waist. Where the card attaches a movement sheet of his (the walk H5, the run H6 or the jump H8), his legs, feet, hips, robe hem and tail in each frame match that sheet's frame of the same number exactly, as if it were traced: only his arms, shoulders, head and the weapon change.",
            "- THE WEAPON the card names is held in his FAR paw, the arm extended forward past his body so it reads against the background. Draw it exactly as the attached weapon sheet draws it, at the same size in every frame (the card gives its length). Nothing else in his paws.",
            "- THE AIM DOT: in every frame, one small pure magenta #FF00FF dot, 8 px across, floating in empty space 6 px in front of the weapon's business end (the gun's muzzle, the arrow's tip, the middle of the shield's face), touching nothing. The game measures where it is and removes it; use that magenta nowhere else.",
            "- No muzzle flash, smoke, light trail or impact: the game adds them.",
            _NEVER,
        ],
    },
    "gunner": None,
    "weapon": {
        "place": "",
        "text": [
            "THE WEAPONS: the Cat's arms, in the same hand-inked, cel-shaded style as his design (image A): bold, even dark outlines and flat colour with one hard-edged shadow tone. Salvaged station hardware: worn grey steel and dark metal, scuffed and chipped, dark wrapped grips, brass rivets, small tech details.",
            "- Paint every part that glows (edges, lights, small screens, runes) in pure white #FFFFFF with no halo: the game lights and tints them per weapon.",
            "- One weapon per cell, lying flat and pointing straight to the right, its grip toward the left, centred in the cell, at the same scale as him (one cell of the game is 118 px at this size). Nothing else in the cell.",
        ],
    },
    "fx": {"place": "", "text": []},
}

WHO["gunner"] = {
    "place": "The point between his feet when standing is at x = 190, y = 430 in every cell (left of centre, so the long gun fits in front of him), and his soles rest on that line; his body stays centred on x = 190. Running shows as the legs and body moving in place, never as the body travelling across the cell. In the air keep the same place as if the ground were still there",
    "text": WHO["armed"]["text"],
}


def card(id, group, who, file, title, about, canvas, attach, text, ticks=None, game=GAME, model=False, pilot=False):
    return {"id": id, "group": group, "who": who, "file": file, "title": title, "about": about,
            "canvas": canvas, "game": game, "attach": attach, "outline": LINE, "text": text,
            "ticks": ticks, "model": model, "pilot": pilot}


def frames(task, rows):
    """A task line, a blank, then numbered frames: rows are (ticks, words)."""
    out = [task, ""]
    for i, (t, words) in enumerate(rows, 1):
        out.append("%d. (%d) %s" % (i, t, words))
    return out


def views(task, rows):
    out = [task, ""]
    for i, words in enumerate(rows, 1):
        out.append("%d. %s" % (i, words))
    return out


H1 = "Your approved H1"
H2 = "Your approved H2"
CARDS = []

# ---- First: the model sheet and the key poses ---------------------------------------
CARDS += [
    card("H1", "keys", "hero", "cat_model", "Model sheet: the Cat in his game view",
         "Turns your design into the view every animation uses (facing right, turned a little toward the viewer so both legs show), at the game's scale. Approve it first: every other card attaches it.",
         EIGHT, ["A"], views(
             "TASK: a model sheet of the Cat, one view per cell, all at the same scale with the feet on the same ground line. Three-quarter side view facing right unless a cell says otherwise. No weapon in any cell.",
             [
                 "Standing at ease in his stance, exactly the pose and view of image A: three-quarter side view facing right, the feet set wide, the far foot forward and the near foot back, both legs and both feet clearly visible side by side, the arms hanging loose in the wide sleeves, the tail curling behind.",
                 "Standing, seen from directly behind: the back of the head and the ears, the back of the robe with its dark hem band, the tail hanging down and curling at the tip. (The ladder is climbed in this view.)",
                 "Standing, seen from directly in front: the face and eyes, the open robe, the gold ring on his chest, both paws, the socks and sandals.",
                 "Mid-stride in a walk, so the socks and sandals, the gathered trousers, the robe's swing and the tail read.",
                 "Crouched low with one paw on the floor, as after a hard landing, the tail out for balance.",
                 "Both arms raised overhead, the wide sleeves falling back to the elbows, the robe lifting.",
                 "The near hand reaching forward, palm open, fingers spread, so its shape reads clearly.",
                 "Falling, legs reaching down, the robe and tail blown up and back, the ears pressed flat.",
             ]), game=REF, model=True, pilot=True),
    card("H2", "keys", "striker", "cat_keys", "Key poses: the moves that matter most",
         "Locks how he moves before the full sheets: the idle, the run, a jump, the roll, two strike poses with the stand-in blade and a bow draw. Approve it after H1; the animation cards attach both.",
         EIGHT, [H1, "A"], views(
             "TASK: a key-pose sheet of the Cat in three-quarter side view facing right, one pose per cell, all at the same scale, the feet on the same ground line where he is grounded. Cells 1 to 5 and 8: no weapon, both hands empty (ignore the stand-in blade rule for them). Cells 6 and 7: the stand-in blade in his near hand.",
             [
                 "The idle: standing in his stance, the pose of image A: the far foot forward and the near foot back so both legs and both feet show, the weight centred, both arms hanging loose with the hands open, the head turned right, the robe hanging, the tail curling behind.",
                 "The run, passing position: leaning forward about 25 degrees, the near leg driving forward under him, both arms pumping with the hands loose, the robe and tail streaming flat behind him.",
                 "The run, contact position: the front foot reaching far ahead, heel to the ground, the back leg extended, the arms opposite to the legs, the robe rippling.",
                 "The top of a jump: the knees tucked up, the body opening out, the arms spread for balance, the robe lifting and floating above his back.",
                 "The roll, tucked: curled into a tight ball on his shoulder, the head tucked to his chest, the robe and tail wrapped around him (no taller than 100 px).",
                 "Strike 1's wind-up: the stand-in blade cocked high over his back shoulder at half past 10, the elbow high, the weight on the back foot, the torso turned slightly away.",
                 "Strike 3's wind-up: both hands on the stand-in blade, raised straight overhead and tipped back to 11 o'clock, the body tall and arched back, the front knee lifting.",
                 "Drawing a bow, from the waist up: the far arm extended forward holding a short recurve bow upright, the near hand drawing the string back to his cheek, the shoulders square. Draw the bow simply, in dark steel.",
             ]), game=REF, model=True),
]

# ---- Movement, empty-handed -----------------------------------------------------------
CARDS += [
    card("H3", "move", "hero", "cat_idle", "Idle (loop): breathing, alive",
         "Standing at rest, never frozen: breathing slowly, the weight easing between the feet, the robe stirring, the tail's tip curling and an ear flicking once. 16 drawings, 128 ticks.",
         SIXTEEN, [H1, H2, "A"], frames(
             "TASK: the Cat's idle, a seamless loop, three-quarter side view facing right. He stands easy, both hands empty. Calm and alive: something moves in every frame.",
             [
                 (8, "At rest in his stance (the idle key pose of H2, the pose of image A: the far foot forward, the near foot back, both legs showing), breathing in: the chest and the robe's collar rising a little."),
                 (8, "Still breathing in: the shoulders lifting, the robe's back swelling slightly."),
                 (8, "Top of the breath: the head tilting up a degree or two."),
                 (8, "Breathing out: the shoulders settling, the robe hem swaying back, the tail swaying."),
                 (8, "The weight easing onto the back foot, the hips shifting a few pixels."),
                 (8, "The near hand's fingers curling slowly."),
                 (8, "The fingers closed into a loose fist."),
                 (8, "The fingers opening again, one after another."),
                 (8, "Low point of the breath: the shoulders at their lowest, the head dipping a little."),
                 (8, "Breathing in again; the robe hem swaying the other way."),
                 (8, "The weight easing back to the middle."),
                 (8, "The head turning a few degrees toward the viewer, as if listening."),
                 (8, "The head turning back to face right, one ear flicking."),
                 (8, "The far hand's fingers flexing at his side."),
                 (8, "The robe settling, the tail's tip curling; the breath rising."),
                 (8, "Leading back into frame 1."),
             ]), ticks=128),
    card("H4", "move", "hero", "cat_idle_break", "Idle break: looking back, the shoulder roll",
         "Plays now and then from the idle: he glances back over his shoulder, then rolls his shoulders and stretches his neck, the tail swishing. Starts and ends on the idle's first frame. 16 drawings, 128 ticks.",
         SIXTEEN, [H1, H2, "A"], frames(
             "TASK: a one-off idle variation of the Cat, three-quarter side view facing right, no weapon. Frame 1 and frame 16 must match frame 1 of the idle (H3).",
             [
                 (8, "The idle pose."),
                 (8, "The head starting to turn back over the far shoulder, the ears turning first."),
                 (8, "Looking back: the head turned toward the left edge of the cell, the robe's collar twisting."),
                 (10, "Holding the look back; the tail swishing."),
                 (8, "The head turning back toward the right."),
                 (6, "Facing right again, the shoulders starting to rise."),
                 (6, "The shoulders rolling up and back, the wide sleeves lifting."),
                 (8, "The top of the roll: the chest out, the eyes closing."),
                 (8, "The shoulders dropping and rolling forward, the sleeves swinging."),
                 (8, "The head tilting to one side, stretching the neck, the eyes closed."),
                 (8, "The head tilting to the other side."),
                 (8, "The head coming level, the eyes opening."),
                 (8, "The tail swishing once, its tip flicking."),
                 (8, "The shoulders settling, the paws loose."),
                 (8, "The robe settling."),
                 (10, "The idle pose, as frame 1."),
             ]), ticks=128),
    card("H5", "move", "hero", "cat_walk", "Walk (loop): when he aims",
         "A purposeful, steady walk: he walks at half speed while drawing the bow, holding a cast or guarding, and the off-hand sheets are laid over these legs. Two steps, 16 drawings, 48 ticks (the game matches it to his speed).",
         SIXTEEN, [H1, H2, "A"], frames(
             "TASK: the Cat walking, a seamless loop of two steps, three-quarter side view facing right, no weapon. A steady, purposeful walk, upright with a slight forward lean, the arms swinging easily opposite to the legs, the robe and the tail swinging and lagging behind. Keep the waist clear and level in every frame: the game cuts him there.",
             [
                 (3, "Contact: the near heel touching down ahead, the far leg behind, the far arm forward."),
                 (3, "Loading: the weight coming onto the near foot, the knee bending."),
                 (3, "Down: the lowest point, the robe dipping."),
                 (3, "Passing: the far leg swinging past the near one."),
                 (3, "Up: rising onto the near toes, the highest point."),
                 (3, "The far leg reaching forward."),
                 (3, "The far heel about to touch down; the robe swinging back."),
                 (3, "Nearly contact on the far side."),
                 (3, "Contact: the far heel touching down ahead, the near arm forward."),
                 (3, "Loading onto the far foot."),
                 (3, "Down: the lowest point."),
                 (3, "Passing: the near leg swinging past."),
                 (3, "Up: rising onto the far toes."),
                 (3, "The near leg reaching forward."),
                 (3, "The near heel about to touch down."),
                 (3, "Leading back into frame 1."),
             ]), ticks=48),
    card("H6", "move", "hero", "cat_run", "Run (loop): fast and springy",
         "A full sprint: leaning forward, arms pumping, long strides, the robe and tail streaming flat behind and rippling. Two strides, 16 drawings, 32 ticks (the game matches it to his speed, about 10 cells a second).",
         SIXTEEN, [H1, H2, "A"], frames(
             "TASK: the Cat running, a seamless loop of two strides, three-quarter side view facing right, no weapon. A fast, athletic sprint: the torso leaning forward about 25 degrees, the arms pumping hard with loose hands, quick, powerful strides with a clear flight phase, the head steady, the robe and tail streaming flat behind him and rippling. Keep the waist clear and level in every frame: the game cuts him there.",
             [
                 (2, "Contact: the near foot reaching far ahead, heel just touching the ground line, the far leg extended behind, the far arm forward."),
                 (2, "Down: the weight landing on the near foot, the knee bent deep, the body at its lowest (a little squash), the robe dipping."),
                 (2, "Passing low: the far leg swinging forward under him."),
                 (2, "Passing: the far knee driving forward, the near leg pushing back."),
                 (2, "Push-off: the near toes leaving the ground, the body rising (a little stretch)."),
                 (2, "Flight: both feet off the ground, the far knee high in front, the robe lifting."),
                 (2, "Flight, the far leg reaching forward."),
                 (2, "About to land on the far foot; the robe cracking like a flag, the tail whipping."),
                 (2, "Contact on the far side: the far foot ahead, the near leg behind, the near arm forward."),
                 (2, "Down on the far foot, at the lowest point."),
                 (2, "Passing low: the near leg swinging forward."),
                 (2, "Passing: the near knee driving forward."),
                 (2, "Push-off from the far toes."),
                 (2, "Flight, the near knee high in front."),
                 (2, "Flight, the near leg reaching forward."),
                 (2, "Leading back into frame 1."),
             ]), ticks=32),
    card("H7", "move", "hero", "cat_run_start_stop_turn", "Run start, skid stop and turn",
         "Three short pieces on one sheet: pushing off from standing into the run, braking from a full run into the idle with a skid and the robe swinging past him, and reversing in the middle of a run.",
         SIXTEEN, [H1, H2, "A"], frames(
             "TASK: three short animations of the Cat, three-quarter side view facing right, no weapon. Frames 1 to 5: the start, from the idle into the run's contact pose (H6 frame 1). Frames 6 to 11: the stop, from the run into the idle (H3 frame 1). Frames 12 to 16: the turn, running right, planting, and pushing off running LEFT (frames 15 and 16 face left).",
             [
                 (2, "Start: the idle, the weight dropping forward, a small anticipation crouch."),
                 (2, "Start: leaning hard forward, the far foot pushing off, the near knee driving up."),
                 (2, "Start: the first stride, the arms pumping, the robe beginning to trail."),
                 (2, "Start: the second stride, the lean deepening."),
                 (2, "Start: arriving in the run's contact pose; the robe streaming."),
                 (3, "Stop: the near foot planted far ahead and skidding, the body leaning back, the arms out for balance."),
                 (3, "Stop: sliding, the back knee bending deep, the robe swinging forward past his shoulders."),
                 (3, "Stop: the slide ending, the robe at its furthest forward."),
                 (3, "Stop: rising, the robe falling back down."),
                 (4, "Stop: nearly upright, the robe settling against his back."),
                 (4, "Stop: arriving in the idle pose."),
                 (2, "Turn: running right, the near foot planting hard ahead, the body leaning back against the speed."),
                 (2, "Turn: pivoting on the planted foot, the head turning toward the viewer, the robe swinging round."),
                 (3, "Turn: facing the viewer mid-pivot, the weight low, the robe flaring out wide."),
                 (3, "Turn: now facing LEFT, pushing off, the robe sweeping across behind him."),
                 (2, "Turn: facing left, the first stride of the run to the left."),
             ]), ticks=42),
    card("H8", "move", "hero", "cat_jump", "Jump: take-off, rise, top, fall and landing",
         "The whole jump on one sheet. The rise and the fall loop for as long as he is going up or coming down; the game picks each part by his speed.",
         SIXTEEN, [H1, H2, "A"], frames(
             "TASK: the Cat's jump, three-quarter side view facing right, no weapon. Frames 1 to 3: the take-off from a stand. Frames 4 to 6: rising (a loop). Frames 7 to 10: the top, turning over. Frames 11 to 13: falling (a loop). Frames 14 to 16: a light landing back into the idle. Keep the waist clear and level: the game cuts him there. In the air keep the same feet position as if the ground were still there.",
             [
                 (2, "Take-off: a quick crouch, the arms swinging back, the robe dipping."),
                 (2, "Take-off: springing up, the legs straightening, the arms swinging up (stretch)."),
                 (2, "Take-off: the toes leaving the ground, the robe dragging down behind."),
                 (4, "Rising: the knees coming up, the arms raised, the robe and tail trailing down below him."),
                 (4, "Rising: the knees higher, the robe streaming straight down."),
                 (4, "Rising: as frame 4 with the robe's hem rippling, leading back into frame 4."),
                 (3, "Top: slowing, the knees tucked, the robe starting to lift."),
                 (3, "Top: weightless, the body opening out, the arms spread, the robe floating level with his shoulders, the tail curling up."),
                 (3, "Top: starting to fall, the legs reaching down, the robe rising above his back."),
                 (3, "Top: falling, the head tipping forward, the robe lifting higher."),
                 (4, "Falling: the legs reaching down, the arms up and out, the robe and tail blown up and back."),
                 (4, "Falling: the robe flapping higher."),
                 (4, "Falling: the robe flapping, leading back into frame 11."),
                 (3, "Landing: the feet touching down, the knees bending wide (squash), the arms dropping, the robe and tail still up."),
                 (3, "Landing: at the lowest point, the robe falling onto his back."),
                 (4, "Landing: rising back into the idle pose, the robe settling."),
             ]), ticks=52),
    card("H9", "move", "hero", "cat_air_jump_dash", "Air jump and air dash",
         "The second jump in mid-air, a tucked forward flip with a kick of the legs, and the dodge in the air, a fast flat lunge forward.",
         SIXTEEN, [H1, H2, "A"], frames(
             "TASK: two animations of the Cat in the air, three-quarter side view facing right, no weapon. Frames 1 to 10: the air jump, a full forward flip, from falling back into rising. Frames 11 to 16: the air dash, a fast horizontal lunge forward.",
             [
                 (2, "Air jump: falling, then a sharp tuck begins, the knees snapping up, the robe whipping up."),
                 (2, "Air jump: tucked tight, rotating forward a quarter turn, the head leading."),
                 (2, "Air jump: upside down at the half turn, the robe spiralling round him."),
                 (2, "Air jump: three quarters round, the feet coming over the top."),
                 (2, "Air jump: almost upright again, the legs kicking out downward hard."),
                 (2, "Air jump: upright, the legs extended down from the kick, the arms up (stretch), the robe trailing below."),
                 (3, "Air jump: rising fast, the knees drawing up."),
                 (3, "Air jump: rising, the robe streaming down behind."),
                 (3, "Air jump: slowing toward the top."),
                 (3, "Air jump: arriving in the rising pose (H8 frame 4)."),
                 (1, "Air dash: a sharp anticipation, the body coiling back, the knees up."),
                 (2, "Air dash: launched forward, the body nearly horizontal, the leading arm forward, the legs trailing straight back, the robe flat out behind (stretch)."),
                 (2, "Air dash: holding the flat lunge, the robe's hem snapping."),
                 (2, "Air dash: the lunge slowing, the legs coming down under him."),
                 (2, "Air dash: upright again, the arms out, the robe catching up and overshooting forward."),
                 (3, "Air dash: arriving in the falling pose (H8 frame 11)."),
             ]), ticks=36),
    card("H10", "move", "hero", "cat_land_hard", "Hard landing",
         "After a long fall: he hits the floor in a deep crouch with one hand down, the robe thrown forward over him, then rises. 12 drawings, 24 ticks.",
         TWELVE, [H1, H2, "A"], frames(
             "TASK: the Cat landing hard from a long fall, three-quarter side view facing right, no weapon, from the falling pose (H8 frame 11) into the idle (H3 frame 1).",
             [
                 (1, "The falling pose, the feet just touching the ground line."),
                 (2, "The impact: the knees driving down, the body compressing hard (strong squash), the robe still up."),
                 (2, "The deep crouch: one knee near the floor, the near hand flat on the floor, the far arm out behind for balance."),
                 (2, "The robe crashing down and forward over his shoulders; the head bowed."),
                 (2, "Holding the crouch, the robe settling over his back."),
                 (2, "The hand pushing off the floor."),
                 (2, "Rising, the back straightening, the robe sliding back."),
                 (2, "Rising further, the knees straightening."),
                 (2, "Nearly upright, the arms coming back to his sides."),
                 (2, "Upright, a small overshoot, the head lifting."),
                 (2, "Settling, the robe swaying back."),
                 (3, "The idle pose."),
             ]), ticks=24),
    card("H11", "move", "hero", "cat_roll", "Roll: the dodge",
         "The dodge roll along the floor: he dives forward, rolls over his shoulder in a tight ball and comes up running. 16 drawings in 24 ticks. No taller than 100 px in the middle frames: he must fit through low gaps.",
         SIXTEEN, [H1, H2, "A"], frames(
             "TASK: the Cat's dodge roll, three-quarter side view facing right, no weapon, from the run into a forward roll and back into the run (H6 frame 1). Frames 4 to 13 are no taller than 100 px. The robe wraps around him as he rolls and flies out as he comes up.",
             [
                 (1, "Diving: low and leaning far forward, the arms reaching ahead."),
                 (1, "Diving: the body nearly horizontal, the far hand about to touch the floor."),
                 (1, "Tucking: the head tucked to his chest, the knees coming up."),
                 (2, "Rolling: a tight ball on his near shoulder, the robe and tail wrapping round him (no taller than 100 px)."),
                 (2, "Rolling: a quarter turn further, on his back, the feet over the top."),
                 (2, "Rolling: half way round, the robe spiralling."),
                 (2, "Rolling: three quarters round, the feet coming down ahead."),
                 (1, "Rolling: the feet touching the floor."),
                 (1, "Coming up: crouched on both feet, the head rising."),
                 (2, "Coming up: pushing forward, low."),
                 (2, "Coming up: the robe and tail flying out behind."),
                 (1, "Rising: the torso lifting into the run's lean."),
                 (1, "Rising: the arms swinging into the run."),
                 (2, "The first stride, the robe streaming."),
                 (2, "The second stride."),
                 (1, "Arriving in the run's contact pose (H6 frame 1)."),
             ]), ticks=24),
    card("H12", "move", "hero", "cat_ladder", "Ladder climb (loop)",
         "Climbing hand over hand, seen from behind: the back of the head, the robe and the hanging tail toward the viewer. The game plays it backward for climbing down. 12 drawings, 36 ticks.",
         TWELVE, [H1, H2, "A"], frames(
             "TASK: the Cat climbing a ladder, a seamless loop of one full climb cycle (each hand and each foot moves once), seen from directly BEHIND, no weapon. Do not draw the ladder: his hands and feet grip invisible rungs 32 px apart. His body stays centred on x = 256; the game moves him up.",
             [
                 (3, "The near hand reaching up to the next rung, the far foot lifting."),
                 (3, "The near hand gripping; the far knee rising."),
                 (3, "The far foot stepping up onto the next rung."),
                 (3, "Pulling up: the body rising, the robe and tail swaying."),
                 (3, "The far hand letting go and reaching up."),
                 (3, "The far hand gripping higher."),
                 (3, "The far hand reaching up to the next rung, the near foot lifting."),
                 (3, "The far hand gripping; the near knee rising."),
                 (3, "The near foot stepping up onto the next rung."),
                 (3, "Pulling up: the body rising, the robe swaying the other way."),
                 (3, "The near hand letting go and reaching up."),
                 (3, "Leading back into frame 1."),
             ]), ticks=36),
    card("H13", "move", "hero", "cat_ladder_ends_mantle", "Onto a ladder, over its top, and the ledge pull-up",
         "Stepping onto a ladder from the floor, climbing over the top onto the deck, and catching a ledge's lip to haul himself up onto it.",
         SIXTEEN, [H1, H2, "A"], frames(
             "TASK: three short animations of the Cat, no weapon. Frames 1 to 4: stepping onto a ladder, from the idle in three-quarter side view facing right to the climbing pose seen from behind (H12 frame 1). Frames 5 to 10: climbing over the top of a ladder onto the deck above, from the climbing pose seen from behind to the idle in three-quarter side view facing right, standing on the deck at the top (the deck's floor is 150 px above the ground line, at y = 280). Frames 11 to 16: the ledge pull-up in three-quarter side view facing right: hanging by both hands from a ledge's lip at the top of the cell, then hauling up onto it, ending standing on it with his soles on y = 280.",
             [
                 (3, "Onto the ladder: the idle, turning toward the ladder, the head turning away from the viewer."),
                 (3, "Onto the ladder: his back turned to the viewer, the near hand reaching up."),
                 (3, "Onto the ladder: both hands up on invisible rungs, one foot lifting onto the first rung."),
                 (3, "Onto the ladder: the climbing pose seen from behind."),
                 (3, "Over the top: from behind, both hands gripping the top, the body rising."),
                 (3, "Over the top: the chest over the deck's edge, the elbows bending."),
                 (3, "Over the top: one knee up onto the deck, turning toward the right."),
                 (3, "Over the top: kneeling on the deck in three-quarter side view facing right, the far foot coming up."),
                 (3, "Over the top: rising to his feet on the deck."),
                 (3, "Over the top: the idle, standing on the deck."),
                 (2, "Ledge: hanging by both hands from the lip, the body straight down, the robe hanging, swaying a little."),
                 (2, "Ledge: pulling up, the elbows bending, the knees drawing up."),
                 (3, "Ledge: the chest at the lip, the near forearm flat on the ledge."),
                 (3, "Ledge: swinging a knee up onto the ledge."),
                 (3, "Ledge: crouched on the ledge, the hands pushing off it."),
                 (2, "Ledge: standing on the ledge in the idle pose, the robe settling."),
             ]), ticks=45),
    card("H14", "move", "hero", "cat_hurt", "Hurt and the big hit",
         "Two reactions to being struck from the front: a quick hurt (15 ticks) he shakes off, and a heavy blow (27 ticks) that knocks him off balance so he staggers back and catches himself.",
         SIXTEEN, [H1, H2, "A"], frames(
             "TASK: two hit reactions of the Cat, three-quarter side view facing right, no weapon, each from the idle and back into it. He is struck from the right. Frames 1 to 7: the quick hurt. Frames 8 to 16: the big hit.",
             [
                 (1, "Hurt: the impact, the head snapping back, the shoulders jerking back, the arms flung out."),
                 (2, "Hurt: bent back from the hit, the robe flung forward."),
                 (2, "Hurt: rocking back on his heels."),
                 (2, "Hurt: starting to recover, the head coming forward."),
                 (2, "Hurt: leaning forward again, the robe swinging back."),
                 (3, "Hurt: nearly upright."),
                 (3, "Hurt: the idle pose."),
                 (2, "Big hit: the impact, the whole body thrown back, the head thrown back, one foot leaving the ground."),
                 (3, "Big hit: knocked off balance, staggering back a step, the arms flailing."),
                 (3, "Big hit: a second stumbling step back, the robe whipping round."),
                 (3, "Big hit: the back foot planting, the body low."),
                 (3, "Big hit: catching himself in a crouch, the near hand touching the floor."),
                 (3, "Big hit: the head shaking, rising."),
                 (3, "Big hit: rising."),
                 (3, "Big hit: upright, squaring the shoulders."),
                 (4, "Big hit: the idle pose."),
             ]), ticks=42),
    card("H15", "move", "hero", "cat_death", "Death",
         "He staggers, drops to his knees, falls face down, and his eyes close. It ends on a held frame. 16 drawings, 96 ticks.",
         SIXTEEN, [H1, H2, "A"], frames(
             "TASK: the Cat's death, three-quarter side view facing right, no weapon, from a hurt pose to lying still. He falls with his head turned toward the viewer so his face shows, and his eyes close step by step in the last frames: half-lidded, narrowing, then shut in frame 16.",
             [
                 (4, "Struck, bent back, the arms out."),
                 (4, "Staggering forward a step, the head bowed."),
                 (4, "A second step, the knees buckling."),
                 (6, "Falling to his knees, the arms hanging, the robe billowing."),
                 (6, "On his knees, the body swaying, the head bowed."),
                 (6, "The near hand reaching for the floor."),
                 (6, "Toppling forward, the robe sliding over his shoulders."),
                 (6, "Falling face down, the arms not catching him."),
                 (6, "Hitting the floor, the body bouncing slightly, the robe still in the air."),
                 (6, "The robe falling over his back and legs."),
                 (6, "Lying face down, the robe settling, the eyes half open."),
                 (6, "The near hand's fingers curling once."),
                 (6, "The fingers going still; the eyes narrowing."),
                 (8, "Still; the eyes nearly shut, the tail's tip twitching once."),
                 (8, "Still; the tail going limp."),
                 (8, "Still; the eyes shut. This frame is held."),
             ]), ticks=96),
    card("H16", "move", "hero", "cat_flask", "Drinking the flask",
         "He takes a small flask from inside his wide sleeve, drinks and puts it back. 16 drawings, 37 ticks (he cannot move while he drinks).",
         SIXTEEN, [H1, H2, "A", "Your approved W3"], frames(
             "TASK: the Cat drinking from his flask (the small dented steel flask with a glowing white window of the attached sheet W3), three-quarter side view facing right, from the idle back into it. The flask appears only while it is in his hands.",
             [
                 (2, "The idle, the far hand moving to the opening of the near sleeve."),
                 (2, "The far hand reaching into the sleeve."),
                 (2, "Drawing the flask out."),
                 (2, "The flask coming up in front of his chest."),
                 (2, "The near hand flicking the cap open."),
                 (2, "Raising the flask to his mouth."),
                 (3, "Drinking: the head tipped back, the flask tipped up at his mouth, the eyes closed."),
                 (3, "Drinking, the shoulders lifting with the swallow."),
                 (3, "Drinking, the last of it."),
                 (3, "Lowering the flask, the head coming level, the shoulders dropping in relief."),
                 (2, "The near hand snapping the cap shut."),
                 (2, "The flask going back into the sleeve."),
                 (2, "The flask hidden in the sleeve, the sleeve swinging."),
                 (2, "The far hand leaving the sleeve."),
                 (2, "The arms settling, the tail swaying."),
                 (3, "The idle pose."),
             ]), ticks=37),
]

# ---- Swords: one set for every sword ---------------------------------------------------
CARDS += [
    card("H17", "swords", "striker", "cat_sword1", "Strike 1: high to low",
         "A quick forward slash, high over the back shoulder down to low in front. 12 drawings in 20 ticks; the cut lands on tick 3 (wind-up 3 ticks, cut 5, recovery 12), the game's own timing.",
         TWELVE, [H1, H2, "A"], frames(
             "TASK: the Cat's first strike, three-quarter side view facing right, the stand-in blade in his near hand, from the idle (the blade appears in his hand on frame 1). The blade's tip travels one continuous arc from half past 10 over his back shoulder, over the top, down to half past 4 in front. The feet stay planted: the lunge is the feet spreading and the body leaning.",
             [
                 (1, "Wind-up: the blade cocked over the back shoulder at half past 10, the elbow high, the weight on the back foot, the torso turned slightly away (the clearest silhouette on the sheet)."),
                 (2, "Wind-up: a tiny further coil, the front foot lifting, the robe swinging back."),
                 (1, "Release: the smear frame: one flat green smear from 11 to 2 o'clock, the arm a blur of the same pose, the body twisting forward."),
                 (2, "Contact: the arm at full extension, the blade at 3 o'clock slanting down, the front foot planted far forward, the torso turned toward the viewer, the robe flared back."),
                 (2, "Follow-through: the blade at half past 4, the body low, the weight forward."),
                 (1, "Overshoot: the blade past half past 4 toward 5, the shoulders past balance."),
                 (1, "Recovery: the body pulling back up, the blade at 5."),
                 (2, "Recovery: the blade lifting to 4, the back foot stepping in."),
                 (2, "Recovery: the robe swinging forward past him."),
                 (2, "Recovery: the settle pose, the blade held low and forward at 4. (Strike 2 starts from this pose.)"),
                 (2, "Holding the settle, the robe falling back."),
                 (2, "Holding the settle, breathing."),
             ]), ticks=20),
    card("H18", "swords", "striker", "cat_sword2", "Strike 2: the backhand, low to high",
         "A backhand slash rising from low in front to high over his head, starting from strike 1's settle pose. 12 drawings in 22 ticks; the cut lands on tick 4 (wind-up 4, cut 5, recovery 13).",
         TWELVE, [H1, H2, "A", "Your approved H17"], frames(
             "TASK: the Cat's second strike, three-quarter side view facing right, the stand-in blade in his near hand. Frame 1 continues exactly from the attached strike 1's settle pose (H17 frame 10). The tip travels one arc from 4 o'clock forward and up, over the top, to 11 o'clock behind his head.",
             [
                 (2, "Wind-up: from strike 1's settle, the blade dropping to 5, the body coiling low, the near shoulder forward."),
                 (2, "Wind-up: crouched low, the blade at half past 5 almost at the floor, the weight on the front foot."),
                 (1, "Release: the smear frame: one flat green smear rising from 4 to 1 o'clock, the body springing up."),
                 (2, "Contact: the arm extended up and forward, the blade at 1 o'clock, up on his toes, the robe flung up."),
                 (2, "Follow-through: the blade over his head at 12, the body stretched tall."),
                 (1, "Overshoot: the blade past 12 to 11, the body arched back."),
                 (2, "Recovery: the heels dropping, the blade coming down behind at 10."),
                 (2, "Recovery: the robe falling."),
                 (2, "Recovery: the blade lowering to 9."),
                 (2, "Recovery: the settle pose, the blade held high behind at 10, the elbow high. (Strike 3 starts from this pose.)"),
                 (2, "Holding the settle, the robe settling."),
                 (2, "Holding the settle, breathing."),
             ]), ticks=22),
    card("H19", "swords", "striker", "cat_sword3", "Strike 3: the overhead chop",
         "The finisher: both hands raise the blade overhead and drive it down in front, biting into the floor, then pull it free. 16 drawings in 37 ticks; the blow lands on tick 9 (wind-up 9, cut 6, recovery 22). Its trail and the game's shake reach about 3 cells ahead.",
         SIXTEEN, [H1, H2, "A", "Your approved H18"], frames(
             "TASK: the Cat's heavy third strike, three-quarter side view facing right, the stand-in blade gripped in BOTH hands. Frame 1 continues exactly from the attached strike 2's settle pose (H18 frame 10). The tip travels one arc from 11 o'clock overhead, forward and down to half past 4, where it bites the floor ahead of him.",
             [
                 (2, "Wind-up: the far hand joining the near one on the grip, the blade rising to 12."),
                 (2, "Wind-up: the blade straight overhead, tipping back to 11, the body tall."),
                 (2, "Wind-up: arched back, the front knee lifting high, the robe hanging (the clearest silhouette on the sheet)."),
                 (3, "Wind-up: the held peak, a tremor of effort, the front knee at its highest."),
                 (1, "Release: the smear frame: one big flat green smear from 12 down to 4 o'clock, the body slamming forward."),
                 (2, "Impact: a deep lunge, both arms extended, the blade at half past 4 with its tip biting the floor ahead (strong squash), the robe thrown forward."),
                 (3, "Biting: the blade's tip held in the floor, the body braced low over it."),
                 (2, "Recovery: pulling at the blade, the shoulders twisting."),
                 (2, "Recovery: the blade wrenched free, rising to 4."),
                 (2, "Recovery: the robe falling back over his shoulders."),
                 (2, "Recovery: straightening, the far hand letting go of the grip."),
                 (3, "Recovery: the blade swinging down to his side at 5."),
                 (3, "Recovery: the back foot stepping in."),
                 (3, "Recovery: upright, the blade low at his side at half past 5."),
                 (3, "Recovery: settling, the robe swaying."),
                 (2, "The settle pose, the blade low at half past 5."),
             ]), ticks=37),
    card("H20", "swords", "striker", "cat_air_sword12", "Air strikes 1 and 2",
         "Strikes 1 and 2 in the air: the legs tucked, the cuts flatter, at the same timing as on the ground (20 and 22 ticks, landing on ticks 3 and 4).",
         SIXTEEN, [H1, H2, "A", "Your approved H17", "Your approved H18"], frames(
             "TASK: two strikes of the Cat in the air, three-quarter side view facing right, the stand-in blade in his near hand. Frames 1 to 8: air strike 1, the tip from half past 10 over the top to 4 o'clock, flatter than on the ground. Frames 9 to 16: air strike 2, the tip from 4 o'clock rising to 11. His knees are tucked up, the robe floating; he keeps the same feet position as if the ground were still there.",
             [
                 (1, "Air 1, wind-up: the blade cocked over the back shoulder at half past 10, the knees tucked, the robe lifting."),
                 (2, "Air 1, wind-up: coiled, the torso turned slightly away."),
                 (1, "Air 1, the smear frame: one flat green smear from 11 to 3 o'clock."),
                 (2, "Air 1, contact: the arm extended forward, the blade at 3, the legs kicking back."),
                 (2, "Air 1, follow-through: the blade at 4, the body turning toward the viewer."),
                 (3, "Air 1, recovery: the knees tucking back up, the robe floating."),
                 (4, "Air 1, recovery: the blade held low and forward at 4."),
                 (5, "Air 1, the settle pose, held low and forward at 4."),
                 (2, "Air 2, wind-up: from air strike 1's settle, the blade dropping to 5, the body curling."),
                 (2, "Air 2, wind-up: coiled tight, the blade at half past 5."),
                 (1, "Air 2, the smear frame: one flat green smear rising from 4 to 12 o'clock."),
                 (2, "Air 2, contact: the arm extended up and forward, the blade at 1, the body stretched."),
                 (2, "Air 2, follow-through: the blade at 12."),
                 (3, "Air 2, recovery: the blade past 12 to 11, the knees drawing up."),
                 (4, "Air 2, recovery: the robe floating up."),
                 (6, "Air 2, the settle pose, the blade high behind at 10."),
             ]), ticks=42),
    card("H21", "swords", "striker", "cat_air_sword3", "Air strike 3",
         "The finisher in the air: both hands bring the blade overhead and down in a flat, heavy chop with no floor to bite. 12 drawings in 37 ticks, landing on tick 9.",
         TWELVE, [H1, H2, "A", "Your approved H19"], frames(
             "TASK: the Cat's third strike in the air, three-quarter side view facing right, the stand-in blade gripped in both hands, the tip from 11 o'clock overhead forward and down to 4 o'clock. His body jack-knifes forward with the blow; the robe whips up.",
             [
                 (2, "Wind-up: from air strike 2's settle, the far hand joining on the grip, the blade overhead at 12."),
                 (2, "Wind-up: the blade tipping back to 11, the body arching back, the knees drawn up."),
                 (2, "Wind-up: the arched peak (the clearest silhouette on the sheet)."),
                 (3, "Wind-up: holding the peak, the robe floating."),
                 (1, "The smear frame: one big flat green smear from 12 down to 4 o'clock, the body jack-knifing forward."),
                 (2, "Impact: the arms extended down and forward, the blade at 4, the legs kicking back, the robe whipping up."),
                 (3, "Follow-through: the blade at half past 4, the body folded forward."),
                 (4, "Recovery: the body uncurling, the far hand letting go."),
                 (4, "Recovery: the blade swinging down to his side."),
                 (4, "Recovery: the knees tucking up, the robe floating."),
                 (5, "Recovery: the blade low at his side at half past 5."),
                 (5, "The settle pose in the air, the blade low at half past 5."),
             ]), ticks=37),
    card("H22", "swords", "striker", "cat_slam", "The slam",
         "Pressing down in the air: he flips over into a plunge with the blade pointed straight down, drops (a loop held while falling), and hits the floor with the blade driven into it.",
         SIXTEEN, [H1, H2, "A"], frames(
             "TASK: the Cat's down-slam, three-quarter side view facing right, the stand-in blade in both hands. Frames 1 to 5: in the air, a half flip forward into a plunge with the blade pointing straight down (6 o'clock) below him. Frames 6 to 8: the plunge, a loop held while he falls. Frames 9 to 16: the impact, the blade driven into the floor at his feet, then rising out of the crouch.",
             [
                 (2, "In the air, the knees snapping up, the blade raised."),
                 (2, "Flipping forward, the head leading, the blade swinging over."),
                 (2, "The blade coming round to point down, both hands on the grip."),
                 (2, "Upright over the blade: the blade straight down at 6, the knees tucked, the robe streaming up."),
                 (2, "The plunge pose: the body straight above the blade, the legs together."),
                 (3, "Plunging: the robe and tail streaming straight up above him."),
                 (3, "Plunging: the robe flapping."),
                 (3, "Plunging: the robe flapping, leading back into frame 6."),
                 (2, "Impact: the blade's tip driven into the floor at his feet, the knees driving down (strong squash), the robe still up."),
                 (2, "Impact: crouched over the blade, the robe crashing down over him."),
                 (2, "Holding the crouch, the robe settling."),
                 (3, "Pulling the blade free, starting to rise."),
                 (3, "Rising, the blade coming up to his side."),
                 (3, "Nearly upright, the far hand letting go."),
                 (3, "Upright, the blade low at his side."),
                 (4, "The settle pose, the blade low at half past 5."),
             ]), ticks=41),
    card("H23", "swords", "striker", "cat_sword_runs", "Into and out of the strikes",
         "Short joins so the string flows into movement: each strike's settle running out into the run, and the run going straight into strike 1 without stopping.",
         SIXTEEN, [H1, H2, "A", "Your approved H17", "Your approved H18", "Your approved H19"], frames(
             "TASK: four short joins of the Cat, three-quarter side view facing right, the stand-in blade in his near hand. Frames 1 to 4: from strike 1's settle (H17 frame 10) into the run's contact pose (H6 frame 1). Frames 5 to 8: from strike 2's settle (H18 frame 10) into the run. Frames 9 to 12: from strike 3's settle (H19 frame 16) into the run. Frames 13 to 16: from the run's contact pose straight into strike 1's wind-up (H17 frame 1). The blade fades out of the joins into the run: draw it in frames 1 to 3, 5 to 7 and 9 to 11, and in frames 14 to 16 (the game dissolves it).",
             [
                 (2, "From strike 1's settle, leaning forward, the back foot pushing off."),
                 (2, "The first stride, the blade swinging back low."),
                 (2, "The second stride, the blade trailing behind."),
                 (2, "The run's contact pose, no blade."),
                 (2, "From strike 2's settle, the blade coming down, leaning forward."),
                 (2, "The first stride, the blade trailing low behind."),
                 (2, "The second stride."),
                 (2, "The run's contact pose, no blade."),
                 (3, "From strike 3's settle, the body rising into a lean."),
                 (3, "The first stride, the blade trailing low."),
                 (3, "The second stride."),
                 (3, "The run's contact pose, no blade."),
                 (1, "From the run's contact pose, no blade, the near arm swinging up."),
                 (1, "The blade appearing in his near hand, swinging up and back over the shoulder."),
                 (1, "Planting the front foot, the blade at 11."),
                 (2, "Strike 1's wind-up pose (H17 frame 1)."),
             ]), ticks=33),
]

# ---- The off-hand: from the waist up -----------------------------------------------------
CARDS += [
    card("H24", "offhand", "shooter", "cat_bow", "Bow: draw, hold and loose",
         "From the waist up, laid over his legs: raising the bow and drawing to full (37 ticks), holding the draw (a loop), and the release and recoil (18 ticks). The game turns the shot to the aim; these are drawn level.",
         SIXTEEN, [H1, H2, "A", "Your approved W2"], frames(
             "TASK: the Cat's bow, from the waist up, three-quarter side view facing right. The bow is the Thornbow of the attached sheet W2: a short recurve bow of dark steel with white light along its limbs, held upright in his far hand. His near hand draws the string. Frames 1 to 8: the draw. Frames 9 to 12: holding at full draw (a loop). Frames 13 to 16: the release.",
             [
                 (3, "The bow appearing in his far hand at his side, the shoulders turning toward it."),
                 (4, "The far arm raising the bow in front, the near hand reaching for the string."),
                 (4, "The bow arm extending forward level with his shoulder, the near hand on the string."),
                 (5, "Drawing: the string pulled back a third, the near elbow rising."),
                 (5, "Drawing: half way, the shoulder blades squeezing."),
                 (5, "Drawing: two thirds, the bow bending."),
                 (5, "Drawing: nearly full, the near hand at his mouth."),
                 (6, "Full draw: the near hand at his cheek, the bow bent, the body still (the clearest silhouette on the sheet)."),
                 (6, "Holding: a faint tremor in the bow arm."),
                 (6, "Holding: the robe stirring at the shoulders."),
                 (6, "Holding: the tremor the other way."),
                 (6, "Holding, leading back into frame 9."),
                 (2, "Release: the near hand flying open and back past the head, the string snapping forward, the bow kicking."),
                 (3, "Recoil: the bow arm rising a little, the near hand open behind."),
                 (4, "Recoil: the arms relaxing."),
                 (9, "Lowering the bow toward his side."),
             ]), ticks=79),
    card("H25", "offhand", "shooter", "cat_bow_aim", "Bow: aiming up and down",
         "The full draw and the release aimed 45 degrees up and 45 degrees down. The game uses the nearest of level, up and down for the aim.",
         EIGHT, [H1, H2, "A", "Your approved W2", "Your approved H24"], frames(
             "TASK: the Cat's bow aimed up and down, from the waist up, three-quarter side view facing right, matching the attached bow sheet H24. Frames 1 to 4: aimed 45 degrees UP (the bow arm and the arrow pointing up and to the right). Frames 5 to 8: aimed 45 degrees DOWN. The upper body turns with the aim; the waist stays level at the same place.",
             [
                 (6, "Up: full draw aimed 45 degrees up."),
                 (6, "Up: holding, a faint tremor."),
                 (3, "Up: the release, the near hand flying back, the bow kicking."),
                 (9, "Up: the recoil, the arms relaxing."),
                 (6, "Down: full draw aimed 45 degrees down, the head tipped down."),
                 (6, "Down: holding, a faint tremor."),
                 (3, "Down: the release."),
                 (9, "Down: the recoil."),
             ]), ticks=48),
    card("H26", "offhand", "shooter", "cat_gun", "Gun: the shot, level, up and down",
         "From the waist up: the two-barrel hand cannon held out at arm's length in one hand, side-on like a duelist, fired with a hard kick up through the arm (24 ticks); then the shot aimed 45 degrees up and down.",
         SIXTEEN, [H1, H2, "A", "Your approved W2"], frames(
             "TASK: the Cat firing his gun, from the waist up, three-quarter side view facing right. The gun is the Emberlock of the attached sheet W2: a heavy two-barrel hand cannon of dark steel with white-lit vents, held in his FAR hand only. He aims like a duelist: his shoulders turned side-on to the shot, the far arm fully extended straight out from the shoulder and locked at the elbow, so the gun sits a whole arm's length in front of his chest; his near hand rests on his hip behind him. The gun is never held close to his body: from the aim to the recoil his arm stays long, the gun at least a forearm's length past his chest. No muzzle flash or smoke: the game adds them. Frames 1 to 8: the level shot. Frames 9 to 12: aimed 45 degrees up. Frames 13 to 16: aimed 45 degrees down.",
             [
                 (2, "Level: the gun swinging up from his side in his far hand, the shoulders turning side-on."),
                 (1, "Level: aimed: the far arm locked straight out at shoulder height, the gun at its end, the near hand on his hip, chin down along the arm."),
                 (2, "Level: the shot: the gun kicking up hard at the wrist, the arm still long, the shoulder thrown back (stretch)."),
                 (3, "Level: the recoil at its peak, the barrels pointing up, the elbow only a little bent, the head rocked back."),
                 (3, "Level: the arm coming back down, straightening."),
                 (4, "Level: aiming level again, the arm locked straight."),
                 (4, "Level: lowering the arm half way."),
                 (5, "Level: the gun at his side, the arm hanging."),
                 (2, "Up: aimed 45 degrees up, the arm locked straight along the aim, side-on."),
                 (3, "Up: the shot, the gun kicking back and up, the arm still long."),
                 (3, "Up: the recoil."),
                 (4, "Up: lowering."),
                 (2, "Down: aimed 45 degrees down, the arm locked straight along the aim, the head tipped down."),
                 (3, "Down: the shot, kicking back, the arm still long."),
                 (3, "Down: the recoil."),
                 (4, "Down: lowering."),
             ]), ticks=48),
    card("H27", "offhand", "hero", "cat_cast", "Sigil: the rift cast",
         "The whole of him, empty-handed: he gathers, slashes a cut across the room with two fingers, holds it open, then yanks his fist back and it bursts (56 ticks). The game draws the rift; he only casts it.",
         SIXTEEN, [H1, H2, "A"], frames(
             "TASK: the Cat casting the rift, his spell, three-quarter side view facing right, standing his ground the whole time (his feet stay planted where they start; in the air the game uses the same drawings). His sigil hand is his FAR hand, held in a sword gesture: the first two fingers straight together, the others curled. He draws the cut with it: one level slash straight ahead at chest height, then holds it open with his arm locked, then closes his fist and yanks it back to burst it. Paint NO effect at all, no circle, no line, no glow, no sparks: the game draws the rift and lights him. A wind from the spell lifts his robe, sleeves and tail from below while he holds it.",
             [
                 (3, "He plants his feet, the far hand rising to his chest in the sword gesture, the near hand drawn back."),
                 (3, "The far hand lifted beside his head, the two fingers pointing up; the robe and sleeves beginning to lift."),
                 (3, "Gathering: the knees bent, the far hand drawn back past his ear, the robe flaring out, the tail lifting, the eyes narrowed."),
                 (4, "Coiled at the peak: the weight on the back foot, the far arm cocked behind his head, the sleeves floating up."),
                 (1, "The cut: the far arm slashing forward and level at chest height in one stroke, the fingers leading (a smear of the arm and sleeve)."),
                 (2, "The arm fully extended straight ahead at chest height, the two fingers pointing along the cut, the body stretched forward, the robe whipping forward."),
                 (5, "Holding the cut: the arm locked straight ahead, the near hand gripping the far wrist to steady it, the robe still lifting."),
                 (5, "Holding: a strain through the arm, the ears flattened back."),
                 (5, "Holding: the fingers beginning to close."),
                 (6, "Holding: the far hand closing into a fist, the shoulders tensing for the release."),
                 (2, "The release: the fist yanked back to his chest, his body jolting back (stretch), the robe snapping back."),
                 (3, "The recoil: leaning back, the far arm pulled in, the sleeves falling."),
                 (3, "Settling: the weight coming forward again, the robe settling."),
                 (3, "Recovering: the arms coming down to his sides."),
                 (4, "Nearly back to the idle."),
                 (4, "The idle, leading into H3 frame 1."),
             ]), ticks=56),
    card("H28", "offhand", "shooter", "cat_shield", "Shield: raise, guard, parry and lower",
         "From the waist up: bracing behind a shield held in front, holding the guard (a loop), the parry (a sharp shove that turns a blow aside, 18 ticks) and lowering it.",
         SIXTEEN, [H1, H2, "A", "Your approved W2"], frames(
             "TASK: the Cat guarding with his shield, from the waist up, three-quarter side view facing right. The shield is the Hatchplate of the attached sheet W2: a tall rectangular plate of salvaged hatch steel with a white-lit seam, held upright in front of him in his far hand. Frames 1 to 4: raising it. Frames 5 to 8: holding the guard (a loop). Frames 9 to 14: the parry. Frames 15 and 16: lowering it.",
             [
                 (2, "Raise: the shield appearing in his far hand, swinging up."),
                 (2, "Raise: coming up in front of his chest."),
                 (2, "Raise: braced, the near shoulder behind it."),
                 (3, "Raise: the guard pose: the shield upright in front, the head low behind its top edge."),
                 (6, "Guard: holding, braced."),
                 (6, "Guard: the shoulders shifting under the weight."),
                 (6, "Guard: a faint tremor."),
                 (6, "Guard: leading back into frame 5."),
                 (1, "Parry: the shove: the shield driven forward hard, the far arm extending, the body behind it (stretch)."),
                 (2, "Parry: the shield at full extension, tipped outward as it turns the blow aside."),
                 (3, "Parry: the overshoot, the shoulder past balance."),
                 (3, "Parry: pulling the shield back in."),
                 (4, "Parry: bracing again."),
                 (5, "Parry: back in the guard pose."),
                 (4, "Lower: the shield dropping to his side."),
                 (5, "Lower: the shield at his side."),
             ]), ticks=60),
]

# ---- The off-hand, the whole of him ------------------------------------------------------------
GUNARM = "He holds the Emberlock (attached W4: the HUGE, oversized hand cannon, 180 px long, nearly as long as he is tall, always exactly that size, never shrunk to fit) in his FAR paw only: the far arm locked straight out from the shoulder along the aim, the gun's grip at the end of the arm and its barrels reaching far out beyond, the near paw clenched at his side. Its weight shows: his shoulders set, his stance braced, but the aim never wavers"
CARDS += [
    card("H29", "armed", "gunner", "cat_gun_stand", "Gun, standing: the shot, level, up and down",
         "The whole of him, feet planted, firing the oversized Emberlock: a huge kick that rocks his whole body back, then the shot aimed 45 degrees up and down (the game uses the nearest of the three). Between shots it rests on his shoulder. Replaces H26 when he stands.",
         SIXTEEN, [H1, H2, "A", "Your approved W4"], frames(
             "TASK: the Cat firing his gun standing, three-quarter side view facing right, the whole of him. " + GUNARM + ". The gun is heavy and the shot is violent: the kick throws the gun up, rocks his shoulders and head back, and pushes his weight onto the back foot for a moment, the robe and tail jolting; then he brings it back down with control. His feet stay planted. Frames 1 to 8: the level shot. Frames 9 to 12: aimed 45 degrees up. Frames 13 to 16: aimed 45 degrees down.",
             [
                 (2, "Level: the gun swinging down off his shoulder (where it rests, barrels up behind him) into the aim, the shoulders turning side-on, the stance widening."),
                 (1, "Level: aimed: the arm locked straight out at shoulder height, the gun at its end, chin down along the arm, eyes narrowed."),
                 (2, "Level: the shot: the huge gun kicking up hard (the barrels 40 degrees up), his whole body rocked back, the near foot sliding, the head thrown back, the robe and tail jolting (stretch)."),
                 (3, "Level: the recoil at its peak, the elbow only a little bent, the tail flicking."),
                 (3, "Level: the arm coming back down, the weight returning forward."),
                 (4, "Level: aimed level again, steady, the robe settling."),
                 (4, "Level: swinging the gun back up toward his shoulder."),
                 (5, "Level: the gun resting back on his shoulder, the barrels pointing up behind him, a cocky, settled stance."),
                 (2, "Up: aimed 45 degrees up, the arm locked along the aim, the head tipped up."),
                 (3, "Up: the shot, the gun kicking back and up, the shoulders rocking back."),
                 (3, "Up: the recoil, the weight on the back foot."),
                 (4, "Up: back on aim."),
                 (2, "Down: aimed 45 degrees down, the arm locked along the aim, the head tipped down, the knees bent."),
                 (3, "Down: the shot, the gun kicking up and back toward level."),
                 (3, "Down: the recoil."),
                 (4, "Down: back on aim."),
             ]), ticks=48, pilot=True),
    card("H30", "armed", "gunner", "cat_gun_run", "Gun, running: aimed level (loop)",
         "Run-and-gun: his sprint from H6, legs traced frame for frame, with the gun held out level and steady at arm's length while everything else pumps. The game adds the shot's flash and jolts his whole body for the kick.",
         SIXTEEN, [H1, H2, "A", "Your approved W4", "Your approved H6"], frames(
             "TASK: the Cat running with his gun aimed straight ahead, a seamless loop of two strides, three-quarter side view facing right, the whole of him. His legs, feet, hips, robe hem and tail in each frame are exactly the attached run sheet H6's frame of the same number. " + GUNARM + ", held LEVEL and dead steady through the whole loop: the gun stays at the same height and angle while his body bobs under it, the shoulder absorbing the bounce. The near arm pumps as in H6. The torso leans forward a little less than in H6, the head steady and looking down the barrel.",
             [(2, "H6 frame %d's legs; the gun level and steady." % i) for i in range(1, 17)]), ticks=32, pilot=True),
    card("H31", "armed", "gunner", "cat_gun_run_up_down", "Gun, running: aimed up and down (loops)",
         "The same run-and-gun aimed 45 degrees up (frames 1 to 8) and 45 degrees down (9 to 16), each a loop of two strides in eight drawings, the legs traced from every other frame of H6.",
         SIXTEEN, [H1, H2, "A", "Your approved W4", "Your approved H6", "Your approved H30"], frames(
             "TASK: the Cat running with his gun aimed 45 degrees up, then 45 degrees down, three-quarter side view facing right, the whole of him, matching the attached H30 in everything but the aim. Frames 1 to 8 are one loop aimed UP, frames 9 to 16 one loop aimed DOWN. In each, the legs, feet, hips, robe hem and tail are H6's odd frames in turn (H6 frames 1, 3, 5, 7, 9, 11, 13 and 15). " + GUNARM + ", the arm and gun locked on the 45-degree line through the whole loop, the head tipped to follow the aim.",
             [(4, "Up: H6 frame %d's legs; the gun aimed 45 degrees up, steady." % (2 * i - 1)) for i in range(1, 9)]
             + [(4, "Down: H6 frame %d's legs; the gun aimed 45 degrees down, steady." % (2 * i - 1)) for i in range(1, 9)]), ticks=64),
    card("H32", "armed", "gunner", "cat_gun_air", "Gun, in the air: level, up and down",
         "Shooting in the air: rising, at the top, falling and falling fast, each aimed level (row 1), 45 degrees up (row 2) and 45 degrees down (row 3). The legs and robe follow the jump H8.",
         TWELVE, [H1, H2, "A", "Your approved W4", "Your approved H8"], frames(
             "TASK: the Cat in the air with his gun, three-quarter side view facing right, the whole of him. Row 1 (frames 1 to 4) aimed level, row 2 (5 to 8) aimed 45 degrees up, row 3 (9 to 12) aimed 45 degrees down. In each row: rising (the legs, robe and tail of H8 frame 5), the top (H8 frame 8), falling (H8 frame 11) and falling fast (H8 frame 12). " + GUNARM + ", locked on the aim in every frame while the body and robe move.",
             [(4, "%s: %s, the gun %s." % (aim, part, line)) for aim, line in (("Level", "aimed straight ahead"), ("Up", "aimed 45 degrees up"), ("Down", "aimed 45 degrees down"))
              for part in ("rising, as H8 frame 5", "the top, as H8 frame 8", "falling, as H8 frame 11", "falling fast, as H8 frame 12")]), ticks=48),
    card("H33", "armed", "armed", "cat_bow_stand", "Bow, standing: draw, hold, loose; aimed up and down",
         "The whole of him, feet planted, with the Thornbow: raise and draw, hold at full draw, loose; then the full draw and the loose aimed 45 degrees up and down. Replaces H24 and H25 when he stands.",
         SIXTEEN, [H1, H2, "A", "Your approved W2", "Your approved H24"], frames(
             "TASK: the Cat shooting his bow standing, three-quarter side view facing right, the whole of him, his feet planted in a wide archer's stance. The bow is the Thornbow of the attached W2, held upright in his far paw at arm's length; his near paw draws the string to his cheek. The arrow is drawn on the string and leaves it on the loose. The poses of the upper body follow the attached H24, now with the whole body behind them: the hips turned side-on, the weight settling as he draws. Frames 1 to 4: raising and drawing. Frames 5 to 8: holding at full draw (a loop). Frames 9 to 10: the loose and recoil. Frames 11 to 13: full draw, loose and recoil aimed 45 degrees up. Frames 14 to 16: the same aimed 45 degrees down.",
             [
                 (5, "The bow coming up in his far paw, the stance widening, the near paw reaching for the string."),
                 (8, "Drawing: half way, the near elbow rising, the hips turning side-on."),
                 (8, "Drawing: nearly full, the near paw at his mouth."),
                 (8, "Full draw: the near paw at his cheek, the bow bent, the whole body still and braced (the clearest silhouette on the sheet)."),
                 (6, "Holding: a faint tremor in the bow arm, the robe stirring."),
                 (6, "Holding: the tremor the other way."),
                 (6, "Holding: the tail swaying behind."),
                 (6, "Holding, leading back into frame 5."),
                 (2, "The loose: the near paw flying open and back past the head, the string snapping forward, the arrow gone, the bow kicking."),
                 (6, "Recoil and lowering: the arms relaxing, the bow coming down."),
                 (6, "Up: full draw aimed 45 degrees up, the body leaning back a little."),
                 (2, "Up: the loose."),
                 (6, "Up: the recoil."),
                 (6, "Down: full draw aimed 45 degrees down, the knees bent, the head tipped down."),
                 (2, "Down: the loose."),
                 (6, "Down: the recoil."),
             ]), ticks=89),
    card("H34", "armed", "armed", "cat_bow_walk", "Bow, walking: draw, held at full draw, loose",
         "He walks at half speed while he draws: the walk H5, legs traced, with the bow coming up and drawn in the first step, held at full draw for two steps, and loosed mid-stride.",
         SIXTEEN, [H1, H2, "A", "Your approved W2", "Your approved H5", "Your approved H33"], frames(
             "TASK: the Cat walking with his bow, three-quarter side view facing right, the whole of him, the upper body matching the attached H33. His legs, feet, hips, robe hem and tail in each frame are the attached walk H5's frames as each line says. The bow is the Thornbow, held at arm's length in his far paw and steady while he walks: the body bobs under it. Frames 1 to 4: drawing as he takes a step. Frames 5 to 12: a loop of two steps at full draw. Frames 13 to 16: the loose mid-stride and the recoil.",
             [(4, "H5 frame %d's legs; %s." % (f, w)) for f, w in ((1, "the bow coming up, the near paw on the string"), (5, "drawing half way"), (9, "nearly full"), (13, "full draw"))]
             + [(6, "H5 frame %d's legs; held at full draw, steady." % f) for f in (1, 3, 5, 7, 9, 11, 13, 15)]
             + [(3, "H5 frame 1's legs; the loose, the near paw flying back, the arrow gone."), (4, "H5 frame 3's legs; the recoil."), (5, "H5 frame 5's legs; lowering the bow."), (6, "H5 frame 7's legs; the bow at his side.")]), ticks=82),
    card("H35", "armed", "armed", "cat_bow_walk_up_down_air", "Bow, walking aimed up and down; and in the air",
         "Frames 1 to 4 walking at full draw aimed up, 5 to 8 aimed down; frames 9 to 16 in the air: full draw and loose at each of level, up and down, rising and falling.",
         SIXTEEN, [H1, H2, "A", "Your approved W2", "Your approved H5", "Your approved H8", "Your approved H34"], frames(
             "TASK: the Cat with his bow, three-quarter side view facing right, the whole of him, matching the attached H34. Frames 1 to 4: walking at full draw aimed 45 degrees UP, the legs of H5 frames 1, 5, 9 and 13. Frames 5 to 8: the same aimed 45 degrees DOWN. Frames 9 to 16: in the air, the legs, robe and tail of the jump H8 as each line says.",
             [(6, "Walking, aimed up: H5 frame %d's legs." % f) for f in (1, 5, 9, 13)]
             + [(6, "Walking, aimed down: H5 frame %d's legs." % f) for f in (1, 5, 9, 13)]
             + [(4, "Air, level: full draw, rising (H8 frame 5)."), (4, "Air, level: full draw, falling (H8 frame 11)."), (3, "Air, level: the loose (H8 frame 8)."),
                (4, "Air, up: full draw aimed 45 degrees up (H8 frame 5)."), (3, "Air, up: the loose (H8 frame 8)."),
                (4, "Air, down: full draw aimed 45 degrees down (H8 frame 11)."), (3, "Air, down: the loose (H8 frame 11)."), (4, "Air: the recoil, the bow lowering (H8 frame 12).")]), ticks=77),
    card("H36", "armed", "armed", "cat_shield_stand", "Shield, standing: raise, guard, parry, lower",
         "The whole of him behind the Hatchplate, feet planted and braced: raise, hold the guard (a loop), the parry shove and lowering it. Replaces H28 when he stands.",
         SIXTEEN, [H1, H2, "A", "Your approved W2", "Your approved H28"], frames(
             "TASK: the Cat guarding with his shield standing, three-quarter side view facing right, the whole of him. The shield is the Hatchplate of the attached W2, held upright in front of him in his far paw. The upper body follows the attached H28, now with the whole body braced behind it: a low, wide stance, the near shoulder behind the plate, the weight forward. Frames 1 to 4: raising it. Frames 5 to 8: the guard (a loop). Frames 9 to 14: the parry. Frames 15 and 16: lowering it.",
             [
                 (2, "Raise: the shield swinging up in his far paw, the stance widening."), (2, "Raise: coming up in front of his chest, the knees bending."),
                 (2, "Raise: braced, the near shoulder behind it."), (3, "Raise: the guard pose: low and wide, the head low behind the plate's top edge."),
                 (6, "Guard: holding, braced."), (6, "Guard: the shoulders shifting under the weight."), (6, "Guard: a faint tremor."), (6, "Guard: leading back into frame 5."),
                 (1, "Parry: the shove: the shield driven forward hard, the back leg pushing, the whole body behind it (stretch)."),
                 (2, "Parry: at full extension, the plate tipped outward as it turns the blow aside."), (3, "Parry: the overshoot."),
                 (3, "Parry: pulling the shield back in."), (4, "Parry: bracing again."), (5, "Parry: back in the guard pose."),
                 (4, "Lower: the shield dropping to his side, the stance closing."), (5, "Lower: the shield at his side."),
             ]), ticks=60),
    card("H37", "armed", "armed", "cat_shield_walk_air", "Shield, walking and in the air",
         "Frames 1 to 8: walking behind the shield (a loop of two steps, the legs of H5); 9 and 10: the parry mid-step; 11 to 16: the guard and the parry in the air, rising and falling.",
         SIXTEEN, [H1, H2, "A", "Your approved W2", "Your approved H5", "Your approved H8", "Your approved H36"], frames(
             "TASK: the Cat with his shield, three-quarter side view facing right, the whole of him, the upper body matching the attached H36's guard. Frames 1 to 8: walking slowly behind the raised shield, a loop of two steps, the legs of H5 as each line says; the shield stays steady while he walks. Frames 9 and 10: the parry shove taken mid-step. Frames 11 to 16: in the air, the legs, robe and tail of the jump H8 as each line says.",
             [(6, "Walking behind the shield: H5 frame %d's legs." % f) for f in (1, 3, 5, 7, 9, 11, 13, 15)]
             + [(1, "The parry mid-step, H5 frame 1's legs: the shield shoved forward."), (4, "Back behind the shield, H5 frame 3's legs.")]
             + [(4, "Air: guarding, rising (H8 frame 5)."), (4, "Air: guarding at the top (H8 frame 8)."), (4, "Air: guarding, falling (H8 frame 11)."),
                (1, "Air: the parry shove (H8 frame 8)."), (3, "Air: the parry's overshoot (H8 frame 8)."), (4, "Air: back in the guard, falling (H8 frame 12).")]), ticks=73),
]

# ---- The weapons ---------------------------------------------------------------------------
CARDS += [
    card("W1", "weapons", "weapon", "cat_swords", "The swords",
         "Every sword he can find, one image each. The game puts the one he has into his hand along the stand-in blade's line, so they can be any shape. Each also serves as its pickup and icon.",
         EIGHT, ["A", H1], views(
             "TASK: the Cat's six swords, one per cell, each lying flat, pointing right, its grip toward the left. In each, put a small pure red #FF0000 dot (8 px) at the middle of the grip where his fist closes and a small pure blue #0000FF dot (8 px) at the very tip. Cells 7 and 8 stay empty.",
             [
                 "The Wakeblade, a cleaver: a huge, blocky slab of worn grey steel with a squared, angled tip, a small inset screen panel near the guard, a glowing edge (pure white), a dark wrapped grip and a ring pommel. 135 px long from the pommel to the tip.",
                 "The Gutting Rasp: a heavy blade with a saw-toothed edge like a salvaged rasp, rust in the teeth, the teeth lit white. 130 px long.",
                 "The Mire Fang: a hooked, curved blade like a long fang, its inner edge lit white, a stained grip. 130 px long.",
                 "The Slagbrand: a thick blade of rough dark iron, cracked down its middle, the cracks lit white like hot metal inside. 140 px long.",
                 "The Longarm: a long, slender blade on a longer grip, a third longer than the others: 180 px long.",
                 "The Backbiter: a short, wicked dagger with a reverse curve, its edge lit white. 90 px long.",
                 "Empty.",
                 "Empty.",
             ]), game="Each scaled to 0.41, like him", model=True),
    card("W2", "weapons", "weapon", "cat_offhand", "The bows, guns and shields",
         "The off-hand weapons, one image each. The bow, gun and shield sheets show the first of each; the others are tinted from it in the game. Each also serves as its pickup and icon.",
         EIGHT, ["A", H1], views(
             "TASK: the Cat's off-hand weapons, one per cell. The bows stand upright with the string on the left; the guns point right; the shields stand upright, seen from the front. In each, put a small pure red #FF0000 dot (8 px) where his hand holds it.",
             [
                 "The Thornbow: a short recurve bow of dark steel, its limbs ribbed like springs, a thin line of white light along each limb, a taut string. 150 px tall.",
                 "The Bramblebow: the same bow with barbed hooks along the limbs.",
                 "The Mirebow: the same bow, the steel stained dark and wrapped in rags.",
                 "The Twinstring: the same bow with two strings.",
                 "The Emberlock: a heavy two-barrel hand cannon of dark steel with a short grip, white-lit vents along the barrels. 90 px long.",
                 "The Slaglock: the same hand cannon, its barrels cracked and lit white from inside like hot metal.",
                 "The Hatchplate: a tall rectangular shield cut from a station hatch, rivets round the edge, a white-lit seam across it, a handle on the back. 165 px tall.",
                 "The Thornplate: the same shield with steel teeth along its front edge.",
             ]), game="Each scaled to 0.41, like him", model=True),
    card("W3", "weapons", "weapon", "cat_sigils_flask", "The sigils and the flask",
         "The three sigils (rune discs of light the game shows in the rift's circle when he casts) and the flask he drinks from.",
         EIGHT, ["A", H1], views(
             "TASK: three sigils and a flask, one per cell, each centred. Cells 5 to 8 stay empty.",
             [
                 "The Cinder Sigil: a rune disc of pure white light, 40 px across: a ring of small angular glyphs around a spark, flat and graphic, no halo.",
                 "The Pyre Sigil: the same disc with flame-like glyphs.",
                 "The Blight Sigil: the same disc with dripping, crooked glyphs.",
                 "The flask: a small, dented steel flask with a cap on a short chain and a glowing window (pure white) showing the liquid inside, a leather strap round it. 30 px tall.",
                 "Empty.",
                 "Empty.",
                 "Empty.",
                 "Empty.",
             ]), game="Each scaled to 0.41, like him", model=True),
    card("W4", "weapons", "weapon", "cat_emberlock", "The Emberlock, rebuilt: big and mean",
         "The gun redrawn as a badass, OVERSIZED hand cannon: nearly as long as he is tall, absurdly heavy, and he swings it one-handed anyway. It is the first thing you see on screen. The whole-body gun cards (H29 to H32) attach it.",
         EIGHT, ["A", H1], views(
             "TASK: the Cat's gun, the Emberlock, rebuilt, one view per cell. It is a HUGE, OVERSIZED hand cannon, exaggerated on purpose like the signature weapon of an action-game hero: 180 px long from the back of the grip to the muzzle (90 percent of his height: nearly as long as he is tall), 66 px tall at the drum, the barrels as thick as his thigh, the muzzle as wide as his head is tall from the nose to the chin. It is far too big for him, and that is the point. A chunky, top-heavy, brutal silhouette that reads instantly even at a small size: a heavy revolving drum with six chambers lit white from inside; two stacked square-cut barrels with a slotted muzzle brake at the front; white-lit heat vents along the top of the barrels; a raised rail and sight on top; a big hammer at the back; a thick angled grip wrapped in dark cloth with a brass pommel; worn dark gunmetal (#3A3D44, shadow #24262B) with brass rivets (#B08A4A) and scratches. It looks dangerous, heavy and well used: a cannon with a grip, never a toy, never a normal-sized pistol. Cells 1, 2 and 4 are drawn at this same size, the gun alone in the cell.",
             [
                 "The Emberlock, side view, pointing right, the grip down and to the left. Put a small pure red #FF0000 dot (8 px) where his paw holds the grip and a pure blue #0000FF dot (8 px) 6 px in front of the muzzle.",
                 "The Slaglock: the same gun, its barrels and drum cracked and lit white from inside like cooling metal, the dots as in cell 1.",
                 "SIZE CHECK: the Cat standing in his stance (as in image A, at his usual 200 px, his feet at the left of the cell so the gun fits) holding the Emberlock out at arm's length to the right in his far paw, level, his near paw clenched at his side: the gun is nearly as long as he is tall and almost as tall at the drum as his head, the first thing you see, and he holds it steady anyway.",
                 "The Emberlock seen three-quarters from the front, pointing toward the viewer and to the right, so its bulk and the drum read.",
                 "Empty.", "Empty.", "Empty.", "Empty.",
             ]), game="Scaled to 0.41, like him: about 74 px long in the game, against his 82 px"),
]

# ---- Effects -----------------------------------------------------------------------------
CARDS += [
    card("X1", "fx", "fx", "cat_trails", "Trails for the strikes",
         "The painted trails that play over each strike's smear and contact frames, in white for the game to tint and light: three cells for each ground strike and three for the air strikes.",
         TWELVE, [H1, "Your approved H17", "Your approved H18", "Your approved H19"], views(
             "TASK: slash trails, one per cell, each the arc the blade's tip travels in the attached strike sheets, as seen from the side with him facing right (he is not drawn). The arc's centre (his shoulder) is at x = 256, y = 300 in every cell.",
             [
                 "Strike 1, the release: a thin crescent arc from 11 to 2 o'clock, 150 px from the centre, sharp at its leading end.",
                 "Strike 1, contact: the full crescent from 11 to 4 o'clock, thick in the middle.",
                 "Strike 1, fading: the crescent breaking up into wisps along its trailing half.",
                 "Strike 2, the release: a rising crescent from 4 to 1 o'clock.",
                 "Strike 2, contact: the full rising crescent from 5 to 12 o'clock.",
                 "Strike 2, fading.",
                 "Strike 3, the release: a broad, heavy crescent from 12 to 3 o'clock.",
                 "Strike 3, impact: the full heavy crescent from 11 to half past 4, ending in a burst where it meets the floor at y = 430.",
                 "Strike 3, fading: the crescent breaking up, the burst scattering.",
                 "Air strikes, a flat crescent from 11 to 4 o'clock.",
                 "Air strikes, a rising crescent from 4 to 12 o'clock.",
                 "Air strikes, fading wisps.",
             ]), game="Tinted per sword and lit by the game", model=False),
    card("X2", "fx", "fx", "cat_materialise", "Ember-light: a weapon forming and fading",
         "The flicker of ember-light the game plays where a weapon appears in his hand and where it fades away after.",
         EIGHT, [H1], views(
             "TASK: a weapon forming out of ember-light and fading back into it, one stage per cell, centred, as a horizontal shape about 150 px long (a blade's size) pointing right. Painted in white only.",
             [
                 "Forming: a few scattered motes of light drawn toward a line.",
                 "Forming: the motes joining into a broken, flickering outline of a blade.",
                 "Forming: a bright, solid line with sparks peeling off it.",
                 "Formed: a clean bright edge with a last few sparks.",
                 "Fading: the edge cracking into fragments.",
                 "Fading: the fragments drifting apart.",
                 "Fading: motes scattering upward.",
                 "Gone: a last few faint motes.",
             ]), game="Tinted gold, lit by the game", model=False),
]


# ---- The shared rules every prompt carries (book.js adds them when a prompt is copied) ----
# {outline}, {canvas}, {cell}, {rows}, {place} and {clear} are filled in per card.
TEXT = {
    "store": "emberwake-hero-motion-book",
    "rules": [
        "STYLE AND TECHNICAL RULES (they apply to everything in this request)",
        "Project: \"Emberwake\", an original 2D side-view roguelite action-platformer for the browser, set in a derelict deep-space station: rusted decks, overgrown heaths, drowned hollows and fens, lit by embers and ghost-light. These images become the game's animation frames of its hero, the Cat, a sturdy black cat in an open wine-red robe, so the technical rules matter as much as the look.",
        "",
        "Look",
        "- A clean, hand-inked, cel-shaded 2D illustration matching the attached design (image A) in every shape, colour and detail: bold, even dark outlines, flat colour fills with one hard-edged shadow tone per colour and at most a small highlight, simple shapes that read at a small size. No soft gradients, airbrushing or texture. NOT pixel art: no pixel grid, no blocky pixels, no dithering.",
        "- A dark outline #0E0D12 round the whole figure and its main shapes, one even weight: {outline}.",
        "- View: an orthographic camera, like a 2D platformer: no perspective, no camera tilt, no floor plane. He faces right in a three-quarter view, exactly as in attached image A: his body turned about halfway between a pure profile and facing the viewer, so the viewer sees his chest and the gold ring, both shoulders, both arms, both legs and both feet, while the head looks ahead to the right. Keep that same turn in every frame unless a frame says he turns further toward or away from the viewer.",
        "- Even, neutral light from the front. No cast shadows, no ground shadows, no rim light, no glow, no bloom: the game adds all light.",
        "- Colours: his design's own: black fur, the wine-red robe (#852A37), the gold ring (#FAD75C) and the pale gold eyes. Never use pure green #00FF00, pure red #FF0000, pure blue #0000FF or pure magenta #FF00FF anywhere on him: the game reserves them as markers.",
        "",
        "Canvas",
        "- Exact canvas: {canvas}.",
        "- Background: fully transparent (alpha) PNG. Never paint a checkerboard, paper texture, white or a scene behind him. If transparency is impossible, use one flat pure blue #0000FF background with no gradient, noise, shadow or glow.",
        "- No grid lines, frames, borders, labels, numbers, captions, swatches, logos, signatures or watermarks. No text of any kind.",
        "- No other characters, creatures or scenery.",
    ],
    "motion": [
        "THE MOTION STANDARD: TOP-TIER, VERY FLUID (this matters most: stiff sheets are rejected)",
        "- These frames play in order at 60 frames per second. The number before each frame is how many ticks (sixtieths of a second) it shows for.",
        "- Every frame is a new drawing: no two frames on the sheet are copies, even in a held pose. In a hold something still moves: the breath, the robe's hem, the tail's tip, an ear.",
        "- In-betweens: each frame sits between its neighbours. Apart from the one smear frame, no part of him jumps more than about a quarter of his height from one frame to the next.",
        "- Ease in and out: frames bunch up where a motion starts and stops and spread out in its fast middle. In a strike the fastest frame is one deliberate painted smear of the blade and arm, part of the drawing, not a blur over everything.",
        "- Overlap and follow-through: the robe's hem, its wide sleeves and the tail lag one or two frames behind his body and overshoot when it stops; the ears flick a frame late on sharp moves. They are what makes him read as fluid at game size.",
        "- Weight: he is stocky and grounded but quick: snappy on take-offs and turns, with heavy weight on landings and strikes. Squash on landings and impacts, stretch on take-offs and lunges, keeping the volume the same.",
        "- Arcs: the head, paws, feet, the tail's tip and the blade's tip travel on curves, never in straight lines.",
        "- Legs: both legs read as two separate shapes in every frame. Never let one leg hide behind the other, even standing still.",
        "- Silhouette: every key pose reads if filled solid black.",
        "- Strikes have five phases: a wind-up that reads clearly (the clearest silhouette on the sheet), a smear on release, contact at full extension, an overshoot past balance, and a recovery.",
        "- Loops: the last frame leads back into the first without a hitch, as if the sheet went round forever.",
    ],
    "styleLock": [
        "MATCH HIS DESIGN",
        "- Image A is canon: his shapes, proportions, colours and details exactly, and its pose is canon for his view and how he stands. When the approved model sheet H1 is attached, match it for his view and size.",
        "- Draw him by hand in image A's inked, cel-shaded style. Do not build him from vector shapes or repeated copies of one part, never add soft painted shading, and never turn him into pixel art.",
    ],
    "fxLock": [
        "EFFECTS RULES",
        "- Paint every effect as flat, graphic cel-style shapes in white and pale grey (#FFFFFF to #C8CCD2), with crisp edges and one paler inner tone, on a fully transparent canvas: the game tints and lights each one (each sword's own colour, gold for his ember-light).",
        "- Bold, simple shapes like the hero's inked style: not airbrushed clouds, not photographic light.",
        "- Only the effect: no character, no weapon, no outlines, no background.",
    ],
    "sheet": [
        "SHEET RULES",
        "- Cells are {cell}×{cell} px: 4 columns × {rows} rows. One frame per cell, left to right, top to bottom, in the order listed.",
        "- One fixed camera, the same scale in every cell. He faces RIGHT in every cell unless a frame says otherwise.",
        "- {place}. Moves across the room show as poses, not as travel across the cell: the game moves him.",
        "- Nothing crosses a cell edge; keep {clear} px clear.",
    ],
}
