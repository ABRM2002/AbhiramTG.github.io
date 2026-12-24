// cmd-palette.js — ⌘K / Ctrl+K command palette (accessible, focus-trapped)

// Pages in /work/ set <html data-root="../"> so every link resolves from the site root
const ROOT = document.documentElement.dataset.root || './';

const ACTIONS = [
  { id: 'home', label: 'Go to About', keys: ['g', 'h'], action: () => gotoSection('hero') },
  { id: 'projects', label: 'Go to Projects', keys: ['g', 'p'], action: () => gotoSection('projects') },
  { id: 'cases', label: 'Go to Investigations', keys: ['g', 'c'], action: () => gotoSection('investigations') },
  { id: 'attack', label: 'Go to ATT&CK Coverage', keys: ['g', 'a'], action: () => gotoSection('attack-map') },
  { id: 'experience', label: 'Go to Experience', keys: ['g', 'e'], action: () => gotoSection('experience') },
  { id: 'skills', label: 'Go to Technical Skills', keys: ['g', 's'], action: () => gotoSection('skills') },
  { id: 'education', label: 'Go to Certifications', keys: ['g', 'd'], action: () => gotoSection('education') },
  { id: 'contact', label: 'Go to Contact', keys: ['g', 'k'], action: () => gotoSection('contact') },
  { id: 'case-soar', label: 'Open project: SOAR Automation Lab', keys: ['1'], action: () => navigate('work/soar-ir-automation.html') },
  { id: 'case-nids', label: 'Open project: Hybrid NIDS & AI Triage', keys: ['2'], action: () => navigate('work/ai-l1-triage-nids.html') },
  { id: 'case-dfir', label: 'Open project: DFIR CTF Platform', keys: ['3'], action: () => navigate('work/dfir-lab-suite.html') },
  { id: 'resume', label: 'Download Resume', keys: ['r'], action: () => downloadResume() },
  { id: 'email', label: 'Copy email address', keys: ['e'], action: () => copyEmail() },
  { id: 'theme', label: 'Toggle theme', keys: ['t'], action: () => toggleTheme() },
];

function navigate(path) {
  window.location.href = ROOT + path;
}

function gotoSection(id) {
  const el = document.getElementById(id);
  if (!el || ROOT !== './') { navigate('#' + id); return; }
  const nav = document.querySelector('.nav');
  const offset = el.offsetTop - (nav ? nav.offsetHeight : 64) - 24;
  if (window.__lenis) window.__lenis.scrollTo(Math.max(0, offset)); else window.scrollTo({ top: Math.max(0, offset), behavior: 'smooth' });
}

function downloadResume() {
  const a = document.createElement('a');
  a.href = ROOT + 'assets/Abhiram_T_G_Resume.pdf';
  a.download = 'Abhiram_T_G_Resume.pdf';
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function copyEmail() {
  const btn = document.querySelector('.copy-email[data-email]');
  if (btn) btn.click();
}


function toggleTheme() {
  const btn = document.getElementById('theme-toggle');
  if (btn) btn.click();
}

export function initCommandPalette() {
  const palette = document.getElementById('cmd-palette');
  const input = document.getElementById('cmd-input');
  const results = document.getElementById('cmd-results');
  const trigger = document.getElementById('nav-search');
  if (!palette || !input || !results) return;

  let index = -1;

  function open() {
    if (document.querySelector('dialog[open]')) return; // a case file or report is on top
    palette.classList.add('open');
    palette.removeAttribute('inert');
    palette.setAttribute('aria-modal', 'true');
    input.setAttribute('aria-expanded', 'true');
    results.innerHTML = '';
    index = -1;
    input.focus();
    input.value = '';
    filter('');
  }

  function close() {
    if (trigger && palette.contains(document.activeElement)) trigger.focus({ preventScroll: true });
    palette.classList.remove('open');
    palette.setAttribute('inert', '');
    palette.removeAttribute('aria-modal');
    input.setAttribute('aria-expanded', 'false');
  }

  function filter(q) {
    const query = q.trim().toLowerCase();
    results.innerHTML = '';
    if (!query) {
      ACTIONS.forEach(a => appendItem(a));
      return;
    }
    ACTIONS.forEach(a => {
      if (a.label.toLowerCase().includes(query)) appendItem(a);
    });
    index = -1;
  }

  function appendItem(a) {
    const div = document.createElement('div');
    div.className = 'cmd-item';
    div.setAttribute('role', 'option');
    div.setAttribute('tabindex', '0');
    div.innerHTML =
      '<span>' + escapeHtml(a.label) + '</span>' +
      '<kbd>' + escapeHtml(a.keys.map(k => k.toUpperCase()).join('')) + '</kbd>';
    div.addEventListener('click', () => { close(); a.action(); });
    results.appendChild(div);
  }

  function move(dir) {
    const items = results.querySelectorAll('.cmd-item');
    if (!items.length) return;
    index = (index + dir + items.length) % items.length;
    items.forEach((it, i) => it.classList.toggle('selected', i === index));
    items[index].scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  function activate() {
    const items = results.querySelectorAll('.cmd-item');
    if (!items.length) return;
    if (index < 0) index = 0;
    items[index].click();
  }

  input.addEventListener('input', () => filter(input.value));
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
    else if (e.key === 'Enter') { e.preventDefault(); activate(); }
    else if (e.key === 'Escape') { e.preventDefault(); close(); }
  });

  palette.addEventListener('click', (e) => {
    if (e.target === palette) close();
  });

  if (trigger) trigger.addEventListener('click', (e) => { e.stopPropagation(); open(); });

  document.addEventListener('keydown', (e) => {
    const typing = e.target.closest && e.target.closest('input, textarea, select, [contenteditable]');
    if (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      open();
    } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      palette.classList.contains('open') ? close() : open();
    } else if (e.key === 'Escape' && palette.classList.contains('open')) {
      close();
    }
  });

  // Click outside to close
  document.addEventListener('click', (e) => {
    if (palette.classList.contains('open') && !palette.contains(e.target)) {
      close();
    }
  });

  // Focus trap: keep Tab cycling inside the palette (input + result items)
  palette.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const items = results.querySelectorAll('.cmd-item');
    const focusable = [input, ...items];
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;
    if (e.shiftKey) {
      if (active === first) { e.preventDefault(); last.focus(); }
    } else {
      if (active === last) { e.preventDefault(); first.focus(); }
    }
  });
}

function escapeHtml(s) {
  return s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}