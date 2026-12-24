// Public hero, album filters, masonry layout and full-size viewer.
(() => {
  'use strict';
  const grid = document.querySelector('#photo-grid');
  if (!grid) return;
  const publicCards = [...grid.querySelectorAll('.photo-card')];
  const all = publicCards.slice();
  let personalCards = [],
    personalViewerOrder = [],
    personalMounted = false,
    unlocked = false;
  const panel = document.querySelector('[data-lens-panel]'),
    unlockedPanel = document.querySelector('[data-lens-unlocked]');
  const hero = document.querySelector('[data-photo-hero]');
  const heroCards = publicCards.filter(
    (c) =>
      c.dataset.hero !== 'false' &&
      c.dataset.motion !== 'true' &&
      c.querySelector('img') &&
      Number(c.dataset.width) > Number(c.dataset.height),
  );
  let previousHero = '';
  try {
    previousHero = sessionStorage.getItem('photography-last-hero') || '';
  } catch (_) {}
  const alternatives = heroCards.filter((c) => c.dataset.name !== previousHero);
  const heroPool = alternatives.length ? alternatives : heroCards;
  let heroIndex = heroPool.length
    ? heroCards.indexOf(heroPool[Math.floor(Math.random() * heroPool.length)])
    : 0;
  let viewerCards = [];
  let cards = all.slice(),
    scheduled = false,
    activeFilter = 'all';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let motionPaused = reduced.matches;
  const dialog = document.querySelector('#photo-lightbox');
  const visibleVideos = new Set();
  const toolbar = document.querySelector('.photo-toolbar');
  const motionButton = toolbar?.querySelector('[data-motion-control]');
  const videos = all.map((c) => c.querySelector('video')).filter(Boolean);
  const stillImages = all.map((c) => c.querySelector('img[data-still]')).filter(Boolean);
  const schedule = () => {
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(() => {
        scheduled = false;
        layout();
      });
    }
  };
  function ratio(card) {
    if (card.dataset.cropRatio) return Number(card.dataset.cropRatio);
    const image = card.querySelector('img,video');
    const w = Number(card.dataset.width) || image.videoWidth || image.naturalWidth;
    const h = Number(card.dataset.height) || image.videoHeight || image.naturalHeight;
    return w && h ? w / h : 1.5;
  }
  function setupCrop(card) {
    const m = /^\s*(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)\s*$/.exec(card.dataset.crop || '');
    if (!m || Number(m[1]) <= 0 || Number(m[2]) <= 0) return;
    const r = Number(m[1]) / Number(m[2]);
    if (r < 0.2 || r > 5) return;
    card.dataset.cropRatio = r;
    card.style.setProperty('--photo-crop', `${m[1]} / ${m[2]}`);
    const f = /^(\d+(?:\.\d+)?)%\s+(\d+(?:\.\d+)?)%$/.exec(card.dataset.focal || '');
    if (f && Number(f[1]) <= 100 && Number(f[2]) <= 100)
      card.style.setProperty('--photo-focal', `${f[1]}% ${f[2]}%`);
    card.classList.add('is-cropped');
  }
  function measureStory(card) {
    const story = card.querySelector('.photo-story');
    if (!story || story.classList.contains('is-expanded')) return;
    const preview = story.querySelector('.photo-story-preview'),
      button = story.querySelector('.photo-story-toggle');
    const overflow = preview.scrollHeight > preview.clientHeight + 2;
    story.classList.toggle('has-overflow', overflow);
    button.hidden = !overflow;
  }
  function layout() {
    const width = grid.clientWidth;
    if (grid.hidden || !width || !cards.length) {
      grid.style.height = '0px';
      return;
    }
    const gap = parseFloat(getComputedStyle(grid).columnGap) || 24;
    const cols =
      width >= 1000 && cards.length >= (activeFilter === 'Personal' ? 3 : 7) ? 3 : width >= 520 ? 2 : 1;
    const colWidth = (width - (cols - 1) * gap) / cols;
    const heights = Array(cols).fill(0);
    grid.classList.add('is-masonry');
    if (activeFilter === 'Personal') {
      layoutPersonal(cols, colWidth, gap);
      return;
    }
    for (const card of cards) {
      const featured = card.classList.contains('photo-featured') && !heroCards.includes(card);
      const r = ratio(card);
      const aligned = heights.some(
        (h, c) => c + 1 < cols && Math.abs(h - heights[c + 1]) < colWidth * 0.18,
      );
      // A leading feature can use the full width. Very wide natural panoramas can
      // span adjacent columns only when this does not produce a large empty space.
      const span = featured ? cols : r >= 2.15 && cols > 1 && aligned ? 2 : 1;
      let bestCol = 0,
        bestY = Infinity;
      for (let c = 0; c <= cols - span; c++) {
        const segment = heights.slice(c, c + span);
        if (!featured && span > 1 && Math.max(...segment) - Math.min(...segment) >= colWidth * 0.18)
          continue;
        const y = Math.max(...segment);
        if (y < bestY) {
          bestY = y;
          bestCol = c;
        }
      }
      // Floating-point boundary fallback.
      if (!Number.isFinite(bestY)) {
        bestCol = 0;
        bestY = Math.max(...heights.slice(0, span));
      }
      const cw = colWidth * span + gap * (span - 1);
      card.style.setProperty('--card-width', `${cw}px`);
      card.style.setProperty(
        '--feature-width',
        `${Math.min(cw, Math.max(colWidth, innerHeight * 0.88 * r))}px`,
      );
      card.style.setProperty('--card-x', `${bestCol * (colWidth + gap)}px`);
      card.style.setProperty('--card-y', `${bestY}px`);
      measureStory(card);
      const bottom = bestY + card.getBoundingClientRect().height + gap;
      for (let c = bestCol; c < bestCol + span; c++) heights[c] = bottom;
    }
    grid.style.height = `${Math.max(0, Math.max(...heights) - gap)}px`;
  }
  // Partial dates sort at the start of their month or year.
  function photoDate(value) {
    const m = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/.exec(String(value || '').trim());
    if (!m) return 0;
    const y = Number(m[1]),
      month = Number(m[2] || 1),
      day = Number(m[3] || 1);
    if (!y || month < 1 || month > 12 || day < 1 || day > 31) return 0;
    const d = new Date(0);
    d.setUTCFullYear(y, month - 1, day);
    if (d.getUTCFullYear() !== y || d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day) return 0;
    return y * 10000 + month * 100 + day;
  }
  function personalOrder(a, b) {
    return (
      photoDate(b.dataset.date) - photoDate(a.dataset.date) ||
      (Number(a.dataset.weight) || 0) - (Number(b.dataset.weight) || 0)
    );
  }
  function personalSpan(card, cols) {
    return card.dataset.span === '2'
      ? Math.min(2, cols)
      : card.dataset.span === '1'
        ? 1
        : card.classList.contains('photo-featured')
          ? cols
          : 1;
  }
  function requestedRow(card) {
    const value = Number(card.dataset.row);
    return Number.isSafeInteger(value) && value > 0 ? value : 0;
  }
  function personalTracks(card, span, cols) {
    const align = (card.dataset.align || 'auto').trim().toLowerCase();
    if (card.dataset.span === '2' && span === 2 && cols > 2) {
      if (align === 'left') return [0];
      if (align === 'right') return [cols - span];
    }
    return Array.from({ length: cols - span + 1 }, (_, i) => i);
  }
  // Pinned cards take priority and keep their side on collisions.
  function planPersonalRows(items, cols) {
    const rows = new Map();
    function place(card, start) {
      const span = personalSpan(card, cols),
        tracks = personalTracks(card, span, cols);
      let r = start;
      for (;;) {
        if (!rows.has(r)) rows.set(r, Array(cols).fill(null));
        const slots = rows.get(r);
        const col = tracks.find((c) => slots.slice(c, c + span).every((x) => x === null));
        if (col !== undefined) {
          const tile = { card, col, span };
          for (let c = col; c < col + span; c++) slots[c] = tile;
          return;
        }
        r++;
      }
    }
    // The cap avoids pathological row numbers; an empty row consumes no space.
    for (const card of items)
      if (requestedRow(card)) place(card, Math.min(requestedRow(card), items.length));
    for (const card of items) if (!requestedRow(card)) place(card, 1);
    return [...rows.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([row, slots]) => ({ row, tiles: [...new Set(slots.filter(Boolean))] }));
  }
  function preparePersonalCard(card, span, colWidth, gap) {
    const cw = colWidth * span + gap * (span - 1);
    card.style.setProperty('--card-width', `${cw}px`);
    card.style.setProperty(
      '--feature-width',
      `${Math.min(cw, Math.max(colWidth, innerHeight * 0.88 * ratio(card)))}px`,
    );
    const img = card.querySelector('img[srcset]');
    if (img) {
      const size = `${Math.ceil(cw)}px`;
      if (img.sizes !== size) img.sizes = size;
    }
    measureStory(card);
    return card.getBoundingClientRect().height + gap;
  }
  // Column intervals include the gutter below each caption.
  function packPersonal(items, cols, colWidth, gap, useRows) {
    const tracks = Array.from({ length: cols }, () => []);
    const ordered = useRows
      ? planPersonalRows(items, cols).flatMap(({ tiles }) => tiles.slice().sort((a, b) => a.col - b.col))
      : items.map((card) => ({ card, span: personalSpan(card, cols) }));
    const placements = [];
    const bottom = (c) => tracks[c].reduce((h, interval) => Math.max(h, interval.end), 0);
    // Fill a gap only if every occupied column has enough room.
    function firstFit(col, span, height, floor = 0) {
      const intervals = tracks
        .slice(col, col + span)
        .flat()
        .sort((a, b) => a.start - b.start);
      let y = floor;
      for (const interval of intervals) {
        if (interval.end <= y) continue;
        if (y + height <= interval.start) break;
        y = interval.end;
      }
      return y;
    }
    for (const { card, span, col: plannedCol } of ordered) {
      const height = preparePersonalCard(card, span, colWidth, gap);
      const manual = useRows && requestedRow(card) > 0;
      const allowed = useRows ? [plannedCol] : personalTracks(card, span, cols);
      let best = null;
      for (const col of allowed) {
        const skyline = Math.max(...Array.from({ length: span }, (_, i) => bottom(col + i)));
        const y = firstFit(col, span, height, manual ? skyline : 0);
        const waste =
          Array.from({ length: span }, (_, i) => Math.max(0, y - bottom(col + i))).reduce(
            (a, b) => a + b,
            0,
          ) / span;
        const score = y + 0.45 * waste;
        if (!best || score < best.score) best = { col, y, score };
      }
      // Only unpinned single cards may switch columns.
      if (useRows && !manual && span === 1) {
        for (let col = 0; col < cols; col++) {
          const y = firstFit(col, 1, height);
          if (y + height <= bottom(col) && y < best.y) best = { col, y, score: y };
        }
      }
      const { col, y } = best;
      const interval = { start: y, end: y + height };
      for (let c = col; c < col + span; c++) tracks[c].push(interval);
      placements.push({ card, col, span, y, height });
    }
    return {
      placements,
      height: Math.max(0, ...tracks.map((_, c) => bottom(c))) - (placements.length ? gap : 0),
    };
  }
  function layoutPersonal(cols, colWidth, gap) {
    const useRows = cols === 3 && cards.some(requestedRow);
    const { placements, height } = packPersonal(cards, cols, colWidth, gap, useRows);
    for (const { card, col, y } of placements) {
      card.style.setProperty('--card-x', `${col * (colWidth + gap)}px`);
      card.style.setProperty('--card-y', `${y}px`);
    }
    grid.style.height = `${Math.max(0, height)}px`;
    // Match full-screen traversal to the displayed top-to-bottom arrangement.
    personalViewerOrder = placements
      .slice()
      .sort((a, b) => a.y - b.y || a.col - b.col)
      .map((p) => p.card);
  }
  function updateMotion() {
    for (const v of videos) {
      if (
        !motionPaused &&
        !reduced.matches &&
        !dialog?.open &&
        visibleVideos.has(v) &&
        !v.closest('.photo-card').hidden &&
        !document.hidden
      )
        v.play().catch(() => {});
      else v.pause();
    }
    for (const im of stillImages) {
      const still = motionPaused || reduced.matches;
      const target = still ? im.dataset.still : im.dataset.animatedSrc;
      if (target && im.getAttribute('src') !== target) {
        im.removeAttribute('srcset');
        im.setAttribute('src', target);
      }
    }
    if (motionButton) {
      motionButton.setAttribute('aria-pressed', String(motionPaused || reduced.matches));
      motionButton.textContent = reduced.matches
        ? 'Motion paused'
        : motionPaused
          ? 'Play motion'
          : 'Pause motion';
      // Reduced-motion users can still play clips explicitly in the viewer.
      motionButton.disabled = reduced.matches;
    }
  }
  const visibility =
    'IntersectionObserver' in window
      ? new IntersectionObserver(
          (entries) => {
            for (const e of entries) {
              if (e.isIntersecting) visibleVideos.add(e.target);
              else visibleVideos.delete(e.target);
            }
            updateMotion();
          },
          { threshold: 0.2 },
        )
      : null;
  function initializeCard(card) {
    setupCrop(card);
    const media = card.querySelector('img,video');
    media.addEventListener('load', schedule);
    media.addEventListener('loadedmetadata', schedule);
    media.addEventListener('error', () => {
      const link = card.querySelector('.photo-image-link');
      if (media.tagName === 'IMG' && !media.dataset.retried && media.src !== link.href) {
        media.dataset.retried = 'true';
        media.removeAttribute('srcset');
        media.src = link.href;
      } else {
        link.classList.add('photo-load-error');
        schedule();
      }
    });
    if (media.tagName === 'VIDEO') {
      media.muted = true;
      if (!videos.includes(media)) videos.push(media);
      visibility?.observe(media);
    }
    if (media.dataset.still) {
      media.dataset.animatedSrc = media.getAttribute('src');
      if (!stillImages.includes(media)) stillImages.push(media);
    }
    const story = card.querySelector('.photo-story');
    if (story) {
      const button = story.querySelector('.photo-story-toggle'),
        preview = story.querySelector('.photo-story-preview'),
        full = story.querySelector('.photo-story-full');
      story.append(button);
      button.addEventListener('click', () => {
        const expanded = story.classList.toggle('is-expanded');
        preview.hidden = expanded;
        full.hidden = !expanded;
        button.setAttribute('aria-expanded', String(expanded));
        button.setAttribute('aria-label', expanded ? 'Collapse story' : 'Read full story');
        button.textContent = expanded ? 'Show less' : '…';
        schedule();
      });
    }
  }
  function mountPersonal() {
    if (personalMounted) return;
    personalMounted = true;
    const template = document.getElementById('photo-personal-template');
    if (!template) return;
    const fragment = template.content.cloneNode(true);
    personalCards = [...fragment.querySelectorAll('.photo-card')].sort(personalOrder);
    for (const card of personalCards) fragment.append(card);
    for (const c of personalCards) {
      c.hidden = true;
      c.setAttribute('data-pagefind-ignore', 'all');
    }
    grid.append(fragment);
    all.push(...personalCards);
    personalCards.forEach((c) => {
      initializeCard(c);
      bindViewer(c);
      contentObserver?.observe(c);
    });
  }
  function selectFilter(filter) {
    activeFilter = filter;
    const personal = filter === 'Personal';
    if (personal && unlocked) mountPersonal();
    const locked = personal && !unlocked;
    if (panel) panel.hidden = !locked;
    if (unlockedPanel) unlockedPanel.hidden = !(personal && unlocked);
    if (hero) {
      hero.hidden = filter !== 'all' || !heroCards.length;
      if (!hero.hidden) requestAnimationFrame(measureHeroStory);
    }
    grid.hidden = locked;
    cards = locked
      ? []
      : personal
        ? personalCards.slice()
        : publicCards.filter((c) =>
            filter === 'all' ? c !== heroCards[heroIndex] : c.dataset.album === filter,
          );
    if (motionButton) motionButton.hidden = locked || !cards.some((c) => c.dataset.motion === 'true');
    const keep = new Set(cards);
    all.forEach((c) => {
      c.hidden = !keep.has(c);
    });
    toolbar
      ?.querySelectorAll('[data-filter]')
      .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === filter)));
    const empty = document.querySelector('[data-photo-empty]');
    if (empty) empty.hidden = personal || !!cards.length || !!heroCards.length;
    updateMotion();
    schedule();
    document.dispatchEvent(new CustomEvent('photo:filter', { detail: { filter, unlocked } }));
  }
  function renderHero() {
    if (!hero || !heroCards.length) return;
    const card = heroCards[heroIndex],
      source = card.querySelector('img');
    try {
      sessionStorage.setItem('photography-last-hero', card.dataset.name);
    } catch (_) {}
    const image = hero.querySelector('[data-hero-img]');
    const srcset = source.getAttribute('srcset');
    if (srcset) image.setAttribute('srcset', srcset);
    else image.removeAttribute('srcset');
    image.sizes = '(max-width: 1320px) 92vw, 1208px';
    image.alt = source.alt;
    image.src = source.getAttribute('src');
    const focal = card.dataset.heroFocal || '50% 50%';
    image.style.objectPosition = /^(?:100|[0-9]{1,2})% (?:100|[0-9]{1,2})%$/.test(focal)
      ? focal
      : '50% 50%';
    hero.querySelector('[data-hero-open]').href = card.querySelector('.photo-image-link').href;
    hero.querySelector('[data-hero-title]').textContent = card.querySelector('h2')?.textContent || '';
    hero.querySelector('[data-hero-meta]').textContent =
      card.querySelector('.photo-meta')?.textContent || '';
    const story = hero.querySelector('[data-hero-story]'),
      storyToggle = hero.querySelector('[data-hero-story-toggle]');
    story.textContent = card.querySelector('.photo-story-preview')?.textContent.trim() || '';
    story.classList.remove('is-expanded');
    storyToggle.setAttribute('aria-expanded', 'false');
    storyToggle.textContent = '…';
    requestAnimationFrame(measureHeroStory);
    hero.querySelector('[data-hero-count]').textContent =
      `${String(heroIndex + 1).padStart(2, '0')} / ${String(heroCards.length).padStart(2, '0')}`;
    hero.querySelector('[data-hero-progress]').style.width =
      `${(100 * (heroIndex + 1)) / heroCards.length}%`;
    hero.querySelector('[data-hero-prev]').hidden = heroCards.length < 2;
    hero.querySelector('[data-hero-next]').hidden = heroCards.length < 2;
    if (!reduced.matches && image.animate)
      image.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' });
  }
  function measureHeroStory() {
    if (!hero || hero.hidden) return;
    const story = hero.querySelector('[data-hero-story]'),
      button = hero.querySelector('[data-hero-story-toggle]');
    button.hidden = !(
      story.classList.contains('is-expanded') || story.scrollHeight > story.clientHeight + 2
    );
  }
  function moveHero(delta) {
    if (heroCards.length < 2) return;
    heroIndex = (heroIndex + delta + heroCards.length) % heroCards.length;
    renderHero();
    if (activeFilter === 'all') selectFilter('all');
  }
  publicCards.forEach((c) => {
    if (heroCards.includes(c)) c.classList.remove('photo-featured');
    initializeCard(c);
  });
  if (toolbar) {
    toolbar.hidden = false;
    toolbar
      .querySelectorAll('[data-filter]')
      .forEach((button) => button.addEventListener('click', () => selectFilter(button.dataset.filter)));
    motionButton?.addEventListener('click', () => {
      motionPaused = !motionPaused;
      updateMotion();
    });
  }
  if (hero) {
    hero.querySelector('[data-hero-story-toggle]').addEventListener('click', (e) => {
      const expanded = hero.querySelector('[data-hero-story]').classList.toggle('is-expanded');
      e.currentTarget.setAttribute('aria-expanded', String(expanded));
      e.currentTarget.textContent = expanded ? 'Show less' : '…';
      measureHeroStory();
    });
    window.addEventListener('resize', measureHeroStory, { passive: true });
    hero.querySelector('[data-hero-prev]').addEventListener('click', () => moveHero(-1));
    hero.querySelector('[data-hero-next]').addEventListener('click', () => moveHero(1));
    const stage = hero.querySelector('.photo-hero-stage');
    let touchX = null,
      swipeUntil = 0;
    stage.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        moveHero(e.key === 'ArrowLeft' ? -1 : 1);
      }
    });
    stage.addEventListener(
      'touchstart',
      (e) => {
        touchX = e.changedTouches[0].clientX;
      },
      { passive: true },
    );
    stage.addEventListener(
      'touchend',
      (e) => {
        if (touchX !== null) {
          const dx = e.changedTouches[0].clientX - touchX;
          if (Math.abs(dx) > 50) {
            swipeUntil = Date.now() + 450;
            moveHero(dx < 0 ? 1 : -1);
          }
          touchX = null;
        }
      },
      { passive: true },
    );
    hero.querySelector('[data-hero-open]').addEventListener('click', (e) => {
      if (Date.now() < swipeUntil) {
        e.preventDefault();
        return;
      }
      if (
        heroCards.length &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.shiftKey &&
        !e.altKey &&
        typeof dialog?.showModal === 'function'
      ) {
        e.preventDefault();
        openViewer(heroCards[heroIndex], heroCards, e.currentTarget);
      }
    });
    renderHero();
  }
  document.addEventListener('photo:unlock', () => {
    unlocked = true;
    if (activeFilter === 'Personal') {
      selectFilter('Personal');
      unlockedPanel?.querySelector('h2')?.focus({ preventScroll: true });
    }
  });
  // A history restoration can reuse the entire document (back/forward cache).
  window.addEventListener('pageshow', (event) => {
    if (!event.persisted) return;
    unlocked = false;
    if (dialog?.open) dialog.close();
    document.dispatchEvent(new Event('photo:reset'));
    selectFilter(activeFilter);
  });
  reduced.addEventListener?.('change', () => {
    motionPaused = reduced.matches;
    updateMotion();
  });
  document.addEventListener('visibilitychange', updateMotion);
  let lastWidth = 0,
    contentObserver;
  if ('ResizeObserver' in window) {
    new ResizeObserver(() => {
      if (grid.clientWidth !== lastWidth) {
        lastWidth = grid.clientWidth;
        schedule();
      }
    }).observe(grid);
    contentObserver = new ResizeObserver(schedule);
    all.forEach((c) => contentObserver.observe(c));
  }
  window.addEventListener('resize', schedule, { passive: true });
  document.fonts?.ready.then(schedule);
  schedule();
  updateMotion();
  if (!dialog) {
    selectFilter('all');
    return;
  }
  const lightImage = dialog.querySelector('img'),
    lightVideo = dialog.querySelector('video'),
    caption = dialog.querySelector('.photo-lightbox-caption'),
    count = dialog.querySelector('[data-photo-count]');
  const fullLink = dialog.querySelector('[data-photo-original]');
  let active = 0,
    opener,
    oldOverflow = '';
  function show(index) {
    if (!viewerCards.length) return;
    active = (index + viewerCards.length) % viewerCards.length;
    const card = viewerCards[active],
      media = card.querySelector('img,video'),
      url = card.querySelector('.photo-image-link').href;
    lightVideo.pause();
    lightVideo.removeAttribute('src');
    lightVideo.load();
    const video = media.tagName === 'VIDEO';
    lightImage.hidden = video;
    lightVideo.hidden = !video;
    if (video) {
      lightImage.removeAttribute('src');
      lightVideo.src = url;
      lightVideo.setAttribute('aria-label', media.getAttribute('aria-label') || 'Video');
      lightVideo.muted = true;
      if (!motionPaused && !reduced.matches) lightVideo.play().catch(() => {});
    } else {
      lightImage.src = url;
      lightImage.alt = media.alt;
    }
    fullLink.href = url;
    fullLink.textContent = video ? 'Open video ↗' : 'Full resolution ↗';
    count.textContent = `${active + 1} / ${viewerCards.length}`;
    caption.replaceChildren();
    const content = card.querySelector('figcaption');
    if (content) {
      const clone = content.cloneNode(true);
      clone.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
      clone.querySelectorAll('button').forEach((el) => el.remove());
      caption.append(clone);
    }
    dialog.querySelector('[data-photo-prev]').hidden = viewerCards.length < 2;
    dialog.querySelector('[data-photo-next]').hidden = viewerCards.length < 2;
  }
  function openViewer(card, sequence, trigger) {
    if (!sequence.includes(card)) return;
    viewerCards = sequence.slice();
    opener = trigger;
    oldOverflow = document.body.style.overflow;
    dialog.showModal();
    updateMotion();
    show(viewerCards.indexOf(card));
    document.body.style.overflow = 'hidden';
    dialog.querySelector('[data-photo-close]').focus();
  }
  function bindViewer(card) {
    card.querySelector('.photo-image-link').addEventListener('click', (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || typeof dialog.showModal !== 'function')
        return;
      e.preventDefault();
      openViewer(
        card,
        activeFilter === 'Personal' && personalViewerOrder.includes(card) ? personalViewerOrder : cards,
        e.currentTarget,
      );
    });
  }
  publicCards.forEach(bindViewer);
  dialog.querySelector('[data-photo-close]').addEventListener('click', () => dialog.close());
  dialog.querySelector('[data-photo-prev]').addEventListener('click', () => show(active - 1));
  dialog.querySelector('[data-photo-next]').addEventListener('click', () => show(active + 1));
  dialog.addEventListener('close', () => {
    document.body.style.overflow = oldOverflow;
    lightImage.removeAttribute('src');
    lightVideo.pause();
    lightVideo.removeAttribute('src');
    lightVideo.load();
    opener?.focus();
    updateMotion();
  });
  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      dialog.close();
    } else if (e.target.tagName !== 'VIDEO' && e.key === 'ArrowLeft') {
      e.preventDefault();
      show(active - 1);
    } else if (e.target.tagName !== 'VIDEO' && e.key === 'ArrowRight') {
      e.preventDefault();
      show(active + 1);
    }
  });
  let x = null;
  const stage = dialog.querySelector('.photo-lightbox-stage');
  stage.addEventListener(
    'touchstart',
    (e) => {
      if (e.target.tagName !== 'VIDEO') x = e.changedTouches[0].clientX;
    },
    { passive: true },
  );
  stage.addEventListener(
    'touchend',
    (e) => {
      if (x !== null) {
        const dx = e.changedTouches[0].clientX - x;
        if (Math.abs(dx) > 55) show(active + (dx < 0 ? 1 : -1));
        x = null;
      }
    },
    { passive: true },
  );
  selectFilter('all');
})();
