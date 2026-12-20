"""The cards of the hero's Motion Book (Ghost Tech), as data.

build_hero_book.py turns them into docs/prompt-book/hero-motion-book.html.
Rebuild after changing a card:

    python3 tools/book/build_hero_book.py

The creative lead's direction (20 December 2026): the hero is their Ghost
Tech design (docs/prompt-book/hero-attach/A-ghost-tech.webp), painted at full
detail, not pixel art, and animated to a top-tier standard in everything she
does. She moves empty-handed; a weapon appears only for the action that uses
it. She keeps moving while she uses the bow, gun, sigil and shield, as the
game plays now.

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

GAME = "Scaled to 0.41 in the game: she stands 82 px tall"
REF = "Reference only"
LINE = "4 px at this canvas size"

_BODY = [
    "- A tall, slender woman, a ghost technician: lean and long-legged, quiet and precise in how she moves, light on her feet but with real weight when she lands or strikes.",
    "- Size: about 200 px tall from the boot soles to the top of the hood when standing upright, at this cell size. The same size in every cell.",
    "- Hood: a deep, pointed hood of worn charcoal-plum cloth (#634B5A, shadow #4A3545, a few paler worn patches), its peak standing up and back. Inside it there is no face: a smooth, glossy magenta visor (#DC4BB3, darker edge #683E51, one small pale highlight) on a dark, faceless head. The visor is the one bright thing on her.",
    "- Cloak: a heavy, worn cream cloth (#DDB29D, folds #AE8682, deep folds #8B6368), wrapped as a thick cowl around her neck and over her shoulders, then hanging long down her back to below the knee. Its hem is ragged and torn, with metal grommets along the edge, and its lining shows a faint magenta-plum (#683E51). It is the part of her that moves most: it trails, swings, lifts and settles after every move.",
    "- Body: a fitted charcoal-plum body suit (#4D3D4D, darks #312130) with panel seams down the arms and legs.",
    "- Straps: brown leather straps with brass buckles across the chest and over one shoulder, a belt at the waist with two leather pouches on the hip, a strap around each thigh, dark cuffs at the wrists.",
    "- Hands: her near hand (the one toward the viewer) is a skeletal metal hand, bare steel finger bones (#B8B0B8 with dark joints) below a dark wrist cuff. Her far hand is a dark gloved hand.",
    "- Boots: heavy charcoal-plum combat boots with thick treaded soles and a strap and buckle at the ankle.",
    "- Her stance when standing (the idle, and every pose that settles into it), exactly as in attached image A: upright and tall, the legs nearly straight, the feet apart a little wider than her shoulders, the far foot forward (to the right) and the near foot back, both boots pointing right and flat on the ground, the weight centred. Both arms hang loose at her sides with the hands open, the near (skeletal) hand partly under the cloak, which drapes over the near shoulder and hangs long behind her. The hood is turned to the right, the visor looking ahead and a little up. Both legs and both boots are always clearly visible side by side, never one hidden behind the other.",
]

_NEVER = "- Never: a face, a mouth, hair or skin showing, a different cloak colour, a weapon on her back or belt, a sheath, pixel art, a pixel grid or dithering."

WHO = {
    "hero": {
        "place": "The point between her feet when standing is at x = 256, y = 430 in every cell, and her boot soles rest on that line; her body stays centred on x = 256",
        "text": [
            "THE CHARACTER: THE GHOST TECH (match attached image A for her whole design: shapes, proportions, colours and details; its pose is also the view she is drawn in and how she stands; image B shows the same design holding her cleaver. When the approved model sheet H1 is attached, match it exactly)",
        ] + _BODY + [
            "- NO WEAPON: in this sheet she carries nothing. Both hands are empty. No sword, no bow, no gun, nothing on her back or belt.",
            _NEVER,
        ],
    },
    "striker": {
        "place": "The point between her feet when standing is at x = 256, y = 430 in every cell, and her boot soles rest on that line; her body stays centred on x = 256. Lunges show as the feet spreading and the body leaning, never as the body travelling across the cell",
        "text": [
            "THE CHARACTER: THE GHOST TECH (match attached image A for her whole design, her view and her stance; when the approved model sheet H1 is attached, match it exactly)",
        ] + _BODY + [
            "- THE STAND-IN BLADE: in every frame of this sheet she holds a stand-in, not a real sword: a perfectly straight flat bar of pure green #00FF00, 135 px long and 14 px wide, with square ends, no outline, no shading and no texture, like a placeholder in a storyboard. Its grip end is in her near (skeletal) hand, with her fingers drawn wrapped over it; the other end is the tip. It never bends, never changes length and never vanishes, except in the one smear frame, where it becomes one flat smear shape of the same pure green. Where her body passes in front of it, draw her body over it; where it passes in front of her, draw it over her. The game replaces it with whichever sword she has, so draw no real sword and never use that green anywhere else.",
            "- Clock directions for the stand-in blade (from the hand to the tip): 12 = straight up, 3 = straight ahead to the right, 6 = straight down, 9 = straight behind.",
            _NEVER,
        ],
    },
    "shooter": {
        "place": "Draw her from the belt up only, with nothing below the belt: the game puts this over the legs of whatever she is doing (standing, walking, running or jumping). Her belt is a clear, level band whose middle is at x = 256, y = 330 in every cell, and it stays there",
        "text": [
            "THE CHARACTER: THE GHOST TECH, FROM THE BELT UP (match attached image A for her whole design and her view; when the approved model sheet H1 is attached, match it exactly)",
        ] + _BODY + [
            "- Only her upper body: hood, cowl, cloak from the shoulders (its long back panel cut off level with the belt), torso, arms and belt. No hips, legs or boots.",
            "- The off-hand weapon the card names is held in her FAR hand, the arm extended forward past her body so it reads against the background. Her near (skeletal) hand helps where the card says (it draws the bow's string). Draw that weapon as the card describes, and nothing else in her hands.",
            _NEVER,
        ],
    },
    "weapon": {
        "place": "",
        "text": [
            "THE WEAPONS: the Ghost Tech's arms, in the same painted style as her design (image B shows her cleaver, the Wakeblade). Salvaged station hardware: worn grey steel and dark metal, scuffed and chipped, dark wrapped grips, brass rivets, small tech details.",
            "- Paint every part that glows (edges, lights, small screens, runes) in pure white #FFFFFF with no halo: the game lights and tints them per weapon.",
            "- One weapon per cell, lying flat and pointing straight to the right, its grip toward the left, centred in the cell, at the same scale as her (one cell of the game is 118 px at this size). Nothing else in the cell.",
        ],
    },
    "fx": {"place": "", "text": []},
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
    card("H1", "keys", "hero", "ghost_model", "Model sheet: the Ghost Tech in her game view",
         "Turns your design into the view every animation uses (facing right, turned a little toward the viewer so both legs show), at the game's scale. Approve it first: every other card attaches it.",
         EIGHT, ["A", "B"], views(
             "TASK: a model sheet of the Ghost Tech, one view per cell, all at the same scale with the feet on the same ground line. Three-quarter side view facing right unless a cell says otherwise. No weapon in any cell.",
             [
                 "Standing at ease in her stance, exactly the pose and view of image A: three-quarter side view facing right, the far foot forward and the near foot back, both legs and both boots clearly visible side by side, the arms hanging loose, the cloak draped over the near shoulder and hanging long behind.",
                 "Standing, seen from directly behind: the hood's peak, the cowl and the long cloak with its ragged, grommeted hem. (The ladder is climbed in this view.)",
                 "Standing, seen from directly in front: the visor, the cowl, the straps and buckles, both hands (the skeletal one on the left of the image).",
                 "Mid-stride in a walk, so the boots, the thigh straps and the cloak's swing read.",
                 "Crouched low with one hand on the floor, as after a hard landing.",
                 "Both arms raised overhead, the cloak lifting off her back.",
                 "The near (skeletal) hand reaching forward, palm open, fingers spread, so its bones read clearly.",
                 "Falling, legs reaching down, the cloak and hood blown up and back.",
             ]), game=REF, model=True, pilot=True),
    card("H2", "keys", "striker", "ghost_keys", "Key poses: the moves that matter most",
         "Locks how she moves before the full sheets: the idle, the run, a jump, the roll, two strike poses with the stand-in blade and a bow draw. Approve it after H1; the animation cards attach both.",
         EIGHT, [H1, "A", "B"], views(
             "TASK: a key-pose sheet of the Ghost Tech in three-quarter side view facing right, one pose per cell, all at the same scale, the feet on the same ground line where she is grounded. Cells 1 to 5 and 8: no weapon, both hands empty (ignore the stand-in blade rule for them). Cells 6 and 7: the stand-in blade in her near hand.",
             [
                 "The idle: standing in her stance, the pose of image A: the far foot forward and the near foot back so both legs and both boots show, the weight centred, both arms hanging loose with the hands open, the hood turned right and looking a little up, the cloak hanging.",
                 "The run, passing position: leaning forward about 25 degrees, the near leg driving forward under her, both arms pumping with the hands loose, the cloak streaming flat behind her.",
                 "The run, contact position: the front boot reaching far ahead, heel to the ground, the back leg extended, the arms opposite to the legs, the cloak rippling.",
                 "The top of a jump: the knees tucked up, the body opening out, the arms spread for balance, the cloak lifting and floating above her back.",
                 "The roll, tucked: curled into a tight ball on her shoulder, the hood tucked to her chest, the cloak wrapped around her (no taller than 100 px).",
                 "Strike 1's wind-up: the stand-in blade cocked high over her back shoulder at half past 10, the elbow high, the weight on the back foot, the torso turned slightly away.",
                 "Strike 3's wind-up: both hands on the stand-in blade, raised straight overhead and tipped back to 11 o'clock, the body tall and arched back, the front knee lifting.",
                 "Drawing a bow, from the belt up: the far arm extended forward holding a short recurve bow upright, the near (skeletal) hand drawing the string back to the visor, the shoulders square. Draw the bow simply, in dark steel.",
             ]), game=REF, model=True),
]

# ---- Movement, empty-handed -----------------------------------------------------------
CARDS += [
    card("H3", "move", "hero", "ghost_idle", "Idle (loop): breathing, alive",
         "Standing at rest, never frozen: breathing under the cowl, the weight easing between the feet, the cloak stirring, the skeletal fingers flexing once. 16 drawings, 128 ticks.",
         SIXTEEN, [H1, H2, "A"], frames(
             "TASK: the Ghost Tech's idle, a seamless loop, three-quarter side view facing right. She stands easy, both hands empty. Calm and alive: something moves in every frame.",
             [
                 (8, "At rest in her stance (the idle key pose of H2, the pose of image A: the far foot forward, the near foot back, both legs showing), breathing in: the chest and the cowl rising a little."),
                 (8, "Still breathing in: the shoulders lifting, the cloak's back panel swelling slightly."),
                 (8, "Top of the breath: the hood tilting up a degree or two."),
                 (8, "Breathing out: the shoulders settling, the cloak hem swaying back."),
                 (8, "The weight easing onto the back foot, the hips shifting a few pixels."),
                 (8, "The near (skeletal) hand's fingers curling slowly."),
                 (8, "The fingers closed into a loose fist."),
                 (8, "The fingers opening again, one after another."),
                 (8, "Low point of the breath: the cowl at its lowest, the hood dipping a little."),
                 (8, "Breathing in again; the cloak hem swaying the other way."),
                 (8, "The weight easing back to the middle."),
                 (8, "The hood turning a few degrees toward the viewer, as if listening."),
                 (8, "The hood turning back to face right."),
                 (8, "The far hand's fingers flexing at her side."),
                 (8, "The cloak settling; the breath rising."),
                 (8, "Leading back into frame 1."),
             ]), ticks=128),
    card("H4", "move", "hero", "ghost_idle_break", "Idle break: looking back, the hand",
         "Plays now and then from the idle: she glances back over her shoulder, then lifts the skeletal hand and turns it, flexing its fingers. Starts and ends on the idle's first frame. 16 drawings, 128 ticks.",
         SIXTEEN, [H1, H2, "A"], frames(
             "TASK: a one-off idle variation of the Ghost Tech, three-quarter side view facing right, no weapon. Frame 1 and frame 16 must match frame 1 of the idle (H3).",
             [
                 (8, "The idle pose."),
                 (8, "The hood starting to turn back over the far shoulder."),
                 (8, "Looking back: the visor turned toward the left edge of the cell, the cowl twisting."),
                 (10, "Holding the look back; the cloak swaying."),
                 (8, "The hood turning back toward the right."),
                 (6, "Facing right again, the near hand starting to rise."),
                 (6, "The skeletal hand raised in front of her chest, palm toward her."),
                 (8, "The hand turning: the back of the hand toward her."),
                 (8, "The fingers spreading wide."),
                 (8, "The fingers closing one after another into a fist."),
                 (8, "The fist tightening; the visor tilted down at it."),
                 (8, "The hand opening and lowering."),
                 (8, "The hand back at her side; the hood lifting level."),
                 (8, "The shoulders settling."),
                 (8, "The cloak settling."),
                 (10, "The idle pose, as frame 1."),
             ]), ticks=128),
    card("H5", "move", "hero", "ghost_walk", "Walk (loop): when she aims",
         "A purposeful, steady walk: she walks at half speed while drawing the bow, holding a cast or guarding, and the off-hand sheets are laid over these legs. Two steps, 16 drawings, 48 ticks (the game matches it to her speed).",
         SIXTEEN, [H1, H2, "A"], frames(
             "TASK: the Ghost Tech walking, a seamless loop of two steps, three-quarter side view facing right, no weapon. A steady, purposeful walk, upright with a slight forward lean, the arms swinging easily opposite to the legs, the cloak swinging and lagging behind. Keep the belt clear and level in every frame: the game cuts her there.",
             [
                 (3, "Contact: the near boot heel touching down ahead, the far leg behind, the far arm forward."),
                 (3, "Loading: the weight coming onto the near foot, the knee bending."),
                 (3, "Down: the lowest point, the cloak dipping."),
                 (3, "Passing: the far leg swinging past the near one."),
                 (3, "Up: rising onto the near toes, the highest point."),
                 (3, "The far leg reaching forward."),
                 (3, "The far heel about to touch down; the cloak swinging back."),
                 (3, "Nearly contact on the far side."),
                 (3, "Contact: the far boot heel touching down ahead, the near arm forward."),
                 (3, "Loading onto the far foot."),
                 (3, "Down: the lowest point."),
                 (3, "Passing: the near leg swinging past."),
                 (3, "Up: rising onto the far toes."),
                 (3, "The near leg reaching forward."),
                 (3, "The near heel about to touch down."),
                 (3, "Leading back into frame 1."),
             ]), ticks=48),
    card("H6", "move", "hero", "ghost_run", "Run (loop): fast and light",
         "A full sprint: leaning forward, arms pumping, long strides, the cloak streaming flat behind and rippling. Two strides, 16 drawings, 32 ticks (the game matches it to her speed, about 10 cells a second).",
         SIXTEEN, [H1, H2, "A"], frames(
             "TASK: the Ghost Tech running, a seamless loop of two strides, three-quarter side view facing right, no weapon. A fast, athletic sprint: the torso leaning forward about 25 degrees, the arms pumping hard with loose hands, long strides with a clear flight phase, the hood steady, the cloak streaming flat behind her and rippling along its ragged hem. Keep the belt clear and level in every frame: the game cuts her there.",
             [
                 (2, "Contact: the near boot reaching far ahead, heel just touching the ground line, the far leg extended behind, the far arm forward."),
                 (2, "Down: the weight landing on the near foot, the knee bent deep, the body at its lowest (a little squash), the cloak dipping."),
                 (2, "Passing low: the far leg swinging forward under her."),
                 (2, "Passing: the far knee driving forward, the near leg pushing back."),
                 (2, "Push-off: the near toes leaving the ground, the body rising (a little stretch)."),
                 (2, "Flight: both feet off the ground, the far knee high in front, the cloak lifting."),
                 (2, "Flight, the far leg reaching forward."),
                 (2, "About to land on the far foot; the cloak cracking like a flag."),
                 (2, "Contact on the far side: the far boot ahead, the near leg behind, the near arm forward."),
                 (2, "Down on the far foot, at the lowest point."),
                 (2, "Passing low: the near leg swinging forward."),
                 (2, "Passing: the near knee driving forward."),
                 (2, "Push-off from the far toes."),
                 (2, "Flight, the near knee high in front."),
                 (2, "Flight, the near leg reaching forward."),
                 (2, "Leading back into frame 1."),
             ]), ticks=32),
    card("H7", "move", "hero", "ghost_run_start_stop_turn", "Run start, skid stop and turn",
         "Three short pieces on one sheet: pushing off from standing into the run, braking from a full run into the idle with a skid and the cloak swinging past her, and reversing in the middle of a run.",
         SIXTEEN, [H1, H2, "A"], frames(
             "TASK: three short animations of the Ghost Tech, three-quarter side view facing right, no weapon. Frames 1 to 5: the start, from the idle into the run's contact pose (H6 frame 1). Frames 6 to 11: the stop, from the run into the idle (H3 frame 1). Frames 12 to 16: the turn, running right, planting, and pushing off running LEFT (frames 15 and 16 face left).",
             [
                 (2, "Start: the idle, the weight dropping forward, a small anticipation crouch."),
                 (2, "Start: leaning hard forward, the far foot pushing off, the near knee driving up."),
                 (2, "Start: the first stride, the arms pumping, the cloak beginning to trail."),
                 (2, "Start: the second stride, the lean deepening."),
                 (2, "Start: arriving in the run's contact pose; the cloak streaming."),
                 (3, "Stop: the near foot planted far ahead and skidding, the body leaning back, the arms out for balance."),
                 (3, "Stop: sliding, the back knee bending deep, the cloak swinging forward past her shoulders."),
                 (3, "Stop: the slide ending, the cloak at its furthest forward."),
                 (3, "Stop: rising, the cloak falling back down."),
                 (4, "Stop: nearly upright, the cloak settling against her back."),
                 (4, "Stop: arriving in the idle pose."),
                 (2, "Turn: running right, the near foot planting hard ahead, the body leaning back against the speed."),
                 (2, "Turn: pivoting on the planted foot, the hood turning toward the viewer, the cloak swinging round."),
                 (3, "Turn: facing the viewer mid-pivot, the weight low, the cloak flaring out wide."),
                 (3, "Turn: now facing LEFT, pushing off, the cloak sweeping across behind her."),
                 (2, "Turn: facing left, the first stride of the run to the left."),
             ]), ticks=42),
    card("H8", "move", "hero", "ghost_jump", "Jump: take-off, rise, top, fall and landing",
         "The whole jump on one sheet. The rise and the fall loop for as long as she is going up or coming down; the game picks each part by her speed.",
         SIXTEEN, [H1, H2, "A"], frames(
             "TASK: the Ghost Tech's jump, three-quarter side view facing right, no weapon. Frames 1 to 3: the take-off from a stand. Frames 4 to 6: rising (a loop). Frames 7 to 10: the top, turning over. Frames 11 to 13: falling (a loop). Frames 14 to 16: a light landing back into the idle. Keep the belt clear and level: the game cuts her there. In the air keep the same feet position as if the ground were still there.",
             [
                 (2, "Take-off: a quick crouch, the arms swinging back, the cloak dipping."),
                 (2, "Take-off: springing up, the legs straightening, the arms swinging up (stretch)."),
                 (2, "Take-off: the toes leaving the ground, the cloak dragging down behind."),
                 (4, "Rising: the knees coming up, the arms raised, the cloak trailing down below her."),
                 (4, "Rising: the knees higher, the cloak streaming straight down."),
                 (4, "Rising: as frame 4 with the cloak's hem rippling, leading back into frame 4."),
                 (3, "Top: slowing, the knees tucked, the cloak starting to lift."),
                 (3, "Top: weightless, the body opening out, the arms spread, the cloak floating level with her shoulders."),
                 (3, "Top: starting to fall, the legs reaching down, the cloak rising above her back."),
                 (3, "Top: falling, the hood tipping forward, the cloak lifting higher."),
                 (4, "Falling: the legs reaching down, the arms up and out, the cloak and hood blown up and back."),
                 (4, "Falling: the cloak flapping higher."),
                 (4, "Falling: the cloak flapping, leading back into frame 11."),
                 (3, "Landing: the boots touching down, the knees bending (squash), the arms dropping, the cloak still up."),
                 (3, "Landing: at the lowest point, the cloak falling onto her back."),
                 (4, "Landing: rising back into the idle pose, the cloak settling."),
             ]), ticks=52),
    card("H9", "move", "hero", "ghost_air_jump_dash", "Air jump and air dash",
         "The second jump in mid-air, a tucked forward flip with a kick of the legs, and the dodge in the air, a fast flat lunge forward.",
         SIXTEEN, [H1, H2, "A"], frames(
             "TASK: two animations of the Ghost Tech in the air, three-quarter side view facing right, no weapon. Frames 1 to 10: the air jump, a full forward flip, from falling back into rising. Frames 11 to 16: the air dash, a fast horizontal lunge forward.",
             [
                 (2, "Air jump: falling, then a sharp tuck begins, the knees snapping up, the cloak whipping up."),
                 (2, "Air jump: tucked tight, rotating forward a quarter turn, the hood leading."),
                 (2, "Air jump: upside down at the half turn, the cloak spiralling round her."),
                 (2, "Air jump: three quarters round, the boots coming over the top."),
                 (2, "Air jump: almost upright again, the legs kicking out downward hard."),
                 (2, "Air jump: upright, the legs extended down from the kick, the arms up (stretch), the cloak trailing below."),
                 (3, "Air jump: rising fast, the knees drawing up."),
                 (3, "Air jump: rising, the cloak streaming down behind."),
                 (3, "Air jump: slowing toward the top."),
                 (3, "Air jump: arriving in the rising pose (H8 frame 4)."),
                 (1, "Air dash: a sharp anticipation, the body coiling back, the knees up."),
                 (2, "Air dash: launched forward, the body nearly horizontal, the leading arm forward, the legs trailing straight back, the cloak flat out behind (stretch)."),
                 (2, "Air dash: holding the flat lunge, the cloak's hem snapping."),
                 (2, "Air dash: the lunge slowing, the legs coming down under her."),
                 (2, "Air dash: upright again, the arms out, the cloak catching up and overshooting forward."),
                 (3, "Air dash: arriving in the falling pose (H8 frame 11)."),
             ]), ticks=36),
    card("H10", "move", "hero", "ghost_land_hard", "Hard landing",
         "After a long fall: she hits the floor in a deep crouch with one hand down, the cloak thrown forward over her, then rises. 12 drawings, 24 ticks.",
         TWELVE, [H1, H2, "A"], frames(
             "TASK: the Ghost Tech landing hard from a long fall, three-quarter side view facing right, no weapon, from the falling pose (H8 frame 11) into the idle (H3 frame 1).",
             [
                 (1, "The falling pose, the boots just touching the ground line."),
                 (2, "The impact: the knees driving down, the body compressing hard (strong squash), the cloak still up."),
                 (2, "The deep crouch: one knee near the floor, the near (skeletal) hand flat on the floor, the far arm out behind for balance."),
                 (2, "The cloak crashing down and forward over her shoulders; the hood bowed."),
                 (2, "Holding the crouch, the cloak settling over her back."),
                 (2, "The hand pushing off the floor."),
                 (2, "Rising, the back straightening, the cloak sliding back."),
                 (2, "Rising further, the knees straightening."),
                 (2, "Nearly upright, the arms coming back to her sides."),
                 (2, "Upright, a small overshoot, the hood lifting."),
                 (2, "Settling, the cloak swaying back."),
                 (3, "The idle pose."),
             ]), ticks=24),
    card("H11", "move", "hero", "ghost_roll", "Roll: the dodge",
         "The dodge roll along the floor: she dives forward, rolls over her shoulder in a tight ball and comes up running. 16 drawings in 24 ticks. No taller than 100 px in the middle frames: she must fit through low gaps.",
         SIXTEEN, [H1, H2, "A"], frames(
             "TASK: the Ghost Tech's dodge roll, three-quarter side view facing right, no weapon, from the run into a forward roll and back into the run (H6 frame 1). Frames 4 to 13 are no taller than 100 px. The cloak wraps around her as she rolls and flies out as she comes up.",
             [
                 (1, "Diving: low and leaning far forward, the arms reaching ahead."),
                 (1, "Diving: the body nearly horizontal, the far hand about to touch the floor."),
                 (1, "Tucking: the hood tucked to her chest, the knees coming up."),
                 (2, "Rolling: a tight ball on her near shoulder, the cloak wrapping round her (no taller than 100 px)."),
                 (2, "Rolling: a quarter turn further, on her back, the boots over the top."),
                 (2, "Rolling: half way round, the cloak spiralling."),
                 (2, "Rolling: three quarters round, the boots coming down ahead."),
                 (1, "Rolling: the boots touching the floor."),
                 (1, "Coming up: crouched on both boots, the hood rising."),
                 (2, "Coming up: pushing forward, low."),
                 (2, "Coming up: the cloak flying out behind."),
                 (1, "Rising: the torso lifting into the run's lean."),
                 (1, "Rising: the arms swinging into the run."),
                 (2, "The first stride, the cloak streaming."),
                 (2, "The second stride."),
                 (1, "Arriving in the run's contact pose (H6 frame 1)."),
             ]), ticks=24),
    card("H12", "move", "hero", "ghost_ladder", "Ladder climb (loop)",
         "Climbing hand over hand, seen from behind: the hood and the long cloak toward the viewer. The game plays it backward for climbing down. 12 drawings, 36 ticks.",
         TWELVE, [H1, H2, "A"], frames(
             "TASK: the Ghost Tech climbing a ladder, a seamless loop of one full climb cycle (each hand and each foot moves once), seen from directly BEHIND, no weapon. Do not draw the ladder: her hands and feet grip invisible rungs 32 px apart. Her body stays centred on x = 256; the game moves her up.",
             [
                 (3, "The near hand reaching up to the next rung, the far foot lifting."),
                 (3, "The near hand gripping; the far knee rising."),
                 (3, "The far foot stepping up onto the next rung."),
                 (3, "Pulling up: the body rising, the cloak swaying."),
                 (3, "The far hand letting go and reaching up."),
                 (3, "The far hand gripping higher."),
                 (3, "The far hand reaching up to the next rung, the near foot lifting."),
                 (3, "The far hand gripping; the near knee rising."),
                 (3, "The near foot stepping up onto the next rung."),
                 (3, "Pulling up: the body rising, the cloak swaying the other way."),
                 (3, "The near hand letting go and reaching up."),
                 (3, "Leading back into frame 1."),
             ]), ticks=36),
    card("H13", "move", "hero", "ghost_ladder_ends_mantle", "Onto a ladder, over its top, and the ledge pull-up",
         "Stepping onto a ladder from the floor, climbing over the top onto the deck, and catching a ledge's lip to haul herself up onto it.",
         SIXTEEN, [H1, H2, "A"], frames(
             "TASK: three short animations of the Ghost Tech, no weapon. Frames 1 to 4: stepping onto a ladder, from the idle in three-quarter side view facing right to the climbing pose seen from behind (H12 frame 1). Frames 5 to 10: climbing over the top of a ladder onto the deck above, from the climbing pose seen from behind to the idle in three-quarter side view facing right, standing on the deck at the top (the deck's floor is 150 px above the ground line, at y = 280). Frames 11 to 16: the ledge pull-up in three-quarter side view facing right: hanging by both hands from a ledge's lip at the top of the cell, then hauling up onto it, ending standing on it with her soles on y = 280.",
             [
                 (3, "Onto the ladder: the idle, turning toward the ladder, the hood turning away from the viewer."),
                 (3, "Onto the ladder: her back turned to the viewer, the near hand reaching up."),
                 (3, "Onto the ladder: both hands up on invisible rungs, one boot lifting onto the first rung."),
                 (3, "Onto the ladder: the climbing pose seen from behind."),
                 (3, "Over the top: from behind, both hands gripping the top, the body rising."),
                 (3, "Over the top: the chest over the deck's edge, the elbows bending."),
                 (3, "Over the top: one knee up onto the deck, turning toward the right."),
                 (3, "Over the top: kneeling on the deck in three-quarter side view facing right, the far boot coming up."),
                 (3, "Over the top: rising to her feet on the deck."),
                 (3, "Over the top: the idle, standing on the deck."),
                 (2, "Ledge: hanging by both hands from the lip, the body straight down, the cloak hanging, swaying a little."),
                 (2, "Ledge: pulling up, the elbows bending, the knees drawing up."),
                 (3, "Ledge: the chest at the lip, the near forearm flat on the ledge."),
                 (3, "Ledge: swinging a knee up onto the ledge."),
                 (3, "Ledge: crouched on the ledge, the hands pushing off it."),
                 (2, "Ledge: standing on the ledge in the idle pose, the cloak settling."),
             ]), ticks=45),
    card("H14", "move", "hero", "ghost_hurt", "Hurt and the big hit",
         "Two reactions to being struck from the front: a quick hurt (15 ticks) she shakes off, and a heavy blow (27 ticks) that knocks her off balance so she staggers back and catches herself.",
         SIXTEEN, [H1, H2, "A"], frames(
             "TASK: two hit reactions of the Ghost Tech, three-quarter side view facing right, no weapon, each from the idle and back into it. She is struck from the right. Frames 1 to 7: the quick hurt. Frames 8 to 16: the big hit.",
             [
                 (1, "Hurt: the impact, the hood snapping back, the shoulders jerking back, the arms flung out."),
                 (2, "Hurt: bent back from the hit, the cloak flung forward."),
                 (2, "Hurt: rocking back on her heels."),
                 (2, "Hurt: starting to recover, the hood coming forward."),
                 (2, "Hurt: leaning forward again, the cloak swinging back."),
                 (3, "Hurt: nearly upright."),
                 (3, "Hurt: the idle pose."),
                 (2, "Big hit: the impact, the whole body thrown back, the hood thrown back, one boot leaving the ground."),
                 (3, "Big hit: knocked off balance, staggering back a step, the arms flailing."),
                 (3, "Big hit: a second stumbling step back, the cloak whipping round."),
                 (3, "Big hit: the back foot planting, the body low."),
                 (3, "Big hit: catching herself in a crouch, the near hand touching the floor."),
                 (3, "Big hit: the hood shaking, rising."),
                 (3, "Big hit: rising."),
                 (3, "Big hit: upright, squaring the shoulders."),
                 (4, "Big hit: the idle pose."),
             ]), ticks=42),
    card("H15", "move", "hero", "ghost_death", "Death",
         "She staggers, drops to her knees, falls face down, and the visor's light dies. It ends on a held frame. 16 drawings, 96 ticks.",
         SIXTEEN, [H1, H2, "A"], frames(
             "TASK: the Ghost Tech's death, three-quarter side view facing right, no weapon, from a hurt pose to lying still. The visor dims step by step in the last frames: from its bright magenta to a dark, dull plum in frame 16.",
             [
                 (4, "Struck, bent back, the arms out."),
                 (4, "Staggering forward a step, the hood bowed."),
                 (4, "A second step, the knees buckling."),
                 (6, "Falling to her knees, the arms hanging, the cloak billowing."),
                 (6, "On her knees, the body swaying, the hood bowed."),
                 (6, "The near hand reaching for the floor."),
                 (6, "Toppling forward, the cloak sliding over her shoulders."),
                 (6, "Falling face down, the arms not catching her."),
                 (6, "Hitting the floor, the body bouncing slightly, the cloak still in the air."),
                 (6, "The cloak falling over her back and legs."),
                 (6, "Lying face down, the cloak settling; the visor's light a little dimmer."),
                 (6, "The near (skeletal) hand's fingers curling once."),
                 (6, "The fingers going still; the visor dimmer."),
                 (8, "Still; the visor dark magenta."),
                 (8, "Still; the visor nearly out."),
                 (8, "Still; the visor dark plum, its light gone. This frame is held."),
             ]), ticks=96),
    card("H16", "move", "hero", "ghost_flask", "Drinking the flask",
         "She takes a small flask from the belt pouch, drinks under the hood and puts it back. 16 drawings, 37 ticks (she cannot move while she drinks).",
         SIXTEEN, [H1, H2, "A", "Your approved W3"], frames(
             "TASK: the Ghost Tech drinking from her flask (the small dented steel flask with a glowing white window of the attached sheet W3), three-quarter side view facing right, from the idle back into it. The flask appears only while it is in her far hand.",
             [
                 (2, "The idle, the far hand moving to the belt pouch."),
                 (2, "The far hand opening the pouch."),
                 (2, "Drawing the flask out."),
                 (2, "The flask coming up in front of her chest."),
                 (2, "The near (skeletal) hand flicking the cap open."),
                 (2, "Raising the flask to the lower edge of the visor."),
                 (3, "Drinking: the hood tipped back, the flask tipped up under the visor."),
                 (3, "Drinking, the shoulders lifting with the swallow."),
                 (3, "Drinking, the last of it."),
                 (3, "Lowering the flask, the hood coming level, the shoulders dropping in relief."),
                 (2, "The near hand snapping the cap shut."),
                 (2, "The flask going back to the pouch."),
                 (2, "The flask in the pouch, the flap closing."),
                 (2, "The far hand leaving the pouch."),
                 (2, "The arms settling."),
                 (3, "The idle pose."),
             ]), ticks=37),
]

# ---- Swords: one set for every sword ---------------------------------------------------
CARDS += [
    card("H17", "swords", "striker", "ghost_sword1", "Strike 1: high to low",
         "A quick forward slash, high over the back shoulder down to low in front. 12 drawings in 20 ticks; the cut lands on tick 3 (wind-up 3 ticks, cut 5, recovery 12), the game's own timing.",
         TWELVE, [H1, H2, "A"], frames(
             "TASK: the Ghost Tech's first strike, three-quarter side view facing right, the stand-in blade in her near hand, from the idle (the blade appears in her hand on frame 1). The blade's tip travels one continuous arc from half past 10 over her back shoulder, over the top, down to half past 4 in front. The feet stay planted: the lunge is the feet spreading and the body leaning.",
             [
                 (1, "Wind-up: the blade cocked over the back shoulder at half past 10, the elbow high, the weight on the back foot, the torso turned slightly away (the clearest silhouette on the sheet)."),
                 (2, "Wind-up: a tiny further coil, the front foot lifting, the cloak swinging back."),
                 (1, "Release: the smear frame: one flat green smear from 11 to 2 o'clock, the arm a blur of the same pose, the body twisting forward."),
                 (2, "Contact: the arm at full extension, the blade at 3 o'clock slanting down, the front foot planted far forward, the torso turned toward the viewer, the cloak flared back."),
                 (2, "Follow-through: the blade at half past 4, the body low, the weight forward."),
                 (1, "Overshoot: the blade past half past 4 toward 5, the shoulders past balance."),
                 (1, "Recovery: the body pulling back up, the blade at 5."),
                 (2, "Recovery: the blade lifting to 4, the back foot stepping in."),
                 (2, "Recovery: the cloak swinging forward past her."),
                 (2, "Recovery: the settle pose, the blade held low and forward at 4. (Strike 2 starts from this pose.)"),
                 (2, "Holding the settle, the cloak falling back."),
                 (2, "Holding the settle, breathing."),
             ]), ticks=20),
    card("H18", "swords", "striker", "ghost_sword2", "Strike 2: the backhand, low to high",
         "A backhand slash rising from low in front to high over her head, starting from strike 1's settle pose. 12 drawings in 22 ticks; the cut lands on tick 4 (wind-up 4, cut 5, recovery 13).",
         TWELVE, [H1, H2, "A", "Your approved H17"], frames(
             "TASK: the Ghost Tech's second strike, three-quarter side view facing right, the stand-in blade in her near hand. Frame 1 continues exactly from the attached strike 1's settle pose (H17 frame 10). The tip travels one arc from 4 o'clock forward and up, over the top, to 11 o'clock behind her head.",
             [
                 (2, "Wind-up: from strike 1's settle, the blade dropping to 5, the body coiling low, the near shoulder forward."),
                 (2, "Wind-up: crouched low, the blade at half past 5 almost at the floor, the weight on the front foot."),
                 (1, "Release: the smear frame: one flat green smear rising from 4 to 1 o'clock, the body springing up."),
                 (2, "Contact: the arm extended up and forward, the blade at 1 o'clock, up on her toes, the cloak flung up."),
                 (2, "Follow-through: the blade over her head at 12, the body stretched tall."),
                 (1, "Overshoot: the blade past 12 to 11, the body arched back."),
                 (2, "Recovery: the heels dropping, the blade coming down behind at 10."),
                 (2, "Recovery: the cloak falling."),
                 (2, "Recovery: the blade lowering to 9."),
                 (2, "Recovery: the settle pose, the blade held high behind at 10, the elbow high. (Strike 3 starts from this pose.)"),
                 (2, "Holding the settle, the cloak settling."),
                 (2, "Holding the settle, breathing."),
             ]), ticks=22),
    card("H19", "swords", "striker", "ghost_sword3", "Strike 3: the overhead chop",
         "The finisher: both hands raise the blade overhead and drive it down in front, biting into the floor, then pull it free. 16 drawings in 37 ticks; the blow lands on tick 9 (wind-up 9, cut 6, recovery 22). Its trail and the game's shake reach about 3 cells ahead.",
         SIXTEEN, [H1, H2, "A", "Your approved H18"], frames(
             "TASK: the Ghost Tech's heavy third strike, three-quarter side view facing right, the stand-in blade gripped in BOTH hands. Frame 1 continues exactly from the attached strike 2's settle pose (H18 frame 10). The tip travels one arc from 11 o'clock overhead, forward and down to half past 4, where it bites the floor ahead of her.",
             [
                 (2, "Wind-up: the far hand joining the near one on the grip, the blade rising to 12."),
                 (2, "Wind-up: the blade straight overhead, tipping back to 11, the body tall."),
                 (2, "Wind-up: arched back, the front knee lifting high, the cloak hanging (the clearest silhouette on the sheet)."),
                 (3, "Wind-up: the held peak, a tremor of effort, the front knee at its highest."),
                 (1, "Release: the smear frame: one big flat green smear from 12 down to 4 o'clock, the body slamming forward."),
                 (2, "Impact: a deep lunge, both arms extended, the blade at half past 4 with its tip biting the floor ahead (strong squash), the cloak thrown forward."),
                 (3, "Biting: the blade's tip held in the floor, the body braced low over it."),
                 (2, "Recovery: pulling at the blade, the shoulders twisting."),
                 (2, "Recovery: the blade wrenched free, rising to 4."),
                 (2, "Recovery: the cloak falling back over her shoulders."),
                 (2, "Recovery: straightening, the far hand letting go of the grip."),
                 (3, "Recovery: the blade swinging down to her side at 5."),
                 (3, "Recovery: the back foot stepping in."),
                 (3, "Recovery: upright, the blade low at her side at half past 5."),
                 (3, "Recovery: settling, the cloak swaying."),
                 (2, "The settle pose, the blade low at half past 5."),
             ]), ticks=37),
    card("H20", "swords", "striker", "ghost_air_sword12", "Air strikes 1 and 2",
         "Strikes 1 and 2 in the air: the legs tucked, the cuts flatter, at the same timing as on the ground (20 and 22 ticks, landing on ticks 3 and 4).",
         SIXTEEN, [H1, H2, "A", "Your approved H17", "Your approved H18"], frames(
             "TASK: two strikes of the Ghost Tech in the air, three-quarter side view facing right, the stand-in blade in her near hand. Frames 1 to 8: air strike 1, the tip from half past 10 over the top to 4 o'clock, flatter than on the ground. Frames 9 to 16: air strike 2, the tip from 4 o'clock rising to 11. Her knees are tucked up, the cloak floating; she keeps the same feet position as if the ground were still there.",
             [
                 (1, "Air 1, wind-up: the blade cocked over the back shoulder at half past 10, the knees tucked, the cloak lifting."),
                 (2, "Air 1, wind-up: coiled, the torso turned slightly away."),
                 (1, "Air 1, the smear frame: one flat green smear from 11 to 3 o'clock."),
                 (2, "Air 1, contact: the arm extended forward, the blade at 3, the legs kicking back."),
                 (2, "Air 1, follow-through: the blade at 4, the body turning toward the viewer."),
                 (3, "Air 1, recovery: the knees tucking back up, the cloak floating."),
                 (4, "Air 1, recovery: the blade held low and forward at 4."),
                 (5, "Air 1, the settle pose, held low and forward at 4."),
                 (2, "Air 2, wind-up: from air strike 1's settle, the blade dropping to 5, the body curling."),
                 (2, "Air 2, wind-up: coiled tight, the blade at half past 5."),
                 (1, "Air 2, the smear frame: one flat green smear rising from 4 to 12 o'clock."),
                 (2, "Air 2, contact: the arm extended up and forward, the blade at 1, the body stretched."),
                 (2, "Air 2, follow-through: the blade at 12."),
                 (3, "Air 2, recovery: the blade past 12 to 11, the knees drawing up."),
                 (4, "Air 2, recovery: the cloak floating up."),
                 (6, "Air 2, the settle pose, the blade high behind at 10."),
             ]), ticks=42),
    card("H21", "swords", "striker", "ghost_air_sword3", "Air strike 3",
         "The finisher in the air: both hands bring the blade overhead and down in a flat, heavy chop with no floor to bite. 12 drawings in 37 ticks, landing on tick 9.",
         TWELVE, [H1, H2, "A", "Your approved H19"], frames(
             "TASK: the Ghost Tech's third strike in the air, three-quarter side view facing right, the stand-in blade gripped in both hands, the tip from 11 o'clock overhead forward and down to 4 o'clock. Her body jack-knifes forward with the blow; the cloak whips up.",
             [
                 (2, "Wind-up: from air strike 2's settle, the far hand joining on the grip, the blade overhead at 12."),
                 (2, "Wind-up: the blade tipping back to 11, the body arching back, the knees drawn up."),
                 (2, "Wind-up: the arched peak (the clearest silhouette on the sheet)."),
                 (3, "Wind-up: holding the peak, the cloak floating."),
                 (1, "The smear frame: one big flat green smear from 12 down to 4 o'clock, the body jack-knifing forward."),
                 (2, "Impact: the arms extended down and forward, the blade at 4, the legs kicking back, the cloak whipping up."),
                 (3, "Follow-through: the blade at half past 4, the body folded forward."),
                 (4, "Recovery: the body uncurling, the far hand letting go."),
                 (4, "Recovery: the blade swinging down to her side."),
                 (4, "Recovery: the knees tucking up, the cloak floating."),
                 (5, "Recovery: the blade low at her side at half past 5."),
                 (5, "The settle pose in the air, the blade low at half past 5."),
             ]), ticks=37),
    card("H22", "swords", "striker", "ghost_slam", "The slam",
         "Pressing down in the air: she flips over into a plunge with the blade pointed straight down, drops (a loop held while falling), and hits the floor with the blade driven into it.",
         SIXTEEN, [H1, H2, "A"], frames(
             "TASK: the Ghost Tech's down-slam, three-quarter side view facing right, the stand-in blade in both hands. Frames 1 to 5: in the air, a half flip forward into a plunge with the blade pointing straight down (6 o'clock) below her. Frames 6 to 8: the plunge, a loop held while she falls. Frames 9 to 16: the impact, the blade driven into the floor at her feet, then rising out of the crouch.",
             [
                 (2, "In the air, the knees snapping up, the blade raised."),
                 (2, "Flipping forward, the hood leading, the blade swinging over."),
                 (2, "The blade coming round to point down, both hands on the grip."),
                 (2, "Upright over the blade: the blade straight down at 6, the knees tucked, the cloak streaming up."),
                 (2, "The plunge pose: the body straight above the blade, the legs together."),
                 (3, "Plunging: the cloak and hood streaming straight up above her."),
                 (3, "Plunging: the cloak flapping."),
                 (3, "Plunging: the cloak flapping, leading back into frame 6."),
                 (2, "Impact: the blade's tip driven into the floor at her feet, the knees driving down (strong squash), the cloak still up."),
                 (2, "Impact: crouched over the blade, the cloak crashing down over her."),
                 (2, "Holding the crouch, the cloak settling."),
                 (3, "Pulling the blade free, starting to rise."),
                 (3, "Rising, the blade coming up to her side."),
                 (3, "Nearly upright, the far hand letting go."),
                 (3, "Upright, the blade low at her side."),
                 (4, "The settle pose, the blade low at half past 5."),
             ]), ticks=41),
    card("H23", "swords", "striker", "ghost_sword_runs", "Into and out of the strikes",
         "Short joins so the string flows into movement: each strike's settle running out into the run, and the run going straight into strike 1 without stopping.",
         SIXTEEN, [H1, H2, "A", "Your approved H17", "Your approved H18", "Your approved H19"], frames(
             "TASK: four short joins of the Ghost Tech, three-quarter side view facing right, the stand-in blade in her near hand. Frames 1 to 4: from strike 1's settle (H17 frame 10) into the run's contact pose (H6 frame 1). Frames 5 to 8: from strike 2's settle (H18 frame 10) into the run. Frames 9 to 12: from strike 3's settle (H19 frame 16) into the run. Frames 13 to 16: from the run's contact pose straight into strike 1's wind-up (H17 frame 1). The blade fades out of the joins into the run: draw it in frames 1 to 3, 5 to 7 and 9 to 11, and in frames 14 to 16 (the game dissolves it).",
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
                 (1, "The blade appearing in her near hand, swinging up and back over the shoulder."),
                 (1, "Planting the front foot, the blade at 11."),
                 (2, "Strike 1's wind-up pose (H17 frame 1)."),
             ]), ticks=33),
]

# ---- The off-hand: from the belt up -----------------------------------------------------
CARDS += [
    card("H24", "offhand", "shooter", "ghost_bow", "Bow: draw, hold and loose",
         "From the belt up, laid over her legs: raising the bow and drawing to full (37 ticks), holding the draw (a loop), and the release and recoil (18 ticks). The game turns the shot to the aim; these are drawn level.",
         SIXTEEN, [H1, H2, "A", "Your approved W2"], frames(
             "TASK: the Ghost Tech's bow, from the belt up, three-quarter side view facing right. The bow is the Thornbow of the attached sheet W2: a short recurve bow of dark steel with white light along its limbs, held upright in her far hand. Her near (skeletal) hand draws the string. Frames 1 to 8: the draw. Frames 9 to 12: holding at full draw (a loop). Frames 13 to 16: the release.",
             [
                 (3, "The bow appearing in her far hand at her side, the shoulders turning toward it."),
                 (4, "The far arm raising the bow in front, the near hand reaching for the string."),
                 (4, "The bow arm extending forward level with her shoulder, the near hand on the string."),
                 (5, "Drawing: the string pulled back a third, the near elbow rising."),
                 (5, "Drawing: half way, the shoulder blades squeezing."),
                 (5, "Drawing: two thirds, the bow bending."),
                 (5, "Drawing: nearly full, the near hand at the lower edge of the visor."),
                 (6, "Full draw: the near hand at the visor, the bow bent, the body still (the clearest silhouette on the sheet)."),
                 (6, "Holding: a faint tremor in the bow arm."),
                 (6, "Holding: the cloak stirring at the shoulders."),
                 (6, "Holding: the tremor the other way."),
                 (6, "Holding, leading back into frame 9."),
                 (2, "Release: the near hand flying open and back past the hood, the string snapping forward, the bow kicking."),
                 (3, "Recoil: the bow arm rising a little, the near hand open behind."),
                 (4, "Recoil: the arms relaxing."),
                 (9, "Lowering the bow toward her side."),
             ]), ticks=79),
    card("H25", "offhand", "shooter", "ghost_bow_aim", "Bow: aiming up and down",
         "The full draw and the release aimed 45 degrees up and 45 degrees down. The game uses the nearest of level, up and down for the aim.",
         EIGHT, [H1, H2, "A", "Your approved W2", "Your approved H24"], frames(
             "TASK: the Ghost Tech's bow aimed up and down, from the belt up, three-quarter side view facing right, matching the attached bow sheet H24. Frames 1 to 4: aimed 45 degrees UP (the bow arm and the arrow pointing up and to the right). Frames 5 to 8: aimed 45 degrees DOWN. The upper body turns with the aim; the belt stays level at the same place.",
             [
                 (6, "Up: full draw aimed 45 degrees up."),
                 (6, "Up: holding, a faint tremor."),
                 (3, "Up: the release, the near hand flying back, the bow kicking."),
                 (9, "Up: the recoil, the arms relaxing."),
                 (6, "Down: full draw aimed 45 degrees down, the hood tipped down."),
                 (6, "Down: holding, a faint tremor."),
                 (3, "Down: the release."),
                 (9, "Down: the recoil."),
             ]), ticks=48),
    card("H26", "offhand", "shooter", "ghost_gun", "Gun: the shot, level, up and down",
         "From the belt up: raising the two-barrel hand cannon, firing with a hard kick back through the arm and shoulder, lowering (24 ticks); then the shot aimed 45 degrees up and down.",
         SIXTEEN, [H1, H2, "A", "Your approved W2"], frames(
             "TASK: the Ghost Tech firing her gun, from the belt up, three-quarter side view facing right. The gun is the Emberlock of the attached sheet W2: a heavy two-barrel hand cannon of dark steel with white-lit vents, in her far hand, the arm extended. No muzzle flash or smoke: the game adds them. Frames 1 to 8: the level shot. Frames 9 to 12: aimed 45 degrees up. Frames 13 to 16: aimed 45 degrees down.",
             [
                 (2, "Level: the gun appearing in her far hand, swinging up."),
                 (1, "Level: the arm extended level, the near hand bracing the far wrist."),
                 (2, "Level: the shot: the gun kicking up hard, the arm bending, the shoulder thrown back (stretch)."),
                 (3, "Level: the recoil at its peak, the barrels pointing up, the hood rocked back."),
                 (3, "Level: the arm coming back down."),
                 (4, "Level: aiming level again."),
                 (4, "Level: lowering."),
                 (5, "Level: the gun at her side."),
                 (2, "Up: aimed 45 degrees up, braced."),
                 (3, "Up: the shot, kicking back and up."),
                 (3, "Up: the recoil."),
                 (4, "Up: lowering."),
                 (2, "Down: aimed 45 degrees down, braced, the hood tipped down."),
                 (3, "Down: the shot, kicking back."),
                 (3, "Down: the recoil."),
                 (4, "Down: lowering."),
             ]), ticks=48),
    card("H27", "offhand", "shooter", "ghost_cast", "Sigil: the cast, level, up and down",
         "From the belt up: the far hand opens, a rune disc forms above the palm and is thrown with a swing of the arm (24 ticks); then the cast aimed 45 degrees up and down.",
         SIXTEEN, [H1, H2, "A", "Your approved W3"], frames(
             "TASK: the Ghost Tech casting her sigil, from the belt up, three-quarter side view facing right. The sigil is the Cinder Sigil of the attached sheet W3: a small rune disc of white light that hangs above her far hand's open palm. Paint it only in frames 2 to 5 (and 10 to 11, 14 to 15), in pure white with no halo; the game lights it. Frames 1 to 8: the level cast. Frames 9 to 12: aimed 45 degrees up. Frames 13 to 16: aimed 45 degrees down.",
             [
                 (3, "Level: the far arm drawing back, the palm turning up."),
                 (3, "Level: the rune disc forming above the palm."),
                 (2, "Level: the arm cocked back, the disc bright, the body coiled."),
                 (1, "Level: the throw: the arm whipping forward, the disc leaving the hand (smear of the arm)."),
                 (2, "Level: the arm extended forward, the hand open, the disc gone from the hand."),
                 (3, "Level: the follow-through, the shoulder forward."),
                 (4, "Level: the arm relaxing."),
                 (6, "Level: the arm lowering to her side."),
                 (3, "Up: the arm cocked back, the disc above the palm, aimed 45 degrees up."),
                 (1, "Up: the throw, upward."),
                 (3, "Up: the arm extended up and forward."),
                 (5, "Up: lowering."),
                 (3, "Down: the arm cocked back, aimed 45 degrees down."),
                 (1, "Down: the throw, downward."),
                 (3, "Down: the arm extended down and forward."),
                 (5, "Down: lowering."),
             ]), ticks=48),
    card("H28", "offhand", "shooter", "ghost_shield", "Shield: raise, guard, parry and lower",
         "From the belt up: bracing behind a shield held in front, holding the guard (a loop), the parry (a sharp shove that turns a blow aside, 18 ticks) and lowering it.",
         SIXTEEN, [H1, H2, "A", "Your approved W2"], frames(
             "TASK: the Ghost Tech guarding with her shield, from the belt up, three-quarter side view facing right. The shield is the Hatchplate of the attached sheet W2: a tall rectangular plate of salvaged hatch steel with a white-lit seam, held upright in front of her in her far hand. Frames 1 to 4: raising it. Frames 5 to 8: holding the guard (a loop). Frames 9 to 14: the parry. Frames 15 and 16: lowering it.",
             [
                 (2, "Raise: the shield appearing in her far hand, swinging up."),
                 (2, "Raise: coming up in front of her chest."),
                 (2, "Raise: braced, the near shoulder behind it."),
                 (3, "Raise: the guard pose: the shield upright in front, the hood low behind its top edge."),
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
                 (4, "Lower: the shield dropping to her side."),
                 (5, "Lower: the shield at her side."),
             ]), ticks=60),
]

# ---- The weapons ---------------------------------------------------------------------------
CARDS += [
    card("W1", "weapons", "weapon", "ghost_swords", "The swords",
         "Every sword she can find, one image each. The game puts the one she has into her hand along the stand-in blade's line, so they can be any shape. Each also serves as its pickup and icon.",
         EIGHT, ["B", H1], views(
             "TASK: the Ghost Tech's six swords, one per cell, each lying flat, pointing right, its grip toward the left. In each, put a small pure red #FF0000 dot (8 px) at the middle of the grip where her fist closes and a small pure blue #0000FF dot (8 px) at the very tip. Cells 7 and 8 stay empty.",
             [
                 "The Wakeblade, her cleaver from image B: a huge, blocky slab of worn grey steel with a squared, angled tip, a small inset screen panel near the guard, a glowing edge (pure white), a dark wrapped grip and a ring pommel. 135 px long from the pommel to the tip.",
                 "The Gutting Rasp: a heavy blade with a saw-toothed edge like a salvaged rasp, rust in the teeth, the teeth lit white. 130 px long.",
                 "The Mire Fang: a hooked, curved blade like a long fang, its inner edge lit white, a stained grip. 130 px long.",
                 "The Slagbrand: a thick blade of rough dark iron, cracked down its middle, the cracks lit white like hot metal inside. 140 px long.",
                 "The Longarm: a long, slender blade on a longer grip, a third longer than the others: 180 px long.",
                 "The Backbiter: a short, wicked dagger with a reverse curve, its edge lit white. 90 px long.",
                 "Empty.",
                 "Empty.",
             ]), game="Each scaled to 0.41, like her", model=True),
    card("W2", "weapons", "weapon", "ghost_offhand", "The bows, guns and shields",
         "The off-hand weapons, one image each. The bow, gun and shield sheets show the first of each; the others are tinted from it in the game. Each also serves as its pickup and icon.",
         EIGHT, ["B", H1], views(
             "TASK: the Ghost Tech's off-hand weapons, one per cell. The bows stand upright with the string on the left; the guns point right; the shields stand upright, seen from the front. In each, put a small pure red #FF0000 dot (8 px) where her hand holds it.",
             [
                 "The Thornbow: a short recurve bow of dark steel, its limbs ribbed like springs, a thin line of white light along each limb, a taut string. 150 px tall.",
                 "The Bramblebow: the same bow with barbed hooks along the limbs.",
                 "The Mirebow: the same bow, the steel stained dark and wrapped in rags.",
                 "The Twinstring: the same bow with two strings.",
                 "The Emberlock: a heavy two-barrel hand cannon of dark steel with a short grip, white-lit vents along the barrels. 90 px long.",
                 "The Slaglock: the same hand cannon, its barrels cracked and lit white from inside like hot metal.",
                 "The Hatchplate: a tall rectangular shield cut from a station hatch, rivets round the edge, a white-lit seam across it, a handle on the back. 165 px tall.",
                 "The Thornplate: the same shield with steel teeth along its front edge.",
             ]), game="Each scaled to 0.41, like her", model=True),
    card("W3", "weapons", "weapon", "ghost_sigils_flask", "The sigils and the flask",
         "The three sigils (rune discs of light that hang above her palm when she casts) and the flask she drinks from.",
         EIGHT, ["B", H1], views(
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
             ]), game="Each scaled to 0.41, like her", model=True),
]

# ---- Effects -----------------------------------------------------------------------------
CARDS += [
    card("X1", "fx", "fx", "ghost_trails", "Trails for the strikes",
         "The painted trails that play over each strike's smear and contact frames, in white for the game to tint and light: three cells for each ground strike and three for the air strikes.",
         TWELVE, [H1, "Your approved H17", "Your approved H18", "Your approved H19"], views(
             "TASK: slash trails, one per cell, each the arc the blade's tip travels in the attached strike sheets, as seen from the side with her facing right (she is not drawn). The arc's centre (her shoulder) is at x = 256, y = 300 in every cell.",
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
    card("X2", "fx", "fx", "ghost_materialise", "Ghost-light: a weapon forming and fading",
         "The flicker of ghost-light the game plays where a weapon appears in her hand and where it fades away after.",
         EIGHT, [H1, "B"], views(
             "TASK: a weapon forming out of ghost-light and fading back into it, one stage per cell, centred, as a horizontal shape about 150 px long (a blade's size) pointing right. Painted in white only.",
             [
                 "Forming: a few scattered motes of light drawn toward a line.",
                 "Forming: the motes joining into a broken, flickering outline of a blade.",
                 "Forming: a bright, solid line with sparks peeling off it.",
                 "Formed: a clean bright edge with a last few sparks.",
                 "Fading: the edge cracking into fragments.",
                 "Fading: the fragments drifting apart.",
                 "Fading: motes scattering upward.",
                 "Gone: a last few faint motes.",
             ]), game="Tinted magenta, lit by the game", model=False),
]

