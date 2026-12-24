// mobile-menu.js — accessible mobile navigation

export function initMobileMenu() {
  const toggle = document.querySelector(".nav-toggle");
  const links = document.querySelector(".nav-links");
  if (!toggle || !links) return;

  let focusTrap = null;

  function open() {
    links.classList.add("open");
    toggle.classList.add("open");
    toggle.setAttribute("aria-expanded", "true");
    document.body.style.overflow = "hidden";
    focusTrap = setupFocusTrap(links);
  }

  function close() {
    links.classList.remove("open");
    toggle.classList.remove("open");
    toggle.setAttribute("aria-expanded", "false");
    document.body.style.overflow = "";
    if (focusTrap) { focusTrap(); focusTrap = null; }
  }

  toggle.addEventListener("click", () => {
    links.classList.contains("open") ? close() : open();
  });

  links.querySelectorAll(".nav-link").forEach(link => {
    link.addEventListener("click", close);
  });

  document.addEventListener("click", (e) => {
    if (links.classList.contains("open") &&
        !links.contains(e.target) &&
        !toggle.contains(e.target)) {
      close();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && links.classList.contains("open")) {
      close();
      toggle.focus();
    }
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 768 && links.classList.contains("open")) {
      close();
    }
  });
}

function setupFocusTrap(container) {
  const focusable = container.querySelectorAll(
    'a[href], button, textarea, input, select, [tabindex]:not([tabindex="-1"])'
  );
  if (!focusable.length) return () => {};
  const first = focusable[0];
  const last = focusable[focusable.length - 1];

  function handleTab(e) {
    if (e.key !== "Tab") return;
    if (e.shiftKey) {
      if (document.activeElement === first) { e.preventDefault(); last.focus(); }
    } else {
      if (document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  }
  container.addEventListener("keydown", handleTab);
  return () => container.removeEventListener("keydown", handleTab);
}