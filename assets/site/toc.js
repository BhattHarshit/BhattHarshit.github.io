// Headings appear in the outline unless marked data-toc-exclude.
const toc = document.querySelector('#page-toc');
if (toc) {
  const main = document.querySelector('#site-main'),
    list = toc.querySelector('ol');
  const update = () => {
    const headings = [...main.querySelectorAll('h2, .talks-page > section > h3')].filter(
      (h) =>
        !toc.contains(h) &&
        h.getClientRects().length &&
        !h.closest(
          '.publication-panel, .article-comments, #site-main [data-pagefind-ignore], [data-toc-exclude]',
        ),
    );
    list.replaceChildren();
    const used = new Set([...document.querySelectorAll('[id]')].map((e) => e.id));
    for (const h of headings) {
      if (!h.id) {
        let base =
          h.textContent
            .trim()
            .toLowerCase()
            .replace(/[^\p{L}\p{N}]+/gu, '-')
            .replace(/^-|-$/g, '') || 'section';
        let id = base,
          n = 2;
        while (used.has(id)) id = `${base}-${n++}`;
        h.id = id;
        used.add(id);
      }
      const li = document.createElement('li'),
        a = document.createElement('a');
      li.dataset.level = h.tagName.slice(1);
      a.href = '#' + encodeURIComponent(h.id);
      a.textContent = h.textContent.trim();
      li.append(a);
      list.append(li);
    }
    toc.hidden = !headings.length;
    const highlight = () => {
      let active = headings[0];
      for (const h of headings) {
        if (h.getBoundingClientRect().top <= 120) active = h;
        else break;
      }
      list.querySelectorAll('a').forEach((a) => {
        if (active && decodeURIComponent(a.hash.slice(1)) === active.id)
          a.setAttribute('aria-current', 'location');
        else a.removeAttribute('aria-current');
      });
    };
    toc._highlight = highlight;
    highlight();
  };
  const details = toc.querySelector('details');
  let lastMode;
  const sync = () => {
    const free = window.innerWidth - main.getBoundingClientRect().right - 10;
    const fits = window.innerWidth >= 1024 && free >= 118;
    toc.classList.toggle('toc-in-margin', fits);
    toc.style.setProperty('--toc-width', `${Math.min(205, Math.max(118, free))}px`);
    if (fits !== lastMode) {
      details.open = fits;
      lastMode = fits;
    }
  };
  sync();
  window.addEventListener('resize', sync, { passive: true });

  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', update, { once: true });
  else update();
  window.addEventListener('load', update, { once: true });
  window.addEventListener('scroll', () => toc._highlight?.(), { passive: true });
}
