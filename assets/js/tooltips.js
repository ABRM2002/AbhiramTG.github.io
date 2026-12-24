// tooltips.js — accessible tooltips: hover + focus, keyboard dismiss

export function initTooltips(root = document) {
  const tips = root.querySelectorAll('[data-tooltip]');
  if (!tips.length) return;

  tips.forEach(el => {
    if (el._tipBound) return;
    el._tipBound = true;
    el.addEventListener('focus', () => show(el));
    el.addEventListener('blur', () => hide(el));
    el.addEventListener('pointerenter', () => show(el));
    el.addEventListener('pointerleave', () => hide(el));
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') hide(el);
    });
  });
}

function show(el) {
  let tip = el._tooltip;
  if (!tip) {
    tip = document.createElement('div');
    tip.className = 'tooltip';
    tip.textContent = el.getAttribute('data-tooltip');
    tip.setAttribute('role', 'tooltip');
    document.body.appendChild(tip);
    el._tooltip = tip;
  }
  position(el, tip);
  requestAnimationFrame(() => tip.classList.add('visible'));
}

function hide(el) {
  const tip = el._tooltip;
  if (tip) {
    tip.classList.remove('visible');
    setTimeout(() => { if (tip.parentNode) tip.remove(); }, 180);
    el._tooltip = null;
  }
}

function position(el, tip) {
  const rect = el.getBoundingClientRect();
  const tipRect = tip.getBoundingClientRect();
  const above = rect.top - tipRect.height - 12 > 8;
  const left = rect.left + rect.width / 2 - tipRect.width / 2;
  const top = above ? rect.top - tipRect.height - 12 : rect.bottom + 12;
  tip.style.left = Math.max(8, Math.min(left, window.innerWidth - tipRect.width - 8)) + 'px';
  tip.style.top = Math.max(8, top) + 'px';
  tip.style.transform = above ? 'translateY(-4px)' : 'translateY(4px)';
}