// backdrop.js — "terminal rain" background: faint hex columns falling behind the page.
// Professional, not a movie effect: very low opacity, masked away from the reading column,
// ~24fps on the shared gsap ticker, paused when the tab is hidden, off under reduced motion,
// lighter on phones. Pure canvas, no network, no layout impact (position: fixed, pointer-events: none).

const GLYPHS = "0123456789abcdef0123456789abcdef<>/{}[]:;=+-_".split("");

export function initBackdrop() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const g = window.gsap;
  const small = window.matchMedia("(max-width: 700px)").matches;

  const canvas = document.createElement("canvas");
  canvas.className = "bg-rain";
  canvas.setAttribute("aria-hidden", "true");
  document.body.prepend(canvas);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const fontSize = small ? 15 : 16;
  let w = 0, h = 0, cols = 0, drops = [], speeds = [];
  let color = "61,220,151";

  function readColor() {
    const v = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim();
    const m = /^#?([0-9a-f]{6})$/i.exec(v);
    if (m) {
      const n = parseInt(m[1], 16);
      color = `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
    }
  }

  function resize() {
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.font = `${fontSize}px "IBM Plex Mono", ui-monospace, monospace`;
    ctx.textBaseline = "top";
    cols = Math.ceil(w / (fontSize * (small ? 1.9 : 1.35)));
    drops = Array.from({ length: cols }, () => Math.random() * -60);
    speeds = Array.from({ length: cols }, () => 0.25 + Math.random() * 0.5);
  }

  let last = 0;
  function frame(timeSec) {
    if (document.hidden) return;
    const now = timeSec * 1000;
    if (now - last < 42) return; // ~24fps
    last = now;
    // fade previous frame into transparency (leaves soft trails)
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = "rgba(0,0,0,0.14)";
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = "source-over";
    const step = fontSize * (small ? 1.9 : 1.35);
    for (let i = 0; i < cols; i++) {
      const y = drops[i] * fontSize;
      if (y > -fontSize) {
        ctx.fillStyle = `rgba(${color},0.9)`;
        ctx.fillText(GLYPHS[(Math.random() * GLYPHS.length) | 0], i * step, y);
      }
      drops[i] += speeds[i];
      if (y > h && Math.random() > 0.975) { drops[i] = Math.random() * -20; speeds[i] = 0.25 + Math.random() * 0.5; }
    }
  }

  readColor();
  resize();
  let rt;
  window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(resize, 200); });
  new MutationObserver(readColor).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  if (g) g.ticker.add((t) => { frame(t); });
  else {
    const loop = (t) => { frame(t / 1000); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }
}
