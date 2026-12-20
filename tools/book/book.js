(function () {
  "use strict";

  var state = { rules: true, done: {} };
  try {
    var saved = JSON.parse(localStorage.getItem("emberwake-hero-motion-book") || "{}");
    if (typeof saved.rules === "boolean") state.rules = saved.rules;
    if (saved.done && typeof saved.done === "object") state.done = saved.done;
  } catch (e) { /* storage unavailable: defaults */ }
  function save() {
    try { localStorage.setItem("emberwake-hero-motion-book", JSON.stringify(state)); } catch (e) { /* not saved */ }
  }

  var PACK = __PACK__;
  var NAMES = __NAMES__;
  var WHO = __WHO__;
  var CARDS = __CARDS__;
  var FIXES = __FIXES__;

  // ---------------------------------------------------------------------------
  // Shared text, added to each prompt when it is copied
  // ---------------------------------------------------------------------------
  function rules(outline, canvas) {
    return [
      "STYLE AND TECHNICAL RULES (they apply to everything in this request)",
      "Project: \"Emberwake\", an original 2D side-view roguelite action-platformer for the browser, set in a derelict deep-space station: rusted decks, overgrown heaths, drowned hollows and fens, lit by embers and ghost-light. These images become the game's animation frames of its hero, the Cat, a sturdy black cat in an open wine-red robe, so the technical rules matter as much as the look.",
      "",
      "Look",
      "- A clean, hand-inked, cel-shaded 2D illustration matching the attached design (image A) in every shape, colour and detail: bold, even dark outlines, flat colour fills with one hard-edged shadow tone per colour and at most a small highlight, simple shapes that read at a small size. No soft gradients, airbrushing or texture. NOT pixel art: no pixel grid, no blocky pixels, no dithering.",
      "- A dark outline #0E0D12 round the whole figure and its main shapes, one even weight: " + outline + ".",
      "- View: an orthographic camera, like a 2D platformer: no perspective, no camera tilt, no floor plane. He faces right in a three-quarter view, exactly as in attached image A: his body turned about halfway between a pure profile and facing the viewer, so the viewer sees his chest and the gold ring, both shoulders, both arms, both legs and both feet, while the head looks ahead to the right. Keep that same turn in every frame unless a frame says he turns further toward or away from the viewer.",
      "- Even, neutral light from the front. No cast shadows, no ground shadows, no rim light, no glow, no bloom: the game adds all light.",
      "- Colours: his design's own: black fur, the wine-red robe (#852A37), the gold ring (#FAD75C) and the pale gold eyes. Never use pure green #00FF00, pure red #FF0000 or pure blue #0000FF anywhere on him: the game reserves them as markers.",
      "",
      "Canvas",
      "- Exact canvas: " + canvas + ".",
      "- Background: fully transparent (alpha) PNG. Never paint a checkerboard, paper texture, white or a scene behind him. If transparency is impossible, use one flat pure blue #0000FF background with no gradient, noise, shadow or glow.",
      "- No grid lines, frames, borders, labels, numbers, captions, swatches, logos, signatures or watermarks. No text of any kind.",
      "- No other characters, creatures or scenery."
    ].join("\n");
  }

  var MOTION = [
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
    "- Loops: the last frame leads back into the first without a hitch, as if the sheet went round forever."
  ].join("\n");

  var STYLE_LOCK = [
    "MATCH HIS DESIGN",
    "- Image A is canon: his shapes, proportions, colours and details exactly, and its pose is canon for his view and how he stands. When the approved model sheet H1 is attached, match it for his view and size.",
    "- Draw him by hand in image A's inked, cel-shaded style. Do not build him from vector shapes or repeated copies of one part, never add soft painted shading, and never turn him into pixel art."
  ].join("\n");

  var FX_LOCK = [
    "EFFECTS RULES",
    "- Paint every effect as flat, graphic cel-style shapes in white and pale grey (#FFFFFF to #C8CCD2), with crisp edges and one paler inner tone, on a fully transparent canvas: the game tints and lights each one (each sword's own colour, gold for his ember-light).",
    "- Bold, simple shapes like the hero's inked style: not airbrushed clouds, not photographic light.",
    "- Only the effect: no character, no weapon, no outlines, no background."
  ].join("\n");

  function animRules(card) {
    return [
      "SHEET RULES",
      "- Cells are " + card.cell + "×" + card.cell + " px: 4 columns × " + card.rows + " rows. One frame per cell, left to right, top to bottom, in the order listed.",
      "- One fixed camera, the same scale in every cell. He faces RIGHT in every cell unless a frame says otherwise.",
      "- " + WHO[card.who].place + ". Moves across the room show as poses, not as travel across the cell: the game moves him.",
      "- Nothing crosses a cell edge; keep " + (card.cell >= 1024 ? 32 : 16) + " px clear."
    ].join("\n");
  }

  // ---------------------------------------------------------------------------
  // Rendering
  // ---------------------------------------------------------------------------
  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (k === "text") node.textContent = attrs[k];
      else node.setAttribute(k, attrs[k]);
    }
    (children || []).forEach(function (c) { if (c) node.appendChild(c); });
    return node;
  }

  function shared(card) {
    var parts = [rules(card.outline, card.canvas)];
    var who = WHO[card.who];
    if (who && who.text.length) parts.push(who.text.join("\n"));
    if (card.who !== "fx" && card.who !== "weapon" && !card.model) {
      parts.push(MOTION);
      parts.push(animRules(card));
    }
    if (card.who === "fx") parts.push(FX_LOCK);
    else if (card.who !== "weapon") parts.push(STYLE_LOCK);
    return parts.join("\n\n");
  }
  function attachLine(card) {
    var list = card.attach.map(function (a) {
      if (NAMES[a]) return NAMES[a];
      var id = a.replace(/^Your approved /, "");
      var c = CARDS.filter(function (x) { return x.id === id; })[0];
      return "your approved sheet " + id + (c ? " (" + c.title + ")" : "");
    });
    return "\n\nATTACHED: " + list.join("; ") + ".";
  }
  function body(card) {
    return card.text.join("\n") + attachLine(card);
  }
  function fullPrompt(card) {
    return state.rules ? shared(card) + "\n\n" + body(card) : body(card);
  }

  function copyText(text, button) {
    function ok() {
      var label = button.textContent;
      button.textContent = "Copied";
      button.classList.add("copied");
      setTimeout(function () { button.textContent = label; button.classList.remove("copied"); }, 1400);
    }
    function fallback() {
      var area = el("textarea", { readonly: "readonly", "aria-hidden": "true" });
      area.value = text;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      try { if (document.execCommand("copy")) ok(); } catch (e) { /* select by hand */ }
      document.body.removeChild(area);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, fallback);
    else fallback();
  }

  function progress() {
    var n = CARDS.filter(function (c) { return state.done[c.id]; }).length;
    document.getElementById("progress").textContent = n + " of " + CARDS.length + " done";
  }

  function thumb(letter) {
    var item = PACK.filter(function (p) { return p[0] === letter; })[0];
    if (!item) return el("span", { class: "thumb", style: "grid-template-columns:1fr;padding-left:10px", text: letter.replace(/^Your approved /, "Approved ") });
    return el("a", { class: "thumb", href: "#pack" }, [
      el("img", { src: item[1], alt: "", loading: "lazy" }),
      el("span", {}, [el("b", { text: item[0] + " " }), document.createTextNode(item[2])])
    ]);
  }

  function renderCard(card) {
    var check = el("input", { type: "checkbox", id: "done-" + card.id });
    check.checked = !!state.done[card.id];
    var head = el("div", { class: "card-head" }, [
      el("span", { class: "tag", text: card.id + (card.pilot ? " · make first" : "") }),
      el("h3", { text: card.title }),
      el("label", { class: "done", for: "done-" + card.id }, [check, document.createTextNode("Done")])
    ]);
    var node = el("article", { class: "card" + (check.checked ? " is-done" : ""), id: card.id }, [head, el("p", { class: "about", text: card.about })]);
    check.addEventListener("change", function () {
      if (check.checked) state.done[card.id] = true; else delete state.done[card.id];
      node.classList.toggle("is-done", check.checked);
      save();
      progress();
    });
    node.appendChild(el("dl", { class: "spec" }, [
      el("dt", { text: "Save as" }), el("dd", {}, [el("code", { text: card.file + ".png" })]),
      el("dt", { text: "SOL canvas" }), el("dd", { text: card.canvas }),
      el("dt", { text: "In game" }), el("dd", { text: card.game })
    ]));
    node.appendChild(el("div", { class: "thumbs" }, card.attach.map(thumb)));
    var pre = el("pre", { text: body(card) });
    var button = el("button", { class: "copy", type: "button", text: "Copy", "aria-label": "Copy the prompt for " + card.id });
    button.addEventListener("click", function () { copyText(fullPrompt(card), button); });
    var prompt = el("div", { class: "prompt" }, [el("div", { class: "prompt-bar" }, [el("strong", { text: "Prompt" }), el("span", { text: "The shared rules are added when you copy" }), button]), pre]);
    node.appendChild(prompt);
    return node;
  }

  CARDS.forEach(function (card) { document.getElementById("cards-" + card.group).appendChild(renderCard(card)); });

  PACK.forEach(function (p) {
    document.getElementById("pack-list").appendChild(el("div", { class: "ref" }, [
      el("img", { src: p[1], alt: p[2], loading: "lazy" }),
      el("div", {}, [el("strong", { text: p[0] + ". " + p[2] }), el("span", { text: p[3] }), el("span", {}, [el("code", { text: p[1] })])])
    ]));
  });

  FIXES.forEach(function (f) {
    var button = el("button", { class: "copy", type: "button", text: "Copy" });
    button.addEventListener("click", function () { copyText(f[1], button); });
    document.getElementById("fix-list").appendChild(el("div", { class: "prompt" }, [
      el("div", { class: "prompt-bar" }, [el("strong", { text: f[0] }), button]),
      el("pre", { text: f[1] })
    ]));
  });

  var rulesBox = document.getElementById("include-rules");
  rulesBox.checked = state.rules;
  rulesBox.addEventListener("change", function () { state.rules = rulesBox.checked; save(); });
  progress();
})();
