// Navigation collapses below the desktop breakpoint.
const toggle = document.getElementById('mobile-menu-button');
const menu = document.getElementById('mobile-menu');
function setMenu(open) {
  menu.classList.toggle('hidden', !open);
  toggle.setAttribute('aria-expanded', String(open));
  document.getElementById('hamburger-icon').classList.toggle('hidden', open);
  document.getElementById('cross-icon').classList.toggle('hidden', !open);
}
toggle.addEventListener('click', () => setMenu(menu.classList.contains('hidden')));
menu.addEventListener('click', (e) => {
  if (e.target.closest('a')) setMenu(false);
});
window.addEventListener('resize', () => {
  if (window.innerWidth >= 1024 && !menu.classList.contains('hidden')) setMenu(false);
});

const topButton = document.getElementById('global-scroll-top');
function updateTopButton() {
  const visible = window.scrollY > 180;
  topButton.classList.toggle('show', visible);
  topButton.tabIndex = visible ? 0 : -1;
}
window.addEventListener('scroll', updateTopButton, { passive: true });
updateTopButton();
topButton.addEventListener('click', () => {
  window.scrollTo({
    top: 0,
    behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
  });
});
