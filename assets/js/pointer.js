// pointer.js — hover effects follow the pointer actually in use. Some touch-screen laptops report
// "hover: none" even with a mouse or touchpad, so media queries cannot be trusted for this.
export function initPointer() {
  const set = (e) => document.documentElement.classList.toggle("has-mouse", e.pointerType !== "touch");
  window.addEventListener("pointerover", set, { passive: true });
  window.addEventListener("pointerdown", set, { passive: true });
}
