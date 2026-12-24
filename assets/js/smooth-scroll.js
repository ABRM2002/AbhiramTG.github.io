// smooth-scroll.js — single nav click handler, offset-aware, closes mobile menu

export function initSmoothScroll() {
  const navLinks = document.querySelectorAll('.nav-link[href^="#"], .domain-pill[href^="#"]');
  const nav = document.querySelector('.nav');
  const navHeight = nav ? nav.offsetHeight : 64;

  navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href');
      if (href === '#') return;
      const id = href.substring(1);
      const target = document.getElementById(id);
      if (!target) return;

      e.preventDefault();

      // Close mobile menu if open
      const menu = document.querySelector('.nav-links');
      const toggle = document.querySelector('.nav-toggle');
      if (menu && menu.classList.contains('open')) {
        menu.classList.remove('open');
        toggle.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
      }

      const offsetTop = target.getBoundingClientRect().top + window.scrollY - navHeight - 24;
      const y = Math.max(0, offsetTop);
      if (window.__lenis) window.__lenis.scrollTo(y); else window.scrollTo({ top: y, behavior: 'smooth' });
    });
  });

  // Active link on scroll (single handler)
  const sections = document.querySelectorAll('section[id]');
  // one hairline slides under the current section's link
  const list = document.querySelector('.nav-links');
  const indicate = () => {
    const on = list && list.querySelector('.nav-link.active');
    if (!on) return;
    list.style.setProperty('--ind-x', on.offsetLeft + 'px');
    list.style.setProperty('--ind-w', on.offsetWidth + 'px');
  };
  window.addEventListener('resize', indicate);
  if (document.fonts) document.fonts.ready.then(indicate);
  if (sections.length && navLinks.length) {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const link = document.querySelector(`.nav-link[href="#${entry.target.id}"]`);
          if (!link) return; // a section without its own link keeps the previous one lit
          navLinks.forEach(l => { l.classList.remove('active'); l.removeAttribute('aria-current'); });
          link.classList.add('active');
          link.setAttribute('aria-current', 'true');
          indicate();
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(s => spy.observe(s));
  }
}