// Personal album challenge. Edit steps and questions in entrance.yaml.
(() => {
  'use strict';
  const panel = document.querySelector('[data-lens-panel]');
  if (!panel) return;
  const $ = (s) => panel.querySelector(s);
  const stages = [...panel.querySelectorAll('[data-lens-stage]')];
  const no = $('[data-lens-no]'),
    yes = $('[data-lens-yes]'),
    whisper = $('[data-lens-whisper]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const bank = JSON.parse(document.getElementById('lens-questions').textContent);
  const { steps } = bank;
  let stage = 'welcome',
    escapes = 0,
    lastEscape = -Infinity,
    mode = '',
    question,
    attempts = 0,
    solved = false,
    generation = 0,
    previous = {};
  let surrendered = false,
    lastFilter = 'all',
    travelTimer = 0,
    moving = false;
  let lastAngle = null,
    distanceDeck = [],
    directionCounts = Array(8).fill(0);

  const finale = document.querySelector('#lens-finale').content.firstElementChild;
  document.body.append(finale);
  const canvas = finale.querySelector('.lens-fireworks'),
    ctx = canvas.getContext('2d');
  let fireFrame = 0,
    fireStart = 0,
    fireSeed = 1,
    fireBursts = [],
    fireWidth = 0,
    fireHeight = 0;
  const firePalette = ['#3730a3', '#4338ca', '#4f46e5', '#6366f1', '#818cf8', '#a5b4fc'];
  function fireRandom() {
    fireSeed = (Math.imul(1664525, fireSeed) + 1013904223) >>> 0;
    return fireSeed / 4294967296;
  }
  function sizeFireworks() {
    const r = finale.getBoundingClientRect(),
      dpr = Math.min(devicePixelRatio || 1, 2);
    fireWidth = r.width;
    fireHeight = r.height;
    canvas.width = Math.max(1, Math.round(r.width * dpr));
    canvas.height = Math.max(1, Math.round(r.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function makeBursts() {
    fireSeed = 731;
    const narrow = fireWidth < 600;
    const positions = narrow
      ? [
          [0.15, 0.13],
          [0.83, 0.15],
          [0.12, 0.82],
          [0.86, 0.81],
          [0.48, 0.08],
          [0.5, 0.94],
        ]
      : [
          [0.15, 0.2],
          [0.85, 0.19],
          [0.075, 0.65],
          [0.925, 0.64],
          [0.31, 0.11],
          [0.69, 0.12],
          [0.23, 0.84],
          [0.78, 0.84],
        ];
    fireBursts = positions.map(([x, y], i) => ({
      x,
      y,
      delay: (i % 4) * 0.29 + Math.floor(i / 4) * 0.36,
      radius: (narrow ? 0.25 : 0.19) * Math.min(fireWidth, fireHeight) * (0.7 + 0.32 * fireRandom()),
      sparks: Array.from({ length: narrow ? 44 : 68 }, (_, j) => ({
        angle: 2 * Math.PI * (j / (narrow ? 44 : 68) + (fireRandom() - 0.5) * 0.012),
        speed: 0.58 + 0.42 * fireRandom(),
        color: firePalette[(i + (j % 3)) % firePalette.length],
        width: 0.85 + fireRandom() * 1.35,
      })),
    }));
  }
  function paintFireworks(t, still = false) {
    if (!ctx) return;
    ctx.clearRect(0, 0, fireWidth, fireHeight);
    ctx.lineCap = 'round';
    for (const burst of fireBursts) {
      const age = still ? 0.85 : t - burst.delay - 0.27;
      const x = burst.x * fireWidth,
        y = burst.y * fireHeight;
      if (age < 0) {
        if (age >= -0.27) {
          const f = 1 + age / 0.27,
            ry = y + (1 - f) * Math.min(100, fireHeight * 0.15);
          ctx.globalAlpha = 0.65 * f;
          ctx.strokeStyle = firePalette[0];
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(x, ry + 18);
          ctx.lineTo(x, ry);
          ctx.stroke();
        }
        continue;
      }
      if (age > 2.25) continue;
      const opacity = still ? 0.78 : Math.min(1, age * 8) * Math.max(0, 1 - Math.max(0, age - 0.65) / 1.6);
      const dist = burst.radius * (1 - Math.exp(-2.45 * age)),
        prev = burst.radius * (1 - Math.exp(-2.45 * Math.max(0, age - 0.38)));
      for (const spark of burst.sparks) {
        const dx = Math.cos(spark.angle) * spark.speed,
          dy = Math.sin(spark.angle) * spark.speed;
        const px = x + dx * dist,
          py = y + dy * dist + age * age * 11;
        ctx.strokeStyle = spark.color;
        ctx.lineWidth = spark.width;
        ctx.globalAlpha = opacity * 0.94;
        ctx.beginPath();
        ctx.moveTo(x + dx * prev, y + dy * prev + Math.max(0, age - 0.38) ** 2 * 11);
        ctx.lineTo(px, py);
        ctx.stroke();
        ctx.fillStyle = spark.color;
        ctx.globalAlpha = opacity;
        ctx.beginPath();
        ctx.arc(px, py, spark.width * 0.72, 0, 2 * Math.PI);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }
  function stopFireworks() {
    cancelAnimationFrame(fireFrame);
    fireFrame = 0;
  }
  function playFireworks() {
    stopFireworks();
    if (!ctx) return;
    sizeFireworks();
    makeBursts();
    if (reduced.matches) {
      paintFireworks(0.85, true);
      return;
    }
    fireStart = performance.now();
    function frame(now) {
      const t = (now - fireStart) / 1000;
      paintFireworks(t);
      if (t < 3.6) fireFrame = requestAnimationFrame(frame);
      else {
        fireFrame = 0;
        ctx.clearRect(0, 0, fireWidth, fireHeight);
      }
    }
    fireFrame = requestAnimationFrame(frame);
  }
  addEventListener(
    'resize',
    () => {
      if (ctx && (finale.open || finale.classList.contains('is-fallback'))) {
        sizeFireworks();
        makeBursts();
        if (reduced.matches) paintFireworks(0.85, true);
        else if (fireFrame) paintFireworks((performance.now() - fireStart) / 1000);
      }
    },
    { passive: true },
  );
  reduced.addEventListener?.('change', () => {
    if (finale.open || finale.classList.contains('is-fallback')) {
      stopFireworks();
      if (ctx) {
        sizeFireworks();
        makeBursts();
        if (reduced.matches) paintFireworks(0.85, true);
      }
    }
  });
  function closeFinale() {
    stopFireworks();
    if (finale.open) finale.close();
    finale.classList.remove('is-fallback');
  }
  function resetNo() {
    clearTimeout(travelTimer);
    moving = false;
    closeFinale();
    surrendered = false;
    no.classList.remove('is-running', 'is-surrendered');
    no.style.removeProperty('--run-x');
    no.style.removeProperty('--run-y');
    no.textContent = steps[0].label;
    no.tabIndex = -1;
    no.setAttribute('aria-label', 'Not really — a playful escaping button');
    escapes = 0;
    lastEscape = -Infinity;
    lastAngle = null;
    distanceDeck = [];
    directionCounts.fill(0);
    whisper.textContent = steps[0].hint;
  }
  function showStage(name) {
    stage = name;
    stages.forEach((el) => (el.hidden = el.dataset.lensStage !== name));
    if (name !== 'welcome') resetNo();
  }
  function startChallenge() {
    closeFinale();
    showStage('mode');
    $('[data-lens-mode="easy"]').focus();
  }
  function surrender() {
    if (surrendered) return;
    surrendered = true;
    clearTimeout(travelTimer);
    moving = false;
    no.classList.remove('is-running');
    no.style.removeProperty('--run-x');
    no.style.removeProperty('--run-y');
    no.classList.add('is-surrendered');
    no.textContent = 'Count me in!';
    no.tabIndex = 0;
    no.setAttribute('aria-label', 'Count me in — start the challenge');
    whisper.textContent = 'Well played. Both roads now lead to mathematics.';

    if (typeof finale.showModal === 'function') {
      try {
        finale.showModal();
      } catch (_) {
        finale.classList.add('is-fallback');
      }
    } else finale.classList.add('is-fallback');
    playFireworks();
    finale.querySelector('.lens-finale-continue').focus({ preventScroll: true });
  }
  finale.querySelector('.lens-finale-continue').addEventListener('click', () => {
    closeFinale();
    no.focus({ preventScroll: true });
  });
  finale.querySelector('.lens-finale-dismiss').addEventListener('click', () => {
    closeFinale();
    document.querySelector('[data-filter="all"]')?.click();
  });
  finale.addEventListener('cancel', (event) => {
    event.preventDefault();
    closeFinale();
    no.focus({ preventScroll: true });
  });
  finale.addEventListener('close', () => {
    stopFireworks();
    if (stage === 'welcome' && surrendered && !panel.hidden) no.focus({ preventScroll: true });
  });
  function bounds() {
    const header = document.querySelector('body > header');
    const margin = 14,
      w = no.offsetWidth,
      h = no.offsetHeight;
    const top = Math.max(
      margin,
      Math.min(innerHeight * 0.35, (header?.getBoundingClientRect().bottom || 0) + 14),
    );
    return {
      margin,
      w,
      h,
      top,
      maxX: Math.max(margin, innerWidth - w - margin),
      maxY: Math.max(margin, innerHeight - h - margin),
    };
  }
  function chase(x, y, force = false) {
    if (panel.hidden || stage !== 'welcome' || surrendered || moving) return;
    const t = performance.now();
    if (t - lastEscape < 320) return;
    const rect = no.getBoundingClientRect();
    // A rectangle-based proximity test works for both short and long labels.
    const dx = Math.max(rect.left - x, 0, x - rect.right),
      dy = Math.max(rect.top - y, 0, y - rect.bottom);
    if (!force && Math.hypot(dx, dy) > 38) return;
    lastEscape = t;
    escapes++;
    if (escapes >= steps.length) {
      surrender();
      return;
    }
    whisper.textContent = steps[escapes].hint;
    // Reserve the original slot, then measure the actual new label dimensions.
    if (!no.classList.contains('is-running') && !reduced.matches) {
      no.style.setProperty('--run-x', `${rect.left}px`);
      no.style.setProperty('--run-y', `${rect.top}px`);
      no.classList.add('is-running');
    }
    no.textContent = steps[escapes].label;
    no.setAttribute('aria-label', steps[escapes].label + ' — playful escaping button');
    if (reduced.matches) return;
    const { margin, w, h, top, maxX, maxY } = bounds();
    const minY = Math.min(top, maxY),
      stationary = yes.getBoundingClientRect();
    const cx = rect.left + rect.width / 2,
      cy = rect.top + rect.height / 2;
    const span = Math.min(innerWidth, innerHeight);
    // Shuffle distances in groups to avoid repeated long jumps.
    if (!distanceDeck.length) distanceDeck = shuffled(['short', 'medium', 'long']);
    const band = distanceDeck.pop();
    const ranges = { short: [0.1, 0.21], medium: [0.23, 0.4], long: [0.43, 0.7] };
    const [lo, hi] = ranges[band];
    const minHop = Math.max(64, span * lo),
      maxHop = Math.max(minHop + 35, span * hi);
    const angleDistance = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
    function candidate(nx, ny) {
      if (nx < margin || nx > maxX || ny < minY || ny > maxY) return null;
      if (
        nx < stationary.right + 18 &&
        nx + w > stationary.left - 18 &&
        ny < stationary.bottom + 18 &&
        ny + h > stationary.top - 18
      )
        return null;
      // Clear the pointer by a comfortable gap, even for a wider label.
      const px = Math.max(nx - x, 0, x - (nx + w)),
        py = Math.max(ny - y, 0, y - (ny + h));
      if (Math.hypot(px, py) < (span < 500 ? 28 : 48)) return null;
      const vx = nx + w / 2 - cx,
        vy = ny + h / 2 - cy,
        travel = Math.hypot(vx, vy);
      if (travel < 55) return null;
      return { x: nx, y: ny, travel, angle: Math.atan2(vy, vx) };
    }
    function diverse(c) {
      if (lastAngle === null) return true;
      const d = angleDistance(c.angle, lastAngle);
      return d > Math.PI / 5 && d < (Math.PI * 4) / 5;
    }
    let preferred = [],
      alternate = [];
    for (let i = 0; i < 160; i++) {
      const angle = Math.random() * 2 * Math.PI;
      const distance = minHop + Math.random() * (maxHop - minHop);
      const c = candidate(cx + Math.cos(angle) * distance - w / 2, cy + Math.sin(angle) * distance - h / 2);
      if (c) (diverse(c) ? preferred : alternate).push(c);
    }
    // Near an edge, sample the remaining viewport directly.
    if (!preferred.length && !alternate.length) {
      for (let i = 0; i < 180; i++) {
        const c = candidate(margin + Math.random() * (maxX - margin), minY + Math.random() * (maxY - minY));
        if (c) (diverse(c) ? preferred : alternate).push(c);
      }
    }
    const sector = (c) => Math.floor(((c.angle + Math.PI + Math.PI / 8) % (2 * Math.PI)) / (Math.PI / 4));
    // Prefer underused compass sectors, not just alternating endpoints.
    const all = preferred.concat(alternate);
    const minCount = all.length ? Math.min(...all.map((c) => directionCounts[sector(c)])) : 0;
    const fresh = all.filter((c) => directionCounts[sector(c)] === minCount);
    const turning = fresh.filter(diverse);
    const pool = turning.length ? turning : fresh;
    const next = pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
    if (!next) {
      no.classList.remove('is-running');
      return;
    }
    lastAngle = next.angle;
    directionCounts[sector(next)]++;
    const duration = Math.round(175 + Math.min(190, next.travel * 0.33) + Math.random() * 65);
    // Keep the start and end inside the screen even after label resizing.
    no.classList.add('is-repositioning');
    no.style.setProperty('--run-x', `${Math.max(margin, Math.min(maxX, rect.left))}px`);
    no.style.setProperty('--run-y', `${Math.max(minY, Math.min(maxY, rect.top))}px`);
    no.style.setProperty('--run-duration', `${duration}ms`);
    no.getBoundingClientRect();
    no.classList.remove('is-repositioning');
    moving = true;
    no.style.setProperty('--run-x', `${next.x}px`);
    no.style.setProperty('--run-y', `${next.y}px`);
    travelTimer = setTimeout(() => {
      moving = false;
    }, duration + 25);
  }
  document.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'mouse') chase(e.clientX, e.clientY);
    },
    { passive: true },
  );
  no.addEventListener('pointerdown', (e) => {
    if (!surrendered) {
      e.preventDefault();
      chase(e.clientX, e.clientY, true);
    }
  });
  no.addEventListener('click', (e) => {
    e.preventDefault();
    if (surrendered) startChallenge();
  });
  addEventListener(
    'resize',
    () => {
      if (!no.classList.contains('is-running')) return;
      const { margin, top, maxX, maxY } = bounds(),
        r = no.getBoundingClientRect();
      no.style.setProperty('--run-x', `${Math.max(margin, Math.min(maxX, r.left))}px`);
      no.style.setProperty('--run-y', `${Math.max(Math.min(top, maxY), Math.min(maxY, r.top))}px`);
    },
    { passive: true },
  );
  reduced.addEventListener?.('change', () => {
    if (reduced.matches) {
      clearTimeout(travelTimer);
      moving = false;
      no.classList.remove('is-running');
    }
  });
  yes.addEventListener('click', startChallenge);
  const questionTitle = $('[data-lens-question]'),
    options = $('[data-lens-options]'),
    form = $('[data-lens-form]'),
    input = $('#lens-answer'),
    feedback = $('[data-lens-feedback]');
  function shuffled(values) {
    const a = values.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function nextQuestion(selectedMode) {
    const choices = (bank[selectedMode] || []).filter(
      (q) => q.question && q.answers?.length && (selectedMode === 'hard' || q.options?.length),
    );
    if (!choices.length) {
      showStage('mode');
      return;
    }
    mode = selectedMode;
    solved = false;
    attempts = 0;
    generation++;
    const pool = choices.length > 1 ? choices.filter((q) => q.id !== previous[mode]) : choices;
    question = pool[Math.floor(Math.random() * pool.length)];
    previous[mode] = question.id;
    showStage('question');
    $('[data-lens-mode-label]').textContent = mode === 'easy' ? 'EASY ROUTE' : 'MATHEMATICIAN’S ROUTE';
    questionTitle.textContent = question.question;
    feedback.textContent = '';
    feedback.className = 'lens-feedback';
    options.replaceChildren();
    form.hidden = mode === 'easy';
    options.hidden = mode !== 'easy';
    input.value = '';
    input.disabled = false;
    form.querySelector('button').disabled = false;
    $('[data-lens-change]').disabled = false;
    $('[data-lens-next]').disabled = false;
    if (mode === 'easy')
      for (const choice of shuffled(question.options)) {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = choice;
        b.addEventListener('click', () => check(choice, b));
        options.append(b);
      }
    questionTitle.focus({ preventScroll: true });
  }
  function normalize(value) {
    return String(value)
      .trim()
      .toLowerCase()
      .normalize('NFKC')
      .replace(/\u2212/g, '-')
      .replace(/\s+/g, ' ');
  }
  function matches(value) {
    const a = normalize(value);
    if (!a) return false;
    return question.answers.some((v) => {
      const b = normalize(v);
      return (
        a === b ||
        (/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(a) &&
          /^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(b) &&
          Number(a) === Number(b))
      );
    });
  }
  function check(value, button) {
    if (solved || !normalize(value)) return;
    if (matches(value)) {
      solved = true;
      const token = ++generation;
      if (button) button.classList.add('is-correct');
      options.querySelectorAll('button').forEach((b) => (b.disabled = true));
      input.disabled = true;
      form.querySelector('button').disabled = true;
      $('[data-lens-change]').disabled = true;
      $('[data-lens-next]').disabled = true;
      feedback.className = 'lens-feedback is-correct';
      feedback.textContent = '✓ Correct!';

      setTimeout(
        () => {
          if (token !== generation || panel.hidden) return;
          showStage('success');
          setTimeout(
            () => {
              if (token === generation) document.dispatchEvent(new Event('photo:unlock'));
            },
            reduced.matches ? 450 : 850,
          );
        },
        reduced.matches ? 150 : 400,
      );
    } else {
      attempts++;
      if (button) {
        button.classList.add('is-wrong');
        button.disabled = true;
      }
      feedback.className = 'lens-feedback is-wrong';
      feedback.textContent =
        attempts === 1
          ? 'Not quite. One more try!'
          : 'Still not quite. Try again, or pick another question.';
      if (mode === 'hard') {
        input.select();
        input.focus();
      }
    }
  }
  panel
    .querySelectorAll('[data-lens-mode]')
    .forEach((b) => b.addEventListener('click', () => nextQuestion(b.dataset.lensMode)));
  $('[data-lens-change]').addEventListener('click', () => {
    generation++;
    showStage('mode');
    $('[data-lens-mode="easy"]').focus();
  });
  $('[data-lens-next]').addEventListener('click', () => nextQuestion(mode));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    check(input.value);
  });
  document.addEventListener('photo:reset', () => {
    generation++;
    solved = false;
    previous = {};
    lastFilter = 'all';
    showStage('welcome');
    resetNo();
  });
  document.addEventListener('photo:filter', (e) => {
    const filter = e.detail.filter;
    if (filter !== 'Personal') {
      if (lastFilter === 'Personal') {
        generation++;
        if (solved) {
          solved = false;
          document.dispatchEvent(new Event('photo:unlock'));
        }
        showStage('welcome');
        resetNo();
      }
    } else if (e.detail.unlocked) {
      generation++;
      solved = false;
      showStage('welcome');
      resetNo();
    }
    lastFilter = filter;
  });
})();
