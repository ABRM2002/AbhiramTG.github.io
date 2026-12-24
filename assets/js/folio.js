// folio.js — opens a case or project card as a two-page file in a top-level stage under <body>.
// A modal <dialog> gives the top layer, an inert page behind it and correct Esc layering with the
// incident report. Only transform and opacity are animated. Timings live in folio.css (--folio-*).

const ICON_CLOSE = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}
const button = (cls, label) => { const b = el("button", cls, label); b.type = "button"; return b; };

export function initFolio({ openReport }) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const narrow = window.matchMedia("(max-width: 768px)");

  const stage = el("dialog");
  stage.id = "case-folio-stage";
  stage.setAttribute("aria-labelledby", "folio-title");
  stage.setAttribute("data-lenis-prevent", "");
  document.body.appendChild(stage);

  let card = null, trigger = null, parts = null, busy = false;

  const ms = (name) => parseFloat(getComputedStyle(stage).getPropertyValue(name)) || 0;
  const ease = () => getComputedStyle(stage).getPropertyValue("--folio-ease").trim() || "ease-out";
  const play = (node, frames, duration, delay = 0, fill = "backwards") =>
    node.animate(frames, { duration, delay, easing: ease(), fill });
  const settle = (anims) => Promise.all(anims.map((a) => a.finished)).catch(() => {});

  // ---- content, read from the page so there is one source of truth ----
  const chipList = (items) => {
    const list = el("ul", "folio-chips");
    items.forEach((t) => list.appendChild(el("li", "", t)));
    return list;
  };
  const block = (heading, ...nodes) => {
    const b = el("div", "folio-block rv");
    b.append(el("h4", "", heading), ...nodes);
    return b;
  };
  const mapping = (rows) => {
    const map = el("ul", "folio-map");
    rows.forEach(({ name, id, qual }) => {
      const item = el("li", "rv");
      item.append(el("span", "", name), el("span", "folio-tid", id));
      if (qual) item.appendChild(el("span", "folio-qual", qual));
      map.appendChild(item);
    });
    return [el("h4", "rv", "MITRE ATT&CK"), map];
  };

  function caseModel(source) {
    const text = (sel) => source.querySelector(sel)?.textContent.trim() || "";
    const [signal, verdict, tools] = [...source.querySelectorAll(".inv-back dd")].map((d) => d.textContent.trim());
    const date = (text(".report-meta").match(/\d{1,2} [A-Z][a-z]{2} \d{4}/) || [""])[0];
    const cut = verdict.indexOf(":");
    const badge = el("p", "verdict-badge", cut > 0 ? verdict.slice(0, cut) : verdict);
    const rows = [...source.querySelectorAll(".inv-back .map-list li")].map((li) => {
      const name = li.querySelector(".map-name").textContent;
      const q = name.match(/\s*\(([^)]*)\)$/);
      return { name: q ? name.slice(0, q.index) : name, id: li.querySelector(".map-id").textContent, qual: q && q[1] };
    });
    const report = button("btn btn-primary", "View Incident Report");
    report.addEventListener("click", () => { if (!busy) openReport(source, report); });
    return {
      eyebrow: text(".inv-eyebrow"), title: text(".inv-name"), id: text(".inv-id"),
      meta: [text(".inv-id"), text(".seal"), date].filter(Boolean).join(" · "),
      art: source.querySelector(".inv-art img, .inv-art svg"),
      left: [
        block("Signal", el("p", "", signal)),
        block("Verdict", badge, ...(cut > 0 ? [el("p", "", verdict.slice(cut + 1).trim())] : [])),
        block("Key Tools", chipList(tools.split(/,\s*/))),
      ],
      right: mapping(rows), action: report,
    };
  }

  // a project's techniques are the ones the coverage map attributes to it
  function techniques(id) {
    const key = document.querySelector(`[data-src][data-target="${id}"]`)?.dataset.src;
    if (!key) return [];
    return [...document.querySelectorAll(".swim .tq[data-tech]")]
      .filter((p) => p.dataset.sources.split(" ").includes(key))
      .map((p) => ({
        name: p.dataset.tactics.replace(/\s*\(TA\d+\)/g, "") + " — " + p.querySelector(".tq-name").textContent,
        id: p.dataset.tech,
      }));
  }

  function emblem() {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    const shape = (tag, attrs) => {
      const n = document.createElementNS(ns, tag);
      Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v));
      svg.appendChild(n);
    };
    [["viewBox", "0 0 120 120"], ["fill", "none"], ["stroke", "currentColor"], ["aria-hidden", "true"]].forEach(([k, v]) => svg.setAttribute(k, v));
    shape("circle", { cx: 60, cy: 60, r: 52 });
    shape("circle", { cx: 60, cy: 60, r: 38, "stroke-dasharray": "6 4" });
    shape("polygon", { points: "60,28 88,44 88,76 60,92 32,76 32,44" });
    shape("circle", { cx: 60, cy: 60, r: 7 });
    return svg;
  }

  function projectModel(source) {
    const text = (sel) => source.querySelector(sel)?.textContent.trim() || "";
    const stack = [...source.querySelectorAll(".project-stack .tag")].map((t) => t.textContent);
    const link = source.querySelector(".project-title a");
    const tools = block(link ? "Tools" : "Platforms", chipList(stack));
    const rows = techniques(source.id);
    let action = null;
    if (link) {
      action = el("a", "btn btn-primary", "Read the write-up");
      action.href = link.getAttribute("href");
    }
    return {
      eyebrow: text(".project-badge"), title: text(".project-title"), id: "", meta: text(".project-badge"), art: null,
      left: [block("Summary", el("p", "", text(".project-line"))), ...(rows.length ? [tools] : [])],
      right: rows.length ? mapping(rows) : [tools], action,
    };
  }

  function build(source) {
    const data = source.classList.contains("inv-card") ? caseModel(source) : projectModel(source);
    const art = data.art;

    const shade = el("div", "folio-shade");
    const view = el("div", "folio-view");
    const shift = el("div", "folio-shift");
    const book = el("div", "folio");

    const cover = el("div", "folio-cover");
    const face = el("div", "cover-face");
    face.setAttribute("aria-hidden", "true");
    const frame = el("div", "cover-frame");
    frame.appendChild(art ? art.cloneNode(true) : emblem());
    face.append(el("p", "cover-eyebrow", data.eyebrow), frame, el("p", "cover-title", data.title), el("p", "cover-id", data.id));

    const left = el("section", "folio-page folio-left");
    if (art && art.tagName === "IMG") { const wash = art.cloneNode(); wash.className = "page-wash"; left.appendChild(wash); }
    const leftScroll = el("div", "folio-scroll");
    leftScroll.tabIndex = 0;
    const title = el("h3", "rv", data.title);
    title.id = "folio-title";
    leftScroll.append(title, el("p", "folio-meta rv", data.meta), ...data.left);
    left.appendChild(leftScroll);

    const right = el("section", "folio-page folio-right");
    const close = button("folio-close", "");
    close.innerHTML = ICON_CLOSE + "<span>Close</span>";
    close.setAttribute("aria-label", "Close (Esc)");
    const rightScroll = el("div", "folio-scroll");
    rightScroll.tabIndex = 0;
    rightScroll.append(...data.right);
    right.append(close, rightScroll);
    if (data.action) {
      const actions = el("p", "folio-actions rv");
      actions.appendChild(data.action);
      right.appendChild(actions);
    }

    const seam = el("div", "folio-seam");
    seam.setAttribute("aria-hidden", "true");

    cover.append(face, left);
    book.append(right, cover, seam);
    shift.appendChild(book);
    view.appendChild(shift);
    stage.replaceChildren(shade, view);

    close.addEventListener("click", closeFolio);
    shade.addEventListener("click", closeFolio);
    return { shade, view, shift, book, cover, face, seam, focus: data.action || close, reveals: [...stage.querySelectorAll(".rv")] };
  }

  // one page is W by H; the closed book sits centred, the open spread centres its spine
  function measure() {
    const vw = document.documentElement.clientWidth, vh = window.innerHeight;
    const isNarrow = narrow.matches;
    stage.classList.toggle("is-narrow", isNarrow);
    const h = Math.min(vh * 0.82, 660);
    const w = isNarrow ? Math.min(vw - 24, 520) : Math.min(430, (vw - 56) / 2, h * 0.75);
    stage.style.setProperty("--page-w", w + "px");
    stage.style.setProperty("--page-h", h + "px");
    return { w, isNarrow };
  }

  // transform that lays the closed book exactly over the card it came from
  function overCard() {
    const r = card.getBoundingClientRect(), b = parts.book;
    // offset* is the untransformed layout box, so this also holds for the narrow single panel
    return `translate3d(${r.left - b.offsetLeft}px, ${r.top - b.offsetTop}px, 0) scale(${r.width / b.offsetWidth}, ${r.height / b.offsetHeight})`;
  }

  async function open(source, from) {
    if (busy || stage.open) return;
    busy = true;
    card = source;
    trigger = from;
    parts = build(source);
    stage.showModal();
    const g = measure();
    stage.classList.add("is-open");
    const start = overCard();
    card.classList.add("is-ghost");
    if (window.__lenis) window.__lenis.stop();

    let anims;
    if (reduced.matches) {
      anims = [play(stage, [{ opacity: 0 }, { opacity: 1 }], ms("--folio-fade"))];
    } else {
      const unfoldAt = ms("--folio-unfold-delay"), unfold = ms("--folio-unfold");
      anims = [
        play(parts.shade, [{ opacity: 0 }, { opacity: 1 }], ms("--folio-dim")),
        play(parts.book, [{ transform: start }, { transform: "none" }], ms("--folio-approach")),
      ];
      if (g.isNarrow) {
        anims.push(play(parts.face, [
          { visibility: "visible", opacity: 1, transform: "perspective(1400px) rotateY(0deg)" },
          { visibility: "visible", opacity: 0, transform: "perspective(1400px) rotateY(-100deg)" },
        ], unfold, unfoldAt));
      } else {
        anims.push(
          play(parts.shift, [{ transform: "translate3d(0, 0, 0)" }, { transform: `translate3d(${g.w / 2}px, 0, 0)` }], unfold, unfoldAt),
          play(parts.cover, [{ transform: "translateZ(2px) rotateY(0deg)" }, { transform: "translateZ(2px) rotateY(-172deg)" }], unfold, unfoldAt),
          play(parts.seam, [{ opacity: 0 }, { opacity: 1, offset: 0.45 }, { opacity: 0.35 }], unfold, unfoldAt + unfold * 0.25, "both"),
        );
      }
      const revealAt = unfoldAt + unfold * 0.5;
      parts.reveals.forEach((n, i) => anims.push(play(n,
        [{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }],
        ms("--folio-reveal"), revealAt + i * ms("--folio-stagger"))));
    }
    await settle(anims);
    busy = false;
    if (stage.open) parts.focus.focus({ preventScroll: true });
  }

  async function closeFolio() {
    if (busy || !stage.open) return;
    busy = true;
    const g = measure();
    let anims;
    if (reduced.matches) {
      anims = [play(stage, [{ opacity: 1 }, { opacity: 0 }], ms("--folio-fade"), 0, "forwards")];
    } else {
      const fade = ms("--folio-text-out"), shut = ms("--folio-shut"), back = ms("--folio-return");
      const flyAt = fade + shut * 0.8;
      anims = parts.reveals.map((n) => play(n, [{ opacity: 1 }, { opacity: 0 }], fade, 0, "forwards"));
      if (g.isNarrow) {
        anims.push(play(parts.face, [
          { visibility: "visible", opacity: 0, transform: "perspective(1400px) rotateY(-100deg)" },
          { visibility: "visible", opacity: 1, transform: "perspective(1400px) rotateY(0deg)" },
        ], shut, fade, "forwards"));
      } else {
        anims.push(
          play(parts.cover, [{ transform: "translateZ(2px) rotateY(-172deg)" }, { transform: "translateZ(2px) rotateY(0deg)" }], shut, fade, "forwards"),
          play(parts.shift, [{ transform: `translate3d(${g.w / 2}px, 0, 0)` }, { transform: "translate3d(0, 0, 0)" }], shut, fade, "forwards"),
          play(parts.seam, [{ opacity: 0.35 }, { opacity: 0 }], shut, fade, "forwards"),
        );
      }
      anims.push(
        play(parts.book, [{ transform: "none" }, { transform: overCard() }], back, flyAt, "forwards"),
        play(parts.shade, [{ opacity: 1 }, { opacity: 0 }], back, flyAt, "forwards"),
      );
    }
    await settle(anims);
    stage.close();
    anims.forEach((a) => a.cancel());
    busy = false;
    cleanUp();
  }

  // every way out ends here. The dialog's close event can arrive a frame late, so closeFolio
  // also calls this directly, and a late event is ignored if a new file is already open.
  function cleanUp() {
    if (stage.open || !card) return;
    stage.classList.remove("is-open");
    stage.replaceChildren();
    busy = false;
    card.classList.remove("is-ghost");
    if (window.__lenis) window.__lenis.start();
    if (trigger) trigger.focus({ preventScroll: true });
    card = trigger = parts = null;
  }
  stage.addEventListener("close", cleanUp);
  stage.addEventListener("cancel", (e) => { e.preventDefault(); closeFolio(); });
  stage.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { e.preventDefault(); closeFolio(); return; }
    if (e.key !== "Tab") return;
    const items = [...stage.querySelectorAll('button, [tabindex="0"]')].filter((n) => n.offsetParent !== null);
    if (!items.length) return;
    const i = items.indexOf(document.activeElement);
    const next = e.shiftKey ? (i <= 0 ? items.length - 1 : i - 1) : (i === items.length - 1 ? 0 : i + 1);
    e.preventDefault();
    items[next].focus();
  });
  window.addEventListener("resize", () => {
    if (!stage.open || busy) return;
    const g = measure();
    // the open offset depends on the page width
    parts.shift.style.transform = g.isNarrow ? "" : `translate3d(${g.w / 2}px, 0, 0)`;
  });

  window.addEventListener("pagehide", () => { if (stage.open) stage.close(); }); // never restore an open file on Back

  return open;
}
