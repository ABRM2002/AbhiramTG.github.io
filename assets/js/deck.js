// deck.js — Investigation cards: pointer light and tilt, filters, fan/grid, incident report dialog, card art,
// and cross-highlighting. Without JS every card face and report stays readable.
import { initFolio } from "./folio.js";

export function initDeck() {
  const deck = document.getElementById("deck");
  if (!deck) return;
  const cards = [...deck.querySelectorAll(".inv-card")];
  const status = document.getElementById("deck-status");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  deck.classList.add("is-live");

  // ---- open the case file, pointer light and tilt ----
  const openFolio = initFolio({ openReport: (card, from) => openReport(card, from) });
  cards.forEach((card) => {
    const openBtn = card.querySelector(".open-btn");
    card.querySelector(".inv-inner").addEventListener("click", (e) => {
      if (e.target.closest("a")) return;
      openFolio(card, openBtn);
    });
    tilt(card, card.querySelector(".inv-inner"));
  });

  // project cards behave the same way; the title link stays a real link for keyboard and new-tab use
  const grid = document.querySelector(".project-grid");
  if (grid) grid.classList.add("is-live");
  document.querySelectorAll(".project-card").forEach((card) => {
    const openBtn = card.querySelector(".open-btn");
    openBtn.hidden = false;
    card.addEventListener("click", (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      if (e.target.closest("a") && e.detail === 0) return;
      e.preventDefault();
      openFolio(card, openBtn);
    });
    tilt(card, card);
  });

  // pointer light and a 4 degree tilt, updated once per frame
  function tilt(card, target) {
    if (reduced) return;
    let frame = 0, px = 0, py = 0;
    card.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") return;
      px = e.clientX; py = e.clientY;
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const r = card.getBoundingClientRect();
        const x = (px - r.left) / r.width, y = (py - r.top) / r.height;
        target.style.setProperty("--ry", ((x - 0.5) * 8).toFixed(2) + "deg");
        target.style.setProperty("--rx", ((0.5 - y) * 8).toFixed(2) + "deg");
        target.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
        target.style.setProperty("--my", (y * 100).toFixed(1) + "%");
      });
    });
    // the light stays where it was and fades out; only the tilt returns to rest
    card.addEventListener("pointerleave", () => {
      cancelAnimationFrame(frame);
      frame = 0;
      target.style.removeProperty("--rx");
      target.style.removeProperty("--ry");
    });
  }

  // ---- incident report ----
  const dialog = document.getElementById("report");
  const content = document.getElementById("report-content");
  let opener = null;
  function openReport(card, from) {
    opener = from;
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
    // the page stays frozen while the case file is still open underneath
    if (window.__lenis && !document.querySelector("#case-folio-stage[open]")) window.__lenis.start();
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

  // ---- filters: matching cards light up, the rest dim ----
  const filters = [...document.querySelectorAll(".deck-filters [data-filter]")];
  const pressFilter = (key) => filters.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.filter === key)));
  const mark = (ids) => cards.forEach((c) => {
    c.classList.remove("is-pulse");
    c.classList.toggle("is-match", ids.includes(c.id));
    c.classList.toggle("is-dim", ids.length > 0 && !ids.includes(c.id));
  });
  const markProjects = (ids) => {
    const all = [...document.querySelectorAll(".project-card")];
    const any = all.some((p) => ids.includes(p.id));
    all.forEach((p) => {
      p.classList.remove("is-pulse");
      p.classList.toggle("is-match", ids.includes(p.id));
      p.classList.toggle("is-dim", any && !ids.includes(p.id));
    });
  };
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
  function jump(id) {
    const el = document.getElementById(id);
    if (!el) return;
    if (el.classList.contains("inv-card")) {
      pressFilter("all");
      mark([id]);
    }
    markProjects([id]);
    void el.offsetWidth; // restart the pulse on a repeat jump
    el.classList.add("is-pulse");
    const nav = document.querySelector(".nav");
    const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - (nav ? nav.offsetHeight : 64) - 16);
    if (window.__lenis) window.__lenis.scrollTo(top); else window.scrollTo({ top, behavior: reduced ? "auto" : "smooth" });
    (el.querySelector(".open-btn") || el).focus({ preventScroll: true });
  }
  function select(pill) {
    if (!panel) return;
    const on = pill && pill.getAttribute("aria-pressed") !== "true" ? pill : null;
    pills.forEach((p) => p.setAttribute("aria-pressed", String(p === on)));
    panel.querySelector(".attack-detail-empty").hidden = !!on;
    panel.querySelector(".attack-detail-body").hidden = !on;
    pressFilter("all");
    if (!on) { mark([]); markProjects([]); return; }
    const list = on.dataset.sources.split(" ");
    const quals = pairs(on.dataset.quals), hints = pairs(on.dataset.hints);
    const targets = list.map((k) => sources[k].target);
    mark(targets.filter((id) => id.startsWith("card-")));
    markProjects(targets);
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
  if (clear) clear.addEventListener("click", () => reset());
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
  function lockSource(key) {
    locked = key;
    srcButtons.forEach((o) => o.setAttribute("aria-pressed", String(o.dataset.source === key)));
    paint(key);
  }
  // one way back to the resting state: Clear, All, or Esc
  function reset() {
    select(null);
    lockSource("all");
    pressFilter("all");
    mark([]);
    markProjects([]);
    status.textContent = "Highlighting cleared";
  }
  filters.forEach((b) => b.addEventListener("click", () => {
    const key = b.dataset.filter;
    if (key === "all") return reset();
    reset();
    pressFilter(key);
    const ids = cards.filter((c) => c.dataset.cats.split(" ").includes(key)).map((c) => c.id);
    mark(ids);
    status.textContent = ids.length + " cases highlighted";
  }));
  document.addEventListener("keydown", (e) => {
    // Esc belongs to whatever is on top first: dialogs, the search palette, the mobile menu
    if (e.key !== "Escape" || e.defaultPrevented || document.querySelector("dialog[open], .cmd-palette.open, .nav-links.open")) return;
    reset();
  });
  srcButtons.forEach((b) => {
    const key = b.dataset.source;
    b.addEventListener("click", () => {
      if (key === "all") return reset();
      select(null);
      lockSource(key);
      const target = sources[key].target;
      mark(target.startsWith("card-") ? [target] : []);
      markProjects([target]);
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
