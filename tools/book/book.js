(function () {
  "use strict";

  var PACK = __PACK__;
  var NAMES = __NAMES__;
  var WHO = __WHO__;
  var CARDS = __CARDS__;
  var FIXES = __FIXES__;
  // the shared rules, worded for whoever the book draws
  var T = __TEXT__;

  var state = { rules: true, done: {} };
  try {
    var saved = JSON.parse(localStorage.getItem(T.store) || "{}");
    if (typeof saved.rules === "boolean") state.rules = saved.rules;
    if (saved.done && typeof saved.done === "object") state.done = saved.done;
  } catch (e) { /* storage unavailable: defaults */ }
  function save() {
    try { localStorage.setItem(T.store, JSON.stringify(state)); } catch (e) { /* not saved */ }
  }

  // ---------------------------------------------------------------------------
  // Shared text, added to each prompt when it is copied
  // ---------------------------------------------------------------------------
  function fill(lines, values) {
    return lines.map(function (l) { return l.replace(/\{(\w+)\}/g, function (m, k) { return k in values ? values[k] : m; }); }).join("\n");
  }
  function rules(outline, canvas) { return fill(T.rules, { outline: outline, canvas: canvas }); }

  var MOTION = T.motion.join("\n");

  var STYLE_LOCK = T.styleLock.join("\n");

  var FX_LOCK = T.fxLock.join("\n");

  function animRules(card) {
    return fill(T.sheet, { cell: card.cell, rows: card.rows, place: WHO[card.who].place, clear: card.cell >= 1024 ? 32 : 16 });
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
    if (card.who !== "fx" && card.who !== "weapon" && !card.model && !card.still) {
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
