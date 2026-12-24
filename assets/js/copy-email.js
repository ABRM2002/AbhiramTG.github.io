// copy-email.js — copy-to-clipboard with confirmation toast (aria-live)

export function initCopyEmail() {
  const buttons = document.querySelectorAll('.copy-email[data-email]');
  if (!buttons.length) return;

  const toast = document.getElementById('toast-container');
  if (!toast) return;

  buttons.forEach(btn => {
    btn.addEventListener('click', async () => {
      const email = btn.getAttribute('data-email');
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(email);
        } else {
          // Fallback for non-secure contexts (e.g. http://localhost)
          const ta = document.createElement('textarea');
          ta.value = email;
          ta.setAttribute('readonly', '');
          ta.style.position = 'absolute';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          document.body.removeChild(ta);
        }
        showToast(toast, `Copied: ${email}`);
      } catch (err) {
        showToast(toast, 'Copy failed — select the address manually');
      }
    });
  });
}

function showToast(container, message) {
  const el = document.createElement('div');
  el.className = 'toast show';
  el.setAttribute('role', 'status');
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => {
    el.classList.remove('show');
    setTimeout(() => el.remove(), 300);
  }, 2200);
}