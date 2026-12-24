// pipeline.js — hero SOAR lifecycle: SVG built from the <ol> in the HTML, animated with GSAP.
// - Packet travels Alert -> ... -> Close, nodes and edges light up in sequence
// - Tooltip (via data-tooltip + tooltips.js) on hover AND focus; roving tabindex + arrow keys
// - Pauses when off-screen or tab hidden; static under prefers-reduced-motion
// - Horizontal two-row snake on wide screens, vertical list on narrow screens
// Only transform/opacity are animated.

const NS = "http://www.w3.org/2000/svg";
const MOBILE_MQ = "(max-width: 700px)";
const REDUCED_MQ = "(prefers-reduced-motion: reduce)";

function el(name, attrs = {}, parent) {
  const n = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (parent) parent.appendChild(n);
  return n;
}

function readSteps(ol) {
  return [...ol.querySelectorAll("li")].map((li) => {
    const name = li.querySelector("strong").textContent.trim();
    const desc = li.textContent.replace(name, "").replace(/^\s*:\s*/, "").trim();
    return { name, short: li.dataset.short || name.toUpperCase(), desc: desc.charAt(0).toUpperCase() + desc.slice(1), sev: li.dataset.sev || "" };
  });
}

// Node centres for each layout
function layout(count, vertical) {
  if (vertical) {
    const gap = 58, top = 34;
    return {
      w: 320, h: top * 2 + gap * (count - 1), r: 20, vertical: true,
      pts: Array.from({ length: count }, (_, i) => ({ x: 44, y: top + i * gap })),
    };
  }
  const perRow = 5, xs = [80, 240, 400, 560, 720];
  const pts = [];
  for (let i = 0; i < count; i++) {
    if (i < perRow) pts.push({ x: xs[i], y: 80 });
    else pts.push({ x: xs[perRow - 1 - (i - perRow)], y: 230 }); // second row runs right to left
  }
  return { w: 800, h: 310, r: 30, vertical: false, pts };
}

export function initPipeline() {
  const fig = document.getElementById("hero-pipeline");
  const ol = fig && fig.querySelector(".pipeline-steps");
  if (!fig || !ol) return;

  const steps = readSteps(ol);
  const mobileMq = window.matchMedia(MOBILE_MQ);
  const reducedMq = window.matchMedia(REDUCED_MQ);
  const hasGsap = typeof window.gsap !== "undefined";

  let svg = null;
  let tl = null;
  let visible = true;
  let tabVisible = !document.hidden;

  function syncPlayState() {
    if (!tl) return;
    if (visible && tabVisible && !reducedMq.matches) tl.play();
    else tl.pause();
  }

  function build() {
    if (tl) { tl.kill(); tl = null; }
    if (svg) svg.remove();

    const L = layout(steps.length, mobileMq.matches);
    svg = el("svg", {
      class: "pipeline-svg" + (L.vertical ? " is-vertical" : ""),
      viewBox: `0 0 ${L.w} ${L.h}`,
      role: "group",
      "aria-label": "SOAR lifecycle: " + steps.map((s) => s.name).join(", "),
    });
    fig.insertBefore(svg, fig.querySelector("figcaption"));
    ol.hidden = true; // the SVG nodes carry the same text for assistive tech

    // Edges (base + lit overlay)
    const edgeLit = [];
    const edgeG = el("g", { class: "pl-edges" }, svg);
    for (let i = 0; i < L.pts.length - 1; i++) {
      const a = L.pts[i], b = L.pts[i + 1];
      const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy);
      const ux = dx / len, uy = dy / len, pad = L.r + 4;
      const d = `M${a.x + ux * pad} ${a.y + uy * pad} L${b.x - ux * pad} ${b.y - uy * pad}`;
      el("path", { d, class: "pl-edge" }, edgeG);
      edgeLit.push(el("path", { d, class: "pl-edge pl-edge-lit" }, edgeG));
    }

    // Nodes
    const nodes = [];
    const nodeG = el("g", { class: "pl-nodes" }, svg);
    steps.forEach((s, i) => {
      const p = L.pts[i];
      const g = el("g", {
        class: "node" + (s.sev ? " sev-" + s.sev : ""),
        tabindex: i === 0 ? "0" : "-1",
        role: "img",
        "aria-label": `Step ${i + 1} of ${steps.length}, ${s.name}: ${s.desc}`,
        "data-tooltip": `${s.name}: ${s.desc}`,
        "data-step": String(i + 1),
      }, nodeG);
      el("circle", { cx: p.x, cy: p.y, r: L.r + 8, class: "pl-hit" }, g); // larger hit area
      el("circle", { cx: p.x, cy: p.y, r: L.r, class: "pl-base" }, g);
      const ring = el("circle", { cx: p.x, cy: p.y, r: L.r, class: "pl-ring" }, g);
      const num = el("text", { x: p.x, y: p.y + 5, class: "pl-num", "text-anchor": "middle" }, g);
      num.textContent = String(i + 1).padStart(2, "0");
      const label = el("text", L.vertical
        ? { x: p.x + L.r + 16, y: p.y + 5, class: "pl-label", "text-anchor": "start" }
        : { x: p.x, y: p.y + L.r + 24, class: "pl-label", "text-anchor": "middle" }, g);
      label.textContent = s.short;
      nodes.push({ g, ring, label });
    });

    // Packet
    const packet = el("g", { class: "pl-packet" }, svg);
    el("circle", { r: 7, class: "pl-packet-dot" }, packet);

    wireKeyboard(nodes.map((n) => n.g));

    // Static end state: everything lit, packet hidden
    const lightAll = () => {
      nodes.forEach((n) => { n.ring.style.opacity = 1; n.g.classList.add("is-lit"); });
      edgeLit.forEach((e) => { e.style.opacity = 1; });
      packet.style.opacity = 0;
    };

    if (!hasGsap || reducedMq.matches) { lightAll(); return; }

    const g = window.gsap;
    g.set(packet, { x: L.pts[0].x, y: L.pts[0].y, opacity: 0 });
    g.set([...nodes.map((n) => n.ring), ...edgeLit], { opacity: 0 });

    tl = g.timeline({ repeat: -1, repeatDelay: 0.6, paused: true, defaults: { ease: "power2.inOut" } });
    tl.to(packet, { opacity: 1, duration: 0.3 }, 0);
    steps.forEach((_, i) => {
      if (i > 0) {
        const t = tl.duration();
        tl.to(packet, { x: L.pts[i].x, y: L.pts[i].y, duration: 0.8 }, t);
        tl.to(edgeLit[i - 1], { opacity: 1, duration: 0.8 }, t);
      }
      tl.to(nodes[i].ring, { opacity: 1, duration: 0.25, ease: "power3.out" }, ">-0.05");
      tl.call(() => nodes[i].g.classList.add("is-lit"), null, "<");
      tl.to({}, { duration: 0.35 }); // dwell on the node
    });
    tl.to(packet, { opacity: 0, duration: 0.4 }, ">+0.5");
    // fade everything back out before the loop restarts
    tl.to([...nodes.map((n) => n.ring), ...edgeLit], { opacity: 0, duration: 0.5 }, ">");
    tl.call(() => nodes.forEach((n) => n.g.classList.remove("is-lit")), null, "<");
    tl.set(packet, { x: L.pts[0].x, y: L.pts[0].y });
    syncPlayState();
  }

  function wireKeyboard(groups) {
    groups.forEach((g, i) => {
      g.addEventListener("keydown", (e) => {
        let j = null;
        if (e.key === "ArrowRight" || e.key === "ArrowDown") j = Math.min(i + 1, groups.length - 1);
        else if (e.key === "ArrowLeft" || e.key === "ArrowUp") j = Math.max(i - 1, 0);
        else if (e.key === "Home") j = 0;
        else if (e.key === "End") j = groups.length - 1;
        if (j === null) return;
        e.preventDefault();
        groups[i].setAttribute("tabindex", "-1");
        groups[j].setAttribute("tabindex", "0");
        groups[j].focus();
      });
    });
  }

  build();
  mobileMq.addEventListener("change", () => { build(); document.dispatchEvent(new CustomEvent("pipeline:rebuilt")); });
  reducedMq.addEventListener("change", build);
  document.addEventListener("visibilitychange", () => { tabVisible = !document.hidden; syncPlayState(); });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver((entries) => {
      visible = entries[entries.length - 1].isIntersecting;
      syncPlayState();
    }, { threshold: 0.1 }).observe(fig);
  }
}
