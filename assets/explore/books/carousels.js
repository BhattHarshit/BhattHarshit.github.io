// Manual book scrolling and a randomized selection of quotations.
(() => {
  'use strict';
  for (const shelf of document.querySelectorAll('[data-reading-shelf]')) {
    const track = shelf.querySelector('.explore-book-shelf');
    const controls = shelf.querySelector('.reading-shelf-controls');
    const prev = shelf.querySelector('[data-shelf-prev]');
    const next = shelf.querySelector('[data-shelf-next]');
    if (!track || !controls || !prev || !next) continue;
    const sync = () => {
      const max = Math.max(0, track.scrollWidth - track.clientWidth);
      controls.hidden = max <= 2;
      shelf.classList.toggle('shelf-enhanced', max > 2);
      const indicator = controls.querySelector('.shelf-progress span');
      if (indicator) {
        const ratio = track.scrollWidth ? Math.min(1, track.clientWidth / track.scrollWidth) : 1;
        const progress = max ? Math.max(0, Math.min(1, track.scrollLeft / max)) : 0;
        indicator.style.width = `${ratio * 100}%`;
        indicator.style.left = `${progress * (1 - ratio) * 100}%`;
      }
      prev.disabled = track.scrollLeft <= 2;
      next.disabled = track.scrollLeft >= max - 2;
    };
    const move = (direction) => {
      const first = track.firstElementChild;
      if (!first) return;
      const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      const stride = first.getBoundingClientRect().width + gap;
      const index = Math.round(track.scrollLeft / stride);
      const destination = Math.max(
        0,
        Math.min(track.scrollWidth - track.clientWidth, (index + direction) * stride),
      );
      track.scrollTo({
        left: destination,
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      });
    };
    prev.addEventListener('click', () => move(-1));
    next.addEventListener('click', () => move(1));
    track.addEventListener('scroll', sync, { passive: true });
    track.addEventListener('keydown', (event) => {
      if (event.target !== track || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      move(event.key === 'ArrowLeft' ? -1 : 1);
    });
    if ('ResizeObserver' in window) new ResizeObserver(sync).observe(track);
    window.addEventListener('resize', sync, { passive: true });
    sync();
  }
})();

/* Random selection at load time; manual browsing only, with native swipe/scroll. */
(() => {
  'use strict';
  const shuffle = (items) => {
    const a = [...items];
    for (let i = a.length - 1; i > 0; --i) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  for (const carousel of document.querySelectorAll('[data-quote-carousel]')) {
    const track = carousel.querySelector('.quote-carousel-track');
    const controls = carousel.querySelector('.quote-carousel-controls');
    const prev = carousel.querySelector('[data-quote-prev]');
    const next = carousel.querySelector('[data-quote-next]');
    const position = carousel.querySelector('[data-quote-position]');
    if (!track || !controls || !prev || !next || !position) continue;
    const all = [...track.querySelectorAll('[data-quote-item]')];
    if (!all.length) continue;
    const limit = Math.max(1, Math.min(all.length, parseInt(carousel.dataset.quoteLimit, 10) || 5));
    const featured = all.filter((item) => item.dataset.featured === 'true');
    const others = all.filter((item) => item.dataset.featured !== 'true');
    // Prefer featured entries; fill unused slots with other approved passages.
    const selection = shuffle([...shuffle(featured), ...shuffle(others)].slice(0, limit));
    const chosen = new Set(selection);
    for (const item of all) item.hidden = !chosen.has(item);
    for (const item of selection) track.append(item);
    const index = () =>
      Math.max(0, Math.min(selection.length - 1, Math.round(track.scrollLeft / (track.clientWidth || 1))));
    const sync = () => {
      const current = index();
      position.textContent = `${current + 1} / ${selection.length}`;
      // Keep the preview compact even when the selected passages have different lengths.
      const height = Math.ceil(selection[current].getBoundingClientRect().height);
      if (height > 0) track.style.height = `${height + 2}px`;
      prev.disabled = current === 0;
      next.disabled = current === selection.length - 1;
    };
    const move = (step) => {
      const target = Math.max(0, Math.min(selection.length - 1, index() + step));
      track.scrollTo({
        left: target * track.clientWidth,
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      });
    };
    controls.hidden = selection.length < 2;
    carousel.classList.add('quote-enhanced');
    track.scrollLeft = 0;
    prev.addEventListener('click', () => move(-1));
    next.addEventListener('click', () => move(1));
    track.addEventListener('scroll', sync, { passive: true });
    track.addEventListener('keydown', (event) => {
      if (event.target !== track || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      move(event.key === 'ArrowLeft' ? -1 : 1);
    });
    if ('ResizeObserver' in window) {
      const observer = new ResizeObserver(sync);
      observer.observe(track);
      selection.forEach((item) => observer.observe(item));
    }
    sync();
  }
})();
