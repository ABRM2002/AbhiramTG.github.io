// main.js — foundation JS (ES module)
// Runs after DOMContentLoaded; no inline scripts in HTML

// A refresh always starts at the top (home), never at the last scroll position or a leftover #hash.
(function resetOnReload() {
  try {
    const nav = performance.getEntriesByType("navigation")[0];
    if (nav && nav.type === "reload") {
      history.scrollRestoration = "manual";
      // ScrollTrigger otherwise puts restoration back to "auto" on load and the browser restores the old position
      if (window.ScrollTrigger && window.ScrollTrigger.clearScrollMemory) window.ScrollTrigger.clearScrollMemory("manual");
      if (location.hash) history.replaceState(null, "", location.pathname + location.search);
      window.scrollTo(0, 0);
      window.addEventListener("load", () => { window.scrollTo(0, 0); if (window.__lenis) window.__lenis.scrollTo(0, { immediate: true }); }, { once: true });
    }
    // A link such as /#writing is honoured once, then the hash is dropped so the next refresh opens at the top.
    if (location.hash && nav && nav.type !== "reload") {
      window.addEventListener("load", () => setTimeout(() => history.replaceState(null, "", location.pathname + location.search), 600), { once: true });
    }
  } catch (_) { /* no-op */ }
})();

import { initTheme } from "./theme.js";
import { initPointer } from "./pointer.js";
import { initCommandPalette } from "./cmd-palette.js";
import { initMobileMenu } from "./mobile-menu.js";
import { initSmoothScroll } from "./smooth-scroll.js";
import { initCopyEmail } from "./copy-email.js";
import { initTooltips } from "./tooltips.js";
import { initPipeline } from "./pipeline.js";
import { initAttackMatrix } from "./attack-matrix.js";
import { initTimeline } from "./timeline.js";
import { initCaseCards } from "./case-cards.js";
import { initCaseCopy } from "./case-copy.js";
import { initMotion } from "./motion.js";
import { initBackdrop } from "./backdrop.js";
import { initDeck } from "./deck.js";

document.addEventListener("DOMContentLoaded", () => {
  // Order matters: theme first to avoid flash
  initTheme();
  initPointer();
  initDeck();
  initMobileMenu();
  initSmoothScroll();
  initCopyEmail();
  initPipeline(); // builds the nodes that tooltips bind to
  initTooltips();
  document.addEventListener("pipeline:rebuilt", () => initTooltips(document.getElementById("hero-pipeline")));
  initCommandPalette();
  initAttackMatrix();
  initTimeline();
  initCaseCards();
  initCaseCopy();
  initMotion();
  if ("requestIdleCallback" in window) requestIdleCallback(initBackdrop, { timeout: 2500 });
  else setTimeout(initBackdrop, 1500);

  // Expose for debugging
  window.__ABHIRAM = { /* debug hooks */ };
});