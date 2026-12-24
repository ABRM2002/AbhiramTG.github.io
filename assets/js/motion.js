// motion.js — site-wide motion layer (GSAP + ScrollTrigger + Lenis, all self-hosted).
//  - Lenis smooth scroll on desktop pointers, driven by the single gsap.ticker clock
//  - top scroll-progress bar (scaleX)
//  - nav that tucks away on scroll down and returns on scroll up
//  - section reveals: 16px rise + fade, 600ms, power3.out, once
//  - magnetic hero buttons and a cursor-following hero glow (desktop pointers only)
// Everything animates transform/opacity only. Reduced motion: no smooth scroll, no reveals, no magnetism.
// Content is fully visible without JS; reveal start states are set here, never in CSS.

export function initMotion() {
  const g = window.gsap;
  const ST = window.ScrollTrigger;
  if (!g) return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (ST) g.registerPlugin(ST);

  initNav(ST);
  if (reduced) return;

  // ---- Lenis smooth scroll, synced to the gsap ticker ----
  if (window.Lenis && finePointer) {
    const lenis = new window.Lenis({ lerp: 0.1, smoothWheel: true });
    window.__lenis = lenis;
    if (ST) lenis.on("scroll", ST.update);
    g.ticker.add((t) => lenis.raf(t * 1000));
    g.ticker.lagSmoothing(0);
  }

  if (ST) {
    initProgress(g, ST);
    initReveals(g, ST);
  }

  if (finePointer) {
    initMagnetic(g);
    initHeroGlow(g);
  }
}

function initNav(ST) {
  const nav = document.querySelector(".nav");
  if (!nav) return;
  let lastY = window.scrollY;
  const update = () => {
    const y = window.scrollY;
    nav.classList.toggle("is-scrolled", y > 12);
    const menuOpen = document.querySelector(".nav-links.open");
    const down = y > lastY + 4;
    const up = y < lastY - 4;
    if (y < 120 || menuOpen || nav.matches(":focus-within")) nav.classList.remove("is-hidden");
    else if (down) nav.classList.add("is-hidden");
    else if (up) nav.classList.remove("is-hidden");
    if (down || up) lastY = y;
  };
  window.addEventListener("scroll", update, { passive: true });
  update();
}

function initProgress(g, ST) {
  const bar = document.createElement("div");
  bar.className = "scroll-progress";
  bar.setAttribute("aria-hidden", "true");
  document.body.appendChild(bar);
  g.set(bar, { scaleX: 0, transformOrigin: "left" });
  g.to(bar, {
    scaleX: 1,
    ease: "none",
    scrollTrigger: { trigger: document.documentElement, start: "top top", end: "bottom bottom", scrub: 0.2 },
  });
}

function initReveals(g, ST) {
  const sel = [
    ".section-header",
    ".project-card",
    ".inv-card",
    ".deck-bar",
    ".skill-group",
    ".edu-card",
    ".contact-card",
    ".case-section",
    ".case-meta",
    ".dg",
    ".triage",
  ].join(",");
  const items = [...document.querySelectorAll(sel)].filter((el) => !el.closest(".attack-matrix"));
  if (!items.length) return;
  g.set(items, { opacity: 0, y: 16 });
  ST.batch(items, {
    start: "top 90%",
    once: true,
    onEnter: (batch) =>
      g.to(batch, { opacity: 1, y: 0, duration: 0.6, ease: "power3.out", stagger: 0.08, clearProps: "opacity,transform" }),
  });
}

function initMagnetic(g) {
  document.querySelectorAll(".cta-group .btn").forEach((btn) => {
    const qx = g.quickTo(btn, "x", { duration: 0.4, ease: "power3.out" });
    const qy = g.quickTo(btn, "y", { duration: 0.4, ease: "power3.out" });
    btn.addEventListener("pointermove", (e) => {
      const r = btn.getBoundingClientRect();
      qx((e.clientX - (r.left + r.width / 2)) * 0.22);
      qy((e.clientY - (r.top + r.height / 2)) * 0.28);
    });
    btn.addEventListener("pointerleave", () => { qx(0); qy(0); });
  });
}

function initHeroGlow(g) {
  const hero = document.getElementById("hero");
  if (!hero) return;
  const glow = document.createElement("div");
  glow.className = "hero-glow";
  glow.setAttribute("aria-hidden", "true");
  hero.prepend(glow);
  const qx = g.quickTo(glow, "x", { duration: 0.8, ease: "power3.out" });
  const qy = g.quickTo(glow, "y", { duration: 0.8, ease: "power3.out" });
  hero.addEventListener("pointermove", (e) => {
    const r = hero.getBoundingClientRect();
    qx(e.clientX - r.left);
    qy(e.clientY - r.top);
  });
}
