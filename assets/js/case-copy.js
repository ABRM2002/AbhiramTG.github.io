// case-copy.js — "Copy" buttons on evidence/code blocks (case-study pages). Confirms via the aria-live toast.

export function initCaseCopy() {
  const buttons = document.querySelectorAll(".copy-btn[data-copy-target]");
  if (!buttons.length) return;
  const toast = document.getElementById("toast-container");

  const notify = (msg) => {
    if (!toast) return;
    const el = document.createElement("div");
    el.className = "toast show";
    el.setAttribute("role", "status");
    el.textContent = msg;
    toast.appendChild(el);
    setTimeout(() => { el.classList.remove("show"); setTimeout(() => el.remove(), 300); }, 2000);
  };

  buttons.forEach((btn) => {
    btn.addEventListener("click", async () => {
      const src = document.getElementById(btn.dataset.copyTarget);
      if (!src) return;
      const text = src.textContent;
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(text);
        } else {
          const ta = document.createElement("textarea");
          ta.value = text;
          ta.setAttribute("readonly", "");
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          ta.remove();
        }
        notify("Copied to clipboard");
      } catch (_) {
        notify("Copy failed, select the text manually");
      }
    });
  });
}
