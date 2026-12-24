// Toggle each tool description independently.
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.info-toggle').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('aria-controls');
      const panel = document.getElementById(id);
      const open = btn.getAttribute('aria-expanded') === 'true';

      btn.setAttribute('aria-expanded', String(!open));
      panel && panel.classList.toggle('hidden', open);

      // subtle active look when open
      btn.classList.toggle('text-indigo-700', !open);
      btn.classList.toggle('ring-indigo-200', !open);
      btn.classList.toggle('bg-indigo-50', !open);
    });
  });
});
