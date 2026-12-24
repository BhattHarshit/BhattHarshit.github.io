// Try remote covers in order and reveal linked books inside collapsed lists.
document.querySelectorAll('img[data-cover-remote]').forEach((img) => {
  const urls = [img.dataset.coverRemote, img.dataset.coverAlternate].filter(Boolean);
  const load = (i) => {
    if (i >= urls.length) return;
    const probe = new Image();
    probe.referrerPolicy = 'no-referrer';
    probe.onload = () => {
      if (probe.naturalWidth > 25 && probe.naturalHeight > 25) {
        img.referrerPolicy = 'no-referrer';
        img.src = urls[i];
      } else load(i + 1);
    };
    probe.onerror = () => load(i + 1);
    probe.src = urls[i];
  };
  load(0);
});
const revealReadingTarget = () => {
  if (!document.querySelector('.reading-collection') || !location.hash) return;
  try {
    const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (target) {
      for (let parent = target.parentElement; parent; parent = parent.parentElement) {
        if (parent.tagName === 'DETAILS') parent.open = true;
      }
    }
  } catch {}
};
revealReadingTarget();
window.addEventListener('hashchange', revealReadingTarget);
