// deck.js — Investigation cards: flip, tilt, filters, fan/grid, incident report dialog, card art,
// and ATT&CK map cross-highlighting. Without JS every card face and report stays readable.
export function initDeck() {
  const deck = document.getElementById("deck");
  if (!deck) return;
  const cards = [...deck.querySelectorAll(".inv-card")];
  const status = document.getElementById("deck-status");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  deck.classList.add("is-live");

  // ---- flip ----
  function setFlip(card, on, moveFocus) {
    const front = card.querySelector(".inv-front");
    const back = card.querySelector(".inv-back");
    card.classList.toggle("is-flipped", on);
    front.inert = on;
    back.inert = !on;
    if (moveFocus) card.querySelector(on ? ".open-report" : ".flip-btn").focus({ preventScroll: true });
  }
  cards.forEach((card) => {
    setFlip(card, false);
    card.querySelector(".inv-inner").addEventListener("click", (e) => {
      const keyboard = e.detail === 0;
      if (e.target.closest(".open-report")) return openReport(card);
      if (e.target.closest("a")) return;
      setFlip(card, !card.classList.contains("is-flipped"), keyboard);
    });
    if (!fine || reduced) return;
    const inner = card.querySelector(".inv-inner");
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      inner.style.setProperty("--ry", ((x - 0.5) * 10).toFixed(2) + "deg");
      inner.style.setProperty("--rx", ((0.5 - y) * 10).toFixed(2) + "deg");
      inner.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
      inner.style.setProperty("--my", (y * 100).toFixed(1) + "%");
    });
    card.addEventListener("pointerleave", () => ["--rx", "--ry", "--mx", "--my"].forEach((p) => inner.style.removeProperty(p)));
  });

  // ---- incident report ----
  const dialog = document.getElementById("report");
  const content = document.getElementById("report-content");
  let opener = null;
  function openReport(card) {
    opener = card.querySelector(".open-report");
    document.getElementById("report-title").textContent = card.querySelector(".inv-name").textContent;
    content.replaceChildren(card.querySelector(".report-body").cloneNode(true));
    dialog.showModal();
    dialog.scrollTop = 0;
    content.querySelectorAll("h4").forEach((h) => h.setAttribute("tabindex", "-1"));
    if (window.__lenis) window.__lenis.stop();
  }
  document.getElementById("report-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener("close", () => {
    if (window.__lenis) window.__lenis.start();
    if (opener) opener.focus({ preventScroll: true });
  });

  dialog.querySelector(".report-jump").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-jump]");
    if (!btn) return;
    const h = [...content.querySelectorAll("h4")].find((x) => x.textContent.startsWith(btn.dataset.jump));
    if (!h) return;
    const head = dialog.querySelector(".report-head");
    const top = dialog.scrollTop + h.getBoundingClientRect().top - dialog.getBoundingClientRect().top - head.offsetHeight - 8;
    dialog.scrollTo({ top, behavior: reduced ? "auto" : "smooth" });
    h.focus({ preventScroll: true });
  });

  // ---- layout ----
  const refresh = () => { if (window.ScrollTrigger) window.ScrollTrigger.refresh(); };
  function fan() {
    const shown = cards.filter((c) => !c.hidden);
    shown.forEach((c, i) => c.style.setProperty("--tilt", ((i - (shown.length - 1) / 2) * 1.6).toFixed(2) + "deg"));
  }
  document.querySelectorAll(".deck-views [data-view]").forEach((b) => b.addEventListener("click", () => {
    deck.dataset.view = b.dataset.view;
    document.querySelectorAll(".deck-views [data-view]").forEach((o) => o.setAttribute("aria-pressed", String(o === b)));
    fan();
    refresh();
  }));

  // ---- filters ----
  const filters = [...document.querySelectorAll(".deck-filters [data-filter]")];
  function filter(key) {
    filters.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.filter === key)));
    cards.forEach((c) => {
      c.hidden = !(key === "all" || c.dataset.cats.split(" ").includes(key));
      if (window.gsap) window.gsap.set(c, { clearProps: "opacity,transform" });
    });
    fan();
    cards.filter((c) => !c.hidden).forEach((c) => { c.classList.remove("is-entering"); void c.offsetWidth; c.classList.add("is-entering"); });
    status.textContent = cards.filter((c) => !c.hidden).length + " cases shown";
    refresh();
  }
  filters.forEach((b) => b.addEventListener("click", () => filter(b.dataset.filter)));
  fan();

  // ---- incident report: copy detection rule ----
  dialog.addEventListener("click", (e) => {
    const btn = e.target.closest(".copy-rule");
    if (!btn) return;
    const actions = btn.closest(".rule-actions");
    const code = actions.previousElementSibling.textContent;
    const done = (msg) => { actions.querySelector(".rule-status").textContent = msg; };
    if (!navigator.clipboard) return done("Select the rule and copy it manually.");
    navigator.clipboard.writeText(code).then(() => done("Copied"), () => done("Select the rule and copy it manually."));
  });

  // ---- ATT&CK coverage ----
  const pills = [...document.querySelectorAll(".tq[data-tech]")];
  const panel = document.getElementById("attack-detail");
  const sources = {};
  document.querySelectorAll("[data-src]").forEach((s) => { sources[s.dataset.src] = { label: s.dataset.label, target: s.dataset.target }; });
  const pairs = (v) => Object.fromEntries(v.split("|").filter(Boolean).map((x) => [x.slice(0, x.indexOf(":")), x.slice(x.indexOf(":") + 1)]));
  const mark = (ids) => cards.forEach((c) => {
    c.classList.toggle("is-match", ids.includes(c.id));
    c.classList.toggle("is-dim", ids.length > 0 && !ids.includes(c.id));
  });
  function jump(id) {
    const el = document.getElementById(id);
    if (!el) return;
    if (el.classList.contains("inv-card")) { filter("all"); mark([id]); }
    document.querySelectorAll(".project-card").forEach((p) => p.classList.toggle("is-match", p === el));
    const nav = document.querySelector(".nav");
    const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - (nav ? nav.offsetHeight : 64) - 16);
    if (window.__lenis) window.__lenis.scrollTo(top); else window.scrollTo({ top, behavior: reduced ? "auto" : "smooth" });
    (el.querySelector(".flip-btn") || el).focus({ preventScroll: true });
  }
  function select(pill) {
    if (!panel) return;
    const on = pill && pill.getAttribute("aria-pressed") !== "true" ? pill : null;
    pills.forEach((p) => p.setAttribute("aria-pressed", String(p === on)));
    panel.querySelector(".attack-detail-empty").hidden = !!on;
    panel.querySelector(".attack-detail-body").hidden = !on;
    if (!on) { mark([]); return; }
    const list = on.dataset.sources.split(" ");
    const quals = pairs(on.dataset.quals), hints = pairs(on.dataset.hints);
    mark(list.map((k) => sources[k].target).filter((id) => id.startsWith("card-")));
    panel.querySelector(".attack-detail-title").textContent = on.querySelector(".tq-name").textContent;
    panel.querySelector(".attack-detail-meta").textContent =
      on.dataset.tech + " · " + on.dataset.tactics + (on.dataset.event ? " · Event ID " + on.dataset.event : "");
    panel.querySelector(".attack-detail-badge").textContent =
      Object.entries(quals).map(([k, q]) => q + " (" + sources[k].label + ")").join(", ");
    panel.querySelector(".attack-detail-logic").textContent = [on.dataset.detail, on.dataset.rel].filter(Boolean).join(" ");
    const body = panel.querySelector(".attack-detail-body");
    body.classList.remove("is-entering");
    void body.offsetWidth; // restart the entrance when the selection changes
    body.classList.add("is-entering");
    panel.querySelector(".attack-detail-sources").replaceChildren(...list.map((k) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "source-chip";
      b.dataset.target = sources[k].target;
      b.textContent = hints[k].startsWith(sources[k].label) ? hints[k] : sources[k].label + " · " + hints[k];
      b.addEventListener("click", () => jump(b.dataset.target));
      return b;
    }));
  }
  pills.forEach((p) => p.addEventListener("click", () => select(p)));
  // skill "Used in" links: clear any card filter first, so the target case is never hidden
  document.querySelectorAll('.skill-proof a[href^="#card-"]').forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); jump(a.hash.slice(1)); }));
  const clear = document.getElementById("attack-clear");
  if (clear) clear.addEventListener("click", () => select(null));
  // hover or focus previews a source, click locks it; the tactic bars recount to match
  const srcButtons = [...document.querySelectorAll(".swim-filters [data-source]")];
  const swimRows = [...document.querySelectorAll(".swim-row")];
  let locked = "all";
  function paint(key) {
    const has = (p) => key === "all" || p.dataset.sources.split(" ").includes(key);
    pills.forEach((p) => p.classList.toggle("is-dim", !has(p)));
    swimRows.forEach((row) => {
      const n = [...row.querySelectorAll(".tq")].filter(has).length;
      row.querySelector(".swim-count").textContent = n;
      row.querySelectorAll(".swim-bar rect").forEach((r, i) => r.setAttribute("class", i < n ? "on" : "off"));
    });
  }
  srcButtons.forEach((b) => {
    const key = b.dataset.source;
    b.addEventListener("click", () => {
      locked = key;
      srcButtons.forEach((o) => o.setAttribute("aria-pressed", String(o === b)));
      paint(key);
    });
    b.addEventListener("pointerenter", () => paint(key));
    b.addEventListener("focus", () => paint(key));
    b.addEventListener("pointerleave", () => paint(locked));
    b.addEventListener("blur", () => paint(locked));
  });

  // ---- optional card art (listed by build_deck.py, so a missing file never causes a 404) ----
  const base = (document.documentElement.dataset.root || "./") + "assets/img/cards/";
  fetch(base + "manifest.json").then((r) => (r.ok ? r.json() : { art: [] })).then((m) => {
    cards.filter((c) => m.art.includes(c.dataset.art)).forEach((c) => {
      const img = document.createElement("img");
      img.src = base + c.dataset.art;
      img.alt = "";
      img.loading = "lazy";
      c.querySelector(".inv-art").replaceChildren(img);
    });
  }).catch(() => { /* runes stay */ });
}
