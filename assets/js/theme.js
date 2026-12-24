// theme.js — dark/light theme with localStorage + OS preference

export function initTheme() {
  const toggle = document.getElementById("theme-toggle");
  if (!toggle) return;

  // Follow the OS preference; dark is the fallback when there is no light preference
  const prefersLight = window.matchMedia("(prefers-color-scheme: light)").matches;
  const saved = readSaved();
  const initial = saved || (prefersLight ? "light" : "dark");

  document.documentElement.setAttribute("data-theme", initial);
  updateIcon(initial);

  toggle.addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme");
    const next = current === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try { localStorage.setItem("theme", next); } catch (_) { /* storage unavailable */ }
    updateIcon(next);
  });

  // Listen for OS changes (only if user hasn't set a preference)
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (e) => {
    if (!readSaved()) {
      const next = e.matches ? "dark" : "light";
      document.documentElement.setAttribute("data-theme", next);
      updateIcon(next);
    }
  });
}

function readSaved() {
  try {
    const v = localStorage.getItem("theme");
    return v === "dark" || v === "light" ? v : null;
  } catch (_) {
    return null;
  }
}

function updateIcon(theme) {
  const toggle = document.getElementById("theme-toggle");
  if (!toggle) return;
  const icon = toggle.querySelector(".theme-icon");
  if (icon) {
    // Sun (light) / Moon (dark) — inline SVG, no emoji
    icon.innerHTML = theme === "dark"
      ? '<circle cx="12" cy="12" r="5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'
      : '<circle cx="12" cy="12" r="5" fill="currentColor"/><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" fill="currentColor"/>';
  }
  toggle.setAttribute("aria-label", theme === "dark" ? "Switch to light theme" : "Switch to dark theme");
}