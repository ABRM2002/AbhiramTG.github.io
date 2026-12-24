// timeline.js — experience timeline: the progress line draws as you scroll (ScrollTrigger scrub)
// and the item nearest the reading line is highlighted. Transform only (scaleY).
// Reduced motion: line fully drawn, items active. No JS: static muted line.

export function initTimeline() {
  const timeline = document.querySelector(".timeline");
  if (!timeline) return;
  const g = window.gsap;
  const ST = window.ScrollTrigger;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const bar = document.createElement("span");
  bar.className = "timeline-progress";
  bar.setAttribute("aria-hidden", "true");
  timeline.prepend(bar);

  const items = [...timeline.querySelectorAll(".timeline-item")];

  if (!g || !ST || reduced) {
    items.forEach((i) => i.classList.add("is-active"));
    return; // CSS shows the full line when .js-timeline is absent
  }

  g.registerPlugin(ST);
  timeline.classList.add("js-timeline");
  g.set(bar, { scaleY: 0, transformOrigin: "top" });

  g.to(bar, {
    scaleY: 1,
    ease: "none",
    scrollTrigger: {
      trigger: timeline,
      start: "top 65%",
      end: "bottom 65%",
      scrub: 0.4,
    },
  });

  items.forEach((item) => {
    ST.create({
      trigger: item,
      start: "top 65%",
      end: "bottom 65%",
      onToggle: (self) => item.classList.toggle("is-active", self.isActive),
      onEnter: () => item.classList.add("is-reached"),
      onRefresh: (self) => { if (self.progress > 0) item.classList.add("is-reached"); },
    });
  });
}
