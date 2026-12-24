// case-cards.js — cursor-following spotlight on every glass surface (cards, tiles, panels).
// Sets --mx/--my on the element; the glow itself is CSS (polish.css). Desktop pointers only.

const SELECTOR = [
  ".project-card", ".stat", ".now-item", ".skill-group", ".edu-card", ".contact-card",
  ".timeline-content", ".attack-cell", ".status-col", ".triage", ".callout", ".case-nav a", ".code-block", ".marquee", ".outcome",
].join(",");

export function initCaseCards() {
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  document.querySelectorAll(SELECTOR).forEach((el) => {
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", e.clientX - r.left + "px");
      el.style.setProperty("--my", e.clientY - r.top + "px");
    });
    el.addEventListener("pointerleave", () => {
      el.style.removeProperty("--mx");
      el.style.removeProperty("--my");
    });
  });
}
